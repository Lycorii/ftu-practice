import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Plus,
  Play,
  RotateCcw,
  Lock,
  Globe,
  Clock,
  Crown,
  LogOut,
  SlidersHorizontal,
  Copy,
  CheckCheck,
  X,
  RefreshCw,
  Minus,
  Loader2,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { GameRoom, Player, RoomConfig, PlayerAnswer, QuestionType, ChapterId, SubjectId } from '../../types';
import { CHAPTERS, QUESTIONS } from '../../data/ipLawData';
import { IMK_CHAPTERS, IMK_QUESTIONS } from '../../data/imkData';
import { TMA301_CHAPTERS, TMA301_QUESTIONS } from '../../data/tma301Data';
import { GDTMQT_CHAPTERS, GDTMQT_QUESTIONS } from '../../data/gdtmqtData';
import { UserStudyData, AVATAR_OPTIONS } from '../../utils/storage';
import { isContentDuplicatedInTitle, stripQuestionNumberPrefix } from '../../utils/questionUtils';
import { getApiUrl, getWebSocketUrl, isStaticPagesWithoutBackend } from '../../utils/backendConfig';
import confetti from 'canvas-confetti';

const MIN_ROOM_PLAYERS = 2;
const MAX_ROOM_PLAYERS = 10;

const isAnswerProvided = (answer?: PlayerAnswer): boolean => {
  if (!answer) return false;
  if (answer.selectedOption !== undefined) return true;
  if (answer.selectedBool !== undefined) return true;
  if (answer.essayText && answer.essayText.trim().length > 0) return true;
  if (
    answer.clozeAnswers &&
    Object.values(answer.clozeAnswers).some((val) => typeof val === 'string' && val.trim().length > 0)
  ) {
    return true;
  }
  return false;
};

