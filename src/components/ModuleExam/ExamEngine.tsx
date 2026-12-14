import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Clock,
  Play,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
  CheckCircle2,
  XCircle,
  Loader2,
} from 'lucide-react';
import { CHAPTERS, QUESTIONS } from '../../data/ipLawData';
import { IMK_CHAPTERS, IMK_QUESTIONS } from '../../data/imkData';
import { TMA301_CHAPTERS, TMA301_QUESTIONS } from '../../data/tma301Data';
import { GDTMQT_CHAPTERS, GDTMQT_QUESTIONS } from '../../data/gdtmqtData';
import { Question, QuestionType, ChapterId, PlayerAnswer, SubjectId } from '../../types';
import { UserStudyData } from '../../utils/storage';
import { randomizeQuestions, isContentDuplicatedInTitle, stripQuestionNumberPrefix } from '../../utils/questionUtils';
import confetti from 'canvas-confetti';
import {
  DEFAULT_SHORTCUT_CONFIG,
  ExamPhase,
  ShortcutConfig,
  resolveActionForEvent,
} from '../../utils/shortcutManager';
import { getApiUrl } from '../../utils/backendConfig';

interface ExamEngineProps {
  studyData: UserStudyData;
  onUpdateStudyData: (newData: UserStudyData) => void;
  activeSubject?: SubjectId;
  shortcutConfig?: ShortcutConfig;
  isModalOpen?: boolean;
  onExamStatusChange?: (status: ExamPhase) => void;
}

const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  multiple_choice: 'Trắc nghiệm',
  essay: 'Tự luận tình huống',
  true_false: 'Đúng / Sai',
  cloze: 'Điền khuyết',
};

