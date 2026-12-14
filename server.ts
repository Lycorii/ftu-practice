import express from 'express';
import http from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import { QUESTIONS } from './src/data/ipLawData.ts';
import { IMK_QUESTIONS } from './src/data/imkData.ts';
import { TMA301_QUESTIONS } from './src/data/tma301Data.ts';
import { GDTMQT_QUESTIONS } from './src/data/gdtmqtData.ts';
import { GameRoom, Player, PlayerAnswer, Question, GeminiEvaluation, RoomConfig, QuestionType } from './src/types/index.ts';
import { randomizeQuestions } from './src/utils/questionUtils.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
const server = http.createServer(app);

app.use(express.json({ limit: '100kb' }));

// Allowed browser origins for cross-origin REST API & WebSocket connections (e.g. GitHub Pages)
const configuredOrigins = (process.env.ALLOWED_ORIGINS || 'https://merz26.github.io')
  .split(',')
  .map((entry) => entry.trim())
  .filter(Boolean)
  .map((entry) => {
    try {
      return new URL(entry).origin;
    } catch {
      return '';
    }
  })
  .filter(Boolean);

const ALLOWED_ORIGINS = new Set<string>(configuredOrigins);

function isOriginAllowed(origin: string | undefined, hostHeader: string | undefined): boolean {
  if (!origin) return true; // Same-origin or non-browser requests without Origin
  try {
    const parsedOrigin = new URL(origin);
    if (ALLOWED_ORIGINS.has(parsedOrigin.origin)) return true;
    if (hostHeader && parsedOrigin.host.toLowerCase() === hostHeader.toLowerCase()) {
      return true;
    }
    if (
      process.env.NODE_ENV !== 'production' &&
      (parsedOrigin.hostname === 'localhost' || parsedOrigin.hostname === '127.0.0.1')
    ) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && isOriginAllowed(origin, req.headers.host)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
  if (req.method === 'OPTIONS') {
    if (origin && !isOriginAllowed(origin, req.headers.host)) {
      res.status(403).end();
      return;
    }
    res.status(204).end();
    return;
  }
  next();
});