export function extractRoomCode(raw: string): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  try {
    if (
      trimmed.startsWith('http://') ||
      trimmed.startsWith('https://') ||
      trimmed.includes('?room=') ||
      trimmed.includes('&room=') ||
      trimmed.includes('#')
    ) {
      const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://dummy.local/${trimmed}`);
      const param = parsed.searchParams.get('room') || parsed.searchParams.get('r') || parsed.searchParams.get('join');
      if (param) return param.trim().toUpperCase();

      if (parsed.hash) {
        const cleanHash = parsed.hash.replace(/^#\/?/, '');
        const hashParams = new URLSearchParams(cleanHash.includes('?') ? cleanHash.split('?')[1] : cleanHash);
        const fromHash = hashParams.get('room') || hashParams.get('r');
        if (fromHash) return fromHash.trim().toUpperCase();
        const match = cleanHash.match(/(?:room\/|^room=)([a-zA-Z0-9_-]+)/i);
        if (match) return match[1].trim().toUpperCase();
      }

      const matchPath = parsed.pathname.match(/\/room\/([a-zA-Z0-9_-]+)/i);
      if (matchPath) return matchPath[1].trim().toUpperCase();
    }
  } catch {
    // fallback to regex
  }

  const queryMatch = trimmed.match(/[?&#]room=([a-zA-Z0-9_-]+)/i);
  if (queryMatch) return queryMatch[1].trim().toUpperCase();

  const pathMatch = trimmed.match(/(?:^|\/)room\/([a-zA-Z0-9_-]+)/i);
  if (pathMatch) return pathMatch[1].trim().toUpperCase();

  return trimmed.replace(/^https?:\/\/[^/]+\/?/, '').replace(/^room[=:/]/i, '').trim().toUpperCase();
}

interface MultiplayerProps {
  studyData: UserStudyData;
  onUpdateStudyData: (newData: UserStudyData) => void;
  initialRoomCode?: string | null;
  onClearRoomCode?: () => void;
  activeSubject?: SubjectId;
}

export const MultiplayerLobby: React.FC<MultiplayerProps> = ({
  studyData,
  initialRoomCode,
  onClearRoomCode,
  activeSubject = 'shtt',
}) => {
  const currentChapters =
    activeSubject === 'gdtmqt'
      ? GDTMQT_CHAPTERS
      : activeSubject === 'tma301'
      ? TMA301_CHAPTERS
      : activeSubject === 'imk'
      ? IMK_CHAPTERS
      : CHAPTERS;
  const currentQuestions =
    activeSubject === 'gdtmqt'
      ? GDTMQT_QUESTIONS
      : activeSubject === 'tma301'
      ? TMA301_QUESTIONS
      : activeSubject === 'imk'
      ? IMK_QUESTIONS
      : QUESTIONS;

  const [activeView, setActiveView] = useState<'lobby' | 'room_waiting' | 'in_exam' | 'grading' | 'review'>('lobby');
  const [currentRoom, setCurrentRoom] = useState<GameRoom | null>(null);
  const [publicRooms, setPublicRooms] = useState<any[]>([]);
  const [copiedCode, setCopiedCode] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showRematchConfigModal, setShowRematchConfigModal] = useState(false);

  const [hostDisplayName, setHostDisplayName] = useState(studyData.userProfile.name);
  const [selectedAvatar, setSelectedAvatar] = useState(studyData.userProfile.avatar || '🐧');
  const [roomMaxPlayers, setRoomMaxPlayers] = useState(2);
  const [roomTimeLimitMinutes, setRoomTimeLimitMinutes] = useState(15);
  const [roomMode, setRoomMode] = useState<'private' | 'public'>('private');

  const getInitialTargetRoom = () => {
    if (initialRoomCode) return extractRoomCode(initialRoomCode);
    try {
      const params = new URLSearchParams(window.location.search);
      const code = params.get('room') || params.get('r') || params.get('join');
      if (code) return extractRoomCode(code);
    } catch {}
    return '';
  };

  const detectedInitialCode = getInitialTargetRoom();
  const [targetRoomCode, setTargetRoomCode] = useState<string | null>(detectedInitialCode || null);
  const [isAutoJoining, setIsAutoJoining] = useState<boolean>(Boolean(detectedInitialCode));
  const autoJoinAttemptedRef = useRef<boolean>(false);
  const targetRoomCodeRef = useRef<string | null>(detectedInitialCode || null);
  const [joinLinkInput, setJoinLinkInput] = useState(detectedInitialCode || '');
  const [recentRoomCode, setRecentRoomCode] = useState<string | null>(null);

  useEffect(() => {
    targetRoomCodeRef.current = targetRoomCode;
  }, [targetRoomCode]);

  useEffect(() => {
    if (initialRoomCode) {
      const clean = extractRoomCode(initialRoomCode);
      if (clean) {
        setTargetRoomCode(clean);
        targetRoomCodeRef.current = clean;
        setJoinLinkInput(clean);
        if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN && !currentRoom) {
          setIsAutoJoining(true);
          handleJoinRoom(clean);
        }
      }
    }
  }, [initialRoomCode]);

  const [roomPerTypeCounts, setRoomPerTypeCounts] = useState<Record<QuestionType, number>>({
    multiple_choice: 10,
    essay: 2,
    true_false: 3,
    cloze: 3,
  });
  const [roomSelectedTypes, setRoomSelectedTypes] = useState<QuestionType[]>([
    'multiple_choice',
    'essay',
    'true_false',
    'cloze',
  ]);
  const [roomSelectedChapters, setRoomSelectedChapters] = useState<ChapterId[]>(() =>
    currentChapters.map((c) => c.id)
  );
  const [roomQuestionSource, setRoomQuestionSource] = useState<
    'all' | 'google_docs' | 'bank_b' | 'core' | 'unattempted' | 'wrong' | 'bookmarked'
  >('all');

  useEffect(() => {
    const chaps =
      activeSubject === 'gdtmqt'
        ? GDTMQT_CHAPTERS
        : activeSubject === 'tma301'
        ? TMA301_CHAPTERS
        : activeSubject === 'imk'
        ? IMK_CHAPTERS
        : CHAPTERS;
    setRoomSelectedChapters(chaps.map((c) => c.id));
    setRoomQuestionSource('all');
  }, [activeSubject]);

  const totalRoomQuestions = roomSelectedTypes.reduce(
    (acc, t) => acc + (roomPerTypeCounts[t] || 0),
    0
  );

  const toggleRoomType = (t: QuestionType) => {
    if (roomSelectedTypes.includes(t)) {
      if (roomSelectedTypes.length > 1) {
        setRoomSelectedTypes(roomSelectedTypes.filter((item) => item !== t));
      }
    } else {
      setRoomSelectedTypes([...roomSelectedTypes, t]);
    }
  };

  const toggleRoomChapter = (c: ChapterId) => {
    if (roomSelectedChapters.includes(c)) {
      if (roomSelectedChapters.length > 1) {
        setRoomSelectedChapters(roomSelectedChapters.filter((item) => item !== c));
      }
    } else {
      setRoomSelectedChapters([...roomSelectedChapters, c]);
    }
  };

  const [currentQIdx, setCurrentQIdx] = useState(0);
  const [localAnswers, setLocalAnswers] = useState<Record<string, PlayerAnswer>>({});
  const [roomTimeLeftSeconds, setRoomTimeLeftSeconds] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const missingBackendOnPages = isStaticPagesWithoutBackend();

  const socketRef = useRef<WebSocket | null>(null);
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const handleSubmitExamRef = useRef<() => void>(() => {});
  const currentRoomRef = useRef<GameRoom | null>(null);
  const localAnswersRef = useRef<Record<string, PlayerAnswer>>({});
  const isSubmittingRef = useRef<boolean>(false);
  const progressFlushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const submitFallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isUnmountedRef = useRef<boolean>(false);

  useEffect(() => {
    currentRoomRef.current = currentRoom;
  }, [currentRoom]);

  useEffect(() => {
    localAnswersRef.current = localAnswers;
  }, [localAnswers]);

  useEffect(() => {
    isSubmittingRef.current = isSubmitting;
  }, [isSubmitting]);

  const myPlayerId = useRef<string>(
    'user_' + Math.random().toString(36).substring(2, 8)
  ).current;

  const applyRoomStatusToView = (room: GameRoom, triggerConfetti = false) => {
    if (room.status === 'waiting') {
      setActiveView('room_waiting');
    } else if (room.status === 'in_exam') {
      if (room.endsAt) {
        const left = Math.max(0, Math.floor((room.endsAt - Date.now()) / 1000));
        setRoomTimeLeftSeconds(left);
      }
      setActiveView('in_exam');
    } else if (room.status === 'grading') {
      setActiveView('grading');
    } else if (room.status === 'review') {
      setActiveView('review');
      if (triggerConfetti) {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
        });
      }
    }
  };

  const fetchPublicRooms = async () => {
    if (missingBackendOnPages) return;
    try {
      const res = await fetch(getApiUrl('/api/public-rooms'));
      const data = await res.json();
      if (data.rooms) {
        setPublicRooms(data.rooms);
      }
    } catch (e) {
      console.error('Error fetching public rooms:', e);
    }
  };

  useEffect(() => {
    if (missingBackendOnPages) return;
    fetchPublicRooms();
    const interval = setInterval(fetchPublicRooms, 5000);
    return () => clearInterval(interval);
  }, [missingBackendOnPages]);

  useEffect(() => {
    if (missingBackendOnPages) {
      setIsAutoJoining(false);
      setErrorMessage(
        'Chế độ Học cùng nhóm cần cấu hình địa chỉ máy chủ backend (VITE_API_BASE_URL) trong GitHub Repository Variables.'
      );
      return;
    }

    isUnmountedRef.current = false;
    let reconnectAttempt = 0;

    const clearHeartbeat = () => {
      if (pingIntervalRef.current) {
        clearInterval(pingIntervalRef.current);
        pingIntervalRef.current = null;
      }
    };

    const connectSocket = () => {
      if (isUnmountedRef.current) return;

      const wsUrl = getWebSocketUrl('/ws');
      const ws = new WebSocket(wsUrl);
      socketRef.current = ws;

      ws.onopen = () => {
        reconnectAttempt = 0;
        clearHeartbeat();
        pingIntervalRef.current = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'ping' }));
          }
        }, 20000);

        const activeRoom = currentRoomRef.current;
        if (activeRoom) {
          ws.send(
            JSON.stringify({
              type: 'rejoin_room',
              payload: {
                roomCode: activeRoom.code,
                playerId: myPlayerId,
                answers: localAnswersRef.current,
              },
            })
          );
          return;
        }

        const targetCode = targetRoomCodeRef.current;
        if (targetCode && !autoJoinAttemptedRef.current) {
          autoJoinAttemptedRef.current = true;
          setIsAutoJoining(true);
          const player: Player = {
            id: myPlayerId,
            name: hostDisplayName.trim() || studyData.userProfile.name,
            avatar: selectedAvatar,
            isHost: false,
            isReady: false,
            progress: 0,
            totalQuestions: 5,
            submitted: false,
            totalScore: 0,
            answers: {},
          };
          ws.send(
            JSON.stringify({
              type: 'join_room',
              payload: {
                player,
                roomCode: targetCode,
              },
            })
          );
        }
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'pong') return;

          if (msg.type === 'room_created') {
            setCurrentRoom(msg.room);
            setRecentRoomCode(msg.room.code);
            setActiveView('room_waiting');
            setIsAutoJoining(false);
            setErrorMessage('');
            try {
              const url = new URL(window.location.href);
              url.searchParams.set('tab', 'multiplayer');
              url.searchParams.set('room', msg.room.code);
              window.history.replaceState(null, '', url.pathname + url.search);
            } catch (e) {
              console.error(e);
            }
          } else if (msg.type === 'player_joined') {
            setCurrentRoom(msg.room);
            setRecentRoomCode(msg.room.code);
            setActiveView('room_waiting');
            setIsAutoJoining(false);
            setErrorMessage('');
            try {
              const url = new URL(window.location.href);
              url.searchParams.set('tab', 'multiplayer');
              url.searchParams.set('room', msg.room.code);
              window.history.replaceState(null, '', url.pathname + url.search);
            } catch (e) {
              console.error(e);
            }
          } else if (msg.type === 'room_rejoined') {
            setCurrentRoom(msg.room);
            setErrorMessage('');
            if (msg.room?.players?.[myPlayerId]?.submitted) {
              setIsSubmitting(false);
              isSubmittingRef.current = false;
              if (submitFallbackTimerRef.current) {
                clearTimeout(submitFallbackTimerRef.current);
                submitFallbackTimerRef.current = null;
              }
            }
            applyRoomStatusToView(msg.room, false);
          } else if (msg.type === 'rejoin_failed') {
            setIsSubmitting(false);
            isSubmittingRef.current = false;
            setCurrentRoom(null);
            setActiveView('lobby');
            setErrorMessage(msg.message || 'Phiên phòng thi đã kết thúc.');
          } else if (msg.type === 'room_updated') {
            setCurrentRoom(msg.room);
          } else if (msg.type === 'exam_started') {
            setCurrentRoom(msg.room);
            setCurrentQIdx(0);
            localAnswersRef.current = {};
            setLocalAnswers({});
            setIsSubmitting(false);
            isSubmittingRef.current = false;
            if (submitFallbackTimerRef.current) {
              clearTimeout(submitFallbackTimerRef.current);
              submitFallbackTimerRef.current = null;
            }
            if (msg.room.endsAt) {
              const left = Math.max(0, Math.floor((msg.room.endsAt - Date.now()) / 1000));
              setRoomTimeLeftSeconds(left);
            } else {
              setRoomTimeLeftSeconds(0);
            }
            setActiveView('in_exam');
          } else if (msg.type === 'peer_progress_updated') {
            setCurrentRoom((prev) => {
              if (!prev) return prev;
              const existing = prev.players[msg.playerId];
              if (!existing) return prev;
              return {
                ...prev,
                players: {
                  ...prev.players,
                  [msg.playerId]: {
                    ...existing,
                    progress: msg.progress,
                    ...(typeof msg.total === 'number' ? { totalQuestions: msg.total } : {}),
                  },
                },
              };
            });
          } else if (msg.type === 'player_submitted') {
            setCurrentRoom(msg.room);
            if (msg.playerId === myPlayerId || msg.room?.players?.[myPlayerId]?.submitted) {
              setIsSubmitting(false);
              isSubmittingRef.current = false;
              if (submitFallbackTimerRef.current) {
                clearTimeout(submitFallbackTimerRef.current);
                submitFallbackTimerRef.current = null;
              }
            }
          } else if (msg.type === 'grading_started') {
            setCurrentRoom(msg.room);
            setIsSubmitting(false);
            isSubmittingRef.current = false;
            if (submitFallbackTimerRef.current) {
              clearTimeout(submitFallbackTimerRef.current);
              submitFallbackTimerRef.current = null;
            }
            setActiveView('grading');
          } else if (msg.type === 'exam_finished') {
            setCurrentRoom(msg.room);
            setIsSubmitting(false);
            isSubmittingRef.current = false;
            if (submitFallbackTimerRef.current) {
              clearTimeout(submitFallbackTimerRef.current);
              submitFallbackTimerRef.current = null;
            }
            setActiveView('review');
            confetti({
              particleCount: 100,
              spread: 70,
              origin: { y: 0.6 },
            });
          } else if (msg.type === 'room_restart_initiated') {
            setCurrentRoom(msg.room);
            setActiveView('room_waiting');
            setCurrentQIdx(0);
            localAnswersRef.current = {};
            setLocalAnswers({});
            setIsSubmitting(false);
            isSubmittingRef.current = false;
            if (submitFallbackTimerRef.current) {
              clearTimeout(submitFallbackTimerRef.current);
              submitFallbackTimerRef.current = null;
            }
          } else if (msg.type === 'player_left') {
            setCurrentRoom(msg.room);
          } else if (msg.type === 'error') {
            setIsAutoJoining(false);
            setIsSubmitting(false);
            isSubmittingRef.current = false;
            if (submitFallbackTimerRef.current) {
              clearTimeout(submitFallbackTimerRef.current);
              submitFallbackTimerRef.current = null;
            }
            if (targetRoomCodeRef.current) {
              setErrorMessage(`Không tìm thấy phòng với mã #${targetRoomCodeRef.current} hoặc phòng đã kết thúc.`);
              targetRoomCodeRef.current = null;
              setTargetRoomCode(null);
              if (onClearRoomCode) onClearRoomCode();
              try {
                const url = new URL(window.location.href);
                url.searchParams.delete('room');
                window.history.replaceState(null, '', url.pathname + url.search);
              } catch {}
            } else {
              setErrorMessage(msg.message || 'Đã có lỗi xảy ra');
            }
          }
        } catch (err) {
          console.error('Error in WS message:', err);
        }
      };

      ws.onclose = () => {
        clearHeartbeat();
        if (isUnmountedRef.current) return;
        const delayMs = Math.min(1500 * Math.pow(1.5, reconnectAttempt), 5000);
        reconnectAttempt += 1;
        reconnectTimerRef.current = setTimeout(connectSocket, delayMs);
      };
    };

    connectSocket();

    return () => {
      isUnmountedRef.current = true;
      clearHeartbeat();
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      if (progressFlushTimerRef.current) {
        clearTimeout(progressFlushTimerRef.current);
        progressFlushTimerRef.current = null;
      }
      if (submitFallbackTimerRef.current) {
        clearTimeout(submitFallbackTimerRef.current);
        submitFallbackTimerRef.current = null;
      }
      if (socketRef.current) {
        socketRef.current.onclose = null;
        socketRef.current.close();
      }
    };
  }, [missingBackendOnPages]);

  useEffect(() => {
    if (activeView === 'in_exam') {
      if (currentRoom?.endsAt) {
        const endsAt = currentRoom.endsAt;
        timerIntervalRef.current = setInterval(() => {
          const left = Math.max(0, Math.floor((endsAt - Date.now()) / 1000));
          setRoomTimeLeftSeconds(left);
          if (left <= 0) {
            clearInterval(timerIntervalRef.current!);
            handleSubmitExamRef.current();
          }
        }, 1000);
      } else {
        timerIntervalRef.current = setInterval(() => {
          setRoomTimeLeftSeconds((prev) => prev + 1);
        }, 1000);
      }
    }

    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [activeView, currentRoom?.endsAt]);

  const handleCreateRoom = () => {
    if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN) {
      setErrorMessage('Đang kết nối lại với máy chủ...');
      return;
    }

    const count = totalRoomQuestions > 0 ? totalRoomQuestions : 10;
    const hostPlayer: Player = {
      id: myPlayerId,
      name:
        hostDisplayName.trim() ||
        (activeSubject === 'gdtmqt'
          ? 'Thí sinh GDTMQT'
          : activeSubject === 'tma301'
          ? 'Thí sinh TMA301'
          : activeSubject === 'imk'
          ? 'Thí sinh IMK'
          : 'Thí sinh SHTT'),
      avatar: selectedAvatar,
      isHost: true,
      isReady: true,
      progress: 0,
      totalQuestions: count,
      submitted: false,
      totalScore: 0,
      answers: {},
    };

    const config: RoomConfig = {
      roomName: `Phòng của ${hostPlayer.name}`,
      isPrivate: roomMode === 'private',
      maxPlayers: roomMaxPlayers,
      timeLimitMinutes: roomTimeLimitMinutes,
      questionCount: count,
      questionTypes: roomSelectedTypes,
      chapters: roomSelectedChapters,
      perTypeCounts: roomPerTypeCounts,
      questionSource: roomQuestionSource,
      subject: activeSubject,
    };

    socketRef.current.send(
      JSON.stringify({
        type: 'create_room',
        payload: { hostPlayer, config },
      })
    );
  };

  const handleJoinRoom = (rawCode: string) => {
    const cleanCode = extractRoomCode(rawCode);
    if (!cleanCode) {
      setErrorMessage('Vui lòng nhập mã phòng hoặc dán đường link phòng hợp lệ.');
      return;
    }

    if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN) {
      setErrorMessage('Chưa kết nối được tới máy chủ.');
      return;
    }

    setErrorMessage('');
    const player: Player = {
      id: myPlayerId,
      name: hostDisplayName.trim() || studyData.userProfile.name,
      avatar: selectedAvatar,
      isHost: false,
      isReady: false,
      progress: 0,
      totalQuestions: 5,
      submitted: false,
      totalScore: 0,
      answers: {},
    };

    socketRef.current.send(
      JSON.stringify({
        type: 'join_room',
        payload: {
          player,
          roomCode: cleanCode,
        },
      })
    );
  };

  const handleToggleReady = () => {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({ type: 'toggle_ready' }));
    }
  };

  const handleStartExam = () => {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({ type: 'start_exam' }));
    }
  };

  const handleUpdateMaxPlayers = (nextMax: number) => {
    if (!currentRoom) return;
    const minAllowed = Math.max(MIN_ROOM_PLAYERS, Object.keys(currentRoom.players).length);
    const clamped = Math.max(minAllowed, Math.min(MAX_ROOM_PLAYERS, nextMax));
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(
        JSON.stringify({
          type: 'update_max_players',
          payload: { maxPlayers: clamped },
        })
      );
    }
  };

  const handleLeaveRoom = () => {
    if (progressFlushTimerRef.current) {
      clearTimeout(progressFlushTimerRef.current);
      progressFlushTimerRef.current = null;
    }
    if (submitFallbackTimerRef.current) {
      clearTimeout(submitFallbackTimerRef.current);
      submitFallbackTimerRef.current = null;
    }
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({ type: 'leave_room' }));
    }
    setIsSubmitting(false);
    isSubmittingRef.current = false;
    localAnswersRef.current = {};
    setLocalAnswers({});
    currentRoomRef.current = null;
    setCurrentRoom(null);
    setActiveView('lobby');
    setTargetRoomCode(null);
    targetRoomCodeRef.current = null;
    if (onClearRoomCode) onClearRoomCode();
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', 'multiplayer');
      url.searchParams.delete('room');
      url.searchParams.delete('r');
      url.searchParams.delete('join');
      window.history.replaceState(null, '', url.pathname + url.search);
    } catch (e) {
      console.error(e);
    }
  };

  const handleCopyRoomLink = async () => {
    if (!currentRoom) return;
    const shareUrl = `${window.location.origin}${window.location.pathname}?tab=multiplayer&room=${currentRoom.code}`;

    let copied = false;
    if (navigator?.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        copied = true;
      } catch (err) {
        console.warn('Clipboard writeText failed, using fallback', err);
      }
    }

    if (!copied) {
      try {
        const textArea = document.createElement('textarea');
        textArea.value = shareUrl;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand('copy');
        textArea.remove();
        copied = true;
      } catch (err) {
        console.error('Fallback copy error:', err);
      }
    }

    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2500);
  };

  const handleAnswerQuestion = (qId: string, answerData: Partial<PlayerAnswer>) => {
    const liveRoom = currentRoomRef.current;
    if (!liveRoom || liveRoom.players?.[myPlayerId]?.submitted || isSubmittingRef.current) {
      return;
    }
    const questionObj = liveRoom.questions.find((q) => q.id === qId) || liveRoom.questions[currentQIdx];
    const updated: Record<string, PlayerAnswer> = {
      ...localAnswersRef.current,
      [qId]: {
        ...(localAnswersRef.current[qId] || { questionId: qId, type: questionObj.type }),
        ...answerData,
      },
    };
    localAnswersRef.current = updated;
    setLocalAnswers(updated);

    const answeredCount = liveRoom.questions.reduce(
      (count, q) => (isAnswerProvided(updated[q.id]) ? count + 1 : count),
      0
    );

    setCurrentRoom((prev) => {
      if (!prev || !prev.players[myPlayerId]) return prev;
      return {
        ...prev,
        players: {
          ...prev.players,
          [myPlayerId]: {
            ...prev.players[myPlayerId],
            progress: answeredCount,
          },
        },
      };
    });

    if (progressFlushTimerRef.current) {
      clearTimeout(progressFlushTimerRef.current);
    }

    progressFlushTimerRef.current = setTimeout(() => {
      progressFlushTimerRef.current = null;
      const roomNow = currentRoomRef.current;
      if (!roomNow || roomNow.players?.[myPlayerId]?.submitted) return;
      if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
        socketRef.current.send(
          JSON.stringify({
            type: 'update_progress',
            payload: {
              roomCode: roomNow.code,
              playerId: myPlayerId,
              currentAnswer: localAnswersRef.current[qId],
            },
          })
        );
      }
    }, 120);
  };

  const submitExamViaHttp = async (
    roomCode: string,
    answersSnapshot: Record<string, PlayerAnswer>
  ) => {
    try {
      const res = await fetch(getApiUrl(`/api/rooms/${encodeURIComponent(roomCode)}/submit`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerId: myPlayerId,
          answers: answersSnapshot,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.room) {
        setCurrentRoom(data.room);
        applyRoomStatusToView(data.room, data.room.status === 'review');
        setIsSubmitting(false);
        isSubmittingRef.current = false;
        setErrorMessage('');
        return;
      }
      setErrorMessage(data?.error || 'Không thể nộp bài lúc này. Vui lòng thử lại.');
    } catch (err) {
      console.error('HTTP submit fallback failed:', err);
      setErrorMessage('Mất kết nối khi nộp bài. Vui lòng thử bấm Nộp bài lại.');
    } finally {
      setIsSubmitting(false);
      isSubmittingRef.current = false;
    }
  };

  const handleSubmitExam = () => {
    const liveRoom = currentRoomRef.current;
    if (!liveRoom) return;
    if (liveRoom.players?.[myPlayerId]?.submitted || isSubmittingRef.current) return;

    if (progressFlushTimerRef.current) {
      clearTimeout(progressFlushTimerRef.current);
      progressFlushTimerRef.current = null;
    }

    const answersSnapshot = { ...localAnswersRef.current };
    setIsSubmitting(true);
    isSubmittingRef.current = true;
    setErrorMessage('');

    if (submitFallbackTimerRef.current) {
      clearTimeout(submitFallbackTimerRef.current);
      submitFallbackTimerRef.current = null;
    }

    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(
        JSON.stringify({
          type: 'submit_exam',
          payload: {
            roomCode: liveRoom.code,
            playerId: myPlayerId,
            answers: answersSnapshot,
          },
        })
      );

      submitFallbackTimerRef.current = setTimeout(() => {
        submitFallbackTimerRef.current = null;
        const latestRoom = currentRoomRef.current;
        if (!latestRoom || latestRoom.players?.[myPlayerId]?.submitted) {
          setIsSubmitting(false);
          isSubmittingRef.current = false;
          return;
        }
        void submitExamViaHttp(latestRoom.code, answersSnapshot);
      }, 2500);
    } else {
      void submitExamViaHttp(liveRoom.code, answersSnapshot);
    }
  };

  handleSubmitExamRef.current = handleSubmitExam;

  const handleInitiateRematch = (newCount?: number, newTime?: number) => {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(
        JSON.stringify({
          type: 'restart_room',
          payload: {
            newConfig: {
              ...(newCount ? { questionCount: newCount } : {}),
              ...(newTime !== undefined ? { timeLimitMinutes: newTime } : {}),
            },
          },
        })
      );
    }
    setShowRematchConfigModal(false);
  };

  const currentQ = currentRoom?.questions?.[currentQIdx];
  const isHost = currentRoom?.hostId === myPlayerId;
  const myPlayer = currentRoom?.players?.[myPlayerId];
  const allReady = currentRoom && Object.values(currentRoom.players).every((p) => p.isReady || p.isHost);
  const playersList = currentRoom ? Object.values(currentRoom.players) : [];
  const sortedLeaderboard = [...playersList].sort((a, b) => b.totalScore - a.totalScore);

  const formatTimer = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const sourceOptions =
    activeSubject === 'gdtmqt'
      ? [
          { id: 'all', label: `Toàn bộ ngân hàng (${currentQuestions.length} câu)` },
          { id: 'bank_b', label: `Trắc nghiệm (${currentQuestions.filter((q) => q.type === 'multiple_choice').length} câu)` },
          { id: 'google_docs', label: `Tự luận và tình huống (${currentQuestions.filter((q) => q.type === 'essay').length} câu)` },
          { id: 'core', label: `Đúng/Sai và Điền từ (${currentQuestions.filter((q) => q.type === 'true_false' || q.type === 'cloze').length} câu)` },
          { id: 'unattempted', label: 'Chỉ câu chưa làm' },
          { id: 'wrong', label: 'Câu từng làm sai' },
          { id: 'bookmarked', label: 'Câu đã lưu' },
        ]
      : activeSubject === 'tma301'
      ? [
          { id: 'all', label: `Toàn bộ ngân hàng (${currentQuestions.length} câu)` },
          { id: 'bank_b', label: `Trắc nghiệm (${currentQuestions.filter((q) => q.type === 'multiple_choice').length} câu)` },
          { id: 'google_docs', label: `Tự luận và tình huống (${currentQuestions.filter((q) => q.type === 'essay').length} câu)` },
          { id: 'core', label: `Câu vận dụng nâng cao (${currentQuestions.filter((q) => q.difficulty === 'hard').length} câu)` },
          { id: 'unattempted', label: 'Chỉ câu chưa làm' },
          { id: 'wrong', label: 'Câu từng làm sai' },
          { id: 'bookmarked', label: 'Câu đã lưu' },
        ]
      : activeSubject === 'imk'
      ? [
          { id: 'all', label: `Toàn bộ ngân hàng (${currentQuestions.length} câu)` },
          { id: 'bank_b', label: `Trắc nghiệm (${currentQuestions.filter((q) => q.type === 'multiple_choice').length} câu)` },
          { id: 'google_docs', label: `Tự luận tình huống (${currentQuestions.filter((q) => q.type === 'essay').length} câu)` },
          { id: 'core', label: `Đúng/Sai và Điền từ (${currentQuestions.filter((q) => q.type === 'true_false' || q.type === 'cloze').length} câu)` },
          { id: 'unattempted', label: 'Chỉ câu chưa làm' },
          { id: 'wrong', label: 'Câu từng làm sai' },
          { id: 'bookmarked', label: 'Câu đã lưu' },
        ]
      : [
          { id: 'all', label: `Tất cả ngân hàng (${QUESTIONS.length} câu)` },
          { id: 'bank_b', label: 'Trắc nghiệm B (107 câu)' },
          { id: 'google_docs', label: 'Đề thi Google Docs (113 câu)' },
          { id: 'core', label: '57 câu trọng tâm' },
          { id: 'unattempted', label: 'Chỉ câu chưa làm' },
          { id: 'wrong', label: 'Câu từng làm sai' },
          { id: 'bookmarked', label: 'Câu đã lưu' },
        ];

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Error notification */}
        {errorMessage && (
          <div
            role="alert"
            className="px-4 py-3.5 rounded-xl bg-[var(--semantic-danger-bg)] border border-[var(--semantic-danger-border)] text-[var(--semantic-danger)] type-sm flex items-center justify-between gap-4"
          >
            <span className="font-medium">{errorMessage}</span>
            <button
              type="button"
              onClick={() => setErrorMessage('')}
              className="text-[var(--semantic-danger)] hover:opacity-75 transition-opacity"
              aria-label="Đóng thông báo"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Auto joining indicator */}
        {isAutoJoining && targetRoomCode && (
          <div className="px-4 py-3.5 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--ink-primary)] type-sm flex items-center gap-3">
            <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-primary)] shrink-0" />
            <span>
              Đang kết nối vào phòng <strong className="tabular-nums">#{targetRoomCode}</strong>...
            </span>
          </div>
        )}

        {/* ================= 1. LOBBY VIEW ================= */}
        {activeView === 'lobby' && (
          <div className="space-y-6">
            {/* Direct Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-6 border-b border-[var(--border-hairline)]">
              <div className="space-y-1.5 max-w-[65ch]">
                <h1 className="type-page-title text-[var(--ink-primary)]">Học cùng nhóm</h1>
                <p className="type-body text-[var(--ink-muted)]">
                  Tạo phòng thi đồng bộ, chia sẻ liên kết cho bạn học và đối chiếu đáp án sau khi nộp bài.
                </p>
              </div>
              <span className="type-sm text-[var(--ink-muted)] tabular-nums shrink-0">
                Tối đa 10 người mỗi phòng
              </span>
            </div>

            {/* Single-Elevation Two-Column Workspace */}
            <div className="bg-[var(--surface-primary)] border border-[var(--border-hairline)] rounded-2xl overflow-hidden">
              <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-hairline)]">
                {/* Left Column: Create Room */}
                <div className="lg:col-span-7 p-6 sm:p-8 space-y-6">
                  <div className="space-y-1">
                    <h2 className="type-heading text-[var(--ink-primary)]">Tạo phòng mới</h2>
                    <p className="type-sm text-[var(--ink-muted)]">
                      Tùy chỉnh bộ câu hỏi và quy mô nhóm. Chủ phòng bắt đầu tính giờ khi mọi thành viên đã sẵn sàng.
                    </p>
                  </div>

                  {/* Display name + Max players */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-2 space-y-1.5">
                      <label htmlFor="host-name" className="block type-sm font-semibold text-[var(--ink-primary)]">
                        Tên hiển thị
                      </label>
                      <input
                        id="host-name"
                        type="text"
                        value={hostDisplayName}
                        onChange={(e) => setHostDisplayName(e.target.value)}
                        placeholder="Nhập tên của bạn"
                        className="w-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] rounded-xl px-3.5 py-2.5 type-body text-[var(--ink-primary)] focus:bg-[var(--surface-primary)] focus:border-[var(--accent-primary)] transition-colors duration-150 ease-out"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <span className="block type-sm font-semibold text-[var(--ink-primary)]">
                        Số thành viên
                      </span>
                      <div className="flex items-center justify-between border border-[var(--border-hairline)] bg-[var(--surface-subtle)] rounded-xl p-1.5">
                        <button
                          type="button"
                          onClick={() => setRoomMaxPlayers((prev) => Math.max(MIN_ROOM_PLAYERS, prev - 1))}
                          aria-label="Giảm số người"
                          className="w-8 h-8 rounded-lg bg-[var(--surface-primary)] border border-[var(--border-hairline)] flex items-center justify-center text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] transition-colors duration-150 ease-out"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="type-body font-semibold text-[var(--ink-primary)] tabular-nums">
                          {roomMaxPlayers}
                        </span>
                        <button
                          type="button"
                          onClick={() => setRoomMaxPlayers((prev) => Math.min(MAX_ROOM_PLAYERS, prev + 1))}
                          aria-label="Tăng số người"
                          className="w-8 h-8 rounded-lg bg-[var(--surface-primary)] border border-[var(--border-hairline)] flex items-center justify-center text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] transition-colors duration-150 ease-out"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Avatar Selector */}
                  <div className="space-y-2">
                    <span className="block type-sm font-semibold text-[var(--ink-primary)]">
                      Biểu tượng đại diện
                    </span>
                    <div className="grid grid-cols-6 gap-2">
                      {AVATAR_OPTIONS.map((emoji) => {
                        const isSelected = selectedAvatar === emoji;
                        return (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => setSelectedAvatar(emoji)}
                            aria-pressed={isSelected}
                            className={`text-2xl h-11 rounded-xl flex items-center justify-center border transition-[background-color,border-color,transform] duration-150 ease-out ${
                              isSelected
                                ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] scale-105'
                                : 'bg-[var(--surface-subtle)] border-transparent hover:border-[var(--border-strong)]'
                            }`}
                          >
                            {emoji}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Time Limit Segmented Control */}
                  <div className="space-y-2">
                    <span className="block type-sm font-semibold text-[var(--ink-primary)]">
                      Thời gian làm bài
                    </span>
                    <div
                      role="radiogroup"
                      aria-label="Thời gian làm bài"
                      className="grid grid-cols-2 sm:grid-cols-4 p-1 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] gap-1"
                    >
                      {[
                        { m: 15, l: '15 phút' },
                        { m: 30, l: '30 phút' },
                        { m: 60, l: '60 phút' },
                        { m: 0, l: 'Không giới hạn' },
                      ].map((item) => {
                        const isSelected = roomTimeLimitMinutes === item.m;
                        return (
                          <button
                            key={item.m}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            onClick={() => setRoomTimeLimitMinutes(item.m)}
                            className={`py-2 px-2 rounded-lg type-sm font-semibold whitespace-nowrap tabular-nums transition-colors duration-150 ease-out ${
                              isSelected
                                ? 'bg-[var(--surface-primary)] text-[var(--accent-primary)] shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                                : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                            }`}
                          >
                            {item.l}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Privacy Mode Segmented Control */}
                  <div className="space-y-2">
                    <span className="block type-sm font-semibold text-[var(--ink-primary)]">
                      Quyền truy cập phòng
                    </span>
                    <div
                      role="radiogroup"
                      aria-label="Quyền truy cập phòng"
                      className="grid grid-cols-2 p-1 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)]"
                    >
                      <button
                        type="button"
                        role="radio"
                        aria-checked={roomMode === 'private'}
                        onClick={() => setRoomMode('private')}
                        className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg type-sm font-semibold transition-colors duration-150 ease-out ${
                          roomMode === 'private'
                            ? 'bg-[var(--surface-primary)] text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                            : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                        }`}
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>Riêng tư</span>
                      </button>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={roomMode === 'public'}
                        onClick={() => setRoomMode('public')}
                        className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg type-sm font-semibold transition-colors duration-150 ease-out ${
                          roomMode === 'public'
                            ? 'bg-[var(--surface-primary)] text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                            : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                        }`}
                      >
                        <Globe className="w-3.5 h-3.5" />
                        <span>Công khai</span>
                      </button>
                    </div>
                    <p className="type-sm text-[var(--ink-muted)]">
                      {roomMode === 'private'
                        ? 'Chỉ người có liên kết mời hoặc mã phòng mới tham gia được.'
                        : 'Hiển thị trong danh sách công khai để mọi học viên có thể vào thi cùng.'}
                    </p>
                  </div>

                  {/* Question Source */}
                  <div className="space-y-2 pt-5 border-t border-[var(--border-hairline)]">
                    <label
                      htmlFor="room-source-select"
                      className="block type-sm font-semibold text-[var(--ink-primary)]"
                    >
                      Nguồn câu hỏi
                    </label>
                    <select
                      id="room-source-select"
                      value={roomQuestionSource}
                      onChange={(e) => setRoomQuestionSource(e.target.value as typeof roomQuestionSource)}
                      className="w-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] rounded-xl px-3.5 py-2.5 type-body text-[var(--ink-primary)] focus:bg-[var(--surface-primary)] focus:border-[var(--accent-primary)] transition-colors duration-150 ease-out"
                    >
                      {sourceOptions.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Question Types & Counts */}
                  <div className="space-y-2.5 pt-5 border-t border-[var(--border-hairline)]">
                    <div className="flex items-center justify-between gap-4">
                      <h3 className="type-body font-semibold text-[var(--ink-primary)] font-body">
                        Dạng câu hỏi và số lượng
                      </h3>
                      <span className="type-sm text-[var(--ink-muted)] tabular-nums">
                        Tổng {totalRoomQuestions} câu
                      </span>
                    </div>

                    <div className="divide-y divide-[var(--border-hairline)]">
                      {[
                        { id: 'multiple_choice' as QuestionType, label: 'Trắc nghiệm', max: 50 },
                        { id: 'essay' as QuestionType, label: 'Tự luận tình huống', max: 10 },
                        { id: 'true_false' as QuestionType, label: 'Đúng / Sai', max: 7 },
                        { id: 'cloze' as QuestionType, label: 'Điền khuyết', max: 5 },
                      ].map((item) => {
                        const isEnabled = roomSelectedTypes.includes(item.id);
                        const count = roomPerTypeCounts[item.id] ?? 0;
                        return (
                          <div
                            key={item.id}
                            className={`py-3 flex items-center justify-between gap-4 transition-opacity duration-150 ${
                              isEnabled ? 'opacity-100' : 'opacity-55'
                            }`}
                          >
                            <label className="flex items-center gap-3 cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={isEnabled}
                                onChange={() => toggleRoomType(item.id)}
                                className="w-4 h-4 rounded border-[var(--border-strong)] text-[var(--accent-primary)] focus:ring-[var(--accent-primary)]"
                              />
                              <span className="type-body font-medium text-[var(--ink-primary)]">
                                {item.label}
                              </span>
                            </label>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                disabled={!isEnabled || count <= 0}
                                onClick={() =>
                                  setRoomPerTypeCounts((prev) => ({
                                    ...prev,
                                    [item.id]: Math.max(0, count - 1),
                                  }))
                                }
                                className="w-8 h-8 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] disabled:opacity-40 text-[var(--ink-primary)] font-semibold type-sm flex items-center justify-center transition-colors duration-150 ease-out"
                              >
                                -
                              </button>
                              <input
                                type="number"
                                min="0"
                                max={item.max}
                                disabled={!isEnabled}
                                value={count}
                                onChange={(e) => {
                                  const val = Math.max(0, Math.min(item.max, parseInt(e.target.value, 10) || 0));
                                  setRoomPerTypeCounts((prev) => ({
                                    ...prev,
                                    [item.id]: val,
                                  }));
                                }}
                                className="w-12 h-8 text-center type-sm font-semibold tabular-nums rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-primary)] text-[var(--ink-primary)] focus:border-[var(--accent-primary)]"
                              />
                              <button
                                type="button"
                                disabled={!isEnabled || count >= item.max}
                                onClick={() =>
                                  setRoomPerTypeCounts((prev) => ({
                                    ...prev,
                                    [item.id]: Math.min(item.max, count + 1),
                                  }))
                                }
                                className="w-8 h-8 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] disabled:opacity-40 text-[var(--ink-primary)] font-semibold type-sm flex items-center justify-center transition-colors duration-150 ease-out"
                              >
                                +
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Chapters */}
                  <div className="space-y-2.5 pt-5 border-t border-[var(--border-hairline)]">
                    <div className="flex items-center justify-between gap-4">
                      <h3 className="type-body font-semibold text-[var(--ink-primary)] font-body">
                        Phạm vi chương
                      </h3>
                      <span className="type-sm text-[var(--ink-muted)] tabular-nums">
                        {roomSelectedChapters.length}/{currentChapters.length} chương
                      </span>
                    </div>
                    <div className="divide-y divide-[var(--border-hairline)]">
                      {currentChapters.map((chap) => {
                        const isChecked = roomSelectedChapters.includes(chap.id);
                        const chapCount = currentQuestions.filter((q) => q.chapterId === chap.id).length;
                        return (
                          <label
                            key={chap.id}
                            className="flex items-center justify-between gap-3 py-2.5 cursor-pointer"
                          >
                            <span className="flex items-center gap-3 min-w-0">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleRoomChapter(chap.id)}
                                className="w-4 h-4 rounded border-[var(--border-strong)] text-[var(--accent-primary)] focus:ring-[var(--accent-primary)] shrink-0"
                              />
                              <span
                                className={`type-sm truncate ${
                                  isChecked ? 'text-[var(--ink-primary)] font-medium' : 'text-[var(--ink-muted)]'
                                }`}
                              >
                                {chap.title}
                              </span>
                            </span>
                            <span className="type-sm text-[var(--ink-muted)] tabular-nums shrink-0">
                              {chapCount} câu
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* Single Primary CTA */}
                  <div className="pt-4 border-t border-[var(--border-hairline)]">
                    <button
                      type="button"
                      onClick={handleCreateRoom}
                      className="w-full py-3 px-6 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white type-body font-semibold transition-colors duration-150 ease-out"
                    >
                      Tạo phòng học
                    </button>
                  </div>
                </div>

                {/* Right Column: Join Room & Public Rooms */}
                <div className="lg:col-span-5 p-6 sm:p-8 space-y-7">
                  {/* Join by Code / Link */}
                  <div className="space-y-3">
                    <h2 className="type-heading text-[var(--ink-primary)]">Tham gia phòng có sẵn</h2>
                    <div className="space-y-2.5">
                      <label htmlFor="join-link-input" className="block type-sm font-medium text-[var(--ink-muted)]">
                        Nhập mã phòng hoặc dán liên kết mời
                      </label>
                      <input
                        id="join-link-input"
                        type="text"
                        value={joinLinkInput}
                        onChange={(e) => setJoinLinkInput(e.target.value)}
                        placeholder="Ví dụ: ABCD12 hoặc đường dẫn phòng..."
                        className="w-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] rounded-xl px-3.5 py-2.5 type-body text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:bg-[var(--surface-primary)] focus:border-[var(--accent-primary)] transition-colors duration-150 ease-out"
                      />
                      <button
                        type="button"
                        onClick={() => handleJoinRoom(joinLinkInput)}
                        disabled={!joinLinkInput.trim()}
                        className="w-full py-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-primary)] hover:bg-[var(--surface-subtle)] text-[var(--ink-primary)] font-semibold type-sm transition-colors duration-150 ease-out disabled:opacity-45"
                      >
                        Vào phòng
                      </button>
                    </div>
                  </div>

                  {/* Public Rooms Waiting */}
                  <div className="pt-6 border-t border-[var(--border-hairline)] space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="type-body font-semibold text-[var(--ink-primary)] font-body">
                        Phòng công khai đang mở
                      </h3>
                      <button
                        type="button"
                        onClick={fetchPublicRooms}
                        className="inline-flex items-center gap-1.5 type-sm font-medium text-[var(--accent-primary)] hover:underline"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Làm mới</span>
                      </button>
                    </div>

                    {publicRooms.length === 0 ? (
                      <p className="type-sm text-[var(--ink-muted)] py-2">
                        Hiện chưa có phòng công khai nào đang chờ. Bạn có thể tạo phòng mới ở cột bên trái.
                      </p>
                    ) : (
                      <div className="divide-y divide-[var(--border-hairline)]">
                        {publicRooms.map((r) => (
                          <div
                            key={r.id}
                            className="py-3.5 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div className="type-body font-semibold text-[var(--ink-primary)] truncate">
                                {r.name}
                              </div>
                              <div className="type-sm text-[var(--ink-muted)] tabular-nums">
                                Mã #{r.code} · {r.playerCount}/{r.maxPlayers} người
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleJoinRoom(r.code)}
                              className="px-3.5 py-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-primary)] hover:bg-[var(--surface-subtle)] text-[var(--ink-primary)] font-semibold type-sm transition-colors duration-150 ease-out shrink-0"
                            >
                              Vào
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Recent Room */}
                  {recentRoomCode && (
                    <div className="pt-6 border-t border-[var(--border-hairline)] space-y-2.5">
                      <h3 className="type-body font-semibold text-[var(--ink-primary)] font-body">
                        Phòng vừa tham gia
                      </h3>
                      <button
                        type="button"
                        onClick={() => handleJoinRoom(recentRoomCode)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] type-sm font-semibold text-[var(--ink-primary)] tabular-nums transition-colors duration-150 ease-out"
                      >
                        <span>Mở lại phòng #{recentRoomCode}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= 2. ROOM WAITING VIEW ================= */}
        {activeView === 'room_waiting' && currentRoom && (
          <div className="max-w-4xl mx-auto bg-[var(--surface-primary)] border border-[var(--border-hairline)] rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[var(--border-hairline)]">
              <div className="space-y-1">
                <h1 className="type-page-title text-[var(--ink-primary)]">
                  {currentRoom.config.roomName}
                </h1>
                <p className="type-sm text-[var(--ink-muted)] tabular-nums">
                  Lượt thi {currentRoom.roundNumber} · Mã phòng #{currentRoom.code} ·{' '}
                  {currentRoom.config.questionCount} câu
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyRoomLink}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-primary)] hover:bg-[var(--surface-subtle)] type-sm font-semibold text-[var(--ink-primary)] transition-colors duration-150 ease-out"
                >
                  {copiedCode ? (
                    <CheckCheck className="w-4 h-4 text-[var(--semantic-success)]" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                  <span>{copiedCode ? 'Đã sao chép liên kết' : 'Sao chép liên kết'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleLeaveRoom}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[var(--semantic-danger)] hover:bg-[var(--semantic-danger-bg)] type-sm font-semibold transition-colors duration-150 ease-out"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Rời phòng</span>
                </button>
              </div>
            </div>

            {/* Players Roster */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="type-body font-semibold text-[var(--ink-primary)] font-body tabular-nums">
                  Thành viên trong phòng ({Object.keys(currentRoom.players).length} / {currentRoom.config.maxPlayers})
                </h2>

                {isHost && (
                  <div className="flex items-center gap-2">
                    <span className="type-sm text-[var(--ink-muted)]">Số người tối đa</span>
                    <div className="inline-flex items-center gap-1 border border-[var(--border-hairline)] bg-[var(--surface-subtle)] rounded-xl p-1">
                      <button
                        type="button"
                        disabled={
                          currentRoom.config.maxPlayers <=
                          Math.max(MIN_ROOM_PLAYERS, Object.keys(currentRoom.players).length)
                        }
                        onClick={() => handleUpdateMaxPlayers(currentRoom.config.maxPlayers - 1)}
                        aria-label="Giảm số người tối đa"
                        className="w-7 h-7 rounded-lg bg-[var(--surface-primary)] border border-[var(--border-hairline)] flex items-center justify-center text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] disabled:opacity-40 transition-colors duration-150 ease-out"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-6 text-center type-sm font-semibold text-[var(--ink-primary)] tabular-nums">
                        {currentRoom.config.maxPlayers}
                      </span>
                      <button
                        type="button"
                        disabled={currentRoom.config.maxPlayers >= MAX_ROOM_PLAYERS}
                        onClick={() => handleUpdateMaxPlayers(currentRoom.config.maxPlayers + 1)}
                        aria-label="Tăng số người tối đa"
                        className="w-7 h-7 rounded-lg bg-[var(--surface-primary)] border border-[var(--border-hairline)] flex items-center justify-center text-[var(--ink-primary)] hover:bg-[var(--surface-hover)] disabled:opacity-40 transition-colors duration-150 ease-out"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="divide-y divide-[var(--border-hairline)]">
                {Object.values(currentRoom.players).map((p) => {
                  const isMe = p.id === myPlayerId;
                  return (
                    <div
                      key={p.id}
                      className="py-3.5 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-2xl leading-none" aria-hidden="true">
                          {p.avatar}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="type-body font-semibold text-[var(--ink-primary)] truncate">
                              {p.name}
                            </span>
                            {p.isHost && <Crown className="w-4 h-4 text-[var(--semantic-warn)] shrink-0" />}
                          </div>
                          <span className="type-sm text-[var(--ink-muted)]">
                            {isMe ? 'Bạn' : 'Thành viên'}
                          </span>
                        </div>
                      </div>

                      <span
                        className={`type-sm font-semibold shrink-0 ${
                          p.disconnected
                            ? 'text-[var(--semantic-warn)]'
                            : p.isReady || p.isHost
                            ? 'text-[var(--semantic-success)]'
                            : 'text-[var(--ink-muted)]'
                        }`}
                      >
                        {p.disconnected
                          ? 'Đang kết nối lại...'
                          : p.isHost
                          ? 'Chủ phòng'
                          : p.isReady
                          ? 'Đã sẵn sàng'
                          : 'Chờ sẵn sàng'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Action Bar */}
            <div className="pt-5 border-t border-[var(--border-hairline)] flex justify-end">
              {!isHost ? (
                <button
                  type="button"
                  onClick={handleToggleReady}
                  className={`px-6 py-2.5 rounded-xl font-semibold type-body transition-colors duration-150 ease-out ${
                    myPlayer?.isReady
                      ? 'bg-[var(--surface-subtle)] text-[var(--ink-primary)] hover:bg-[var(--surface-hover)]'
                      : 'bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white'
                  }`}
                >
                  {myPlayer?.isReady ? 'Hủy trạng thái sẵn sàng' : 'Sẵn sàng thi đấu'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStartExam}
                  disabled={!allReady}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] disabled:opacity-45 text-white font-semibold type-body transition-colors duration-150 ease-out"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Bắt đầu bài thi cả phòng</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* ================= 3. IN EXAM (SYNCHRONIZED) ================= */}
        {activeView === 'in_exam' && currentRoom && currentQ && (() => {
          const answeredCount = currentRoom.questions.reduce(
            (count, q) => (isAnswerProvided(localAnswers[q.id]) ? count + 1 : count),
            0
          );
          const hasSubmittedSelf = Boolean(myPlayer?.submitted);
          const isAnswerLocked = hasSubmittedSelf || isSubmitting;
          const submittedPlayersCount = playersList.filter((p) => p.submitted).length;

          return (
            <div className="flex flex-col lg:flex-row gap-6 lg:items-start">
              {/* Fixed Left Sidebar: Timer, Question List, Peer Progress & Submit */}
              <aside
                aria-label="Bảng điều khiển phòng thi"
                className="w-full lg:w-72 xl:w-80 shrink-0 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6.5rem)] bg-[var(--surface-primary)] border border-[var(--border-hairline)] rounded-2xl shadow-[0_12px_32px_rgba(15,23,42,0.06)] flex flex-col overflow-hidden"
              >
                {/* Timer & Progress */}
                <div className="p-4 sm:p-5 border-b border-[var(--border-hairline)] space-y-3 shrink-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="type-sm font-semibold text-[var(--ink-muted)]">
                      Thời gian
                    </span>
                    <div
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg font-semibold type-sm tabular-nums ${
                        currentRoom.endsAt && roomTimeLeftSeconds <= 60
                          ? 'bg-[var(--semantic-danger-bg)] text-[var(--semantic-danger)]'
                          : 'bg-[var(--surface-subtle)] text-[var(--ink-primary)]'
                      }`}
                    >
                      <Clock className="w-4 h-4 shrink-0 text-[var(--accent-primary)]" />
                      <span>{formatTimer(roomTimeLeftSeconds)}</span>
                      {!currentRoom.endsAt && (
                        <span className="text-[var(--ink-muted)] font-normal ml-1">Tự do</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 type-sm tabular-nums">
                    <span className="font-semibold text-[var(--ink-primary)]">
                      Câu {currentQIdx + 1} / {currentRoom.questions.length}
                    </span>
                    <span className="text-[var(--ink-muted)]">
                      Đã trả lời {answeredCount}/{currentRoom.questions.length}
                    </span>
                  </div>
                </div>

                {/* Scrollable Body: Question List + Peer Progress */}
                <div className="p-4 sm:p-5 overflow-y-auto overscroll-contain space-y-5 flex-1">
                  <div className="space-y-3">
                    <div className="type-sm font-semibold text-[var(--ink-primary)]">
                      Danh sách câu hỏi
                    </div>
                    <div className="grid grid-cols-5 sm:grid-cols-8 lg:grid-cols-5 gap-1.5">
                      {currentRoom.questions.map((q, idx) => {
                        const a = localAnswers[q.id];
                        const hasAnswer =
                          a &&
                          (a.selectedOption !== undefined ||
                            a.selectedBool !== undefined ||
                            a.essayText?.trim() ||
                            (a.clozeAnswers && Object.keys(a.clozeAnswers).length > 0));

                        return (
                          <button
                            key={q.id}
                            type="button"
                            onClick={() => setCurrentQIdx(idx)}
                            aria-label={`Câu ${idx + 1}`}
                            aria-current={currentQIdx === idx ? 'step' : undefined}
                            className={`h-9 rounded-lg type-sm font-semibold tabular-nums transition-colors duration-150 ease-out border ${
                              currentQIdx === idx
                                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                                : hasAnswer
                                ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                                : 'border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                            }`}
                          >
                            {idx + 1}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Peer Progress Strip */}
                  <div className="pt-4 border-t border-[var(--border-hairline)] space-y-2.5">
                    <div className="type-sm font-semibold text-[var(--ink-primary)]">
                      Tiến độ trong phòng
                    </div>
                    <div className="space-y-2.5">
                      {Object.values(currentRoom.players).map((p) => {
                        const pct = Math.round((p.progress / (currentRoom.questions.length || 1)) * 100);
                        const isMe = p.id === myPlayerId;
                        return (
                          <div key={p.id} className="space-y-1">
                            <div className="flex justify-between items-center gap-2 type-sm">
                              <span className="font-medium text-[var(--ink-primary)] truncate">
                                {p.avatar} {p.name} {isMe ? '(Bạn)' : ''}
                              </span>
                              <span className="font-semibold text-[var(--accent-primary)] tabular-nums shrink-0">
                                {p.submitted ? 'Đã nộp' : `${p.progress}/${currentRoom.questions.length}`}
                              </span>
                            </div>
                            <div className="h-1.5 w-full bg-[var(--surface-subtle)] rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[var(--accent-primary)] transition-[width] duration-300 ease-out"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Submit Button */}
                <div className="p-4 sm:p-5 border-t border-[var(--border-hairline)] shrink-0 space-y-2">
                  <button
                    type="button"
                    disabled={isAnswerLocked}
                    onClick={handleSubmitExam}
                    className="w-full py-2.5 px-4 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] disabled:opacity-55 text-white font-semibold type-sm transition-colors duration-150 ease-out inline-flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        <span>Đang nộp bài...</span>
                      </>
                    ) : hasSubmittedSelf ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>Đã nộp bài</span>
                      </>
                    ) : (
                      <span>Nộp bài</span>
                    )}
                  </button>
                  {hasSubmittedSelf && (
                    <p className="type-sm text-center text-[var(--ink-muted)] tabular-nums">
                      Đang chờ thành viên khác ({submittedPlayersCount}/{playersList.length} đã nộp)
                    </p>
                  )}
                </div>
              </aside>

              {/* Right Pane: Only Active Question */}
              <div className="flex-1 min-w-0">
                <div className="bg-[var(--surface-primary)] border border-[var(--border-hairline)] rounded-2xl p-6 sm:p-9 space-y-6">
                  <div className="pb-5 border-b border-[var(--border-hairline)] space-y-1.5">
                    <h2 className="type-heading text-[var(--ink-primary)] whitespace-pre-line">
                      {stripQuestionNumberPrefix(currentQ.title)}
                    </h2>
                    <p className="type-sm text-[var(--ink-muted)] tabular-nums">
                      Câu {currentQIdx + 1}/{currentRoom.questions.length}
                      {currentQ.lawReference ? ` · ${currentQ.lawReference}` : ''}
                    </p>
                  </div>

                  {currentQ.content && !isContentDuplicatedInTitle(currentQ.title, currentQ.content) && (
                    <p className="type-body text-[var(--ink-secondary)] max-w-[65ch]">{currentQ.content}</p>
                  )}

                  {/* CLOZE */}
                  {currentQ.type === 'cloze' && (
                    <div className="type-body text-[var(--ink-primary)] leading-loose">
                      {currentQ.clozeTemplate?.split(/(\{\{\d+\}\})/g).map((part, index) => {
                        const match = part.match(/\{\{(\d+)\}\}/);
                        if (match) {
                          const blankId = parseInt(match[1], 10);
                          const currentVal = localAnswers[currentQ.id]?.clozeAnswers?.[blankId] || '';

                          return (
                            <input
                              key={index}
                              type="text"
                              value={currentVal}
                              disabled={isAnswerLocked}
                              onChange={(e) => {
                                const prev = localAnswers[currentQ.id]?.clozeAnswers || {};
                                handleAnswerQuestion(currentQ.id, {
                                  clozeAnswers: { ...prev, [blankId]: e.target.value },
                                });
                              }}
                              placeholder={`Ô ${blankId}`}
                              className="type-body mx-1.5 my-1 px-3 py-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--ink-primary)] focus:bg-[var(--surface-primary)] focus:border-[var(--accent-primary)] min-w-[120px] transition-colors duration-150 ease-out"
                            />
                          );
                        }
                        return <span key={index}>{part}</span>;
                      })}
                    </div>
                  )}

                  {/* MCQ */}
                  {currentQ.type === 'multiple_choice' && (
                    <div className="space-y-2.5">
                      {currentQ.options?.map((opt, idx) => {
                        const isSelected = localAnswers[currentQ.id]?.selectedOption === idx;
                        return (
                          <label
                            key={idx}
                            className={`flex items-start gap-3.5 p-4 rounded-xl border cursor-pointer transition-colors duration-150 ease-out ${
                              isSelected
                                ? 'bg-[var(--accent-soft)] border-[var(--accent-primary)] text-[var(--ink-primary)] font-medium'
                                : 'border-[var(--border-hairline)] bg-[var(--surface-primary)] hover:bg-[var(--surface-subtle)]/60 text-[var(--ink-secondary)]'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`room-mcq-${currentQ.id}`}
                              checked={isSelected}
                              disabled={isAnswerLocked}
                              onChange={() =>
                                handleAnswerQuestion(currentQ.id, {
                                  selectedOption: idx,
                                  selectedOptionText: opt,
                                })
                              }
                              className="mt-1 w-4 h-4 text-[var(--accent-primary)] focus:ring-[var(--accent-primary)] shrink-0"
                            />
                            <span className="type-body">{opt}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}

                  {/* TRUE / FALSE */}
                  {currentQ.type === 'true_false' && (
                    <div
                      role="radiogroup"
                      aria-label="Chọn Đúng hoặc Sai"
                      className="grid grid-cols-2 p-1 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] max-w-md"
                    >
                      <button
                        type="button"
                        role="radio"
                        disabled={isAnswerLocked}
                        aria-checked={localAnswers[currentQ.id]?.selectedBool === true}
                        onClick={() => handleAnswerQuestion(currentQ.id, { selectedBool: true })}
                        className={`py-2.5 rounded-lg type-body font-semibold transition-colors duration-150 ease-out ${
                          localAnswers[currentQ.id]?.selectedBool === true
                            ? 'bg-[var(--surface-primary)] text-[var(--accent-primary)] shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                            : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                        }`}
                      >
                        Đúng
                      </button>
                      <button
                        type="button"
                        role="radio"
                        disabled={isAnswerLocked}
                        aria-checked={localAnswers[currentQ.id]?.selectedBool === false}
                        onClick={() => handleAnswerQuestion(currentQ.id, { selectedBool: false })}
                        className={`py-2.5 rounded-lg type-body font-semibold transition-colors duration-150 ease-out ${
                          localAnswers[currentQ.id]?.selectedBool === false
                            ? 'bg-[var(--surface-primary)] text-[var(--accent-primary)] shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                            : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                        }`}
                      >
                        Sai
                      </button>
                    </div>
                  )}

                  {/* ESSAY */}
                  {currentQ.type === 'essay' && (
                    <textarea
                      rows={8}
                      disabled={isAnswerLocked}
                      value={localAnswers[currentQ.id]?.essayText || ''}
                      onChange={(e) => handleAnswerQuestion(currentQ.id, { essayText: e.target.value })}
                      placeholder="Nhập bài phân tích tự luận của bạn..."
                      className="w-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] rounded-xl p-4 type-body text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:bg-[var(--surface-primary)] focus:border-[var(--accent-primary)] transition-colors duration-150 ease-out"
                    />
                  )}

                  {/* Navigation */}
                  <div className="flex items-center justify-between pt-5 border-t border-[var(--border-hairline)]">
                    <button
                      type="button"
                      onClick={() => setCurrentQIdx((prev) => Math.max(0, prev - 1))}
                      disabled={currentQIdx === 0}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-primary)] hover:bg-[var(--surface-subtle)] type-sm font-semibold text-[var(--ink-primary)] disabled:opacity-40 transition-colors duration-150 ease-out"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>Câu trước</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCurrentQIdx((prev) => Math.min(currentRoom.questions.length - 1, prev + 1))
                      }
                      disabled={currentQIdx === currentRoom.questions.length - 1}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-primary)] hover:bg-[var(--surface-subtle)] type-sm font-semibold text-[var(--ink-primary)] disabled:opacity-40 transition-colors duration-150 ease-out"
                    >
                      <span>Câu sau</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* ================= 4. GRADING VIEW ================= */}
        {activeView === 'grading' && (
          <div className="max-w-md mx-auto bg-[var(--surface-primary)] border border-[var(--border-hairline)] rounded-2xl p-10 text-center space-y-3">
            <Loader2 className="w-7 h-7 text-[var(--accent-primary)] animate-spin mx-auto" />
            <h2 className="type-heading text-[var(--ink-primary)]">Đang chấm bài tự luận</h2>
            <p className="type-sm text-[var(--ink-muted)]">
              Hệ thống đang thẩm định căn cứ pháp lý và chuẩn bị bảng đối chiếu cho cả phòng.
            </p>
          </div>
        )}

        {/* ================= 5. REVIEW & REMATCH VIEW ================= */}
        {activeView === 'review' && currentRoom && (
          <div className="space-y-6">
            {/* Summary Header */}
            <div className="bg-[var(--surface-primary)] border border-[var(--border-hairline)] rounded-2xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[var(--border-hairline)]">
                <div className="space-y-1">
                  <h1 className="type-page-title text-[var(--ink-primary)]">
                    Bảng xếp hạng và đối chiếu chéo
                  </h1>
                  <p className="type-sm text-[var(--ink-muted)] tabular-nums">
                    Lượt thi {currentRoom.roundNumber} · Phòng #{currentRoom.code}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {isHost ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleInitiateRematch()}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white font-semibold type-sm transition-colors duration-150 ease-out"
                      >
                        <RotateCcw className="w-4 h-4" />
                        <span>Thi tiếp lượt mới</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowRematchConfigModal(true)}
                        className="w-10 h-10 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-primary)] hover:bg-[var(--surface-subtle)] text-[var(--ink-primary)] flex items-center justify-center transition-colors duration-150 ease-out"
                        title="Đổi cấu hình lượt mới"
                        aria-label="Đổi cấu hình lượt mới"
                      >
                        <SlidersHorizontal className="w-4 h-4" />
                      </button>
                    </>
                  ) : (
                    <span className="type-sm text-[var(--ink-muted)]">
                      Chờ chủ phòng mở lượt mới
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={handleLeaveRoom}
                    className="px-4 py-2.5 rounded-xl type-sm font-semibold text-[var(--semantic-danger)] hover:bg-[var(--semantic-danger-bg)] transition-colors duration-150 ease-out"
                  >
                    Rời phòng
                  </button>
                </div>
              </div>

              {/* Leaderboard Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-hairline)]">
                {sortedLeaderboard.map((p, idx) => (
                  <div key={p.id} className="px-4 py-3 first:pl-0 text-left space-y-1">
                    <div className="type-sm text-[var(--ink-muted)] tabular-nums">
                      Hạng {idx + 1}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xl leading-none" aria-hidden="true">
                        {p.avatar}
                      </span>
                      <span className="type-body font-semibold text-[var(--ink-primary)] truncate">
                        {p.name}
                      </span>
                    </div>
                    <div className="type-heading text-[var(--accent-primary)] tabular-nums">
                      {p.totalScore} điểm
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Cross-Comparison Table: User Answer beside Explanation */}
            <div className="bg-[var(--surface-primary)] border border-[var(--border-hairline)] rounded-2xl overflow-hidden">
              <div className="p-6 border-b border-[var(--border-hairline)]">
                <h2 className="type-heading text-[var(--ink-primary)]">Đối chiếu từng câu hỏi</h2>
              </div>

              <div className="divide-y divide-[var(--border-hairline)]">
                {currentRoom.questions.map((q, qIndex) => {
                  const myAns = myPlayer?.answers?.[q.id] ?? localAnswers[q.id];
                  const isCorrect = Boolean(
                    myAns?.isCorrect || (myAns?.score !== undefined && myAns.score >= 6.5)
                  );
                  const correctMcqText =
                    q.type === 'multiple_choice' && q.correctOptionIndex !== undefined
                      ? q.options?.[q.correctOptionIndex]
                      : undefined;
                  const userMcqText =
                    myAns?.selectedOptionText ??
                    (myAns?.selectedOption !== undefined ? q.options?.[myAns.selectedOption] : undefined);
                  const peers = playersList.filter((p) => p.id !== myPlayerId);

                  return (
                    <div key={q.id} className="p-6 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                        <h3 className="type-body font-semibold text-[var(--ink-primary)] font-body whitespace-pre-line">
                          Câu {qIndex + 1}. {stripQuestionNumberPrefix(q.title)}
                        </h3>
                        <span
                          className={`inline-flex items-center gap-1.5 type-sm font-semibold shrink-0 ${
                            isCorrect ? 'text-[var(--semantic-success)]' : 'text-[var(--semantic-danger)]'
                          }`}
                        >
                          {isCorrect ? (
                            <>
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Đạt</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="w-4 h-4" />
                              <span>Cần xem lại</span>
                            </>
                          )}
                        </span>
                      </div>

                      {q.lawReference && (
                        <p className="type-sm text-[var(--ink-muted)]">{q.lawReference}</p>
                      )}

                      {q.content && !isContentDuplicatedInTitle(q.title, q.content) && (
                        <p className="type-body text-[var(--ink-secondary)] max-w-[65ch]">{q.content}</p>
                      )}

                      <div
                        className={`grid grid-cols-1 gap-6 pt-4 border-t border-[var(--border-hairline)]/70 ${
                          peers.length > 0 ? 'md:grid-cols-3' : 'md:grid-cols-2'
                        }`}
                      >
                        {/* My Answer */}
                        <div className="space-y-2">
                          <div className="type-sm font-semibold text-[var(--accent-primary)]">
                            Bài làm của bạn ({myPlayer?.name})
                          </div>
                          {q.type === 'multiple_choice' && (
                            <div className="space-y-1.5">
                              <p
                                className={`type-sm font-medium ${
                                  !userMcqText
                                    ? 'text-[var(--ink-muted)] italic'
                                    : isCorrect
                                    ? 'text-[var(--semantic-success)]'
                                    : 'text-[var(--semantic-danger)]'
                                }`}
                              >
                                {userMcqText || '(Chưa chọn)'}
                              </p>
                              {!isCorrect && correctMcqText && (
                                <p className="type-sm text-[var(--semantic-success)]">
                                  <span className="font-semibold">Đáp án đúng: </span>
                                  {correctMcqText}
                                </p>
                              )}
                            </div>
                          )}
                          {q.type === 'true_false' && (
                            <div className="space-y-1.5">
                              <p
                                className={`type-sm font-medium ${
                                  myAns?.selectedBool === undefined
                                    ? 'text-[var(--ink-muted)] italic'
                                    : isCorrect
                                    ? 'text-[var(--semantic-success)]'
                                    : 'text-[var(--semantic-danger)]'
                                }`}
                              >
                                {myAns?.selectedBool === undefined
                                  ? '(Chưa chọn)'
                                  : myAns.selectedBool
                                  ? 'Đúng'
                                  : 'Sai'}
                              </p>
                              {!isCorrect && q.correctBool !== undefined && (
                                <p className="type-sm text-[var(--semantic-success)]">
                                  <span className="font-semibold">Đáp án đúng: </span>
                                  {q.correctBool ? 'Đúng' : 'Sai'}
                                </p>
                              )}
                            </div>
                          )}
                          {q.type === 'cloze' && (
                            <div className="space-y-2">
                              {q.clozeBlanks?.map((b) => {
                                const rawVal = myAns?.clozeAnswers?.[b.id]?.trim() || '';
                                const validList = [b.answer, ...(b.acceptableAnswers || [])].map((v) =>
                                  v.trim().toLowerCase()
                                );
                                const blankCorrect =
                                  rawVal !== '' && validList.includes(rawVal.toLowerCase());
                                return (
                                  <div key={b.id} className="type-sm space-y-0.5">
                                    <div className="flex items-center gap-1.5">
                                      {blankCorrect ? (
                                        <CheckCircle2 className="w-3.5 h-3.5 text-[var(--semantic-success)] shrink-0" />
                                      ) : (
                                        <XCircle className="w-3.5 h-3.5 text-[var(--semantic-danger)] shrink-0" />
                                      )}
                                      <span className="font-medium text-[var(--ink-primary)]">Ô {b.id}:</span>
                                      <span
                                        className={
                                          rawVal
                                            ? blankCorrect
                                              ? 'text-[var(--semantic-success)] font-medium'
                                              : 'text-[var(--semantic-danger)] font-medium'
                                            : 'text-[var(--ink-muted)] italic'
                                        }
                                      >
                                        {rawVal || '(trống)'}
                                      </span>
                                    </div>
                                    {!blankCorrect && (
                                      <div className="pl-5 text-[var(--semantic-success)]">
                                        Đáp án đúng: {b.answer}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                          {q.type === 'essay' && (
                            <div className="space-y-2">
                              <p
                                className={`type-sm whitespace-pre-line ${
                                  myAns?.essayText?.trim()
                                    ? 'text-[var(--ink-primary)]'
                                    : 'text-[var(--ink-muted)] italic'
                                }`}
                              >
                                {myAns?.essayText?.trim() || '(Chưa làm)'}
                              </p>
                              {myAns?.geminiReview && (
                                <p className="type-sm text-[var(--semantic-warn)] font-medium tabular-nums">
                                  Điểm đánh giá: {myAns.geminiReview.score}/10 · {myAns.geminiReview.feedback}
                                </p>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Standard Answer & Explanation */}
                        <div className="space-y-2 md:pl-6 md:border-l md:border-[var(--border-hairline)]/70">
                          <div className="type-sm font-semibold text-[var(--semantic-success)]">
                            Lời giải thích và căn cứ
                          </div>
                          {q.type === 'multiple_choice' && correctMcqText && (
                            <p className="type-sm font-medium text-[var(--ink-primary)]">
                              Đáp án chuẩn: {correctMcqText}
                            </p>
                          )}
                          {q.type === 'true_false' && q.correctBool !== undefined && (
                            <p className="type-sm font-medium text-[var(--ink-primary)]">
                              Đáp án chuẩn: {q.correctBool ? 'Đúng' : 'Sai'}
                            </p>
                          )}
                          {q.type === 'cloze' && q.clozeBlanks && q.clozeBlanks.length > 0 && (
                            <p className="type-sm font-medium text-[var(--ink-primary)]">
                              Đáp án chuẩn: {q.clozeBlanks.map((b) => `Ô ${b.id}: ${b.answer}`).join(' · ')}
                            </p>
                          )}
                          {q.type === 'essay' && q.modelAnswer && (
                            <div className="space-y-1">
                              <span className="type-sm font-semibold text-[var(--ink-primary)]">
                                Đáp án gợi ý:
                              </span>
                              <p className="type-sm text-[var(--ink-secondary)] whitespace-pre-line">
                                {q.modelAnswer}
                              </p>
                            </div>
                          )}
                          <p className="type-sm font-semibold text-[var(--ink-primary)]">
                            Căn cứ: <span className="font-normal text-[var(--ink-secondary)]">{q.legalGround}</span>
                          </p>
                          <p className="type-sm text-[var(--ink-secondary)] leading-relaxed">
                            {q.explanation}
                          </p>
                        </div>

                        {/* Peers (shown when other participants exist) */}
                        {peers.length > 0 && (
                          <div className="space-y-2 md:pl-6 md:border-l md:border-[var(--border-hairline)]/70">
                            <div className="type-sm font-semibold text-[var(--ink-muted)]">
                              Bạn cùng phòng
                            </div>
                            <div className="space-y-2.5">
                              {peers.map((peer) => {
                                const peerAns = peer.answers?.[q.id];
                                const peerMcqText =
                                  peerAns?.selectedOptionText ??
                                  (peerAns?.selectedOption !== undefined
                                    ? q.options?.[peerAns.selectedOption]
                                    : undefined);
                                return (
                                  <div key={peer.id} className="type-sm space-y-1">
                                    <div className="flex justify-between font-semibold text-[var(--ink-primary)] tabular-nums">
                                      <span>
                                        {peer.avatar} {peer.name}
                                      </span>
                                      <span>
                                        {peerAns?.score !== undefined ? `${peerAns.score}đ` : ''}
                                      </span>
                                    </div>
                                    {q.type === 'multiple_choice' && (
                                      <p className="text-[var(--ink-muted)]">
                                        {peerMcqText || '(Chưa chọn)'}
                                      </p>
                                    )}
                                    {q.type === 'true_false' && (
                                      <p className="text-[var(--ink-muted)]">
                                        {peerAns?.selectedBool === undefined
                                          ? '(Chưa chọn)'
                                          : peerAns.selectedBool
                                          ? 'Đúng'
                                          : 'Sai'}
                                      </p>
                                    )}
                                    {q.type === 'cloze' && q.clozeBlanks && (
                                      <p className="text-[var(--ink-muted)]">
                                        {q.clozeBlanks
                                          .map((b) => `Ô ${b.id}: ${peerAns?.clozeAnswers?.[b.id] || '(trống)'}`)
                                          .join(' · ')}
                                      </p>
                                    )}
                                    {q.type === 'essay' && peerAns?.essayText && (
                                      <p className="text-[var(--ink-muted)] line-clamp-3">
                                        "{peerAns.essayText}"
                                      </p>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Rematch Config Modal */}
        {showRematchConfigModal &&
          currentRoom &&
          (typeof document !== 'undefined' ? createPortal : (node: React.ReactNode) => node)(
            <div
              className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/35 backdrop-blur-xs p-4 overscroll-contain"
              onClick={() => setShowRematchConfigModal(false)}
            >
              <div
                role="dialog"
                aria-modal="true"
                className="bg-[var(--surface-primary)] rounded-2xl max-w-sm w-full p-6 space-y-5 shadow-[0_20px_48px_rgba(15,23,42,0.16)] border border-[var(--border-hairline)]"
                onClick={(e) => e.stopPropagation()}
              >
                <h3 className="type-heading text-[var(--ink-primary)]">Cấu hình lượt thi mới</h3>
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label htmlFor="rematch-count" className="block type-sm font-semibold text-[var(--ink-primary)]">
                      Số câu hỏi
                    </label>
                    <select
                      defaultValue={currentRoom.config.questionCount}
                      id="rematch-count"
                      className="w-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] rounded-xl px-3.5 py-2.5 type-body text-[var(--ink-primary)]"
                    >
                      <option value={5}>5 câu</option>
                      <option value={10}>10 câu</option>
                      <option value={15}>15 câu</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="rematch-time" className="block type-sm font-semibold text-[var(--ink-primary)]">
                      Thời gian làm bài
                    </label>
                    <select
                      defaultValue={currentRoom.config.timeLimitMinutes || 15}
                      id="rematch-time"
                      className="w-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] rounded-xl px-3.5 py-2.5 type-body text-[var(--ink-primary)]"
                    >
                      <option value={15}>15 phút</option>
                      <option value={30}>30 phút</option>
                      <option value={60}>60 phút</option>
                      <option value={0}>Không giới hạn</option>
                    </select>
                  </div>
                </div>
                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowRematchConfigModal(false)}
                    className="px-4 py-2 rounded-xl type-sm font-medium text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] transition-colors duration-150 ease-out"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const elCount = document.getElementById('rematch-count') as HTMLSelectElement;
                      const elTime = document.getElementById('rematch-time') as HTMLSelectElement;
                      handleInitiateRematch(
                        parseInt(elCount?.value || '5', 10),
                        parseInt(elTime?.value || '15', 10)
                      );
                    }}
                    className="px-5 py-2 rounded-xl type-sm font-semibold bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white transition-colors duration-150 ease-out"
                  >
                    Xác nhận tái đấu
                  </button>
                </div>
              </div>
            </div>,
            document.body
          )}
      </div>
    </div>
  );
};