export const ExamEngine: React.FC<ExamEngineProps> = ({
  studyData,
  onUpdateStudyData,
  activeSubject = 'shtt',
  shortcutConfig = DEFAULT_SHORTCUT_CONFIG,
  isModalOpen = false,
  onExamStatusChange,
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

  const [examStatus, setExamStatus] = useState<ExamPhase>('config');

  useEffect(() => {
    onExamStatusChange?.(examStatus);
  }, [examStatus, onExamStatusChange]);

  // Exam Configuration
  const [selectedTypes, setSelectedTypes] = useState<QuestionType[]>([
    'cloze',
    'multiple_choice',
    'true_false',
    'essay',
  ]);
  const [selectedChapters, setSelectedChapters] = useState<ChapterId[]>(() =>
    currentChapters.map((c) => c.id)
  );
  const [questionSource, setQuestionSource] = useState<
    'all' | 'google_docs' | 'bank_b' | 'core' | 'unattempted' | 'wrong' | 'bookmarked'
  >('all');
  const [perTypeCounts, setPerTypeCounts] = useState<Record<QuestionType, number>>({
    multiple_choice: 10,
    essay: 2,
    true_false: 3,
    cloze: 2,
  });
  const [timeLimitMinutes, setTimeLimitMinutes] = useState<number>(15);

  useEffect(() => {
    const chaps =
      activeSubject === 'gdtmqt'
        ? GDTMQT_CHAPTERS
        : activeSubject === 'tma301'
        ? TMA301_CHAPTERS
        : activeSubject === 'imk'
        ? IMK_CHAPTERS
        : CHAPTERS;
    setSelectedChapters(chaps.map((c) => c.id));
    setQuestionSource('all');
  }, [activeSubject]);

  // Active Exam State
  const [examQuestions, setExamQuestions] = useState<Question[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, PlayerAnswer>>({});
  const [timeLeftSeconds, setTimeLeftSeconds] = useState<number>(15 * 60);
  const [showSubmitWarning, setShowSubmitWarning] = useState(false);
  const [isGradingEssays, setIsGradingEssays] = useState(false);
  const [examScore, setExamScore] = useState<number>(0);

  // UDL Accessibility states
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [largeFont, setLargeFont] = useState(false);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const handleForceSubmitRef = useRef<() => void>(() => {});

  const handleToggleSpeak = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    const cleanText = text.replace(/<[^>]+>/g, '').replace(/_+/g, 'chỗ trống');
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = 'vi-VN';
    utterance.rate = 0.95;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    if (examStatus === 'taking') {
      if (timeLimitMinutes > 0) {
        timerRef.current = setInterval(() => {
          setTimeLeftSeconds((prev) => {
            if (prev <= 1) {
              clearInterval(timerRef.current!);
              handleForceSubmitRef.current();
              return 0;
            }
            return prev - 1;
          });
        }, 1000);
      } else {
        timerRef.current = setInterval(() => {
          setTimeLeftSeconds((prev) => prev + 1);
        }, 1000);
      }
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [examStatus, timeLimitMinutes]);

  useEffect(() => {
    if (!showSubmitWarning) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [showSubmitWarning]);

  // Apply remapped keyboard shortcuts during active exam taking; suppress on config/submitting/result
  useEffect(() => {
    if (examStatus !== 'taking') return;
    const handleExamKeyDown = (e: KeyboardEvent) => {
      const action = resolveActionForEvent(e, shortcutConfig, {
        page: 'exam',
        examStatus,
        url: window.location.href,
        isModalOpen: isModalOpen || showSubmitWarning,
      });
      if (!action) return;

      const currentQ = examQuestions[currentIdx];
      if (!currentQ) return;

      if (action === 'prev_question') {
        e.preventDefault();
        setCurrentIdx((prev) => Math.max(0, prev - 1));
        return;
      }

      if (action === 'next_question') {
        e.preventDefault();
        setCurrentIdx((prev) => Math.min(examQuestions.length - 1, prev + 1));
        return;
      }

      if (action === 'redo_question') {
        e.preventDefault();
        setAnswers((prev) => {
          const next = { ...prev };
          delete next[currentQ.id];
          return next;
        });
        return;
      }

      if (
        (action === 'option_a' ||
          action === 'option_b' ||
          action === 'option_c' ||
          action === 'option_d') &&
        currentQ.type === 'multiple_choice' &&
        currentQ.options
      ) {
        const optionIndexMap = {
          option_a: 0,
          option_b: 1,
          option_c: 2,
          option_d: 3,
        } as const;
        const optIdx = optionIndexMap[action];
        if (optIdx < currentQ.options.length) {
          e.preventDefault();
          setAnswers((prev) => ({
            ...prev,
            [currentQ.id]: {
              questionId: currentQ.id,
              type: 'multiple_choice',
              selectedOption: optIdx,
              selectedOptionText: currentQ.options![optIdx],
            },
          }));
        }
      } else if ((action === 'option_a' || action === 'option_b') && currentQ.type === 'true_false') {
        e.preventDefault();
        setAnswers((prev) => ({
          ...prev,
          [currentQ.id]: {
            questionId: currentQ.id,
            type: 'true_false',
            selectedBool: action === 'option_a',
          },
        }));
      }
    };

    window.addEventListener('keydown', handleExamKeyDown);
    return () => window.removeEventListener('keydown', handleExamKeyDown);
  }, [examStatus, shortcutConfig, isModalOpen, showSubmitWarning, examQuestions, currentIdx]);

  const toggleType = (t: QuestionType) => {
    if (selectedTypes.includes(t)) {
      if (selectedTypes.length > 1) {
        setSelectedTypes(selectedTypes.filter((item) => item !== t));
      }
    } else {
      setSelectedTypes([...selectedTypes, t]);
    }
  };

  const toggleChapter = (c: ChapterId) => {
    if (selectedChapters.includes(c)) {
      if (selectedChapters.length > 1) {
        setSelectedChapters(selectedChapters.filter((item) => item !== c));
      }
    } else {
      setSelectedChapters([...selectedChapters, c]);
    }
  };

  const handleStartExam = () => {
    let pool = currentQuestions.filter((q) => {
      const matchChapter = selectedChapters.includes(q.chapterId);
      const matchType = selectedTypes.includes(q.type);
      return matchChapter && matchType;
    });

    if (activeSubject === 'gdtmqt') {
      if (questionSource === 'bank_b') {
        pool = pool.filter((q) => q.type === 'multiple_choice');
      } else if (questionSource === 'google_docs') {
        pool = pool.filter((q) => q.type === 'essay');
      } else if (questionSource === 'core') {
        pool = pool.filter((q) => q.type === 'true_false' || q.type === 'cloze');
      } else if (questionSource === 'unattempted') {
        pool = pool.filter((q) => !studyData.completedQuestions[q.id]);
      } else if (questionSource === 'wrong') {
        pool = pool.filter((q) => studyData.wrongQuestionIds.includes(q.id));
      } else if (questionSource === 'bookmarked') {
        pool = pool.filter((q) => studyData.bookmarks.includes(q.id));
      }
    } else if (activeSubject === 'tma301') {
      if (questionSource === 'bank_b') {
        pool = pool.filter((q) => q.type === 'multiple_choice');
      } else if (questionSource === 'google_docs') {
        pool = pool.filter((q) => q.type === 'essay');
      } else if (questionSource === 'core') {
        pool = pool.filter((q) => q.difficulty === 'hard');
      } else if (questionSource === 'unattempted') {
        pool = pool.filter((q) => !studyData.completedQuestions[q.id]);
      } else if (questionSource === 'wrong') {
        pool = pool.filter((q) => studyData.wrongQuestionIds.includes(q.id));
      } else if (questionSource === 'bookmarked') {
        pool = pool.filter((q) => studyData.bookmarks.includes(q.id));
      }
    } else if (activeSubject === 'imk') {
      if (questionSource === 'bank_b') {
        pool = pool.filter((q) => q.type === 'multiple_choice');
      } else if (questionSource === 'google_docs') {
        pool = pool.filter((q) => q.type === 'essay');
      } else if (questionSource === 'core') {
        pool = pool.filter((q) => q.type === 'true_false' || q.type === 'cloze');
      } else if (questionSource === 'unattempted') {
        pool = pool.filter((q) => !studyData.completedQuestions[q.id]);
      } else if (questionSource === 'wrong') {
        pool = pool.filter((q) => studyData.wrongQuestionIds.includes(q.id));
      } else if (questionSource === 'bookmarked') {
        pool = pool.filter((q) => studyData.bookmarks.includes(q.id));
      }
    } else {
      if (questionSource === 'google_docs') {
        pool = pool.filter((q) => q.id.startsWith('q-bode-'));
      } else if (questionSource === 'bank_b') {
        pool = pool.filter((q) => q.id.startsWith('q-tnb-'));
      } else if (questionSource === 'core') {
        pool = pool.filter((q) => q.id.startsWith('q-ch'));
      } else if (questionSource === 'unattempted') {
        pool = pool.filter((q) => !studyData.completedQuestions[q.id]);
      } else if (questionSource === 'wrong') {
        pool = pool.filter((q) => studyData.wrongQuestionIds.includes(q.id));
      } else if (questionSource === 'bookmarked') {
        pool = pool.filter((q) => studyData.bookmarks.includes(q.id));
      }
    }

    if (pool.length === 0) {
      pool = currentQuestions.filter((q) => selectedChapters.includes(q.chapterId) && selectedTypes.includes(q.type));
    }

    let selected: Question[] = [];

    selectedTypes.forEach((t) => {
      const desired = perTypeCounts[t] ?? 0;
      if (desired > 0) {
        const typePool = pool.filter((q) => q.type === t).sort(() => Math.random() - 0.5);
        selected.push(...typePool.slice(0, Math.min(desired, typePool.length)));
      }
    });

    if (selected.length === 0) {
      const fallback = pool.sort(() => Math.random() - 0.5);
      selected = fallback.slice(0, Math.min(10, fallback.length));
    } else {
      selected = selected.sort(() => Math.random() - 0.5);
    }

    const randomizedExamQuestions = randomizeQuestions(selected);

    setExamQuestions(randomizedExamQuestions);
    setCurrentIdx(0);
    setAnswers({});
    setTimeLeftSeconds(timeLimitMinutes > 0 ? timeLimitMinutes * 60 : 0);
    setExamStatus('taking');
  };

  const handleForceSubmit = async () => {
    if (examStatus !== 'taking') return;
    setExamStatus('submitting');
    setIsGradingEssays(true);

    let totalScore = 0;
    const gradedAnswers: Record<string, PlayerAnswer> = { ...answers };

    examQuestions.forEach((q) => {
      const a = gradedAnswers[q.id] || { questionId: q.id, type: q.type };

      if (q.type === 'multiple_choice') {
        const correct =
          a.selectedOptionText !== undefined && q.options && q.correctOptionIndex !== undefined
            ? a.selectedOptionText === q.options[q.correctOptionIndex]
            : a.selectedOption === q.correctOptionIndex;
        a.isCorrect = Boolean(correct);
        a.score = correct ? 1 : 0;
        totalScore += a.score;
      } else if (q.type === 'true_false') {
        const correct = a.selectedBool === q.correctBool;
        a.isCorrect = correct;
        a.score = correct ? 1 : 0;
        totalScore += a.score;
      } else if (q.type === 'cloze') {
        const blanks = q.clozeBlanks || [];
        let correctBlanks = 0;
        blanks.forEach((b) => {
          const userVal = (a.clozeAnswers?.[b.id] || '').trim().toLowerCase();
          const valid = [b.answer, ...(b.acceptableAnswers || [])].map((s) => s.trim().toLowerCase());
          if (valid.includes(userVal)) correctBlanks++;
        });
        const ratio = blanks.length > 0 ? correctBlanks / blanks.length : 0;
        a.score = Math.round(ratio * 10) / 10;
        a.isCorrect = ratio >= 0.8;
        totalScore += a.score;
      }
      gradedAnswers[q.id] = a;
    });

    const essayQuestions = examQuestions.filter((q) => q.type === 'essay');
    for (const eq of essayQuestions) {
      const a = gradedAnswers[eq.id] || { questionId: eq.id, type: 'essay' };
      const studentText = a.essayText || '';

      if (studentText.trim()) {
        try {
          const res = await fetch(getApiUrl('/api/grade-essay'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              questionTitle: stripQuestionNumberPrefix(eq.title),
              questionPrompt: eq.content,
              modelAnswer: eq.modelAnswer || '',
              legalGround: eq.legalGround || '',
              studentAnswer: studentText,
            }),
          });
          const data = await res.json();
          if (data.success && data.evaluation) {
            a.geminiReview = data.evaluation;
            a.score = Number(data.evaluation.score) || 0;
            totalScore += a.score / 2;
          }
        } catch (e) {
          console.error('Failed to grade exam essay with Gemini:', e);
        }
      } else {
        a.geminiReview = {
          score: 0,
          legal_basis_evaluation: 'Chưa làm bài tự luận.',
          argument_evaluation: 'Không có lập luận.',
          feedback: 'Thí sinh bỏ trống câu hỏi này.',
          suggested_answer: eq.modelAnswer || '',
        };
        a.score = 0;
      }
      gradedAnswers[eq.id] = a;
    }

    const finalScore = Math.min(10, Math.round((totalScore / (examQuestions.length || 1)) * 10 * 10) / 10);
    setExamScore(finalScore);
    setAnswers(gradedAnswers);
    setIsGradingEssays(false);
    setExamStatus('result');

    if (finalScore >= 7.0) {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
      });
    }

    const updatedCompleted = { ...studyData.completedQuestions };
    const updatedWrongs = [...studyData.wrongQuestionIds];

    examQuestions.forEach((q) => {
      const a = gradedAnswers[q.id];
      const isCorrect = a?.isCorrect || (a?.score !== undefined && a.score >= 5);
      updatedCompleted[q.id] = {
        score: a?.score || 0,
        lastAttemptAt: Date.now(),
        isCorrect: Boolean(isCorrect),
      };
      if (!isCorrect && !updatedWrongs.includes(q.id)) {
        updatedWrongs.push(q.id);
      }
    });

    onUpdateStudyData({
      ...studyData,
      completedQuestions: updatedCompleted,
      wrongQuestionIds: updatedWrongs,
    });
  };

  handleForceSubmitRef.current = handleForceSubmit;

  const currentQ = examQuestions[currentIdx];
  const answeredCount = Object.keys(answers).filter((qid) => {
    const a = answers[qid];
    if (!a) return false;
    if (a.selectedOption !== undefined) return true;
    if (a.selectedBool !== undefined) return true;
    if (a.essayText?.trim()) return true;
    if (a.clozeAnswers && Object.keys(a.clozeAnswers).length > 0) return true;
    return false;
  }).length;

  const unansweredCount = examQuestions.length - answeredCount;

  const formatTimer = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const totalExamQuestionsCount = selectedTypes.reduce(
    (acc, t) => acc + (perTypeCounts[t] || 0),
    0
  );

  const sourceOptions =
    activeSubject === 'gdtmqt'
      ? [
          { id: 'all', label: `Toàn bộ ngân hàng GDTMQT (${currentQuestions.length} câu)` },
          { id: 'bank_b', label: `Trắc nghiệm (${currentQuestions.filter((q) => q.type === 'multiple_choice').length} câu)` },
          { id: 'google_docs', label: `Tự luận và tình huống (${currentQuestions.filter((q) => q.type === 'essay').length} câu)` },
          { id: 'core', label: `Đúng/Sai và Điền từ (${currentQuestions.filter((q) => q.type === 'true_false' || q.type === 'cloze').length} câu)` },
          { id: 'unattempted', label: 'Chỉ câu chưa làm' },
          { id: 'wrong', label: 'Câu từng làm sai' },
          { id: 'bookmarked', label: 'Câu đã lưu' },
        ]
      : activeSubject === 'tma301'
      ? [
          { id: 'all', label: `Toàn bộ ngân hàng TMA301 (${currentQuestions.length} câu)` },
          { id: 'bank_b', label: `Trắc nghiệm (${currentQuestions.filter((q) => q.type === 'multiple_choice').length} câu)` },
          { id: 'google_docs', label: `Tự luận và tình huống (${currentQuestions.filter((q) => q.type === 'essay').length} câu)` },
          { id: 'core', label: `Câu vận dụng nâng cao (${currentQuestions.filter((q) => q.difficulty === 'hard').length} câu)` },
          { id: 'unattempted', label: 'Chỉ câu chưa làm' },
          { id: 'wrong', label: 'Câu từng làm sai' },
          { id: 'bookmarked', label: 'Câu đã lưu' },
        ]
      : activeSubject === 'imk'
      ? [
          { id: 'all', label: `Toàn bộ ngân hàng IMK (${currentQuestions.length} câu)` },
          { id: 'bank_b', label: `Trắc nghiệm (${currentQuestions.filter((q) => q.type === 'multiple_choice').length} câu)` },
          { id: 'google_docs', label: `Tự luận tình huống (${currentQuestions.filter((q) => q.type === 'essay').length} câu)` },
          { id: 'core', label: `Đúng/Sai và Điền từ (${currentQuestions.filter((q) => q.type === 'true_false' || q.type === 'cloze').length} câu)` },
          { id: 'unattempted', label: 'Chỉ câu chưa làm' },
          { id: 'wrong', label: 'Câu từng làm sai' },
          { id: 'bookmarked', label: 'Câu đã lưu' },
        ]
      : [
          { id: 'all', label: `Tất cả ngân hàng (${currentQuestions.length} câu)` },
          { id: 'bank_b', label: 'Trắc nghiệm B (107 câu)' },
          { id: 'google_docs', label: 'Đề thi Google Docs (113 câu)' },
          { id: 'core', label: '57 câu trọng tâm theo chương' },
          { id: 'unattempted', label: 'Chỉ câu chưa làm' },
          { id: 'wrong', label: 'Câu từng làm sai' },
          { id: 'bookmarked', label: 'Câu đã lưu' },
        ];

  const examPresets =
    activeSubject === 'gdtmqt'
      ? [
          {
            title: 'Đề tổng hợp toàn diện GDTMQT',
            desc: '20 câu trắc nghiệm, 5 câu Đúng/Sai, 3 câu điền từ và 2 câu tự luận trên cả 4 chương.',
            action: () => {
              setSelectedTypes(['multiple_choice', 'true_false', 'cloze', 'essay']);
              setPerTypeCounts({ multiple_choice: 20, true_false: 5, cloze: 3, essay: 2 });
              setSelectedChapters(['ch1', 'ch2', 'ch3', 'ch4']);
              setQuestionSource('all');
              setTimeLimitMinutes(60);
            },
          },
          {
            title: 'Chuyên sâu Incoterms 2020 và tính giá (Chương 2)',
            desc: '20 câu trọng tâm về 11 quy tắc Incoterms 2020, chuyển rủi ro, bảo hiểm ICC và giá FOB/CIF.',
            action: () => {
              setSelectedTypes(['multiple_choice', 'true_false', 'cloze']);
              setPerTypeCounts({ multiple_choice: 14, true_false: 3, cloze: 3, essay: 0 });
              setSelectedChapters(['ch2']);
              setQuestionSource('all');
              setTimeLimitMinutes(30);
            },
          },
          {
            title: 'Hợp đồng mua bán quốc tế và thanh toán L/C (Chương 1 và 3)',
            desc: '18 câu về CISG 1980, chào hàng, gia công, điều khoản hợp đồng và UCP 600.',
            action: () => {
              setSelectedTypes(['multiple_choice', 'true_false', 'essay']);
              setPerTypeCounts({ multiple_choice: 14, true_false: 2, cloze: 0, essay: 2 });
              setSelectedChapters(['ch1', 'ch3']);
              setQuestionSource('all');
              setTimeLimitMinutes(40);
            },
          },
          {
            title: 'Thực hiện hợp đồng ngoại thương và vận đơn (Chương 4)',
            desc: '15 câu về quy trình xuất nhập khẩu, vận đơn đường biển B/L, C/O và giám định tổn thất.',
            action: () => {
              setSelectedTypes(['multiple_choice', 'essay']);
              setPerTypeCounts({ multiple_choice: 13, true_false: 0, cloze: 0, essay: 2 });
              setSelectedChapters(['ch4']);
              setQuestionSource('all');
              setTimeLimitMinutes(25);
            },
          },
          {
            title: 'Ôn tập lại các câu đã lưu hoặc làm sai',
            desc: 'Tập trung củng cố những câu hỏi cần xem lại trong ngân hàng GDTMQT.',
            action: () => {
              setSelectedTypes(['multiple_choice', 'true_false', 'cloze', 'essay']);
              setPerTypeCounts({ cloze: 2, multiple_choice: 8, true_false: 2, essay: 1 });
              setQuestionSource(studyData.wrongQuestionIds.length > 0 ? 'wrong' : 'bookmarked');
              setTimeLimitMinutes(0);
            },
          },
        ]
      : activeSubject === 'tma301'
      ? [
          {
            title: 'Đề tổng hợp toàn diện TMA301',
            desc: '25 câu trắc nghiệm và 2 câu tự luận định lượng phủ toàn bộ 7 chương.',
            action: () => {
              setSelectedTypes(['multiple_choice', 'essay']);
              setPerTypeCounts((prev) => ({ ...prev, multiple_choice: 25, essay: 2 }));
              setSelectedChapters(['ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6', 'ch7']);
              setQuestionSource('all');
              setTimeLimitMinutes(60);
            },
          },
          {
            title: 'Chuyên sâu thuế quan và bảo hộ (Chương 4 và 5)',
            desc: '15 câu trọng tâm về thuế quan, ERP, hạn ngạch TRQ và phòng vệ thương mại.',
            action: () => {
              setSelectedTypes(['multiple_choice', 'essay']);
              setPerTypeCounts((prev) => ({ ...prev, multiple_choice: 13, essay: 2 }));
              setSelectedChapters(['ch4', 'ch5']);
              setQuestionSource('all');
              setTimeLimitMinutes(35);
            },
          },
          {
            title: 'Đề luyện nhanh lý thuyết thương mại và WTO (15 phút)',
            desc: '12 câu trắc nghiệm tổng hợp Chương 1, 2 và 3 để rèn tốc độ phản xạ.',
            action: () => {
              setSelectedTypes(['multiple_choice']);
              setPerTypeCounts((prev) => ({ ...prev, multiple_choice: 12, essay: 0 }));
              setSelectedChapters(['ch1', 'ch2', 'ch3']);
              setQuestionSource('all');
              setTimeLimitMinutes(15);
            },
          },
          {
            title: 'Phân tích tình huống và tranh chấp WTO',
            desc: 'Tập trung phân tích Điều III, XX GATT, Zeroing, Incoterms và thanh toán L/C.',
            action: () => {
              setSelectedTypes(['essay', 'multiple_choice']);
              setPerTypeCounts({ cloze: 0, multiple_choice: 6, true_false: 0, essay: 3 });
              setSelectedChapters(['ch1', 'ch5', 'ch7']);
              setQuestionSource('all');
              setTimeLimitMinutes(45);
            },
          },
          {
            title: 'Ôn tập lại các câu đã lưu hoặc làm sai',
            desc: 'Lọc riêng các câu hỏi cần củng cố trong ngân hàng TMA301.',
            action: () => {
              setSelectedTypes(['multiple_choice', 'essay']);
              setPerTypeCounts({ cloze: 0, multiple_choice: 8, true_false: 0, essay: 2 });
              setQuestionSource(studyData.wrongQuestionIds.length > 0 ? 'wrong' : 'bookmarked');
              setTimeLimitMinutes(0);
            },
          },
        ]
      : activeSubject === 'imk'
      ? [
          {
            title: 'Đề tổng hợp toàn diện IMK',
            desc: '18 câu trắc nghiệm và 2 câu tự luận phân tích đa chương.',
            action: () => {
              setSelectedTypes(['multiple_choice', 'essay']);
              setPerTypeCounts((prev) => ({ ...prev, multiple_choice: 18, essay: 2 }));
              setSelectedChapters(['ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6']);
              setQuestionSource('all');
              setTimeLimitMinutes(45);
            },
          },
          {
            title: 'Chuyên sâu chiến lược thâm nhập và 4P (Chương 4 và 5)',
            desc: '15 câu trọng tâm về phương thức thâm nhập, chuẩn hóa, thích nghi và định giá.',
            action: () => {
              setSelectedTypes(['multiple_choice', 'essay', 'cloze']);
              setPerTypeCounts((prev) => ({ ...prev, multiple_choice: 12, essay: 1, cloze: 2 }));
              setSelectedChapters(['ch4', 'ch5']);
              setQuestionSource('all');
              setTimeLimitMinutes(30);
            },
          },
          {
            title: 'Đề luyện nhanh IMK (15 phút)',
            desc: '10 câu tổng hợp trắc nghiệm, điền khuyết và Đúng/Sai rèn phản xạ nhanh.',
            action: () => {
              setSelectedTypes(['cloze', 'multiple_choice', 'true_false']);
              setPerTypeCounts((prev) => ({ ...prev, cloze: 2, multiple_choice: 6, true_false: 2 }));
              setSelectedChapters(['ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6']);
              setQuestionSource('all');
              setTimeLimitMinutes(15);
            },
          },
          {
            title: 'Tình huống thực tiễn và phân tích thất bại thâm nhập',
            desc: 'Tập trung phân tích bài học thích ứng văn hóa và thị trường bản địa.',
            action: () => {
              setSelectedTypes(['essay', 'multiple_choice']);
              setPerTypeCounts({ cloze: 0, multiple_choice: 5, true_false: 0, essay: 2 });
              setSelectedChapters(['ch2', 'ch4', 'ch6']);
              setQuestionSource('all');
              setTimeLimitMinutes(35);
            },
          },
          {
            title: 'Ôn tập lại các câu đã lưu hoặc làm sai',
            desc: 'Lọc riêng các câu hỏi cần củng cố trong bộ đề IMK.',
            action: () => {
              setSelectedTypes(['multiple_choice', 'true_false', 'cloze', 'essay']);
              setPerTypeCounts({ cloze: 2, multiple_choice: 5, true_false: 2, essay: 1 });
              setQuestionSource(studyData.wrongQuestionIds.length > 0 ? 'wrong' : 'bookmarked');
              setTimeLimitMinutes(0);
            },
          },
        ]
      : [
          {
            title: 'Chuyên đề Trắc nghiệm B (107 câu)',
            desc: '20 câu trắc nghiệm và 2 câu tự luận chọn lọc từ đề cương trọng tâm.',
            action: () => {
              setSelectedTypes(['multiple_choice', 'essay']);
              setPerTypeCounts((prev) => ({ ...prev, multiple_choice: 20, essay: 2 }));
              setSelectedChapters(['ch1', 'ch2', 'ch3', 'ch4', 'ch5']);
              setQuestionSource('bank_b');
              setTimeLimitMinutes(40);
            },
          },
          {
            title: 'Trọn bộ đề thi Google Docs (113 câu)',
            desc: '15 câu trắc nghiệm và 5 câu tự luận từ ngân hàng đề thi SHTT chuẩn.',
            action: () => {
              setSelectedTypes(['multiple_choice', 'essay']);
              setPerTypeCounts((prev) => ({ ...prev, multiple_choice: 15, essay: 5 }));
              setSelectedChapters(['ch1', 'ch2', 'ch3', 'ch4', 'ch5']);
              setQuestionSource('google_docs');
              setTimeLimitMinutes(60);
            },
          },
          {
            title: 'Đề luyện nhanh 15 phút',
            desc: '10 câu tổng hợp trắc nghiệm và điền khuyết rèn tốc độ xử lý điều luật.',
            action: () => {
              setSelectedTypes(['cloze', 'multiple_choice']);
              setPerTypeCounts((prev) => ({ ...prev, cloze: 4, multiple_choice: 6 }));
              setSelectedChapters(['ch1', 'ch2', 'ch3', 'ch4', 'ch5']);
              setQuestionSource('all');
              setTimeLimitMinutes(15);
            },
          },
          {
            title: 'Chuyên sâu Quyền tác giả (Chương 2)',
            desc: '10 câu tập trung tác phẩm, tác giả, quyền nhân thân, quyền tài sản và tự luận.',
            action: () => {
              setSelectedTypes(['cloze', 'multiple_choice', 'true_false', 'essay']);
              setPerTypeCounts({ cloze: 2, multiple_choice: 5, true_false: 2, essay: 1 });
              setSelectedChapters(['ch2']);
              setTimeLimitMinutes(30);
            },
          },
          {
            title: 'Chuyên sâu Quyền sở hữu công nghiệp (Chương 3)',
            desc: '15 câu về sáng chế, kiểu dáng công nghiệp, nhãn hiệu và chỉ dẫn địa lý.',
            action: () => {
              setSelectedTypes(['cloze', 'multiple_choice', 'true_false', 'essay']);
              setPerTypeCounts({ cloze: 2, multiple_choice: 8, true_false: 3, essay: 2 });
              setSelectedChapters(['ch3']);
              setTimeLimitMinutes(30);
            },
          },
          {
            title: 'Ôn tập lại các câu đã lưu hoặc làm sai',
            desc: 'Lọc riêng các câu hỏi từng làm sai hoặc đã đánh dấu để ôn kỹ hơn.',
            action: () => {
              setSelectedTypes(['multiple_choice', 'true_false', 'cloze', 'essay']);
              setPerTypeCounts({ cloze: 2, multiple_choice: 5, true_false: 2, essay: 1 });
              setQuestionSource(studyData.wrongQuestionIds.length > 0 ? 'wrong' : 'bookmarked');
              setTimeLimitMinutes(0);
            },
          },
        ];

  const subjectExamTitle =
    activeSubject === 'gdtmqt'
      ? 'Luyện thi GDTMQT'
      : activeSubject === 'tma301'
      ? 'Luyện thi TMA301'
      : activeSubject === 'imk'
      ? 'Luyện thi IMK'
      : 'Luyện thi SHTT';

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* ================= 1. EXAM CONFIGURATION ================= */}
        {examStatus === 'config' && (
          <div className="space-y-6">
            {/* Direct Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-6 border-b border-[var(--border-hairline)]">
              <div className="space-y-1.5 max-w-[65ch]">
                <h1 className="type-page-title text-[var(--ink-primary)]">{subjectExamTitle}</h1>
                <p className="type-body text-[var(--ink-muted)]">
                  Tùy chỉnh cấu trúc đề thi, phạm vi chương và thời gian làm bài trước khi bắt đầu.
                </p>
              </div>
              <div className="type-sm text-[var(--ink-muted)] tabular-nums shrink-0">
                Ngân hàng {currentQuestions.length} câu hỏi · Đề hiện tại {totalExamQuestionsCount} câu
              </div>
            </div>

            {/* Single-elevation 2-Column Editorial Config Sheet */}
            <div className="bg-[var(--surface-primary)] border border-[var(--border-hairline)] rounded-2xl overflow-hidden">
              <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-hairline)]">
                {/* Left Column: Custom Exam Structure */}
                <div className="lg:col-span-7 p-6 sm:p-8 space-y-7">
                  {/* Time Limit Segmented Control */}
                  <div className="space-y-2.5">
                    <h2 className="type-heading text-[var(--ink-primary)]">Cấu hình đề thi</h2>
                    <div className="pt-1 space-y-2">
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
                          const isSelected = timeLimitMinutes === item.m;
                          return (
                            <button
                              key={item.m}
                              type="button"
                              role="radio"
                              aria-checked={isSelected}
                              onClick={() => setTimeLimitMinutes(item.m)}
                              className={`py-2 px-2.5 rounded-lg type-sm font-semibold whitespace-nowrap transition-colors duration-150 ease-out tabular-nums ${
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
                  </div>

                  {/* Question Source Dropdown */}
                  <div className="space-y-2 pt-6 border-t border-[var(--border-hairline)]">
                    <label
                      htmlFor="exam-source-select"
                      className="block type-sm font-semibold text-[var(--ink-primary)]"
                    >
                      Nguồn câu hỏi
                    </label>
                    <select
                      id="exam-source-select"
                      value={questionSource}
                      onChange={(e) => setQuestionSource(e.target.value as typeof questionSource)}
                      className="w-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] rounded-xl px-3.5 py-2.5 type-body text-[var(--ink-primary)] focus:bg-[var(--surface-primary)] focus:border-[var(--accent-primary)] transition-colors duration-150 ease-out"
                    >
                      {sourceOptions.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Question Types & Per-Type Counts (Hairline List, Zero Nested Cards) */}
                  <div className="space-y-3 pt-6 border-t border-[var(--border-hairline)]">
                    <div className="flex items-center justify-between gap-4">
                      <h3 className="type-body font-semibold text-[var(--ink-primary)] font-body">
                        Dạng câu hỏi và số lượng
                      </h3>
                      <span className="type-sm text-[var(--ink-muted)] tabular-nums">
                        Tổng {totalExamQuestionsCount} câu · {selectedTypes.length}/4 dạng
                      </span>
                    </div>

                    <div className="divide-y divide-[var(--border-hairline)]">
                      {[
                        { id: 'multiple_choice' as QuestionType, label: 'Trắc nghiệm', desc: '4 phương án lựa chọn', max: 50 },
                        { id: 'essay' as QuestionType, label: 'Tự luận tình huống', desc: 'Chấm tự động bằng AI', max: 10 },
                        { id: 'true_false' as QuestionType, label: 'Đúng / Sai', desc: 'Nhận định kèm căn cứ', max: 7 },
                        { id: 'cloze' as QuestionType, label: 'Điền khuyết', desc: 'Điền từ khóa điều luật', max: 5 },
                      ].map((item) => {
                        const isEnabled = selectedTypes.includes(item.id);
                        const count = perTypeCounts[item.id] ?? 0;
                        return (
                          <div
                            key={item.id}
                            className={`py-3.5 flex items-center justify-between gap-4 transition-opacity duration-150 ${
                              isEnabled ? 'opacity-100' : 'opacity-55'
                            }`}
                          >
                            <label className="flex items-start gap-3 cursor-pointer select-none min-w-0">
                              <input
                                type="checkbox"
                                checked={isEnabled}
                                onChange={() => toggleType(item.id)}
                                className="mt-1 w-4 h-4 rounded border-[var(--border-strong)] text-[var(--accent-primary)] focus:ring-[var(--accent-primary)]"
                              />
                              <span className="min-w-0">
                                <span className="block type-body font-medium text-[var(--ink-primary)]">
                                  {item.label}
                                </span>
                                <span className="block type-sm text-[var(--ink-muted)]">
                                  {item.desc}
                                </span>
                              </span>
                            </label>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                disabled={!isEnabled || count <= 0}
                                onClick={() =>
                                  setPerTypeCounts((prev) => ({
                                    ...prev,
                                    [item.id]: Math.max(0, count - 1),
                                  }))
                                }
                                aria-label={`Giảm số câu ${item.label}`}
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
                                aria-label={`Số câu ${item.label}`}
                                onChange={(e) => {
                                  const val = Math.max(0, Math.min(item.max, parseInt(e.target.value, 10) || 0));
                                  setPerTypeCounts((prev) => ({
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
                                  setPerTypeCounts((prev) => ({
                                    ...prev,
                                    [item.id]: Math.min(item.max, count + 1),
                                  }))
                                }
                                aria-label={`Tăng số câu ${item.label}`}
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

                  {/* Chapter Scope Checklist */}
                  <div className="space-y-3 pt-6 border-t border-[var(--border-hairline)]">
                    <div className="flex items-center justify-between gap-4">
                      <h3 className="type-body font-semibold text-[var(--ink-primary)] font-body">
                        Phạm vi chương
                      </h3>
                      <span className="type-sm text-[var(--ink-muted)] tabular-nums">
                        Đã chọn {selectedChapters.length}/{currentChapters.length} chương
                      </span>
                    </div>

                    <div className="divide-y divide-[var(--border-hairline)]">
                      {currentChapters.map((chap) => {
                        const isChecked = selectedChapters.includes(chap.id);
                        const chapCount = currentQuestions.filter((q) => q.chapterId === chap.id).length;
                        return (
                          <label
                            key={chap.id}
                            className="flex items-center justify-between gap-3 py-2.5 cursor-pointer hover:text-[var(--accent-primary)] transition-colors duration-150"
                          >
                            <span className="flex items-center gap-3 min-w-0">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleChapter(chap.id)}
                                className="w-4 h-4 rounded border-[var(--border-strong)] text-[var(--accent-primary)] focus:ring-[var(--accent-primary)] shrink-0"
                              />
                              <span
                                className={`type-sm truncate ${
                                  isChecked
                                    ? 'text-[var(--ink-primary)] font-medium'
                                    : 'text-[var(--ink-muted)]'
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
                </div>

                {/* Right Column: Curated Presets & Notes */}
                <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-6 bg-[var(--surface-primary)]">
                  <div className="space-y-5">
                    <div className="space-y-1">
                      <h2 className="type-heading text-[var(--ink-primary)]">Đề thi mẫu gợi ý</h2>
                      <p className="type-sm text-[var(--ink-muted)]">
                        Chọn nhanh một bộ cấu hình sẵn để điền tự động sang cột bên trái.
                      </p>
                    </div>

                    <div className="divide-y divide-[var(--border-hairline)]">
                      {examPresets.map((preset, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={preset.action}
                          className="w-full text-left py-4 first:pt-1 last:pb-1 group transition-colors duration-150 ease-out"
                        >
                          <div className="flex items-baseline justify-between gap-3">
                            <span className="type-body font-semibold text-[var(--ink-primary)] group-hover:text-[var(--accent-primary)] transition-colors duration-150">
                              {preset.title}
                            </span>
                            <span className="type-sm font-semibold text-[var(--accent-primary)] shrink-0 opacity-80 group-hover:opacity-100">
                              Áp dụng
                            </span>
                          </div>
                          <p className="type-sm text-[var(--ink-muted)] mt-1">{preset.desc}</p>
                        </button>
                      ))}
                    </div>

                    <div className="pt-5 border-t border-[var(--border-hairline)] space-y-2">
                      <h3 className="type-body font-semibold text-[var(--ink-primary)] font-body">
                        Hỗ trợ trong quá trình thi
                      </h3>
                      <ul className="list-disc pl-5 space-y-1.5 type-body text-[var(--ink-secondary)]">
                        <li>Tự luận được chấm theo ba tiêu chí: căn cứ pháp lý, lập luận và kết luận.</li>
                        <li>Hỗ trợ đọc câu hỏi bằng giọng nói và phóng to chữ ngay trong bài thi.</li>
                        <li>Có thể chuyển sang chế độ không giới hạn thời gian để luyện tập sâu.</li>
                      </ul>
                    </div>
                  </div>

                  {/* Single Primary CTA */}
                  <div className="pt-5 border-t border-[var(--border-hairline)]">
                    <button
                      type="button"
                      onClick={handleStartExam}
                      className="w-full py-3 px-6 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white type-body font-semibold transition-colors duration-150 ease-out flex items-center justify-center gap-2 tabular-nums"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>
                        Bắt đầu làm bài ({totalExamQuestionsCount} câu ·{' '}
                        {timeLimitMinutes > 0 ? `${timeLimitMinutes} phút` : 'Không giới hạn'})
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= 2. TAKING EXAM ================= */}
        {examStatus === 'taking' && currentQ && (
          <div className="flex flex-col lg:flex-row gap-6 lg:items-start">
            {/* Fixed Left Sidebar: Timer, Question List & Submit */}
            <aside
              aria-label="Bảng điều khiển bài thi"
              className="w-full lg:w-72 xl:w-80 shrink-0 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6.5rem)] bg-[var(--surface-primary)] border border-[var(--border-hairline)] rounded-2xl shadow-[0_12px_32px_rgba(15,23,42,0.06)] flex flex-col overflow-hidden"
            >
              {/* Timer & Progress */}
              <div className="p-4 sm:p-5 border-b border-[var(--border-hairline)] space-y-3 shrink-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="type-sm font-semibold text-[var(--ink-muted)]">
                    Thời gian
                  </span>
                  <div
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg type-sm font-semibold tabular-nums ${
                      timeLimitMinutes > 0 && timeLeftSeconds <= 60
                        ? 'bg-[var(--semantic-danger-bg)] text-[var(--semantic-danger)]'
                        : 'bg-[var(--surface-subtle)] text-[var(--ink-primary)]'
                    }`}
                  >
                    <Clock className="w-4 h-4 shrink-0 text-[var(--accent-primary)]" />
                    <span>{formatTimer(timeLeftSeconds)}</span>
                    {timeLimitMinutes === 0 && (
                      <span className="text-[var(--ink-muted)] font-normal ml-1">Tự do</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 type-sm tabular-nums">
                  <span className="font-semibold text-[var(--ink-primary)]">
                    Câu {currentIdx + 1} / {examQuestions.length}
                  </span>
                  <span className="text-[var(--ink-muted)]">
                    Đã trả lời {answeredCount}/{examQuestions.length}
                  </span>
                </div>
              </div>

              {/* Question List Palette */}
              <div className="p-4 sm:p-5 overflow-y-auto overscroll-contain space-y-3 flex-1">
                <div className="type-sm font-semibold text-[var(--ink-primary)]">
                  Danh sách câu hỏi
                </div>
                <div className="grid grid-cols-5 sm:grid-cols-8 lg:grid-cols-5 gap-1.5">
                  {examQuestions.map((q, idx) => {
                    const a = answers[q.id];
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
                        onClick={() => setCurrentIdx(idx)}
                        aria-label={`Câu ${idx + 1}`}
                        aria-current={currentIdx === idx ? 'step' : undefined}
                        className={`h-9 rounded-lg type-sm font-semibold tabular-nums transition-colors duration-150 ease-out border ${
                          currentIdx === idx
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

              {/* Submit Action */}
              <div className="p-4 sm:p-5 border-t border-[var(--border-hairline)] shrink-0">
                <button
                  type="button"
                  onClick={() => setShowSubmitWarning(true)}
                  className="w-full py-2.5 px-4 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white type-sm font-semibold transition-colors duration-150 ease-out whitespace-nowrap"
                >
                  Nộp bài thi
                </button>
              </div>
            </aside>

            {/* Right Pane: Only Active Question */}
            <div className="flex-1 min-w-0">
              <div className="bg-[var(--surface-primary)] border border-[var(--border-hairline)] rounded-2xl p-6 sm:p-9 space-y-6">
                <div className="flex items-start justify-between gap-4 pb-5 border-b border-[var(--border-hairline)]">
                  <div className="space-y-1.5 min-w-0">
                    <h2
                      className={`font-display font-bold text-[var(--ink-primary)] whitespace-pre-line leading-snug ${
                        largeFont ? 'text-[1.4rem]' : 'type-heading'
                      }`}
                    >
                      {stripQuestionNumberPrefix(currentQ.title)}
                    </h2>
                    <p className="type-sm text-[var(--ink-muted)]">
                      Câu {currentIdx + 1}/{examQuestions.length} · {QUESTION_TYPE_LABELS[currentQ.type]}
                      {currentQ.lawReference ? ` · ${currentQ.lawReference}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        handleToggleSpeak(
                          isContentDuplicatedInTitle(currentQ.title, currentQ.content)
                            ? stripQuestionNumberPrefix(currentQ.title)
                            : `${stripQuestionNumberPrefix(currentQ.title)}. ${currentQ.content}`
                        )
                      }
                      className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-colors duration-150 ease-out ${
                        isSpeaking
                          ? 'bg-[var(--semantic-warn-bg)] border-[var(--semantic-warn-border)] text-[var(--semantic-warn)]'
                          : 'bg-[var(--surface-primary)] border-[var(--border-hairline)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]'
                      }`}
                      title={isSpeaking ? 'Dừng đọc giọng nói' : 'Đọc câu hỏi bằng giọng nói'}
                      aria-label={isSpeaking ? 'Dừng đọc giọng nói' : 'Đọc câu hỏi bằng giọng nói'}
                    >
                      {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => setLargeFont((prev) => !prev)}
                      className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-colors duration-150 ease-out ${
                        largeFont
                          ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-primary)]'
                          : 'bg-[var(--surface-primary)] border-[var(--border-hairline)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]'
                      }`}
                      title="Phóng to hoặc thu nhỏ cỡ chữ"
                      aria-label="Phóng to hoặc thu nhỏ cỡ chữ"
                    >
                      {largeFont ? <ZoomOut className="w-4 h-4" /> : <ZoomIn className="w-4 h-4" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const next = { ...answers };
                        delete next[currentQ.id];
                        setAnswers(next);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 h-9 rounded-lg text-[var(--ink-muted)] hover:text-[var(--semantic-danger)] hover:bg-[var(--semantic-danger-bg)] type-sm font-medium transition-colors duration-150 ease-out shrink-0"
                      title="Xóa câu trả lời hiện tại"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Làm lại</span>
                    </button>
                  </div>
                </div>

                {currentQ.content && !isContentDuplicatedInTitle(currentQ.title, currentQ.content) && (
                  <p
                    className={`text-[var(--ink-secondary)] max-w-[65ch] ${
                      largeFont ? 'text-[1.0625rem] leading-relaxed' : 'type-body'
                    }`}
                  >
                    {currentQ.content}
                  </p>
                )}

                {/* CLOZE */}
                {currentQ.type === 'cloze' && (
                  <div className="type-body text-[var(--ink-primary)] leading-loose">
                    {currentQ.clozeTemplate?.split(/(\{\{\d+\}\})/g).map((part, index) => {
                      const match = part.match(/\{\{(\d+)\}\}/);
                      if (match) {
                        const blankId = parseInt(match[1], 10);
                        const currentVal = answers[currentQ.id]?.clozeAnswers?.[blankId] || '';

                        return (
                          <input
                            key={index}
                            type="text"
                            value={currentVal}
                            onChange={(e) => {
                              const prev = answers[currentQ.id]?.clozeAnswers || {};
                              setAnswers({
                                ...answers,
                                [currentQ.id]: {
                                  questionId: currentQ.id,
                                  type: 'cloze',
                                  clozeAnswers: { ...prev, [blankId]: e.target.value },
                                },
                              });
                            }}
                            placeholder={`Ô ${blankId}`}
                            className="type-body mx-1.5 my-1 px-3 py-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--ink-primary)] focus:bg-[var(--surface-primary)] focus:border-[var(--accent-primary)] min-w-[130px] transition-colors duration-150 ease-out"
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
                      const isSelected = answers[currentQ.id]?.selectedOption === idx;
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
                            name={`exam-mcq-${currentQ.id}`}
                            checked={isSelected}
                            onChange={() => {
                              setAnswers({
                                ...answers,
                                [currentQ.id]: {
                                  questionId: currentQ.id,
                                  type: 'multiple_choice',
                                  selectedOption: idx,
                                  selectedOptionText: opt,
                                },
                              });
                            }}
                            className="mt-1 w-4 h-4 text-[var(--accent-primary)] focus:ring-[var(--accent-primary)] shrink-0"
                          />
                          <span className={largeFont ? 'text-[1.0625rem] leading-relaxed' : 'type-body'}>
                            {opt}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}

                {/* TRUE / FALSE */}
                {currentQ.type === 'true_false' && (
                  <div
                    role="radiogroup"
                    aria-label="Chọn nhận định Đúng hoặc Sai"
                    className="grid grid-cols-2 p-1 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] max-w-md"
                  >
                    <button
                      type="button"
                      role="radio"
                      aria-checked={answers[currentQ.id]?.selectedBool === true}
                      onClick={() => {
                        setAnswers({
                          ...answers,
                          [currentQ.id]: {
                            questionId: currentQ.id,
                            type: 'true_false',
                            selectedBool: true,
                          },
                        });
                      }}
                      className={`py-2.5 rounded-lg type-body font-semibold flex items-center justify-center gap-2 transition-colors duration-150 ease-out ${
                        answers[currentQ.id]?.selectedBool === true
                          ? 'bg-[var(--surface-primary)] text-[var(--accent-primary)] shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                          : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-md border type-sm font-semibold flex items-center justify-center shrink-0 transition-colors duration-150 ${
                          answers[currentQ.id]?.selectedBool === true
                            ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                            : 'bg-[var(--surface-primary)] text-[var(--ink-secondary)] border-[var(--border-hairline)]'
                        }`}
                      >
                        A
                      </span>
                      <span>Đúng</span>
                    </button>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={answers[currentQ.id]?.selectedBool === false}
                      onClick={() => {
                        setAnswers({
                          ...answers,
                          [currentQ.id]: {
                            questionId: currentQ.id,
                            type: 'true_false',
                            selectedBool: false,
                          },
                        });
                      }}
                      className={`py-2.5 rounded-lg type-body font-semibold flex items-center justify-center gap-2 transition-colors duration-150 ease-out ${
                        answers[currentQ.id]?.selectedBool === false
                          ? 'bg-[var(--surface-primary)] text-[var(--accent-primary)] shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                          : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-md border type-sm font-semibold flex items-center justify-center shrink-0 transition-colors duration-150 ${
                          answers[currentQ.id]?.selectedBool === false
                            ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                            : 'bg-[var(--surface-primary)] text-[var(--ink-secondary)] border-[var(--border-hairline)]'
                        }`}
                      >
                        B
                      </span>
                      <span>Sai</span>
                    </button>
                  </div>
                )}

                {/* ESSAY */}
                {currentQ.type === 'essay' && (
                  <div>
                    <textarea
                      rows={8}
                      value={answers[currentQ.id]?.essayText || ''}
                      onChange={(e) => {
                        setAnswers({
                          ...answers,
                          [currentQ.id]: {
                            questionId: currentQ.id,
                            type: 'essay',
                            essayText: e.target.value,
                          },
                        });
                      }}
                      placeholder="Nhập bài phân tích tự luận và viện dẫn căn cứ pháp lý của bạn..."
                      className="w-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] rounded-xl p-4 type-body text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:bg-[var(--surface-primary)] focus:border-[var(--accent-primary)] transition-colors duration-150 ease-out"
                    />
                  </div>
                )}

                {/* Navigation Footer */}
                <div className="flex items-center justify-between pt-5 border-t border-[var(--border-hairline)]">
                  <button
                    type="button"
                    onClick={() => setCurrentIdx((prev) => Math.max(0, prev - 1))}
                    disabled={currentIdx === 0}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-primary)] hover:bg-[var(--surface-subtle)] type-sm font-semibold text-[var(--ink-primary)] disabled:opacity-40 transition-colors duration-150 ease-out"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Câu trước</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCurrentIdx((prev) => Math.min(examQuestions.length - 1, prev + 1))}
                    disabled={currentIdx === examQuestions.length - 1}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-primary)] hover:bg-[var(--surface-subtle)] type-sm font-semibold text-[var(--ink-primary)] disabled:opacity-40 transition-colors duration-150 ease-out"
                  >
                    <span>Câu sau</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= 3. SUBMITTING / GRADING ================= */}
        {examStatus === 'submitting' && (
          <div className="max-w-md mx-auto bg-[var(--surface-primary)] border border-[var(--border-hairline)] rounded-2xl p-10 text-center space-y-3">
            <Loader2 className="w-7 h-7 text-[var(--accent-primary)] animate-spin mx-auto" />
            <h2 className="type-heading text-[var(--ink-primary)]">
              {isGradingEssays ? 'Đang chấm bài tự luận' : 'Đang tổng hợp kết quả'}
            </h2>
            <p className="type-sm text-[var(--ink-muted)]">
              Hệ thống đang đối chiếu đáp án và đánh giá lập luận pháp lý của bạn.
            </p>
          </div>
        )}

        {/* Confirm Submit Modal */}
        {showSubmitWarning &&
          (typeof document !== 'undefined' ? createPortal : (node: React.ReactNode) => node)(
            <div
              className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/35 backdrop-blur-xs p-4 overscroll-contain"
              onClick={() => setShowSubmitWarning(false)}
            >
              <div
                role="dialog"
                aria-modal="true"
                className="bg-[var(--surface-primary)] rounded-2xl max-w-sm w-full p-6 text-[var(--ink-primary)] space-y-5 shadow-[0_20px_48px_rgba(15,23,42,0.16)] border border-[var(--border-hairline)]"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="space-y-1.5">
                  <h3 className="type-heading text-[var(--ink-primary)]">Xác nhận nộp bài thi</h3>
                  <p className="type-body text-[var(--ink-secondary)]">
                    {unansweredCount > 0
                      ? `Bạn còn ${unansweredCount} câu chưa trả lời. Bạn vẫn muốn nộp bài ngay?`
                      : 'Bạn đã hoàn thành toàn bộ câu hỏi trong đề thi.'}
                  </p>
                </div>
                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowSubmitWarning(false)}
                    className="px-4 py-2 rounded-xl type-sm font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition-colors duration-150 ease-out"
                  >
                    Làm tiếp
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowSubmitWarning(false);
                      handleForceSubmit();
                    }}
                    className="px-5 py-2 rounded-xl type-sm font-semibold bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white transition-colors duration-150 ease-out"
                  >
                    Đồng ý nộp bài
                  </button>
                </div>
              </div>
            </div>,
            document.body
          )}

        {/* ================= 4. EXAM RESULT ================= */}
        {examStatus === 'result' && (
          <div className="max-w-5xl mx-auto space-y-6">
            <div className="bg-[var(--surface-primary)] border border-[var(--border-hairline)] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h1 className="type-page-title text-[var(--ink-primary)] tabular-nums">
                  Tổng điểm: <span className="text-[var(--accent-primary)]">{examScore} / 10.0</span>
                </h1>
                <p className="type-body text-[var(--ink-muted)] tabular-nums">
                  Đã trả lời {answeredCount} / {examQuestions.length} câu hỏi
                </p>
              </div>

              <button
                type="button"
                onClick={() => setExamStatus('config')}
                className="px-5 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white type-sm font-semibold transition-colors duration-150 ease-out shrink-0"
              >
                Tạo đề thi mới
              </button>
            </div>

            {/* Hairline-divided Solution Review: User Answer beside Explanation */}
            <div className="bg-[var(--surface-primary)] border border-[var(--border-hairline)] rounded-2xl divide-y divide-[var(--border-hairline)]">
              {examQuestions.map((q, idx) => {
                const ans = answers[q.id];
                const isCorrect = Boolean(ans?.isCorrect || (ans?.score !== undefined && ans.score >= 6.5));
                const correctMcqText =
                  q.type === 'multiple_choice' && q.correctOptionIndex !== undefined
                    ? q.options?.[q.correctOptionIndex]
                    : undefined;
                const userMcqText =
                  ans?.selectedOptionText ??
                  (ans?.selectedOption !== undefined ? q.options?.[ans.selectedOption] : undefined);

                return (
                  <div key={q.id} className="p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                      <h3 className="type-body font-semibold text-[var(--ink-primary)] font-body whitespace-pre-line">
                        Câu {idx + 1}. {stripQuestionNumberPrefix(q.title)}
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

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-[var(--border-hairline)]/70">
                      {/* Left: User's Submitted Answer */}
                      <div className="space-y-2.5">
                        <div className="type-sm font-semibold text-[var(--accent-primary)]">
                          Câu trả lời của bạn
                        </div>

                        {q.type === 'multiple_choice' && (
                          <div className="space-y-1.5">
                            <p
                              className={`type-body font-medium ${
                                !userMcqText
                                  ? 'text-[var(--ink-muted)] italic'
                                  : isCorrect
                                  ? 'text-[var(--semantic-success)]'
                                  : 'text-[var(--semantic-danger)]'
                              }`}
                            >
                              {userMcqText || '(Chưa chọn đáp án)'}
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
                              className={`type-body font-medium ${
                                ans?.selectedBool === undefined
                                  ? 'text-[var(--ink-muted)] italic'
                                  : isCorrect
                                  ? 'text-[var(--semantic-success)]'
                                  : 'text-[var(--semantic-danger)]'
                              }`}
                            >
                              {ans?.selectedBool === undefined
                                ? '(Chưa chọn đáp án)'
                                : ans.selectedBool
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
                            {(q.clozeBlanks || []).map((b) => {
                              const rawVal = ans?.clozeAnswers?.[b.id]?.trim() || '';
                              const validList = [b.answer, ...(b.acceptableAnswers || [])].map((v) =>
                                v.trim().toLowerCase()
                              );
                              const blankCorrect = rawVal !== '' && validList.includes(rawVal.toLowerCase());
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
                          <div className="space-y-2.5">
                            <p
                              className={`type-body whitespace-pre-line ${
                                ans?.essayText?.trim()
                                  ? 'text-[var(--ink-primary)]'
                                  : 'text-[var(--ink-muted)] italic'
                              }`}
                            >
                              {ans?.essayText?.trim() || '(Chưa làm bài tự luận)'}
                            </p>
                            {ans?.geminiReview && (
                              <div className="pt-2.5 border-t border-[var(--border-hairline)]/60 space-y-1">
                                <p className="type-sm font-semibold text-[var(--accent-primary)] tabular-nums">
                                  Đánh giá tự luận: {ans.geminiReview.score} / 10 điểm
                                </p>
                                <p className="type-sm text-[var(--ink-secondary)]">
                                  {ans.geminiReview.feedback}
                                </p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Right: Explanation & Legal Ground */}
                      <div className="space-y-2 md:pl-6 md:border-l md:border-[var(--border-hairline)]/70">
                        <div className="type-sm font-semibold text-[var(--semantic-success)]">
                          Lời giải thích và căn cứ
                        </div>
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
                          Căn cứ pháp lý: <span className="font-normal text-[var(--ink-secondary)]">{q.legalGround}</span>
                        </p>
                        <p className="type-body text-[var(--ink-secondary)]">{q.explanation}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