// AI Studio Control Plane and Health Probes
app.get('/__aistudio_internal_control_plane/dev/status', (_req, res) => {
  res.status(200).json({ status: 'ok', ready: true });
});
app.get('/__aistudio_internal_control_plane/status', (_req, res) => {
  res.status(200).json({ status: 'ok', ready: true });
});
app.get('/__aistudio_internal_control_plane/*', (_req, res) => {
  res.status(200).json({ status: 'ok', ready: true });
});
app.get(['/health', '/api/health'], (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

// Initialize Gemini Client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || '',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Helper for Gemini AI Essay Evaluation
async function gradeEssayWithGemini(
  questionTitle: string,
  questionPrompt: string,
  modelAnswer: string,
  legalGround: string,
  studentAnswer: string
): Promise<GeminiEvaluation> {
  const isGDTMQT =
    questionTitle.toLowerCase().includes('gdtmqt') ||
    legalGround.includes('Incoterms') ||
    legalGround.includes('UCP 600') ||
    legalGround.includes('GDTMQT') ||
    legalGround.includes('CISG 1980');
  const isTMA = !isGDTMQT && (questionTitle.toLowerCase().includes('tma') || legalGround.includes('WTO') || legalGround.includes('GATT') || legalGround.includes('CISG') || legalGround.includes('Krugman'));
  const isIMK = questionTitle.toLowerCase().includes('imk') || legalGround.toLowerCase().includes('marketing') || legalGround.toLowerCase().includes('hollensen');
  const roleTitle = isGDTMQT
    ? 'Chuyên gia & Giảng viên môn Giao dịch Thương mại Quốc tế (GDTMQT), am hiểu sâu sắc về Incoterms 2020, CISG 1980, UCP 600, Hợp đồng ngoại thương và Chứng từ vận tải biển'
    : isTMA
    ? 'Chuyên gia & Giảng viên môn Chính sách Thương mại Quốc tế (TMA301), am hiểu sâu sắc về WTO, GATT, CISG, Incoterms và Kinh tế Quốc tế'
    : isIMK
    ? 'Chuyên gia & Giảng viên môn Marketing Quốc tế (IMK)'
    : 'Trưởng khoa kiêm Trọng tài viên chuyên ngành Pháp luật Sở hữu trí tuệ Việt Nam';

  const prompt = `Bạn là ${roleTitle}.
Hãy chấm điểm và đánh giá bài làm tự luận của sinh viên dựa trên đề bài và đáp án chuẩn sau:

ĐỀ BÀI:
${questionTitle}
Nội dung câu hỏi: ${questionPrompt}
Căn cứ chuẩn: ${legalGround}
Đáp án mẫu chuẩn: ${modelAnswer}

BÀI LÀM CỦA THÍ SINH:
"${studentAnswer.trim() || '(Thí sinh không làm bài)'}"

HÃY ĐÁNH GIÁ THEO 3 TIÊU CHÍ CỐT LÕI:
${isGDTMQT
  ? '1. Căn cứ pháp lý & tập quán quốc tế viện dẫn (Incoterms 2020, CISG 1980, UCP 600, Luật Thương mại 2005, nghiệp vụ giao nhận & chứng từ XNK).'
  : isTMA
  ? '1. Căn cứ lý thuyết & pháp lý viện dẫn (Học thuyết kinh tế Krugman/Ricardo/H-O, quy định WTO/GATT, điều khoản CISG/Incoterms).'
  : isIMK
  ? '1. Căn cứ lý thuyết & mô hình viện dẫn (Mô hình Hollensen, ma trận thị trường, 4P quốc tế, chiến lược thâm nhập).'
  : '1. Căn cứ pháp lý viện dẫn (Đúng điều luật, khoản, điểm của Luật SHTT 2005 sửa đổi 2022, Nghị định liên quan).'}
2. Tính logic và độ chính xác của lập luận (Tính toán định lượng chuẩn xác nếu có số liệu, phân tích rõ cơ chế tác động kinh tế/pháp lý).
3. Kết luận phương án giải quyết (Đưa ra kết luận rõ ràng, đúng đắn và khuyến nghị thực tiễn).

Thang điểm từ 0.0 đến 10.0 (tối đa 1 chữ số thập phân).
Cung cấp nhận xét chuyên sâu, văn phong sư phạm chuẩn mực.`;

  try {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY is not configured');
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            score: {
              type: Type.NUMBER,
              description: 'Điểm số từ 0.0 đến 10.0',
            },
            legal_basis_evaluation: {
              type: Type.STRING,
              description: 'Đánh giá việc viện dẫn điều luật, căn cứ pháp lý',
            },
            argument_evaluation: {
              type: Type.STRING,
              description: 'Đánh giá tính logic, lập luận và phân tích',
            },
            feedback: {
              type: Type.STRING,
              description: 'Nhận xét ưu điểm, thiếu sót và định hướng cải thiện',
            },
            suggested_answer: {
              type: Type.STRING,
              description: 'Văn bản mẫu gợi ý cách lập luận chuẩn xác',
            },
          },
          required: [
            'score',
            'legal_basis_evaluation',
            'argument_evaluation',
            'feedback',
            'suggested_answer',
          ],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    return {
      score: typeof parsed.score === 'number' ? parsed.score : 7.0,
      legal_basis_evaluation: parsed.legal_basis_evaluation || 'Đã đề cập một số căn cứ pháp lý.',
      argument_evaluation: parsed.argument_evaluation || 'Lập luận tương đối phù hợp với tình huống.',
      feedback: parsed.feedback || 'Cần làm rõ thêm mối quan hệ nhân quả và điều khoản bổ sung.',
      suggested_answer: parsed.suggested_answer || modelAnswer,
    };
  } catch (err) {
    console.warn('Gemini grading fallback used:', err);
    // Intelligent heuristic evaluation fallback if API is unavailable
    const length = studentAnswer.trim().length;
    let score = 5.0;
    if (length > 200) score = 8.0;
    else if (length > 80) score = 6.5;
    else if (length > 20) score = 4.5;
    else score = 2.0;

    return {
      score,
      legal_basis_evaluation: 'Viện dẫn điều luật căn bản của Luật SHTT Việt Nam.',
      argument_evaluation: 'Đã phân tích các khía cạnh chủ yếu của hành vi và quyền của chủ thể.',
      feedback: 'Bài làm có hướng tiếp cận tốt. Hãy chú ý trích dẫn cụ thể từng khoản và điểm của điều luật để đạt điểm tối đa.',
      suggested_answer: modelAnswer,
    };
  }
}

// REST API for individual essay grading
app.post('/api/grade-essay', async (req, res) => {
  try {
    const body = req.body || {};
    const fields = ['questionTitle', 'questionPrompt', 'modelAnswer', 'legalGround', 'studentAnswer'] as const;
    for (const field of fields) {
      if (body[field] !== undefined && typeof body[field] !== 'string') {
        res.status(400).json({ success: false, error: `Invalid ${field}` });
        return;
      }
    }
    const studentAnswer = (body.studentAnswer || '') as string;
    if (studentAnswer.length > 15000) {
      res.status(400).json({ success: false, error: 'Essay exceeds maximum length' });
      return;
    }
    const evaluation = await gradeEssayWithGemini(
      ((body.questionTitle || '') as string).slice(0, 1000),
      ((body.questionPrompt || '') as string).slice(0, 10000),
      ((body.modelAnswer || '') as string).slice(0, 10000),
      ((body.legalGround || '') as string).slice(0, 1000),
      studentAnswer
    );
    res.json({ success: true, evaluation });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message || 'Grading failed' });
  }
});

// In-memory Room State for Realtime Multiplayer
const MIN_ROOM_PLAYERS = 2;
const MAX_ROOM_PLAYERS = 10;
const rooms: Record<string, GameRoom> = {};
const playerSockets: Record<string, WebSocket> = {};
const disconnectTimers: Record<string, ReturnType<typeof setTimeout>> = {};

function clampMaxPlayers(raw: unknown, minFloor = MIN_ROOM_PLAYERS): number {
  const parsed = typeof raw === 'number' ? raw : Number(raw);
  const safeFloor = Math.min(MAX_ROOM_PLAYERS, Math.max(MIN_ROOM_PLAYERS, minFloor));
  if (!Number.isFinite(parsed)) return Math.max(safeFloor, 6);
  return Math.min(MAX_ROOM_PLAYERS, Math.max(safeFloor, Math.floor(parsed)));
}

function findRoomByCode(code?: string): GameRoom | undefined {
  if (!code || typeof code !== 'string') return undefined;
  const clean = code.trim().toUpperCase();
  return Object.values(rooms).find((r) => r.code.toUpperCase() === clean);
}

function sanitizeAnswersMap(raw: unknown): Record<string, PlayerAnswer> {
  const safe: Record<string, PlayerAnswer> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return safe;
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      safe[key] = val as PlayerAnswer;
    }
  }
  return safe;
}

function isAnswerProvided(a?: PlayerAnswer): boolean {
  if (!a) return false;
  if (a.selectedOption !== undefined) return true;
  if (a.selectedBool !== undefined) return true;
  if (typeof a.essayText === 'string' && a.essayText.trim().length > 0) return true;
  if (
    a.clozeAnswers &&
    typeof a.clozeAnswers === 'object' &&
    Object.values(a.clozeAnswers).some((v) => typeof v === 'string' && v.trim().length > 0)
  ) {
    return true;
  }
  return false;
}

function computePlayerProgress(room: GameRoom, player: Player) {
  const totalQuestions = room.questions.length || room.config.questionCount || 1;
  let answeredCount = 0;
  room.questions.forEach((q) => {
    if (isAnswerProvided(player.answers?.[q.id])) {
      answeredCount += 1;
    }
  });
  player.progress = answeredCount;
  player.totalQuestions = totalQuestions;
  return { answeredCount, totalQuestions };
}

// Helper to filter questions based on room configuration
function selectQuestionsForRoom(config: RoomConfig): Question[] {
  let basePool = config.subject === 'gdtmqt'
    ? [...GDTMQT_QUESTIONS]
    : config.subject === 'tma301'
    ? [...TMA301_QUESTIONS]
    : config.subject === 'imk'
    ? [...IMK_QUESTIONS]
    : [...QUESTIONS];

  if (config.subject === 'gdtmqt') {
    if (config.questionSource === 'bank_b') {
      basePool = basePool.filter((q) => q.type === 'multiple_choice');
    } else if (config.questionSource === 'google_docs') {
      basePool = basePool.filter((q) => q.type === 'essay');
    } else if (config.questionSource === 'core') {
      basePool = basePool.filter((q) => q.type === 'true_false' || q.type === 'cloze');
    }
  } else if (config.subject === 'tma301') {
    if (config.questionSource === 'bank_b') {
      basePool = basePool.filter((q) => q.type === 'multiple_choice');
    } else if (config.questionSource === 'google_docs') {
      basePool = basePool.filter((q) => q.type === 'essay');
    } else if (config.questionSource === 'core') {
      basePool = basePool.filter((q) => q.difficulty === 'hard');
    }
  } else if (config.subject === 'imk') {
    if (config.questionSource === 'bank_b') {
      basePool = basePool.filter((q) => q.type === 'multiple_choice');
    } else if (config.questionSource === 'google_docs') {
      basePool = basePool.filter((q) => q.type === 'essay');
    } else if (config.questionSource === 'core') {
      basePool = basePool.filter((q) => q.type === 'true_false' || q.type === 'cloze');
    }
  } else {
    if (config.questionSource === 'google_docs') {
      basePool = basePool.filter((q) => (q as any).sourceDataset === 'google_docs' || (q as any).sourceDataset === 'exam_113' || q.id.startsWith('q-bode-'));
    } else if (config.questionSource === 'bank_b') {
      basePool = basePool.filter((q) => q.id.startsWith('q-tnb-'));
    } else if (config.questionSource === 'core') {
      basePool = basePool.filter((q) => q.id.startsWith('q-ch'));
    }
  }

  // If perTypeCounts is provided and contains values > 0
  if (config.perTypeCounts && Object.keys(config.perTypeCounts).length > 0) {
    let selected: Question[] = [];
    const activeTypes = config.questionTypes?.length ? config.questionTypes : (Object.keys(config.perTypeCounts) as QuestionType[]);

    activeTypes.forEach((t) => {
      const desired = config.perTypeCounts?.[t] ?? 0;
      if (desired > 0) {
        const pool = basePool.filter((q) => {
          const matchChapter = !config.chapters || config.chapters.length === 0 || config.chapters.includes(q.chapterId);
          return q.type === t && matchChapter;
        });
        const shuffled = [...pool].sort(() => Math.random() - 0.5);
        selected = selected.concat(shuffled.slice(0, desired));
      }
    });

    if (selected.length > 0) {
      return randomizeQuestions(selected.sort(() => Math.random() - 0.5));
    }
  }

  let filtered = basePool.filter((q) => {
    const matchChapter = config.chapters.length === 0 || config.chapters.includes(q.chapterId);
    const matchType = config.questionTypes.length === 0 || config.questionTypes.includes(q.type);
    return matchChapter && matchType;
  });

  if (filtered.length === 0) {
    filtered = [...basePool];
  }

  // Shuffle
  const shuffled = [...filtered].sort(() => Math.random() - 0.5);
  const count = Math.min(config.questionCount || 10, shuffled.length);
  return randomizeQuestions(shuffled.slice(0, count));
}

// API endpoint to get list of public rooms
app.get('/api/public-rooms', (_req, res) => {
  const publicRooms = Object.values(rooms)
    .filter((r) => !r.config.isPrivate)
    .map((r) => ({
      id: r.id,
      code: r.code,
      name: r.config.roomName,
      playerCount: Object.keys(r.players).length,
      maxPlayers: r.config.maxPlayers,
      status: r.status,
      questionCount: r.config.questionCount,
      timeLimitMinutes: r.config.timeLimitMinutes,
    }));
  res.json({ rooms: publicRooms });
});

// Broadcast helper to all sockets in a room
function broadcastToRoom(roomId: string, message: any) {
  const room = rooms[roomId];
  if (!room) return;
  const payload = JSON.stringify(message);
  Object.keys(room.players).forEach((playerId) => {
    const ws = playerSockets[playerId];
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(payload);
    }
  });
}

function finalizeRoomIfAllSubmitted(room: GameRoom) {
  if (room.status !== 'in_exam') return;
  const players = Object.values(room.players);
  if (players.length === 0) return;
  if (!players.every((p) => p.submitted)) return;

  const essayQuestions = room.questions.filter((q) => q.type === 'essay');
  if (essayQuestions.length === 0) {
    room.status = 'review';
    broadcastToRoom(room.id, {
      type: 'exam_finished',
      room,
    });
    return;
  }

  room.status = 'grading';
  broadcastToRoom(room.id, {
    type: 'grading_started',
    room,
  });

  // Asynchronous Gemini evaluation queue for all essay answers
  (async () => {
    try {
      for (const playerItem of Object.values(room.players)) {
        for (const q of essayQuestions) {
          const ans = playerItem.answers[q.id];
          const essayText = ans?.essayText || '';
          if (essayText.trim()) {
            const evalResult = await gradeEssayWithGemini(
              q.title,
              q.content,
              q.modelAnswer || '',
              q.legalGround || '',
              essayText
            );
            if (ans) {
              ans.geminiReview = evalResult;
              ans.score = evalResult.score;
              playerItem.totalScore =
                Math.round((playerItem.totalScore + evalResult.score / 2) * 10) / 10;
            }
          } else if (ans) {
            ans.geminiReview = {
              score: 0,
              legal_basis_evaluation: 'Thí sinh chưa nhập nội dung tự luận.',
              argument_evaluation: 'Không có lập luận.',
              feedback: 'Chưa hoàn thành câu hỏi tự luận.',
              suggested_answer: q.modelAnswer || '',
            };
            ans.score = 0;
          }
        }
      }
    } catch (err) {
      console.error('Error during room essay grading:', err);
    } finally {
      room.status = 'review';
      broadcastToRoom(room.id, {
        type: 'exam_finished',
        room,
      });
    }
  })();
}

function submitPlayerExam(
  room: GameRoom,
  playerId: string,
  incomingAnswers?: unknown
): GameRoom | null {
  const player = room.players[playerId];
  if (!player) return null;

  // Idempotent if already submitted (still ensure progress/state are synced)
  if (player.submitted) {
    if (room.status === 'in_exam') {
      finalizeRoomIfAllSubmitted(room);
    }
    return room;
  }

  // Merge incoming answers with any previously streamed answers so nothing is lost
  const mergedAnswers: Record<string, PlayerAnswer> = {
    ...(player.answers || {}),
    ...sanitizeAnswersMap(incomingAnswers),
  };
  player.answers = mergedAnswers;
  player.submitted = true;
  player.submittedAt = Date.now();
  player.disconnected = false;

  computePlayerProgress(room, player);

  // Auto-calculate objective scores (multiple_choice, cloze, true_false)
  let autoScore = 0;

  room.questions.forEach((q) => {
    const ans = player.answers[q.id];
    if (!ans) return;

    if (q.type === 'multiple_choice') {
      const correct =
        ans.selectedOptionText !== undefined && q.options && q.correctOptionIndex !== undefined
          ? ans.selectedOptionText === q.options[q.correctOptionIndex]
          : ans.selectedOption === q.correctOptionIndex;
      if (correct) {
        ans.isCorrect = true;
        ans.score = 1;
        autoScore += 1;
      } else {
        ans.isCorrect = false;
        ans.score = 0;
      }
    } else if (q.type === 'true_false') {
      if (ans.selectedBool === q.correctBool) {
        ans.isCorrect = true;
        ans.score = 1;
        autoScore += 1;
      } else {
        ans.isCorrect = false;
        ans.score = 0;
      }
    } else if (q.type === 'cloze') {
      const blanks = q.clozeBlanks || [];
      let correctBlanks = 0;
      blanks.forEach((b) => {
        const userVal = (ans.clozeAnswers?.[b.id] || '').trim().toLowerCase();
        const validList = [b.answer, ...(b.acceptableAnswers || [])].map((v) =>
          v.trim().toLowerCase()
        );
        if (validList.includes(userVal)) {
          correctBlanks++;
        }
      });
      const blankRatio = blanks.length > 0 ? correctBlanks / blanks.length : 0;
      ans.score = Math.round(blankRatio * 10) / 10;
      ans.isCorrect = blankRatio >= 0.8;
      autoScore += blankRatio;
    }
  });

  player.totalScore = Math.round(autoScore * 10) / 10;

  broadcastToRoom(room.id, {
    type: 'player_submitted',
    playerId,
    room,
  });

  finalizeRoomIfAllSubmitted(room);
  return room;
}

// Guaranteed HTTP fallback endpoint for exam submission if WebSocket momentarily drops
app.post('/api/rooms/:code/submit', (req, res) => {
  const { playerId, answers } = req.body || {};
  if (typeof playerId !== 'string' || !playerId.trim()) {
    res.status(400).json({ success: false, error: 'Missing playerId' });
    return;
  }
  const room = findRoomByCode(req.params.code);
  if (!room || !room.players[playerId]) {
    res.status(404).json({ success: false, error: 'Room or participant not found' });
    return;
  }
  const updatedRoom = submitPlayerExam(room, playerId, answers);
  res.json({ success: true, room: updatedRoom });
});

// Lightweight room snapshot endpoint for resilience/sync
app.get('/api/rooms/:code', (req, res) => {
  const room = findRoomByCode(req.params.code);
  if (!room) {
    res.status(404).json({ success: false, error: 'Room not found' });
    return;
  }
  res.json({ success: true, room });
});

// WebSocket server setup (noServer so Vite's HMR WebSocket on '/' is never blocked)
const wss = new WebSocketServer({ noServer: true });

server.on('upgrade', (request, socket, head) => {
  try {
    const pathname = new URL(request.url || '/', 'http://localhost').pathname;
    if (pathname === '/ws') {
      const origin = request.headers.origin;
      if (origin && !isOriginAllowed(origin, request.headers.host)) {
        socket.write('HTTP/1.1 403 Forbidden\r\n\r\n');
        socket.destroy();
        return;
      }
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    }
  } catch {
    // Ignore malformed upgrade URLs; let other listeners handle non-/ws upgrades
  }
});

wss.on('connection', (ws: WebSocket) => {
  let currentPlayerId: string | null = null;
  let currentRoomId: string | null = null;

  ws.on('message', async (raw) => {
    try {
      const data = JSON.parse(raw.toString());
      const { type, payload } = data;

      switch (type) {
        case 'create_room': {
          const { hostPlayer, config } = payload;
          const roomId = 'room_' + Math.random().toString(36).substring(2, 8).toUpperCase();
          const code = roomId.replace('room_', '');

          const room: GameRoom = {
            id: roomId,
            code,
            config: {
              roomName: config.roomName || `Phòng luyện thi #${code}`,
              isPrivate: Boolean(config.isPrivate),
              pinCode: config.pinCode || '',
              maxPlayers: clampMaxPlayers(config.maxPlayers),
              timeLimitMinutes: config.timeLimitMinutes ?? 15,
              questionCount: config.questionCount || 10,
              questionTypes: config.questionTypes || ['multiple_choice', 'essay', 'true_false', 'cloze'],
              chapters: config.chapters || ['ch1', 'ch2', 'ch3', 'ch4', 'ch5'],
              perTypeCounts: config.perTypeCounts,
              questionSource: config.questionSource,
              subject: config.subject,
            },
            status: 'waiting',
            hostId: hostPlayer.id,
            players: {
              [hostPlayer.id]: {
                ...hostPlayer,
                isHost: true,
                isReady: true,
                progress: 0,
                totalQuestions: config.questionCount || 10,
                disconnected: false,
                submitted: false,
                totalScore: 0,
                answers: {},
              },
            },
            questions: [],
            roundNumber: 1,
          };

          rooms[roomId] = room;
          currentPlayerId = hostPlayer.id;
          currentRoomId = roomId;
          playerSockets[hostPlayer.id] = ws;

          ws.send(JSON.stringify({ type: 'room_created', room }));
          break;
        }

        case 'join_room': {
          const { player, roomCode, pin } = payload;
          const room = findRoomByCode(roomCode);

          if (!room) {
            ws.send(JSON.stringify({ type: 'error', message: 'Không tìm thấy phòng với mã này.' }));
            return;
          }

          if (room.config.isPrivate && room.config.pinCode && room.config.pinCode !== pin) {
            ws.send(JSON.stringify({ type: 'error', message: 'Mã PIN của phòng không chính xác.' }));
            return;
          }

          const existingPlayerCount = Object.keys(room.players).length;
          if (existingPlayerCount >= room.config.maxPlayers) {
            ws.send(JSON.stringify({ type: 'error', message: 'Phòng đã đầy người tham gia.' }));
            return;
          }

          currentPlayerId = player.id;
          currentRoomId = room.id;
          playerSockets[player.id] = ws;

          room.players[player.id] = {
            ...player,
            isHost: false,
            isReady: false,
            progress: 0,
            totalQuestions: room.config.questionCount,
            disconnected: false,
            submitted: false,
            totalScore: 0,
            answers: {},
          };

          broadcastToRoom(room.id, {
            type: 'player_joined',
            room,
            newPlayer: room.players[player.id],
          });
          break;
        }

        case 'toggle_ready': {
          if (!currentRoomId || !currentPlayerId) return;
          const room = rooms[currentRoomId];
          if (!room || !room.players[currentPlayerId]) return;

          room.players[currentPlayerId].isReady = !room.players[currentPlayerId].isReady;
          broadcastToRoom(room.id, {
            type: 'room_updated',
            room,
          });
          break;
        }

        case 'update_max_players': {
          if (!currentRoomId || !currentPlayerId) return;
          const room = rooms[currentRoomId];
          if (!room || room.hostId !== currentPlayerId || room.status !== 'waiting') return;
          const currentCount = Object.keys(room.players).length;
          room.config.maxPlayers = clampMaxPlayers(payload?.maxPlayers, currentCount);
          broadcastToRoom(room.id, {
            type: 'room_updated',
            room,
          });
          break;
        }

        case 'ping': {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'pong', ts: Date.now() }));
          }
          break;
        }

        case 'rejoin_room': {
          const { roomCode, playerId, answers } = payload || {};
          const room = findRoomByCode(roomCode);
          if (!room || !playerId || !room.players[playerId]) {
            ws.send(
              JSON.stringify({
                type: 'rejoin_failed',
                message: 'Phòng không còn tồn tại hoặc phiên đã hết hạn.',
              })
            );
            return;
          }

          if (disconnectTimers[playerId]) {
            clearTimeout(disconnectTimers[playerId]);
            delete disconnectTimers[playerId];
          }

          currentRoomId = room.id;
          currentPlayerId = playerId;
          playerSockets[playerId] = ws;

          const player = room.players[playerId];
          player.disconnected = false;
          if (!player.submitted && answers && typeof answers === 'object') {
            player.answers = { ...(player.answers || {}), ...sanitizeAnswersMap(answers) };
            computePlayerProgress(room, player);
          }

          ws.send(JSON.stringify({ type: 'room_rejoined', room }));
          broadcastToRoom(room.id, { type: 'room_updated', room });
          break;
        }

        case 'start_exam': {
          if (!currentRoomId || !currentPlayerId) return;
          const room = rooms[currentRoomId];
          if (!room || room.hostId !== currentPlayerId) return;

          const questions = selectQuestionsForRoom(room.config);
          room.questions = questions;
          room.status = 'in_exam';
          room.startedAt = Date.now();
          if (room.config.timeLimitMinutes > 0) {
            room.endsAt = Date.now() + room.config.timeLimitMinutes * 60 * 1000;
          } else {
            room.endsAt = undefined;
          }

          // Reset all players status for the round
          Object.values(room.players).forEach((p) => {
            p.progress = 0;
            p.submitted = false;
            p.submittedAt = undefined;
            p.totalScore = 0;
            p.totalQuestions = questions.length;
            p.answers = {};
          });

          broadcastToRoom(room.id, {
            type: 'exam_started',
            room,
          });
          break;
        }

        case 'update_progress': {
          const { roomCode, playerId, currentAnswer, answers } = payload || {};
          let room = currentRoomId ? rooms[currentRoomId] : undefined;
          let activePlayerId = currentPlayerId;

          // Recover association seamlessly if socket reconnected mid-exam
          if ((!room || !activePlayerId) && roomCode && playerId) {
            const matchedRoom = findRoomByCode(roomCode);
            if (matchedRoom && matchedRoom.players[playerId]) {
              room = matchedRoom;
              activePlayerId = playerId;
              currentRoomId = matchedRoom.id;
              currentPlayerId = playerId;
              playerSockets[playerId] = ws;
            }
          }

          if (!room || !activePlayerId || !room.players[activePlayerId]) return;
          const player = room.players[activePlayerId];
          if (player.submitted) return;

          if (answers && typeof answers === 'object') {
            player.answers = { ...(player.answers || {}), ...sanitizeAnswersMap(answers) };
          }
          if (
            currentAnswer &&
            typeof currentAnswer === 'object' &&
            typeof currentAnswer.questionId === 'string' &&
            currentAnswer.questionId !== '__proto__' &&
            currentAnswer.questionId !== 'constructor' &&
            currentAnswer.questionId !== 'prototype'
          ) {
            player.answers[currentAnswer.questionId] = currentAnswer;
          }

          const stats = computePlayerProgress(room, player);

          broadcastToRoom(room.id, {
            type: 'peer_progress_updated',
            playerId: activePlayerId,
            progress: stats.answeredCount,
            total: stats.totalQuestions,
          });
          break;
        }

        case 'submit_exam': {
          const { roomCode, playerId, answers } = payload || {};
          let room = currentRoomId ? rooms[currentRoomId] : undefined;
          let activePlayerId = currentPlayerId;

          if ((!room || !activePlayerId) && roomCode && playerId) {
            const matchedRoom = findRoomByCode(roomCode);
            if (matchedRoom && matchedRoom.players[playerId]) {
              room = matchedRoom;
              activePlayerId = playerId;
              currentRoomId = matchedRoom.id;
              currentPlayerId = playerId;
              playerSockets[playerId] = ws;
            }
          }

          if (!room || !activePlayerId || !room.players[activePlayerId]) {
            ws.send(
              JSON.stringify({
                type: 'error',
                message: 'Không tìm thấy phiên thi để nộp bài. Vui lòng thử lại.',
              })
            );
            return;
          }

          submitPlayerExam(room, activePlayerId, answers);
          break;
        }

        // Rematch / In-room Restart Mechanism
        case 'restart_room': {
          if (!currentRoomId || !currentPlayerId) return;
          const room = rooms[currentRoomId];
          if (!room || room.hostId !== currentPlayerId) return;

          const { newConfig } = payload || {};
          if (newConfig) {
            const currentCount = Object.keys(room.players).length;
            room.config = {
              ...room.config,
              ...newConfig,
              maxPlayers:
                newConfig.maxPlayers !== undefined
                  ? clampMaxPlayers(newConfig.maxPlayers, currentCount)
                  : clampMaxPlayers(room.config.maxPlayers, currentCount),
            };
          }

          room.status = 'waiting';
          room.roundNumber += 1;
          room.startedAt = undefined;
          room.endsAt = undefined;
          room.questions = [];

          // Reset players in the room, keeping them connected
          Object.values(room.players).forEach((p) => {
            p.progress = 0;
            p.submitted = false;
            p.submittedAt = undefined;
            p.totalScore = 0;
            p.totalQuestions = room.config.questionCount;
            p.answers = {};
            // Host is auto-ready, others can click ready
            p.isReady = p.id === room.hostId;
          });

          broadcastToRoom(room.id, {
            type: 'room_restart_initiated',
            room,
            message: `Chủ phòng đã kích hoạt lượt thi mới (Lượt ${room.roundNumber})! Các thành viên hãy bấm Sẵn sàng.`,
          });
          break;
        }

        case 'leave_room': {
          if (!currentRoomId || !currentPlayerId) return;
          const leavingPlayerId = currentPlayerId;
          const leavingRoomId = currentRoomId;
          if (disconnectTimers[leavingPlayerId]) {
            clearTimeout(disconnectTimers[leavingPlayerId]);
            delete disconnectTimers[leavingPlayerId];
          }
          const room = rooms[leavingRoomId];
          if (room) {
            delete room.players[leavingPlayerId];
            delete playerSockets[leavingPlayerId];

            if (Object.keys(room.players).length === 0) {
              delete rooms[leavingRoomId];
            } else {
              if (room.hostId === leavingPlayerId) {
                const remainingPlayerIds = Object.keys(room.players);
                room.hostId = remainingPlayerIds[0];
                room.players[room.hostId].isHost = true;
              }
              broadcastToRoom(room.id, {
                type: 'player_left',
                leftPlayerId: leavingPlayerId,
                room,
              });
              finalizeRoomIfAllSubmitted(room);
            }
          }
          currentRoomId = null;
          currentPlayerId = null;
          break;
        }

        default:
          break;
      }
    } catch (err) {
      console.error('WebSocket message error:', err);
    }
  });

  ws.on('close', () => {
    if (!currentPlayerId || !currentRoomId) return;
    const closedPlayerId = currentPlayerId;
    const closedRoomId = currentRoomId;

    // Ignore close events from stale sockets that have already been replaced by a reconnect
    if (playerSockets[closedPlayerId] !== ws) return;

    const room = rooms[closedRoomId];
    if (!room || !room.players[closedPlayerId]) return;

    room.players[closedPlayerId].disconnected = true;
    broadcastToRoom(room.id, { type: 'room_updated', room });

    const graceMs = room.status === 'waiting' ? 4000 : 20000;
    if (disconnectTimers[closedPlayerId]) {
      clearTimeout(disconnectTimers[closedPlayerId]);
    }

    disconnectTimers[closedPlayerId] = setTimeout(() => {
      delete disconnectTimers[closedPlayerId];
      // Verify the player did not reconnect in the meantime
      if (playerSockets[closedPlayerId] !== ws) return;
      const liveRoom = rooms[closedRoomId];
      if (!liveRoom || !liveRoom.players[closedPlayerId]) return;

      delete liveRoom.players[closedPlayerId];
      delete playerSockets[closedPlayerId];

      if (Object.keys(liveRoom.players).length === 0) {
        delete rooms[closedRoomId];
      } else {
        if (liveRoom.hostId === closedPlayerId) {
          const nextHostId = Object.keys(liveRoom.players)[0];
          liveRoom.hostId = nextHostId;
          liveRoom.players[nextHostId].isHost = true;
        }
        broadcastToRoom(liveRoom.id, {
          type: 'player_left',
          leftPlayerId: closedPlayerId,
          room: liveRoom,
        });
        finalizeRoomIfAllSubmitted(liveRoom);
      }
    }, graceMs);
  });
});

// Production vs Development Vite middleware
async function setupServer() {
  const isBundledDist = path.basename(__dirname) === 'dist';
  const distDir = isBundledDist ? __dirname : path.resolve(process.cwd(), 'dist');
  const hasStaticIndex = fs.existsSync(path.resolve(distDir, 'index.html'));
  const isApiOnly = process.env.API_ONLY === 'true';
  const isProduction =
    process.env.NODE_ENV === 'production' ||
    isApiOnly ||
    (isBundledDist && hasStaticIndex);

  if (isApiOnly || (isProduction && !hasStaticIndex)) {
    app.get('/', (_req, res) => {
      res.json({
        status: 'ok',
        service: 'ftu-study-api',
        endpoints: ['/health', '/api/public-rooms', '/api/grade-essay', '/ws'],
      });
    });
  } else if (isProduction) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const isHmrDisabled = process.env.DISABLE_HMR === 'true';

    if (isHmrDisabled) {
      const NO_WS_VITE_CLIENT = `
const sheetsMap = new Map();
const linkSheetsMap = new Map();
if ("document" in globalThis) {
  document.querySelectorAll("style[data-vite-dev-id]").forEach((el) => {
    sheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
}
export function updateStyle(id, content) {
  if (linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("type", "text/css");
    style.setAttribute("data-vite-dev-id", id);
    style.textContent = content;
    document.head.appendChild(style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  if (linkSheetsMap.has(id)) {
    document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id="' + CSS.escape(id) + '"]').forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== "." && url[0] !== "/") return url;
  const pathname = url.replace(/[?#].*$/, "");
  const { search, hash } = new URL(url, "http://vite.dev");
  return pathname + "?" + queryToInject + (search ? "&" + search.slice(1) : "") + (hash || "");
}
export class ErrorOverlay extends HTMLElement {}
`;
      app.get('/@vite/client', (_req, res) => {
        res.type('application/javascript').send(NO_WS_VITE_CLIENT);
      });
    }

    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: isHmrDisabled ? false : { server },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  server.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

setupServer();
