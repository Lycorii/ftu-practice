import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import {
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Bookmark,
  BookmarkCheck,
  ArrowRight,
  Search,
  Check,
  RotateCcw,
  CheckCircle2,
  XCircle,
  SlidersHorizontal,
  Loader2,
  BookOpen,
} from 'lucide-react';
import { CHAPTERS, QUESTIONS } from '../../data/ipLawData';
import { IMK_CHAPTERS, IMK_QUESTIONS } from '../../data/imkData';
import { TMA301_CHAPTERS, TMA301_QUESTIONS } from '../../data/tma301Data';
import { GDTMQT_CHAPTERS, GDTMQT_QUESTIONS } from '../../data/gdtmqtData';
import { GDTMQT_THEORY_LIST } from '../../data/gdtmqtTheory';
import { TheoryView } from './TheoryView';
import { Question, QuestionType, ChapterId, GeminiEvaluation, SubjectId } from '../../types';
import { UserStudyData, SavedQuestionState, recordStudyItemProgress } from '../../utils/storage';
import { randomizeQuestions, isContentDuplicatedInTitle, stripQuestionNumberPrefix } from '../../utils/questionUtils';
import { AppSettings, DEFAULT_APP_SETTINGS } from '../../utils/settingsStorage';
import {
  DEFAULT_SHORTCUT_CONFIG,
  ShortcutConfig,
  formatComboLabel,
  getEffectiveCombo,
  resolveActionForEvent,
} from '../../utils/shortcutManager';
import { getApiUrl } from '../../utils/backendConfig';
import { OralFlashcardDeck } from './OralFlashcardDeck';
import { GDTMQT_ORAL_QA } from '../../data/gdtmqtOralQA';
import {
  getLastVisitedQuestion,
  saveLastVisitedQuestion,
  LastVisitedQuestion,
} from '../../utils/lastVisited';
import { FloatingResumeButton } from '../FloatingResumeButton';

interface StudyWorkspaceProps {
  studyData: UserStudyData;
  onUpdateStudyData: (newData: UserStudyData) => void;
  activeSubject?: SubjectId;
  settings?: AppSettings;
  onUpdateSettings?: (newSettings: AppSettings) => void;
  shortcutConfig?: ShortcutConfig;
  isModalOpen?: boolean;
  onOpenStudyBook?: () => void;
}

export const StudyWorkspace: React.FC<StudyWorkspaceProps> = ({
  studyData,
  onUpdateStudyData,
  activeSubject = 'shtt',
  settings = DEFAULT_APP_SETTINGS,
  onUpdateSettings,
  shortcutConfig = DEFAULT_SHORTCUT_CONFIG,
  isModalOpen = false,
  onOpenStudyBook,
}) => {
  const [gdtmqtStudyView, setGdtmqtStudyView] = useState<'questions' | 'oral_flashcards'>('questions');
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

  const [selectedChapter, setSelectedChapter] = useState<ChapterId | 'all'>('all');
  const [workspaceTab, setWorkspaceTab] = useState<'practice' | 'theory'>('practice');
  const [datasetFilter, setDatasetFilter] = useState<'all' | 'google-docs' | 'bank_b' | 'core'>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | 'easy' | 'medium' | 'hard'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [loadedChunkCount, setLoadedChunkCount] = useState<number>(1);
  const chunkSentinelRef = useRef<HTMLDivElement>(null);
  const [expandedChapters, setExpandedChapters] = useState<Record<string, boolean>>(() => {
    const map: Record<string, boolean> = {};
    currentChapters.forEach((c) => {
      map[c.id] = true;
    });
    return map;
  });

  const [selectedTypes, setSelectedTypes] = useState<QuestionType[]>([
    'multiple_choice',
    'essay',
    'true_false',
    'cloze',
  ]);
  const [perTypeCounts, setPerTypeCounts] = useState<Record<QuestionType, number>>({
    multiple_choice: 10,
    essay: 2,
    true_false: 3,
    cloze: 2,
  });
  const [selectedChapters, setSelectedChapters] = useState<ChapterId[]>(() =>
    currentChapters.map((c) => c.id)
  );
  const [limitByCount, setLimitByCount] = useState<boolean>(false);
  const [isCustomizerOpen, setIsCustomizerOpen] = useState<boolean>(false);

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

  const resetCustomization = () => {
    setSelectedTypes(['multiple_choice', 'essay', 'true_false', 'cloze']);
    setPerTypeCounts({
      multiple_choice: 10,
      essay: 2,
      true_false: 3,
      cloze: 2,
    });
    setSelectedChapters(currentChapters.map((c) => c.id));
    setSelectedChapter('all');
    setWorkspaceTab('practice');
    setDatasetFilter('all');
    setDifficultyFilter('all');
    setSearchQuery('');
    setLimitByCount(false);
  };

  const [randomizedQuestionsMap, setRandomizedQuestionsMap] = useState<Record<string, Question>>(() => {
    const map: Record<string, Question> = {};
    const shuffledList = randomizeQuestions(currentQuestions);
    shuffledList.forEach((q) => {
      map[q.id] = q;
    });
    return map;
  });

  useEffect(() => {
    const chaptersList =
      activeSubject === 'gdtmqt'
        ? GDTMQT_CHAPTERS
        : activeSubject === 'tma301'
        ? TMA301_CHAPTERS
        : activeSubject === 'imk'
        ? IMK_CHAPTERS
        : CHAPTERS;
    const questionsList =
      activeSubject === 'gdtmqt'
        ? GDTMQT_QUESTIONS
        : activeSubject === 'tma301'
        ? TMA301_QUESTIONS
        : activeSubject === 'imk'
        ? IMK_QUESTIONS
        : QUESTIONS;

    setSelectedChapters(chaptersList.map((c) => c.id));
    const exp: Record<string, boolean> = {};
    chaptersList.forEach((c) => {
      exp[c.id] = true;
    });
    setExpandedChapters(exp);
    setSelectedChapter('all');
    setWorkspaceTab('practice');
    setDatasetFilter('all');
    setDifficultyFilter('all');
    if (activeSubject !== 'gdtmqt') {
      setGdtmqtStudyView('questions');
    }

    const map: Record<string, Question> = {};
    const shuffledList = randomizeQuestions(questionsList);
    shuffledList.forEach((q) => {
      map[q.id] = q;
    });
    setRandomizedQuestionsMap(map);

    if (questionsList.length > 0) {
      activeQuestionIdRef.current = questionsList[0].id;
      prevActiveChapterIdRef.current = questionsList[0].chapterId;
      setActiveQuestionId(questionsList[0].id);
    }
    setLoadedChunkCount(1);

    // Load last visited question for the newly selected subject as a launch resume prompt
    const savedLast = getLastVisitedQuestion(activeSubject);
    if (savedLast) {
      const idx = questionsList.findIndex((q) => q.id === savedLast.questionId);
      if (idx > 0) {
        setResumeQuestionTarget({
          questionId: savedLast.questionId,
          questionIndex: idx,
          label: `Câu ${idx + 1}`,
          updatedAt: savedLast.updatedAt,
        });
      } else {
        setResumeQuestionTarget(null);
      }
    } else {
      setResumeQuestionTarget(null);
    }
    hasUserNavigatedQuestionRef.current = false;
  }, [activeSubject]);

  const filteredQuestions = useMemo(() => {
    let list = currentQuestions.map((q) => randomizedQuestionsMap[q.id] || q).filter((q) => {
      const matchChapter =
        (selectedChapter === 'all' ? selectedChapters.includes(q.chapterId) : q.chapterId === selectedChapter) &&
        selectedChapters.includes(q.chapterId);
      const matchType = selectedTypes.includes(q.type);
      const matchDataset =
        activeSubject === 'gdtmqt'
          ? datasetFilter === 'all'
            ? true
            : datasetFilter === 'bank_b'
            ? q.type === 'multiple_choice'
            : datasetFilter === 'google-docs'
            ? q.type === 'essay'
            : q.type === 'true_false' || q.type === 'cloze'
          : activeSubject === 'tma301'
          ? datasetFilter === 'all'
            ? true
            : datasetFilter === 'bank_b'
            ? q.type === 'multiple_choice'
            : datasetFilter === 'google-docs'
            ? q.type === 'essay'
            : q.difficulty === 'hard'
          : activeSubject === 'imk'
          ? datasetFilter === 'all'
            ? true
            : datasetFilter === 'bank_b'
            ? q.type === 'multiple_choice'
            : datasetFilter === 'google-docs'
            ? q.type === 'essay'
            : q.type === 'true_false' || q.type === 'cloze'
          : datasetFilter === 'all'
          ? true
          : datasetFilter === 'google-docs'
          ? q.id.startsWith('q-bode-')
          : datasetFilter === 'bank_b'
          ? q.id.startsWith('q-tnb-')
          : q.id.startsWith('q-ch');
      const matchDifficulty = difficultyFilter === 'all' || q.difficulty === difficultyFilter;
      const matchSearch =
        searchQuery.trim() === '' ||
        q.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        q.lawReference.toLowerCase().includes(searchQuery.toLowerCase()) ||
        q.content.toLowerCase().includes(searchQuery.toLowerCase());
      return matchChapter && matchType && matchDataset && matchDifficulty && matchSearch;
    });

    if (limitByCount) {
      const result: Question[] = [];
      selectedTypes.forEach((t) => {
        const desired = perTypeCounts[t] ?? 0;
        if (desired > 0) {
          const typeList = list.filter((q) => q.type === t);
          result.push(...typeList.slice(0, desired));
        }
      });
      return result;
    }

    return list;
  }, [
    currentQuestions,
    activeSubject,
    selectedChapter,
    selectedChapters,
    selectedTypes,
    datasetFilter,
    difficultyFilter,
    searchQuery,
    limitByCount,
    perTypeCounts,
    randomizedQuestionsMap,
  ]);

  const chunkSize = settings.chunkSize || 15;
  const visibleQuestions = useMemo(
    () => filteredQuestions.slice(0, loadedChunkCount * chunkSize),
    [filteredQuestions, loadedChunkCount, chunkSize]
  );

  const [activeQuestionId, setActiveQuestionId] = useState<string>(() => {
    return filteredQuestions[0]?.id || currentQuestions[0].id;
  });

  const [resumeQuestionTarget, setResumeQuestionTarget] = useState<LastVisitedQuestion | null>(() => {
    const savedLast = getLastVisitedQuestion(activeSubject);
    if (!savedLast) return null;
    const idx = currentQuestions.findIndex((q) => q.id === savedLast.questionId);
    if (idx <= 0) return null;
    return {
      questionId: savedLast.questionId,
      questionIndex: idx,
      label: `Câu ${idx + 1}`,
      updatedAt: savedLast.updatedAt,
    };
  });
  const [isScrolledDown, setIsScrolledDown] = useState(false);
  const hasUserNavigatedQuestionRef = useRef(false);

  const activeQuestionIdRef = useRef<string>(activeQuestionId);
  const pointerPosRef = useRef<{ x: number; y: number; active: boolean }>({
    x: -1,
    y: -1,
    active: false,
  });
  const isProgrammaticScrollRef = useRef<boolean>(false);
  const programmaticScrollSettleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const programmaticScrollMaxTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingScrollRafRef = useRef<number | null>(null);
  const pendingScrollRetryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevActiveChapterIdRef = useRef<ChapterId | null>(null);
  const prevDisplayModeRef = useRef(settings.displayMode);

  const activeQuestion =
    randomizedQuestionsMap[activeQuestionId] ||
    currentQuestions.find((q) => q.id === activeQuestionId) ||
    filteredQuestions[0] ||
    currentQuestions[0];

  const currentIndex = filteredQuestions.findIndex((q) => q.id === activeQuestionId);

  const savedState = studyData.questionStates?.[activeQuestionId];

  const resolveInitialSelectedOption = (
    saved: SavedQuestionState | undefined,
    q: Question | undefined
  ): number | null => {
    if (!saved || !q?.options) return null;
    if (saved.selectedOptionText) {
      const foundIdx = q.options.indexOf(saved.selectedOptionText);
      if (foundIdx >= 0) return foundIdx;
    }
    if (saved.selectedOption !== undefined && saved.selectedOption !== null) {
      if (saved.selectedOption >= 0 && saved.selectedOption < q.options.length) {
        return saved.selectedOption;
      }
    }
    return null;
  };

  const [clozeInputs, setClozeInputs] = useState<Record<number, string>>(
    () => savedState?.clozeInputs || {}
  );
  const [selectedOption, setSelectedOption] = useState<number | null>(
    () => resolveInitialSelectedOption(savedState, activeQuestion)
  );
  const [selectedBool, setSelectedBool] = useState<boolean | null>(
    () => (savedState?.selectedBool !== undefined ? savedState.selectedBool : null)
  );
  const [legalReasoningText, setLegalReasoningText] = useState(
    () => savedState?.legalReasoningText || ''
  );
  const [essayText, setEssayText] = useState(
    () => savedState?.essayText || ''
  );
  const [showResult, setShowResult] = useState(
    () => !!savedState?.showResult
  );

  const [isGrading, setIsGrading] = useState(false);
  const [geminiResult, setGeminiResult] = useState<GeminiEvaluation | null>(
    () => savedState?.geminiResult || null
  );

  const sidebarContainerRef = useRef<HTMLDivElement>(null);

  const cancelProgrammaticScrollLock = useCallback(() => {
    isProgrammaticScrollRef.current = false;
    if (programmaticScrollSettleTimerRef.current) {
      clearTimeout(programmaticScrollSettleTimerRef.current);
      programmaticScrollSettleTimerRef.current = null;
    }
    if (programmaticScrollMaxTimerRef.current) {
      clearTimeout(programmaticScrollMaxTimerRef.current);
      programmaticScrollMaxTimerRef.current = null;
    }
    if (pendingScrollRafRef.current !== null) {
      cancelAnimationFrame(pendingScrollRafRef.current);
      pendingScrollRafRef.current = null;
    }
    if (pendingScrollRetryTimerRef.current) {
      clearTimeout(pendingScrollRetryTimerRef.current);
      pendingScrollRetryTimerRef.current = null;
    }
  }, []);

  const beginProgrammaticScroll = useCallback(
    (targetId: string) => {
      cancelProgrammaticScrollLock();
      isProgrammaticScrollRef.current = true;

      const scheduleRelease = (delayMs: number) => {
        if (programmaticScrollSettleTimerRef.current) {
          clearTimeout(programmaticScrollSettleTimerRef.current);
        }
        programmaticScrollSettleTimerRef.current = setTimeout(() => {
          cancelProgrammaticScrollLock();
        }, delayMs);
      };

      programmaticScrollMaxTimerRef.current = setTimeout(() => {
        cancelProgrammaticScrollLock();
      }, 2200);

      let attempts = 0;
      const tryScroll = () => {
        const el = document.getElementById(`question-${targetId}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          // If element is already centered and fires no scroll events, release after a brief window
          scheduleRelease(260);
          return;
        }
        attempts += 1;
        if (attempts < 12) {
          pendingScrollRetryTimerRef.current = setTimeout(() => {
            pendingScrollRafRef.current = requestAnimationFrame(tryScroll);
          }, 30);
        } else {
          cancelProgrammaticScrollLock();
        }
      };

      pendingScrollRafRef.current = requestAnimationFrame(tryScroll);
    },
    [cancelProgrammaticScrollLock]
  );

  useEffect(() => {
    return () => cancelProgrammaticScrollLock();
  }, [cancelProgrammaticScrollLock]);

  const handleSelectQuestion = (id: string) => {
    hasUserNavigatedQuestionRef.current = true;
    activeQuestionIdRef.current = id;
    setActiveQuestionId(id);
    const targetQ = randomizedQuestionsMap[id] || currentQuestions.find((q) => q.id === id) || currentQuestions[0];
    const existing = studyData.questionStates?.[id];
    if (existing) {
      setClozeInputs(existing.clozeInputs || {});
      const resolvedOptIdx = resolveInitialSelectedOption(existing, targetQ);
      setSelectedOption(resolvedOptIdx);
      setSelectedBool(existing.selectedBool !== undefined ? existing.selectedBool : null);
      setLegalReasoningText(existing.legalReasoningText || '');
      setEssayText(existing.essayText || '');
      setShowResult(!!existing.showResult);
      setGeminiResult(existing.geminiResult || null);
    } else {
      setClozeInputs({});
      setSelectedOption(null);
      setSelectedBool(null);
      setLegalReasoningText('');
      setEssayText('');
      setShowResult(false);
      setGeminiResult(null);
    }

    if (settings.displayMode === 'continuous') {
      const targetIdx = filteredQuestions.findIndex((q) => q.id === id);
      if (targetIdx !== -1) {
        const requiredChunk = Math.ceil((targetIdx + 1) / chunkSize);
        if (loadedChunkCount < requiredChunk) {
          setLoadedChunkCount(requiredChunk);
        }
      }
      beginProgrammaticScroll(id);
    }
  };

  useEffect(() => {
    if (
      settings.displayMode === 'continuous' &&
      prevDisplayModeRef.current !== 'continuous' &&
      activeQuestionId
    ) {
      const targetIdx = filteredQuestions.findIndex((q) => q.id === activeQuestionId);
      if (targetIdx !== -1) {
        const requiredChunk = Math.ceil((targetIdx + 1) / chunkSize);
        if (loadedChunkCount < requiredChunk) {
          setLoadedChunkCount(requiredChunk);
        }
      }
      beginProgrammaticScroll(activeQuestionId);
    }
    prevDisplayModeRef.current = settings.displayMode;
  }, [settings.displayMode, activeQuestionId, filteredQuestions, chunkSize, loadedChunkCount, beginProgrammaticScroll]);

  useEffect(() => {
    if (!activeQuestionId) return;

    const activeQ = currentQuestions.find((q) => q.id === activeQuestionId);
    if (activeQ) {
      const chapterChanged =
        prevActiveChapterIdRef.current !== null &&
        prevActiveChapterIdRef.current !== activeQ.chapterId;
      prevActiveChapterIdRef.current = activeQ.chapterId;

      if (chapterChanged) {
        setExpandedChapters((prev) =>
          prev[activeQ.chapterId] === false ? { ...prev, [activeQ.chapterId]: true } : prev
        );
      }
    }

    const rafId = requestAnimationFrame(() => {
      const container = sidebarContainerRef.current;
      const activeEl = document.getElementById(`left-q-${activeQuestionId}`);
      if (container && activeEl) {
        const containerRect = container.getBoundingClientRect();
        const activeRect = activeEl.getBoundingClientRect();
        const margin = 28;
        const isComfortablyVisible =
          activeRect.top >= containerRect.top + margin &&
          activeRect.bottom <= containerRect.bottom - margin;

        if (!isComfortablyVisible) {
          const relativeTop = activeRect.top - containerRect.top + container.scrollTop;
          const targetScrollTop = relativeTop - container.clientHeight / 2 + activeRect.height / 2;

          container.scrollTo({
            top: Math.max(0, targetScrollTop),
            behavior: 'smooth',
          });
        }
      }
    });

    return () => cancelAnimationFrame(rafId);
  }, [activeQuestionId, currentQuestions]);

  useEffect(() => {
    if (filteredQuestions.length > 0) {
      const exists = filteredQuestions.some((q) => q.id === activeQuestionId);
      if (!exists) {
        handleSelectQuestion(filteredQuestions[0].id);
      }
    }
  }, [filteredQuestions, activeQuestionId]);

  useEffect(() => {
    const existing = studyData.questionStates?.[activeQuestion.id];
    if (existing) {
      const resolved = resolveInitialSelectedOption(existing, activeQuestion);
      setSelectedOption(resolved);
      setShowResult(!!existing.showResult);
      if (existing.clozeInputs) setClozeInputs(existing.clozeInputs);
      if (existing.selectedBool !== undefined) setSelectedBool(existing.selectedBool);
      if (existing.legalReasoningText) setLegalReasoningText(existing.legalReasoningText);
      if (existing.essayText) setEssayText(existing.essayText);
      if (existing.geminiResult) setGeminiResult(existing.geminiResult);
    }
  }, [activeQuestion.id, randomizedQuestionsMap]);

  const saveProgress = (partial: Partial<SavedQuestionState>) => {
    const existing = studyData.questionStates?.[activeQuestion.id] || { updatedAt: Date.now() };
    const currentOptIdx = partial.selectedOption !== undefined ? partial.selectedOption : selectedOption;
    const currentOptText =
      currentOptIdx !== null && currentOptIdx !== undefined && activeQuestion.options
        ? activeQuestion.options[currentOptIdx]
        : partial.selectedOptionText !== undefined
        ? partial.selectedOptionText
        : existing.selectedOptionText;

    const updatedState: SavedQuestionState = {
      ...existing,
      clozeInputs,
      selectedOption: currentOptIdx,
      selectedOptionText: currentOptText,
      selectedBool,
      legalReasoningText,
      essayText,
      showResult,
      geminiResult,
      ...partial,
      updatedAt: Date.now(),
    };

    onUpdateStudyData({
      ...studyData,
      questionStates: {
        ...(studyData.questionStates || {}),
        [activeQuestion.id]: updatedState,
      },
    });
  };

  const handleRedoQuestion = () => {
    setClozeInputs({});
    setSelectedOption(null);
    setSelectedBool(null);
    setLegalReasoningText('');
    setEssayText('');
    setShowResult(false);
    setGeminiResult(null);

    const updatedQuestionStates = { ...(studyData.questionStates || {}) };
    delete updatedQuestionStates[activeQuestion.id];

    const updatedCompleted = { ...studyData.completedQuestions };
    delete updatedCompleted[activeQuestion.id];

    const updatedWrongs = studyData.wrongQuestionIds.filter((qid) => qid !== activeQuestion.id);

    onUpdateStudyData({
      ...studyData,
      questionStates: updatedQuestionStates,
      completedQuestions: updatedCompleted,
      wrongQuestionIds: updatedWrongs,
    });
  };

  const isBookmarked = studyData.bookmarks.includes(activeQuestion.id);

  const toggleBookmark = (id: string) => {
    const exists = studyData.bookmarks.includes(id);
    const nextBookmarks = exists
      ? studyData.bookmarks.filter((b) => b !== id)
      : [...studyData.bookmarks, id];

    onUpdateStudyData({
      ...studyData,
      bookmarks: nextBookmarks,
    });
  };

  const handleCheckAnswer = async () => {
    setShowResult(true);

    let isCorrect = false;
    let score = 0;

    if (activeQuestion.type === 'multiple_choice') {
      const chosenText =
        selectedOption !== null && selectedOption !== undefined && activeQuestion.options
          ? activeQuestion.options[selectedOption]
          : savedState?.selectedOptionText || null;
      const correctText =
        activeQuestion.correctOptionIndex !== undefined && activeQuestion.options
          ? activeQuestion.options[activeQuestion.correctOptionIndex]
          : undefined;
      isCorrect = chosenText !== null && chosenText !== undefined && chosenText === correctText;
      score = isCorrect ? 10 : 0;
    } else if (activeQuestion.type === 'true_false') {
      isCorrect = selectedBool === activeQuestion.correctBool;
      score = isCorrect ? 10 : 0;
    } else if (activeQuestion.type === 'cloze') {
      const blanks = activeQuestion.clozeBlanks || [];
      let correctCount = 0;
      blanks.forEach((b) => {
        const val = (clozeInputs[b.id] || '').trim().toLowerCase();
        const valid = [b.answer, ...(b.acceptableAnswers || [])].map((s) => s.trim().toLowerCase());
        if (valid.includes(val)) correctCount++;
      });
      score = blanks.length > 0 ? (correctCount / blanks.length) * 10 : 0;
      isCorrect = score >= 8;
    } else if (activeQuestion.type === 'essay') {
      await handleGradeWithGemini();
      return;
    }

    const nextCompleted = {
      ...studyData.completedQuestions,
      [activeQuestion.id]: {
        score,
        lastAttemptAt: Date.now(),
        isCorrect,
      },
    };

    let nextWrongs = studyData.wrongQuestionIds;
    if (!isCorrect && !nextWrongs.includes(activeQuestion.id)) {
      nextWrongs = [...nextWrongs, activeQuestion.id];
    } else if (isCorrect) {
      nextWrongs = nextWrongs.filter((qid) => qid !== activeQuestion.id);
    }

    const selectedOptText =
      selectedOption !== null && selectedOption !== undefined && activeQuestion.options
        ? activeQuestion.options[selectedOption]
        : null;

    const nextStates = {
      ...(studyData.questionStates || {}),
      [activeQuestion.id]: {
        clozeInputs,
        selectedOption,
        selectedOptionText: selectedOptText,
        selectedBool,
        legalReasoningText,
        essayText,
        showResult: true,
        score,
        isCorrect,
        geminiResult,
        updatedAt: Date.now(),
      },
    };

    onUpdateStudyData({
      ...studyData,
      completedQuestions: nextCompleted,
      wrongQuestionIds: nextWrongs,
      questionStates: nextStates,
    });

    if (
      settings.autoAdvanceOnSubmit &&
      activeQuestion.type === 'multiple_choice' &&
      currentIndex < filteredQuestions.length - 1
    ) {
      setTimeout(() => {
        handleSelectQuestion(filteredQuestions[currentIndex + 1].id);
      }, settings.autoAdvanceDelayMs || 1500);
    }
  };

  const handleGradeWithGemini = async () => {
    if (!essayText.trim()) return;
    setIsGrading(true);
    try {
      const res = await fetch(getApiUrl('/api/grade-essay'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionTitle: activeQuestion.title,
          questionPrompt: activeQuestion.content,
          modelAnswer: activeQuestion.modelAnswer || '',
          legalGround: activeQuestion.legalGround || '',
          studentAnswer: essayText,
        }),
      });
      const data = await res.json();
      if (data.success && data.evaluation) {
        setGeminiResult(data.evaluation);
        setShowResult(true);

        const isCorrect = data.evaluation.score >= 6.5;
        const nextCompleted = {
          ...studyData.completedQuestions,
          [activeQuestion.id]: {
            score: data.evaluation.score,
            lastAttemptAt: Date.now(),
            isCorrect,
          },
        };

        const nextStates = {
          ...(studyData.questionStates || {}),
          [activeQuestion.id]: {
            clozeInputs,
            selectedOption,
            selectedBool,
            legalReasoningText,
            essayText,
            showResult: true,
            score: data.evaluation.score,
            isCorrect,
            geminiResult: data.evaluation,
            updatedAt: Date.now(),
          },
        };

        onUpdateStudyData({
          ...studyData,
          completedQuestions: nextCompleted,
          questionStates: nextStates,
        });
      }
    } catch (err) {
      console.error('Error grading essay:', err);
    } finally {
      setIsGrading(false);
    }
  };

  useEffect(() => {
    if (activeSubject === 'gdtmqt' && gdtmqtStudyView === 'oral_flashcards') return;

    const handleStudyKeyDown = (e: KeyboardEvent) => {
      const action = resolveActionForEvent(e, shortcutConfig, {
        page: 'study',
        url: window.location.href,
        isModalOpen,
      });
      if (!action) return;

      if (action === 'focus_search') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
        return;
      }

      if (action === 'prev_question') {
        e.preventDefault();
        if (currentIndex > 0) {
          handleSelectQuestion(filteredQuestions[currentIndex - 1].id);
        }
        return;
      }

      if (action === 'next_question') {
        e.preventDefault();
        if (currentIndex < filteredQuestions.length - 1) {
          handleSelectQuestion(filteredQuestions[currentIndex + 1].id);
        }
        return;
      }

      if (action === 'redo_question') {
        e.preventDefault();
        handleRedoQuestion();
        return;
      }

      if (action === 'toggle_bookmark') {
        e.preventDefault();
        toggleBookmark(activeQuestion.id);
        return;
      }

      if (
        action === 'option_a' ||
        action === 'option_b' ||
        action === 'option_c' ||
        action === 'option_d'
      ) {
        const qState = studyData.questionStates?.[activeQuestion.id];
        const isDone =
          settings.displayMode === 'continuous'
            ? !!qState?.showResult || !!studyData.completedQuestions[activeQuestion.id]
            : showResult;

        if (!isDone) {
          if (activeQuestion.type === 'multiple_choice' && activeQuestion.options) {
            const optionIndexMap = {
              option_a: 0,
              option_b: 1,
              option_c: 2,
              option_d: 3,
            } as const;
            const optIdx = optionIndexMap[action];
            if (optIdx < activeQuestion.options.length) {
              e.preventDefault();
              setSelectedOption(optIdx);
              if (settings.displayMode === 'continuous') {
                handleContinuousOptionSelect(activeQuestion, optIdx);
              } else {
                saveProgress({
                  selectedOption: optIdx,
                  selectedOptionText: activeQuestion.options[optIdx],
                });
              }
            }
          } else if (
            activeQuestion.type === 'true_false' &&
            (action === 'option_a' || action === 'option_b')
          ) {
            e.preventDefault();
            const boolVal = action === 'option_a';
            setSelectedBool(boolVal);
            if (settings.displayMode === 'continuous') {
              handleContinuousBoolSelect(activeQuestion, boolVal);
            } else {
              saveProgress({ selectedBool: boolVal });
            }
          }
        }
        return;
      }

      if (action === 'submit_or_next') {
        e.preventDefault();
        if (settings.displayMode === 'continuous') {
          const qState = studyData.questionStates?.[activeQuestion.id];
          const isDone = !!qState?.showResult || !!studyData.completedQuestions[activeQuestion.id];
          if (!isDone) {
            handleContinuousSubmit(activeQuestion);
          } else {
            const nextIdx = filteredQuestions.findIndex((q) => q.id === activeQuestion.id) + 1;
            if (nextIdx < filteredQuestions.length) {
              handleSelectQuestion(filteredQuestions[nextIdx].id);
            }
          }
          return;
        }

        if (!showResult) {
          if (activeQuestion.type === 'multiple_choice' && selectedOption !== null) {
            handleCheckAnswer();
          } else if (activeQuestion.type === 'true_false' && selectedBool !== null) {
            handleCheckAnswer();
          } else if (activeQuestion.type === 'cloze') {
            handleCheckAnswer();
          } else if (activeQuestion.type === 'essay') {
            handleGradeWithGemini();
          }
        } else {
          if (currentIndex < filteredQuestions.length - 1) {
            handleSelectQuestion(filteredQuestions[currentIndex + 1].id);
          }
        }
      }
    };

    window.addEventListener('keydown', handleStudyKeyDown);
    return () => window.removeEventListener('keydown', handleStudyKeyDown);
  }, [
    shortcutConfig,
    isModalOpen,
    currentIndex,
    filteredQuestions,
    activeQuestion,
    showResult,
    selectedOption,
    selectedBool,
    clozeInputs,
    essayText,
    settings.displayMode,
    studyData,
    activeSubject,
    gdtmqtStudyView,
  ]);

  useEffect(() => {
    activeQuestionIdRef.current = activeQuestionId;
  }, [activeQuestionId]);

  // Track vertical page scroll for showing "Lên đầu trang" in the lower-right corner
  useEffect(() => {
    const handleWindowScroll = () => {
      setIsScrolledDown(window.scrollY > 240);
    };
    handleWindowScroll();
    window.addEventListener('scroll', handleWindowScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleWindowScroll);
  }, []);

  // Persist last visited question & auto-clear launch resume prompt once user reaches or passes it
  useEffect(() => {
    if (!activeQuestionId) return;
    if (activeSubject === 'gdtmqt' && gdtmqtStudyView === 'oral_flashcards') return;

    const fullIdx = currentQuestions.findIndex((q) => q.id === activeQuestionId);
    if (fullIdx < 0) return;

    if (resumeQuestionTarget) {
      if (fullIdx >= resumeQuestionTarget.questionIndex) {
        setResumeQuestionTarget(null);
        hasUserNavigatedQuestionRef.current = true;
        saveLastVisitedQuestion(activeSubject, {
          questionId: activeQuestionId,
          questionIndex: fullIdx,
          label: `Câu ${fullIdx + 1}`,
          updatedAt: Date.now(),
        });
      }
      return;
    }

    if (hasUserNavigatedQuestionRef.current || fullIdx > 0) {
      saveLastVisitedQuestion(activeSubject, {
        questionId: activeQuestionId,
        questionIndex: fullIdx,
        label: `Câu ${fullIdx + 1}`,
        updatedAt: Date.now(),
      });
    }
  }, [activeQuestionId, activeSubject, currentQuestions, gdtmqtStudyView, resumeQuestionTarget]);

  const handleResumeLastQuestion = useCallback(() => {
    if (!resumeQuestionTarget) return;
    const targetId = resumeQuestionTarget.questionId;
    const targetIdxInFiltered = filteredQuestions.findIndex((q) => q.id === targetId);

    // If active filters currently hide the saved question, reset filters so the jump always succeeds
    if (targetIdxInFiltered === -1) {
      setSelectedChapters(currentChapters.map((c) => c.id));
      setSelectedChapter('all');
      setDatasetFilter('all');
      setDifficultyFilter('all');
      setSearchQuery('');
      setLimitByCount(false);
    }

    setResumeQuestionTarget(null);
    hasUserNavigatedQuestionRef.current = true;

    const fullIdx = currentQuestions.findIndex((q) => q.id === targetId);
    if (settings.displayMode === 'continuous') {
      const idxForChunk = targetIdxInFiltered !== -1 ? targetIdxInFiltered : Math.max(0, fullIdx);
      const requiredChunk = Math.ceil((idxForChunk + 1) / chunkSize);
      setLoadedChunkCount((prev) => Math.max(prev, requiredChunk));
    }

    activeQuestionIdRef.current = targetId;
    setActiveQuestionId(targetId);

    if (settings.displayMode === 'continuous') {
      beginProgrammaticScroll(targetId);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [
    resumeQuestionTarget,
    filteredQuestions,
    currentChapters,
    currentQuestions,
    settings.displayMode,
    chunkSize,
    beginProgrammaticScroll,
  ]);

  const handleJumpToTop = useCallback(() => {
    cancelProgrammaticScrollLock();
    if (settings.displayMode !== 'continuous' && filteredQuestions.length > 0) {
      handleSelectQuestion(filteredQuestions[0].id);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [cancelProgrammaticScrollLock, settings.displayMode, filteredQuestions]);

  useEffect(() => {
    if (settings.displayMode !== 'continuous') return;
    const sentinel = chunkSentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setLoadedChunkCount((prev) => prev + 1);
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [settings.displayMode, loadedChunkCount]);

  const findQuestionUnderCursor = useCallback((): string | null => {
    if (settings.displayMode !== 'continuous') return null;
    const { x, y, active } = pointerPosRef.current;
    if (!active || x < 0 || y < 0) return null;

    // Direct hit test for element currently underneath the cursor
    const elUnderCursor = document.elementFromPoint(x, y);
    if (elUnderCursor) {
      // Do not hijack question focus when cursor is interacting with the floating sidebar or header
      if (elUnderCursor.closest('[data-study-sidebar="true"]') || elUnderCursor.closest('header')) {
        return null;
      }
      const directCard = elUnderCursor.closest<HTMLElement>('[data-continuous-card-id]');
      if (directCard) {
        return directCard.getAttribute('data-continuous-card-id');
      }
    }

    // Smooth gap tolerance: if cursor sits in the narrow vertical gap between two cards in the main column,
    // pick the card closest vertically to the cursor so focus never flickers across card margins.
    const cardElements = document.querySelectorAll<HTMLElement>('[data-continuous-card-id]');
    let nearestId: string | null = null;
    let nearestDist = 28;

    cardElements.forEach((card) => {
      const rect = card.getBoundingClientRect();
      if (x < rect.left || x > rect.right) return;
      if (y >= rect.top && y <= rect.bottom) {
        nearestDist = 0;
        nearestId = card.getAttribute('data-continuous-card-id');
        return;
      }
      const verticalDist = y < rect.top ? rect.top - y : y - rect.bottom;
      if (verticalDist < nearestDist) {
        nearestDist = verticalDist;
        nearestId = card.getAttribute('data-continuous-card-id');
      }
    });

    return nearestId;
  }, [settings.displayMode]);

  const calculateDominantQuestionInViewport = useCallback(() => {
    if (settings.displayMode !== 'continuous') return null;

    const cardElements = document.querySelectorAll<HTMLElement>('[data-continuous-card-id]');
    if (!cardElements || cardElements.length === 0) return null;

    const vpHeight = window.innerHeight;
    const vpWidth = window.innerWidth;
    let maxArea = 0;
    let dominantId: string | null = null;
    let currentActiveArea = 0;
    const currentActiveId = activeQuestionIdRef.current;

    cardElements.forEach((el) => {
      const rect = el.getBoundingClientRect();
      const visibleTop = Math.max(0, rect.top);
      const visibleBottom = Math.min(vpHeight, rect.bottom);
      const visibleLeft = Math.max(0, rect.left);
      const visibleRight = Math.min(vpWidth, rect.right);

      const visibleHeight = Math.max(0, visibleBottom - visibleTop);
      const visibleWidth = Math.max(0, visibleRight - visibleLeft);
      const visibleArea = visibleHeight * visibleWidth;
      const cardId = el.getAttribute('data-continuous-card-id');

      if (cardId === currentActiveId) {
        currentActiveArea = visibleArea;
      }

      if (visibleArea > maxArea) {
        maxArea = visibleArea;
        dominantId = cardId;
      }
    });

    // Apply small hysteresis so near-equal visible areas never oscillate between adjacent cards
    if (dominantId && dominantId !== currentActiveId && currentActiveArea >= maxArea * 0.9) {
      return currentActiveId;
    }

    return dominantId;
  }, [settings.displayMode]);

  useEffect(() => {
    if (settings.displayMode !== 'continuous') return;

    let rafId: number | null = null;

    const updateFocusedQuestion = (preferFallback: boolean) => {
      if (isProgrammaticScrollRef.current) return;

      // Priority 1: Focus follows cursor whenever a question card is underneath the pointer
      const cursorQuestionId = findQuestionUnderCursor();
      if (cursorQuestionId) {
        if (cursorQuestionId !== activeQuestionIdRef.current) {
          activeQuestionIdRef.current = cursorQuestionId;
          setActiveQuestionId(cursorQuestionId);
        }
        return;
      }

      // Priority 2: Only fall back to dominant visible card on page scroll when cursor is not over a card
      if (!preferFallback) return;
      const dominantId = calculateDominantQuestionInViewport();
      if (dominantId && dominantId !== activeQuestionIdRef.current) {
        activeQuestionIdRef.current = dominantId;
        setActiveQuestionId(dominantId);
      }
    };

    const handlePointerMove = (e: MouseEvent) => {
      const prev = pointerPosRef.current;
      const movedEnough =
        !prev.active || Math.abs(e.clientX - prev.x) >= 2 || Math.abs(e.clientY - prev.y) >= 2;
      pointerPosRef.current = { x: e.clientX, y: e.clientY, active: true };

      if (!movedEnough || isProgrammaticScrollRef.current) return;

      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => updateFocusedQuestion(false));
    };

    const handlePointerLeaveWindow = () => {
      pointerPosRef.current = { ...pointerPosRef.current, active: false };
    };

    const handleManualScrollIntent = () => {
      if (isProgrammaticScrollRef.current) {
        cancelProgrammaticScrollLock();
      }
    };

    // Listen only to window scroll (no capture) so internal sidebar scrolling never shifts question focus
    const handleWindowScroll = () => {
      if (isProgrammaticScrollRef.current) {
        if (programmaticScrollSettleTimerRef.current) {
          clearTimeout(programmaticScrollSettleTimerRef.current);
        }
        programmaticScrollSettleTimerRef.current = setTimeout(() => {
          isProgrammaticScrollRef.current = false;
          programmaticScrollSettleTimerRef.current = null;
        }, 140);
        return;
      }

      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => updateFocusedQuestion(true));
    };

    window.addEventListener('mousemove', handlePointerMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', handlePointerLeaveWindow);
    window.addEventListener('scroll', handleWindowScroll, { passive: true });
    window.addEventListener('wheel', handleManualScrollIntent, { passive: true });
    window.addEventListener('touchstart', handleManualScrollIntent, { passive: true });

    const initialTimer = setTimeout(() => {
      if (!isProgrammaticScrollRef.current) {
        updateFocusedQuestion(true);
      }
    }, 120);

    return () => {
      window.removeEventListener('mousemove', handlePointerMove);
      document.documentElement.removeEventListener('mouseleave', handlePointerLeaveWindow);
      window.removeEventListener('scroll', handleWindowScroll);
      window.removeEventListener('wheel', handleManualScrollIntent);
      window.removeEventListener('touchstart', handleManualScrollIntent);
      clearTimeout(initialTimer);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [
    settings.displayMode,
    findQuestionUnderCursor,
    calculateDominantQuestionInViewport,
    cancelProgrammaticScrollLock,
  ]);

  const handleContinuousCardMouseMove = (qId: string, e: React.MouseEvent) => {
    if (settings.displayMode !== 'continuous' || isProgrammaticScrollRef.current) return;
    const prev = pointerPosRef.current;
    const movedEnough =
      !prev.active || Math.abs(e.clientX - prev.x) >= 2 || Math.abs(e.clientY - prev.y) >= 2;
    pointerPosRef.current = { x: e.clientX, y: e.clientY, active: true };
    if (!movedEnough) return;
    if (activeQuestionIdRef.current !== qId) {
      activeQuestionIdRef.current = qId;
      setActiveQuestionId(qId);
    }
  };

  const handleContinuousCardMouseEnter = (qId: string, e: React.MouseEvent) => {
    if (settings.displayMode !== 'continuous' || isProgrammaticScrollRef.current) return;
    const prev = pointerPosRef.current;
    const movedEnough =
      !prev.active || Math.abs(e.clientX - prev.x) >= 2 || Math.abs(e.clientY - prev.y) >= 2;
    pointerPosRef.current = { x: e.clientX, y: e.clientY, active: true };
    if (!movedEnough) return;
    if (activeQuestionIdRef.current !== qId) {
      activeQuestionIdRef.current = qId;
      setActiveQuestionId(qId);
    }
  };

  const handleContinuousOptionSelect = (q: Question, optIdx: number) => {
    activeQuestionIdRef.current = q.id;
    setActiveQuestionId(q.id);
    const existing = studyData.questionStates?.[q.id] || { updatedAt: Date.now() };
    const optText = q.options ? q.options[optIdx] : null;
    const updatedState: SavedQuestionState = {
      ...existing,
      selectedOption: optIdx,
      selectedOptionText: optText,
      updatedAt: Date.now(),
    };
    onUpdateStudyData({
      ...studyData,
      questionStates: {
        ...(studyData.questionStates || {}),
        [q.id]: updatedState,
      },
    });
  };

  const handleContinuousBoolSelect = (q: Question, boolVal: boolean) => {
    activeQuestionIdRef.current = q.id;
    setActiveQuestionId(q.id);
    setSelectedBool(boolVal);
    const existing = studyData.questionStates?.[q.id] || { updatedAt: Date.now() };
    const updatedState: SavedQuestionState = {
      ...existing,
      selectedBool: boolVal,
      updatedAt: Date.now(),
    };
    onUpdateStudyData({
      ...studyData,
      questionStates: {
        ...(studyData.questionStates || {}),
        [q.id]: updatedState,
      },
    });
  };

  const handleContinuousSubmit = (q: Question) => {
    setActiveQuestionId(q.id);
    const state = studyData.questionStates?.[q.id];
    let isCorrect = false;
    let score = 0;

    if (q.type === 'multiple_choice') {
      const chosenText =
        state?.selectedOptionText ||
        (q.options && state?.selectedOption !== undefined && state?.selectedOption !== null
          ? q.options[state.selectedOption]
          : q.id === activeQuestion.id && selectedOption !== null && q.options
          ? q.options[selectedOption]
          : null);
      const correctText =
        q.options && q.correctOptionIndex !== undefined ? q.options[q.correctOptionIndex] : null;
      isCorrect = chosenText !== null && chosenText === correctText;
      score = isCorrect ? 10 : 0;
    } else if (q.type === 'true_false') {
      const b = state?.selectedBool ?? (q.id === activeQuestion.id ? selectedBool : null);
      isCorrect = b === q.correctBool;
      score = isCorrect ? 10 : 0;
    }

    const nextCompleted = {
      ...studyData.completedQuestions,
      [q.id]: {
        score,
        lastAttemptAt: Date.now(),
        isCorrect,
      },
    };

    let nextWrongs = studyData.wrongQuestionIds;
    if (!isCorrect && !nextWrongs.includes(q.id)) {
      nextWrongs = [...nextWrongs, q.id];
    } else if (isCorrect) {
      nextWrongs = nextWrongs.filter((qid) => qid !== q.id);
    }

    const nextStates = {
      ...(studyData.questionStates || {}),
      [q.id]: {
        ...(state || {}),
        showResult: true,
        score,
        isCorrect,
        updatedAt: Date.now(),
      },
    };

    onUpdateStudyData({
      ...studyData,
      completedQuestions: nextCompleted,
      wrongQuestionIds: nextWrongs,
      questionStates: nextStates,
    });
  };

  const handleContinuousRedo = (qId: string) => {
    const updatedQuestionStates = { ...(studyData.questionStates || {}) };
    delete updatedQuestionStates[qId];

    const updatedCompleted = { ...studyData.completedQuestions };
    delete updatedCompleted[qId];

    const updatedWrongs = studyData.wrongQuestionIds.filter((id) => id !== qId);

    onUpdateStudyData({
      ...studyData,
      questionStates: updatedQuestionStates,
      completedQuestions: updatedCompleted,
      wrongQuestionIds: updatedWrongs,
    });

    if (qId === activeQuestionId) {
      setSelectedOption(null);
      setSelectedBool(null);
      setClozeInputs({});
      setLegalReasoningText('');
      setEssayText('');
      setShowResult(false);
      setGeminiResult(null);
    }
  };

  const totalBlanks = activeQuestion.type === 'cloze' ? activeQuestion.clozeBlanks?.length || 1 : 1;
  const filledBlanks =
    activeQuestion.type === 'cloze'
      ? Object.values(clozeInputs).filter((v) => v.trim().length > 0).length
      : selectedOption !== null || selectedBool !== null || essayText.trim().length > 0
      ? 1
      : 0;

  const chapterQuestions = currentQuestions.filter((q) => q.chapterId === activeQuestion.chapterId);
  const currentChapterQuestionIndex = chapterQuestions.findIndex((q) => q.id === activeQuestion.id) + 1;

  const typeLabels: Record<QuestionType, string> = {
    cloze: 'Điền khuyết',
    multiple_choice: 'Trắc nghiệm',
    true_false: 'Đúng / Sai',
    essay: 'Tự luận tình huống',
  };

  const getDifficultyLabel = (diff?: string) => {
    if (diff === 'hard') return 'Vận dụng nâng cao';
    if (diff === 'medium') return 'Thông hiểu';
    return 'Nhận biết';
  };

  const datasetOptions =
    activeSubject === 'gdtmqt'
      ? [
          { value: 'all', label: `Tất cả (${currentQuestions.length})` },
          { value: 'bank_b', label: `Trắc nghiệm (${currentQuestions.filter((q) => q.type === 'multiple_choice').length})` },
          { value: 'google-docs', label: `Tự luận (${currentQuestions.filter((q) => q.type === 'essay').length})` },
          { value: 'core', label: `Đ/S & Điền (${currentQuestions.filter((q) => q.type === 'true_false' || q.type === 'cloze').length})` },
        ]
      : activeSubject === 'tma301'
      ? [
          { value: 'all', label: `Tất cả (${currentQuestions.length})` },
          { value: 'bank_b', label: `Trắc nghiệm (${currentQuestions.filter((q) => q.type === 'multiple_choice').length})` },
          { value: 'google-docs', label: `Tự luận (${currentQuestions.filter((q) => q.type === 'essay').length})` },
          { value: 'core', label: `Vận dụng (${currentQuestions.filter((q) => q.difficulty === 'hard').length})` },
        ]
      : activeSubject === 'imk'
      ? [
          { value: 'all', label: `Tất cả (${currentQuestions.length})` },
          { value: 'bank_b', label: `Trắc nghiệm (${currentQuestions.filter((q) => q.type === 'multiple_choice').length})` },
          { value: 'google-docs', label: `Tự luận (${currentQuestions.filter((q) => q.type === 'essay').length})` },
          { value: 'core', label: `Đ/S & Điền (${currentQuestions.filter((q) => q.type === 'true_false' || q.type === 'cloze').length})` },
        ]
      : [
          { value: 'all', label: `Tất cả (${currentQuestions.length})` },
          { value: 'bank_b', label: 'Trắc nghiệm B (107)' },
          { value: 'google-docs', label: 'Đề thi A (113)' },
          { value: 'core', label: 'Trọng tâm (57)' },
        ];

  const isCustomFilterActive =
    selectedTypes.length < 4 || selectedChapters.length < currentChapters.length || limitByCount;

  const sidebarTitle =
    activeSubject === 'gdtmqt'
      ? 'Chương và bài tập GDTMQT'
      : activeSubject === 'tma301'
      ? 'Chương và bài tập TMA301'
      : activeSubject === 'imk'
      ? 'Chương và bài tập IMK'
      : 'Chương và bài tập SHTT';

  const activeIsCorrect = studyData.completedQuestions[activeQuestion.id]?.isCorrect;

  return (
    <div className="min-h-[calc(100dvh-4rem)] bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {activeSubject === 'gdtmqt' && (
          <div className="pt-5 pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Chế độ học GDTMQT"
              className="inline-flex items-center p-1 bg-[var(--surface-subtle)] rounded-xl border border-[var(--border-hairline)] self-start"
            >
              <button
                type="button"
                role="tab"
                aria-selected={gdtmqtStudyView === 'questions'}
                onClick={() => setGdtmqtStudyView('questions')}
                className={`px-3.5 py-2 rounded-lg type-sm font-semibold whitespace-nowrap shrink-0 tabular-nums transition-colors duration-150 ease-out ${
                  gdtmqtStudyView === 'questions'
                    ? 'bg-[var(--surface-primary)] text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                }`}
              >
                Ngân hàng bài tập ({currentQuestions.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={gdtmqtStudyView === 'oral_flashcards'}
                onClick={() => setGdtmqtStudyView('oral_flashcards')}
                className={`px-3.5 py-2 rounded-lg type-sm font-semibold whitespace-nowrap shrink-0 tabular-nums transition-colors duration-150 ease-out ${
                  gdtmqtStudyView === 'oral_flashcards'
                    ? 'bg-[var(--surface-primary)] text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                }`}
              >
                Câu hỏi vấn đáp ({GDTMQT_ORAL_QA.length})
              </button>
            </div>
          </div>
        )}

        {activeSubject === 'gdtmqt' && gdtmqtStudyView === 'oral_flashcards' ? (
          <div className="py-6 sm:py-8">
            <OralFlashcardDeck
              items={GDTMQT_ORAL_QA}
              isActive={activeSubject === 'gdtmqt' && gdtmqtStudyView === 'oral_flashcards' && !isModalOpen}
              bookmarks={studyData.bookmarks}
              onToggleBookmark={toggleBookmark}
              onOpenStudyBook={onOpenStudyBook}
              completedQuestions={studyData.completedQuestions}
              onRecordProgress={(itemId, status) => {
                const next = recordStudyItemProgress(studyData, itemId, status, 'flashcard');
                if (next !== studyData) {
                  onUpdateStudyData(next);
                }
              }}
            />
          </div>
        ) : (
        <div className="flex flex-col lg:flex-row gap-6 lg:items-stretch min-h-[calc(100dvh-4rem)]">
          {/* ================= LEFT FLOATING SIDEBAR (VERTICALLY CENTERED IN VIEWPORT) ================= */}
          <aside
            data-study-sidebar="true"
            className="w-full lg:w-80 xl:w-[340px] shrink-0 pt-6 lg:pt-0 lg:self-stretch"
          >
            <div className="lg:sticky lg:top-16 lg:h-[calc(100dvh-4rem)] lg:flex lg:flex-col lg:justify-center lg:py-6">
              <div className="bg-[var(--surface-primary)] border border-[var(--border-hairline)] rounded-2xl shadow-[0_12px_32px_rgba(15,23,42,0.07)] overflow-hidden flex flex-col lg:max-h-full">
                {/* Sidebar Header & Filters */}
                <div className="p-4 sm:p-5 border-b border-[var(--border-hairline)] space-y-3.5 shrink-0 max-h-[60%] overflow-y-auto overscroll-contain">
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="type-heading text-[var(--ink-primary)]">{sidebarTitle}</h2>
                    <span className="type-sm text-[var(--ink-muted)] tabular-nums shrink-0">
                      {filteredQuestions.length} câu
                    </span>
                  </div>

                  {/* Search Input */}
                  <div className="relative">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ink-muted)] pointer-events-none" />
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          searchInputRef.current?.blur();
                        }
                      }}
                      placeholder="Tìm câu hỏi hoặc điều luật..."
                      className="w-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] rounded-xl pl-9 pr-12 py-2 type-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:bg-[var(--surface-primary)] focus:border-[var(--accent-primary)] transition-colors duration-150 ease-out"
                    />
                    <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 type-sm font-semibold text-[var(--ink-muted)] bg-[var(--surface-primary)] border border-[var(--border-hairline)] rounded select-none pointer-events-none leading-none tabular-nums">
                      {formatComboLabel(getEffectiveCombo('focus_search', shortcutConfig))}
                    </kbd>
                  </div>

                {/* Clean 2-Select Filter Row (No cramped 10px button walls) */}
                <div className="grid grid-cols-2 gap-2">
                  <select
                    aria-label="Lọc theo bộ đề"
                    value={datasetFilter}
                    onChange={(e) => setDatasetFilter(e.target.value as typeof datasetFilter)}
                    className="w-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] rounded-xl px-2.5 py-2 type-sm font-medium text-[var(--ink-primary)] focus:bg-[var(--surface-primary)] focus:border-[var(--accent-primary)] transition-colors duration-150 ease-out"
                  >
                    {datasetOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Lọc theo mức độ"
                    value={difficultyFilter}
                    onChange={(e) => setDifficultyFilter(e.target.value as typeof difficultyFilter)}
                    className="w-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] rounded-xl px-2.5 py-2 type-sm font-medium text-[var(--ink-primary)] focus:bg-[var(--surface-primary)] focus:border-[var(--accent-primary)] transition-colors duration-150 ease-out"
                  >
                    <option value="all">Mọi mức độ</option>
                    <option value="easy">Nhận biết</option>
                    <option value="medium">Thông hiểu</option>
                    <option value="hard">Vận dụng cao</option>
                  </select>
                </div>

                {/* Collapsible Personalization Trigger */}
                <div>
                  <button
                    type="button"
                    onClick={() => setIsCustomizerOpen((prev) => !prev)}
                    aria-expanded={isCustomizerOpen}
                    className={`w-full px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 type-sm transition-colors duration-150 ease-out ${
                      isCustomizerOpen || isCustomFilterActive
                        ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-primary)] font-semibold'
                        : 'bg-[var(--surface-primary)] border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] font-medium'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0 truncate">
                      <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">
                        Tùy chỉnh ({selectedTypes.length}/4 dạng · {selectedChapters.length}/{currentChapters.length} chương)
                      </span>
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform duration-150 ease-out ${
                        isCustomizerOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {isCustomizerOpen && (
                    <div className="mt-3 pt-3 border-t border-[var(--border-hairline)] space-y-4 max-h-[360px] overflow-y-auto pr-1">
                      <div className="flex items-center justify-between">
                        <span className="type-sm font-semibold text-[var(--ink-primary)]">
                          Dạng câu hỏi và số lượng
                        </span>
                        <button
                          type="button"
                          onClick={resetCustomization}
                          className="type-sm font-medium text-[var(--accent-primary)] hover:underline"
                        >
                          Đặt lại
                        </button>
                      </div>

                      <div className="space-y-2">
                        {[
                          { id: 'multiple_choice' as QuestionType, label: 'Trắc nghiệm', max: 50 },
                          { id: 'essay' as QuestionType, label: 'Tự luận tình huống', max: 10 },
                          { id: 'true_false' as QuestionType, label: 'Đúng / Sai', max: 7 },
                          { id: 'cloze' as QuestionType, label: 'Điền khuyết', max: 5 },
                        ].map((item) => {
                          const isEnabled = selectedTypes.includes(item.id);
                          const count = perTypeCounts[item.id] ?? 0;
                          return (
                            <div
                              key={item.id}
                              className={`flex items-center justify-between gap-2 py-1 ${
                                isEnabled ? 'opacity-100' : 'opacity-55'
                              }`}
                            >
                              <label className="flex items-center gap-2 cursor-pointer select-none min-w-0">
                                <input
                                  type="checkbox"
                                  checked={isEnabled}
                                  onChange={() => toggleType(item.id)}
                                  className="w-4 h-4 rounded border-[var(--border-strong)] text-[var(--accent-primary)] focus:ring-[var(--accent-primary)] shrink-0"
                                />
                                <span className="type-sm text-[var(--ink-primary)] truncate">
                                  {item.label}
                                </span>
                              </label>

                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  disabled={!isEnabled || count <= 0}
                                  onClick={() =>
                                    setPerTypeCounts((prev) => ({
                                      ...prev,
                                      [item.id]: Math.max(0, count - 1),
                                    }))
                                  }
                                  className="w-6 h-6 rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] disabled:opacity-40 text-[var(--ink-primary)] type-sm flex items-center justify-center"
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
                                    setPerTypeCounts((prev) => ({
                                      ...prev,
                                      [item.id]: val,
                                    }));
                                  }}
                                  className="w-10 h-6 text-center type-sm font-semibold tabular-nums rounded border border-[var(--border-hairline)] bg-[var(--surface-primary)]"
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
                                  className="w-6 h-6 rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] disabled:opacity-40 text-[var(--ink-primary)] type-sm flex items-center justify-center"
                                >
                                  +
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <label className="flex items-center gap-2 pt-3 border-t border-[var(--border-hairline)] cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={limitByCount}
                          onChange={(e) => setLimitByCount(e.target.checked)}
                          className="w-4 h-4 rounded border-[var(--border-strong)] text-[var(--accent-primary)] focus:ring-[var(--accent-primary)] shrink-0"
                        />
                        <span className="type-sm text-[var(--ink-secondary)] tabular-nums">
                          Giới hạn đúng {selectedTypes.reduce((acc, t) => acc + (perTypeCounts[t] || 0), 0)} câu đã đặt
                        </span>
                      </label>

                      <div className="pt-3 border-t border-[var(--border-hairline)] space-y-2">
                        <span className="block type-sm font-semibold text-[var(--ink-primary)]">
                          Phạm vi chương
                        </span>
                        <div className="space-y-1.5">
                          {currentChapters.map((chap) => {
                            const isChecked = selectedChapters.includes(chap.id);
                            return (
                              <label
                                key={chap.id}
                                className="flex items-center gap-2 cursor-pointer py-0.5"
                              >
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => toggleChapter(chap.id)}
                                  className="w-4 h-4 rounded border-[var(--border-strong)] text-[var(--accent-primary)] focus:ring-[var(--accent-primary)] shrink-0"
                                />
                                <span className="type-sm text-[var(--ink-secondary)] truncate">
                                  {chap.title}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

                {/* Scrollable Chapter & Question Tree */}
                <div
                  ref={sidebarContainerRef}
                  className="p-2.5 space-y-1.5 max-h-[420px] lg:max-h-none lg:flex-1 lg:min-h-0 overflow-y-auto overscroll-contain"
                >
                {filteredQuestions.length === 0 && (
                  <div className="p-5 text-center space-y-2">
                    <p className="type-sm text-[var(--ink-muted)]">
                      Không có câu hỏi nào phù hợp với bộ lọc hiện tại.
                    </p>
                    <button
                      type="button"
                      onClick={resetCustomization}
                      className="type-sm font-semibold text-[var(--accent-primary)] hover:underline"
                    >
                      Đặt lại bộ lọc
                    </button>
                  </div>
                )}

                {currentChapters.map((chap) => {
                  const chapQuestions = filteredQuestions.filter((q) => q.chapterId === chap.id);
                  const isExpanded = expandedChapters[chap.id] ?? true;
                  const containsActive = chapQuestions.some((q) => q.id === activeQuestionId);

                  return (
                    <div key={chap.id}>
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() =>
                          setExpandedChapters((prev) => ({
                            ...prev,
                            [chap.id]: !(prev[chap.id] ?? true),
                          }))
                        }
                        className="w-full flex items-center justify-between gap-2 py-2 px-2.5 text-left rounded-lg hover:bg-[var(--surface-subtle)] transition-colors duration-150 ease-out"
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          {isExpanded ? (
                            <ChevronDown className="w-4 h-4 text-[var(--ink-muted)] shrink-0" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-[var(--ink-muted)] shrink-0" />
                          )}
                          <span
                            className={`type-sm font-semibold truncate ${
                              !isExpanded && containsActive
                                ? 'text-[var(--accent-primary)]'
                                : 'text-[var(--ink-primary)]'
                            }`}
                          >
                            {chap.title}
                          </span>
                        </span>
                        <span className="type-sm text-[var(--ink-muted)] tabular-nums shrink-0">
                          {chapQuestions.length}
                        </span>
                      </button>

                      {isExpanded && chapQuestions.length > 0 && (
                        <div className="mt-0.5 pl-4 space-y-0.5">
                          {chapQuestions.map((q) => {
                            const isDone = studyData.completedQuestions[q.id]?.isCorrect;
                            const isActive = q.id === activeQuestionId;

                            return (
                              <button
                                key={q.id}
                                type="button"
                                id={`left-q-${q.id}`}
                                onClick={() => handleSelectQuestion(q.id)}
                                className={`w-full text-left px-3 py-2 rounded-lg transition-colors duration-150 ease-out flex items-center justify-between gap-2 ${
                                  isActive
                                    ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] font-semibold'
                                    : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]/70 hover:text-[var(--ink-primary)]'
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="type-sm truncate leading-snug">{q.title}</div>
                                  <div className="type-sm text-[var(--ink-muted)] font-normal truncate opacity-85">
                                    {typeLabels[q.type]}
                                  </div>
                                </div>

                                {isDone && (
                                  <Check
                                    className="w-4 h-4 text-[var(--semantic-success)] shrink-0"
                                    aria-label="Đã hoàn thành"
                                  />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
                </div>
              </div>
            </div>
          </aside>

          {/* ================= RIGHT MAIN STUDY WORKSPACE ================= */}
          <main className="flex-1 min-w-0 py-6 space-y-4">
            {/* Top Workspace Utility Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Connected Segmented Display Mode Switch */}
              <div
                role="radiogroup"
                aria-label="Chế độ xem bài học"
                className="inline-flex items-center p-1 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)]"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={workspaceTab === 'practice' && settings.displayMode === 'single'}
                  onClick={() => {
                    setWorkspaceTab('practice');
                    onUpdateSettings?.({ ...settings, displayMode: 'single' });
                  }}
                  className={`px-3 py-1.5 rounded-lg type-sm font-semibold whitespace-nowrap transition-colors duration-150 ease-out ${
                    workspaceTab === 'practice' && settings.displayMode === 'single'
                      ? 'bg-[var(--surface-primary)] text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  Từng câu
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={workspaceTab === 'practice' && settings.displayMode === 'continuous'}
                  onClick={() => {
                    setWorkspaceTab('practice');
                    onUpdateSettings?.({ ...settings, displayMode: 'continuous' });
                  }}
                  className={`px-3 py-1.5 rounded-lg type-sm font-semibold whitespace-nowrap transition-colors duration-150 ease-out ${
                    workspaceTab === 'practice' && settings.displayMode === 'continuous'
                      ? 'bg-[var(--surface-primary)] text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  Cuộn liên tục
                </button>
                {activeSubject === 'gdtmqt' && (
                  <button
                    type="button"
                    role="radio"
                    aria-checked={workspaceTab === 'theory'}
                    onClick={() => setWorkspaceTab('theory')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg type-sm font-semibold whitespace-nowrap transition-colors duration-150 ease-out ${
                      workspaceTab === 'theory'
                        ? 'bg-[var(--surface-primary)] text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                        : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Lý thuyết</span>
                  </button>
                )}
              </div>

              {workspaceTab === 'practice' && (
                <>
                  {/* Center Pagination or Loaded Count */}
                  {settings.displayMode === 'single' ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (currentIndex > 0) {
                            handleSelectQuestion(filteredQuestions[currentIndex - 1].id);
                          }
                        }}
                        disabled={currentIndex <= 0}
                        aria-label="Câu trước"
                        className="w-9 h-9 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-primary)] hover:bg-[var(--surface-subtle)] flex items-center justify-center text-[var(--ink-primary)] disabled:opacity-40 transition-colors duration-150 ease-out"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>

                      <span className="type-sm font-semibold text-[var(--ink-primary)] px-2 tabular-nums">
                        {filteredQuestions.length > 0 ? `${currentIndex + 1} / ${filteredQuestions.length}` : '0 / 0'}
                      </span>

                      <button
                        type="button"
                        onClick={() => {
                          if (currentIndex < filteredQuestions.length - 1) {
                            handleSelectQuestion(filteredQuestions[currentIndex + 1].id);
                          }
                        }}
                        disabled={currentIndex >= filteredQuestions.length - 1}
                        aria-label="Câu tiếp theo"
                        className="w-9 h-9 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-primary)] hover:bg-[var(--surface-subtle)] flex items-center justify-center text-[var(--ink-primary)] disabled:opacity-40 transition-colors duration-150 ease-out"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="type-sm text-[var(--ink-muted)] tabular-nums">
                      Đang hiển thị {Math.min(filteredQuestions.length, visibleQuestions.length)} / {filteredQuestions.length} câu
                    </div>
                  )}

                  {/* Unboxed Plain Metadata (Zero Pill Clutter) */}
                  <div className="type-sm text-[var(--ink-muted)] tabular-nums">
                    {typeLabels[activeQuestion.type]} · {getDifficultyLabel(activeQuestion.difficulty)} · Bài{' '}
                    {currentChapterQuestionIndex}/{chapterQuestions.length}
                  </div>
                </>
              )}
            </div>

            {/* ================= THEORY OR PRACTICE WORKSPACE ================= */}
            {activeSubject === 'gdtmqt' && workspaceTab === 'theory' ? (
              <TheoryView
                chapters={GDTMQT_THEORY_LIST}
                onJumpToChapterPractice={(chapterId) => {
                  setSelectedChapters([chapterId as ChapterId]);
                  setSelectedChapter(chapterId as ChapterId);
                  setWorkspaceTab('practice');
                }}
              />
            ) : settings.displayMode === 'single' ? (
              <>
                <article className="bg-[var(--surface-primary)] border border-[var(--border-hairline)] rounded-2xl p-6 sm:p-9 space-y-6">
                  {/* Question Header: Direct H1 + Unboxed Metadata + Subtle Actions */}
                  <header className="flex items-start justify-between gap-4 pb-5 border-b border-[var(--border-hairline)]">
                    <div className="space-y-2 min-w-0 max-w-[65ch]">
                      <h1 className="type-page-title text-[var(--ink-primary)] whitespace-pre-line">
                        {activeQuestion.title}
                      </h1>
                      <p className="type-sm text-[var(--ink-muted)]">
                        {activeQuestion.lawReference}
                        {activeQuestion.topic ? ` · ${activeQuestion.topic}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={handleRedoQuestion}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[var(--ink-muted)] hover:text-[var(--semantic-danger)] hover:bg-[var(--semantic-danger-bg)] type-sm font-medium transition-colors duration-150 ease-out"
                        title="Làm lại câu hỏi này (nhấn R)"
                      >
                        <RotateCcw className="w-4 h-4" />
                        <span className="hidden sm:inline">Làm lại</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleBookmark(activeQuestion.id)}
                        className={`inline-flex items-center justify-center w-9 h-9 rounded-xl border transition-colors duration-150 ease-out ${
                          isBookmarked
                            ? 'bg-[var(--semantic-warn-bg)] text-[var(--semantic-warn)] border-[var(--semantic-warn-border)]'
                            : 'border-[var(--border-hairline)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]'
                        }`}
                        title={isBookmarked ? 'Bỏ lưu câu hỏi (nhấn S)' : 'Lưu câu hỏi để ôn tập (nhấn S)'}
                        aria-label={isBookmarked ? 'Bỏ lưu câu hỏi' : 'Lưu câu hỏi'}
                      >
                        {isBookmarked ? (
                          <BookmarkCheck className="w-4 h-4" />
                        ) : (
                          <Bookmark className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </header>

                  {/* Concise Task Instruction */}
                  <p className="type-sm text-[var(--ink-muted)]">
                    {activeQuestion.type === 'cloze'
                      ? 'Điền từ hoặc cụm từ chính xác vào từng ô trống theo quy định hiện hành.'
                      : activeQuestion.type === 'multiple_choice'
                      ? `Chọn một phương án chính xác nhất. Phím nhanh: ${formatComboLabel(getEffectiveCombo('option_a', shortcutConfig))}, ${formatComboLabel(getEffectiveCombo('option_b', shortcutConfig))}, ${formatComboLabel(getEffectiveCombo('option_c', shortcutConfig))}, ${formatComboLabel(getEffectiveCombo('option_d', shortcutConfig))} và ${formatComboLabel(getEffectiveCombo('submit_or_next', shortcutConfig))}.`
                      : activeQuestion.type === 'true_false'
                      ? `Xác định nhận định dưới đây là Đúng hay Sai. Phím nhanh: ${formatComboLabel(getEffectiveCombo('option_a', shortcutConfig))} (Đúng), ${formatComboLabel(getEffectiveCombo('option_b', shortcutConfig))} (Sai) và ${formatComboLabel(getEffectiveCombo('submit_or_next', shortcutConfig))}.`
                      : 'Phân tích tình huống theo cấu trúc: căn cứ pháp lý, lập luận và kết luận.'}
                  </p>

                  {/* TYPE 1: CLOZE */}
                  {activeQuestion.type === 'cloze' && (
                    <div className="type-body text-[var(--ink-primary)] leading-[2.3] max-w-[65ch]">
                      {activeQuestion.clozeTemplate?.split(/(\{\{\d+\}\})/g).map((part, index) => {
                        const match = part.match(/\{\{(\d+)\}\}/);
                        if (match) {
                          const blankId = parseInt(match[1], 10);
                          const blankConfig = activeQuestion.clozeBlanks?.find((b) => b.id === blankId);
                          const userVal = clozeInputs[blankId] || '';
                          const isCorrectBlank =
                            showResult &&
                            [blankConfig?.answer, ...(blankConfig?.acceptableAnswers || [])]
                              .map((s) => s?.trim().toLowerCase())
                              .includes(userVal.trim().toLowerCase());

                          return (
                            <span key={index} className="inline-block align-middle mx-1.5 my-1">
                              <span
                                className={`inline-flex items-center rounded-lg border px-2.5 py-1 transition-colors duration-150 ease-out ${
                                  showResult
                                    ? isCorrectBlank
                                      ? 'bg-[var(--semantic-success-bg)] border-[var(--semantic-success-border)] text-[var(--semantic-success)] font-semibold'
                                      : 'bg-[var(--semantic-danger-bg)] border-[var(--semantic-danger-border)] text-[var(--semantic-danger)] font-semibold'
                                    : 'bg-[var(--surface-subtle)] border-[var(--border-strong)] focus-within:bg-[var(--surface-primary)] focus-within:border-[var(--accent-primary)]'
                                }`}
                              >
                                <span className="type-sm text-[var(--ink-muted)] mr-2 select-none tabular-nums">
                                  {blankId}
                                </span>
                                <input
                                  type="text"
                                  value={userVal}
                                  onChange={(e) =>
                                    setClozeInputs({
                                      ...clozeInputs,
                                      [blankId]: e.target.value,
                                    })
                                  }
                                  placeholder="Điền từ..."
                                  disabled={showResult}
                                  className="bg-transparent type-body text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-hidden min-w-[120px] max-w-[200px]"
                                />
                                <button
                                  type="button"
                                  onClick={() => toggleBookmark(`${activeQuestion.id}_b${blankId}`)}
                                  className="text-[var(--ink-muted)] hover:text-[var(--semantic-warn)] ml-1.5 transition-colors"
                                  title={`Lưu ô trống ${blankId}`}
                                  aria-label={`Lưu ô trống ${blankId}`}
                                >
                                  <Bookmark className="w-3.5 h-3.5" />
                                </button>
                              </span>

                              {showResult && !isCorrectBlank && (
                                <span className="block type-sm text-[var(--semantic-success)] font-semibold mt-0.5 text-center">
                                  Đáp án: {blankConfig?.answer}
                                </span>
                              )}
                            </span>
                          );
                        }
                        return <span key={index}>{part}</span>;
                      })}
                    </div>
                  )}

                  {/* TYPE 2: MULTIPLE CHOICE */}
                  {activeQuestion.type === 'multiple_choice' && (
                    <div className="space-y-4">
                      {activeQuestion.content && !isContentDuplicatedInTitle(activeQuestion.title, activeQuestion.content) && (
                        <p className="type-body text-[var(--ink-secondary)] max-w-[65ch]">
                          {activeQuestion.content}
                        </p>
                      )}

                      <div className="space-y-2.5">
                        {activeQuestion.options?.map((opt, idx) => {
                          const isSelected = selectedOption === idx;
                          const isCorrect = idx === activeQuestion.correctOptionIndex;
                          const letter = ['A', 'B', 'C', 'D'][idx] || `${idx + 1}`;

                          let itemStyle =
                            'border-[var(--border-hairline)] bg-[var(--surface-primary)] hover:bg-[var(--surface-subtle)]/65 text-[var(--ink-primary)]';

                          if (showResult) {
                            if (isCorrect) {
                              itemStyle =
                                'border-[var(--semantic-success-border)] bg-[var(--semantic-success-bg)] text-[var(--ink-primary)] font-medium';
                            } else if (isSelected && !isCorrect) {
                              itemStyle =
                                'border-[var(--semantic-danger-border)] bg-[var(--semantic-danger-bg)] text-[var(--ink-primary)]';
                            }
                          } else if (isSelected) {
                            itemStyle =
                              'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--ink-primary)] font-medium';
                          }

                          return (
                            <label
                              key={idx}
                              className={`flex items-start gap-3.5 p-4 rounded-xl border cursor-pointer transition-colors duration-150 ease-out ${itemStyle}`}
                            >
                              <input
                                type="radio"
                                name="study-mcq"
                                checked={isSelected}
                                onChange={() => {
                                  setSelectedOption(idx);
                                  saveProgress({ selectedOption: idx, selectedOptionText: opt });
                                }}
                                disabled={showResult}
                                className="sr-only"
                              />
                              <span
                                className={`w-7 h-7 rounded-lg flex items-center justify-center type-sm font-semibold shrink-0 mt-0.5 border transition-colors duration-150 ${
                                  showResult && isCorrect
                                    ? 'bg-[var(--semantic-success)] text-white border-[var(--semantic-success)]'
                                    : showResult && isSelected && !isCorrect
                                    ? 'bg-[var(--semantic-danger)] text-white border-[var(--semantic-danger)]'
                                    : isSelected
                                    ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                                    : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] border-[var(--border-hairline)]'
                                }`}
                              >
                                {letter}
                              </span>
                              <span className="type-body flex-1">{opt}</span>
                              {showResult && isCorrect && (
                                <CheckCircle2
                                  className="w-5 h-5 text-[var(--semantic-success)] shrink-0 mt-0.5"
                                  aria-label="Đáp án đúng"
                                />
                              )}
                              {showResult && isSelected && !isCorrect && (
                                <XCircle
                                  className="w-5 h-5 text-[var(--semantic-danger)] shrink-0 mt-0.5"
                                  aria-label="Lựa chọn chưa đúng"
                                />
                              )}
                            </label>
                          );
                        })}
                      </div>

                      {/* Optional Legal Ground Note */}
                      <div className="pt-4 border-t border-[var(--border-hairline)] space-y-1.5">
                        <label
                          htmlFor="legal-note-input"
                          className="block type-sm font-medium text-[var(--ink-muted)]"
                        >
                          Ghi chú căn cứ pháp lý (tùy chọn)
                        </label>
                        <input
                          id="legal-note-input"
                          type="text"
                          value={legalReasoningText}
                          onChange={(e) => setLegalReasoningText(e.target.value)}
                          placeholder="Ví dụ: Khoản 2 Điều 74 Luật Sở hữu trí tuệ..."
                          disabled={showResult}
                          className="w-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] rounded-xl px-3.5 py-2.5 type-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:bg-[var(--surface-primary)] focus:border-[var(--accent-primary)] transition-colors duration-150 ease-out"
                        />
                      </div>
                    </div>
                  )}

                  {/* TYPE 3: TRUE / FALSE */}
                  {activeQuestion.type === 'true_false' && (
                    <div className="space-y-4">
                      {activeQuestion.content && !isContentDuplicatedInTitle(activeQuestion.title, activeQuestion.content) && (
                        <p className="type-body text-[var(--ink-secondary)] max-w-[65ch]">
                          {activeQuestion.content}
                        </p>
                      )}

                      <div
                        role="radiogroup"
                        aria-label="Chọn nhận định Đúng hoặc Sai"
                        className="grid grid-cols-2 gap-3 max-w-md"
                      >
                        {[
                          { val: true, label: 'Đúng', keyLabel: 'A' },
                          { val: false, label: 'Sai', keyLabel: 'B' },
                        ].map((opt) => {
                          const isSelected = selectedBool === opt.val;
                          const isCorrectOption = activeQuestion.correctBool === opt.val;

                          let btnStyle =
                            'border-[var(--border-hairline)] bg-[var(--surface-primary)] text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]';
                          if (showResult) {
                            if (isCorrectOption) {
                              btnStyle =
                                'border-[var(--semantic-success-border)] bg-[var(--semantic-success-bg)] text-[var(--semantic-success)]';
                            } else if (isSelected && !isCorrectOption) {
                              btnStyle =
                                'border-[var(--semantic-danger-border)] bg-[var(--semantic-danger-bg)] text-[var(--semantic-danger)]';
                            }
                          } else if (isSelected) {
                            btnStyle =
                              'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]';
                          }

                          return (
                            <button
                              key={String(opt.val)}
                              type="button"
                              role="radio"
                              aria-checked={isSelected}
                              onClick={() => {
                                setSelectedBool(opt.val);
                                saveProgress({ selectedBool: opt.val });
                              }}
                              disabled={showResult}
                              className={`py-3 px-4 rounded-xl border type-body font-semibold flex items-center justify-center gap-2.5 transition-colors duration-150 ease-out ${btnStyle}`}
                            >
                              <span
                                className={`w-6 h-6 rounded-md border type-sm font-semibold flex items-center justify-center shrink-0 transition-colors duration-150 ${
                                  showResult && isCorrectOption
                                    ? 'bg-[var(--semantic-success)] text-white border-[var(--semantic-success)]'
                                    : showResult && isSelected && !isCorrectOption
                                    ? 'bg-[var(--semantic-danger)] text-white border-[var(--semantic-danger)]'
                                    : isSelected
                                    ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                                    : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] border-[var(--border-hairline)]'
                                }`}
                              >
                                {opt.keyLabel}
                              </span>
                              {opt.val ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                              <span>{opt.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="tf-reasoning"
                          className="block type-sm font-medium text-[var(--ink-muted)]"
                        >
                          Lập luận và viện dẫn điều luật
                        </label>
                        <textarea
                          id="tf-reasoning"
                          rows={3}
                          value={legalReasoningText}
                          onChange={(e) => setLegalReasoningText(e.target.value)}
                          placeholder="Viện dẫn điều luật và giải thích ngắn gọn vì sao nhận định trên Đúng hoặc Sai..."
                          disabled={showResult}
                          className="w-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] rounded-xl p-3.5 type-body text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:bg-[var(--surface-primary)] focus:border-[var(--accent-primary)] transition-colors duration-150 ease-out"
                        />
                      </div>
                    </div>
                  )}

                  {/* TYPE 4: ESSAY / CASE STUDY */}
                  {activeQuestion.type === 'essay' && (
                    <div className="space-y-4">
                      {!isContentDuplicatedInTitle(activeQuestion.title, activeQuestion.content) && (
                        <div className="pb-4 border-b border-[var(--border-hairline)] space-y-1 max-w-[65ch]">
                          <p className="type-sm font-semibold text-[var(--accent-primary)]">
                            Yêu cầu tình huống
                          </p>
                          <p className="type-body text-[var(--ink-secondary)]">
                            {activeQuestion.content}
                          </p>
                        </div>
                      )}

                      <div className="space-y-2">
                        <textarea
                          rows={8}
                          value={essayText}
                          onChange={(e) => setEssayText(e.target.value)}
                          placeholder="Trình bày căn cứ pháp lý, phân tích lập luận và kết luận giải quyết tình huống..."
                          disabled={showResult || isGrading}
                          className="w-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] rounded-xl p-4 type-body text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:bg-[var(--surface-primary)] focus:border-[var(--accent-primary)] transition-colors duration-150 ease-out"
                        />
                        <div className="flex items-center justify-between type-sm text-[var(--ink-muted)] tabular-nums">
                          <span>{essayText.trim().split(/\s+/).filter(Boolean).length} từ</span>
                          <span>Chấm điểm tự động theo 3 tiêu chí pháp lý</span>
                        </div>
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={handleGradeWithGemini}
                          disabled={isGrading || !essayText.trim()}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white font-semibold type-sm transition-colors duration-150 ease-out disabled:opacity-45"
                        >
                          {isGrading && <Loader2 className="w-4 h-4 animate-spin" />}
                          <span>{isGrading ? 'Đang chấm bài tự luận...' : 'Chấm bài tự luận'}</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Explanation & Results Section (Hairline Separated, Zero Nested Cards) */}
                  {showResult && (
                    <section className="pt-6 border-t border-[var(--border-hairline)] space-y-5 max-w-[65ch]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="type-heading text-[var(--ink-primary)]">
                          Căn cứ pháp lý và đáp án
                        </h2>
                        {activeQuestion.type !== 'essay' && activeIsCorrect !== undefined && (
                          <span
                            className={`inline-flex items-center gap-1.5 type-sm font-semibold ${
                              activeIsCorrect
                                ? 'text-[var(--semantic-success)]'
                                : 'text-[var(--semantic-danger)]'
                            }`}
                          >
                            {activeIsCorrect ? (
                              <>
                                <CheckCircle2 className="w-4 h-4" />
                                <span>Chính xác</span>
                              </>
                            ) : (
                              <>
                                <XCircle className="w-4 h-4" />
                                <span>Chưa chính xác</span>
                              </>
                            )}
                          </span>
                        )}
                      </div>

                      <div className="space-y-3">
                        <p className="type-body text-[var(--ink-secondary)]">
                          <strong className="font-semibold text-[var(--ink-primary)]">Điều luật áp dụng: </strong>
                          {activeQuestion.legalGround}
                        </p>
                        <p className="type-body text-[var(--ink-secondary)]">
                          <strong className="font-semibold text-[var(--ink-primary)]">Giải thích: </strong>
                          {activeQuestion.explanation}
                        </p>
                      </div>

                      {activeQuestion.modelAnswer && (
                        <div className="pt-4 border-t border-[var(--border-hairline)] space-y-1.5">
                          <h3 className="type-body font-semibold text-[var(--semantic-success)] font-body">
                            Đáp án tham khảo
                          </h3>
                          <p className="type-body text-[var(--ink-secondary)] whitespace-pre-line">
                            {activeQuestion.modelAnswer}
                          </p>
                        </div>
                      )}

                      {geminiResult && (
                        <div className="pt-4 border-t border-[var(--border-hairline)] space-y-2.5">
                          <div className="flex items-baseline justify-between gap-4">
                            <h3 className="type-body font-semibold text-[var(--accent-primary)] font-body">
                              Nhận xét chấm tự luận
                            </h3>
                            <span className="type-heading text-[var(--accent-primary)] tabular-nums">
                              {geminiResult.score} / 10 điểm
                            </span>
                          </div>
                          <p className="type-body text-[var(--ink-secondary)]">
                            <strong className="font-semibold text-[var(--ink-primary)]">Căn cứ pháp lý: </strong>
                            {geminiResult.legal_basis_evaluation}
                          </p>
                          <p className="type-body text-[var(--ink-secondary)]">
                            <strong className="font-semibold text-[var(--ink-primary)]">Lập luận: </strong>
                            {geminiResult.argument_evaluation}
                          </p>
                          <p className="type-body text-[var(--ink-secondary)]">
                            <strong className="font-semibold text-[var(--ink-primary)]">Góp ý cải thiện: </strong>
                            {geminiResult.feedback}
                          </p>
                        </div>
                      )}
                    </section>
                  )}
                </article>

                {/* Bottom Action Footer Bar */}
                <div className="bg-[var(--surface-primary)] border border-[var(--border-hairline)] rounded-2xl px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="w-full sm:w-72 space-y-1.5">
                    <div className="flex justify-between type-sm font-medium text-[var(--ink-secondary)] tabular-nums">
                      <span>
                        {filledBlanks} / {totalBlanks} {activeQuestion.type === 'cloze' ? 'ô đã điền' : 'câu đã trả lời'}
                      </span>
                      <span>{Math.round((filledBlanks / (totalBlanks || 1)) * 100)}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-[var(--surface-subtle)] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[var(--accent-primary)] transition-[width] duration-200 ease-out"
                        style={{
                          width: `${Math.round((filledBlanks / (totalBlanks || 1)) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-auto">
                    {showResult && (
                      <button
                        type="button"
                        onClick={handleRedoQuestion}
                        className="px-4 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-primary)] hover:bg-[var(--surface-subtle)] text-[var(--ink-primary)] font-semibold type-sm transition-colors duration-150 ease-out"
                      >
                        Làm lại câu này
                      </button>
                    )}

                    {!showResult && activeQuestion.type !== 'essay' ? (
                      <button
                        type="button"
                        onClick={handleCheckAnswer}
                        className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white font-semibold type-sm transition-colors duration-150 ease-out"
                      >
                        <span>Kiểm tra đáp án</span>
                        <Check className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          if (currentIndex < filteredQuestions.length - 1) {
                            handleSelectQuestion(filteredQuestions[currentIndex + 1].id);
                          }
                        }}
                        disabled={currentIndex >= filteredQuestions.length - 1}
                        className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[var(--ink-primary)] hover:bg-slate-800 disabled:opacity-40 text-white font-semibold type-sm transition-colors duration-150 ease-out"
                      >
                        <span>Câu tiếp theo</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </>
            ) : (
              /* ================= CONTINUOUS SCROLLING VIEW ================= */
              <div className="space-y-4">
                {visibleQuestions.map((q, vIdx) => {
                  const qState = studyData.questionStates?.[q.id];
                  const isSubmitted = !!qState?.showResult || !!studyData.completedQuestions[q.id];
                  const currentOpt = resolveInitialSelectedOption(qState, q);
                  const isBookmarkedQ = studyData.bookmarks.includes(q.id);
                  const isFocused = q.id === activeQuestionId;

                  return (
                    <article
                      key={q.id}
                      id={`question-${q.id}`}
                      data-continuous-card-id={q.id}
                      onClick={() => {
                        cancelProgrammaticScrollLock();
                        activeQuestionIdRef.current = q.id;
                        setActiveQuestionId(q.id);
                      }}
                      onMouseMove={(e) => handleContinuousCardMouseMove(q.id, e)}
                      onMouseEnter={(e) => handleContinuousCardMouseEnter(q.id, e)}
                      className={`bg-[var(--surface-primary)] rounded-2xl border p-6 sm:p-8 space-y-5 transition-[border-color,box-shadow] duration-150 ease-out ${
                        isFocused
                          ? 'border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]/20 shadow-[0_8px_24px_rgba(29,78,216,0.06)]'
                          : 'border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <header className="flex items-start justify-between gap-4">
                        <div className="space-y-1 min-w-0 max-w-[65ch]">
                          <h2 className="type-heading text-[var(--ink-primary)] whitespace-pre-line">
                            <span className="text-[var(--ink-muted)] tabular-nums mr-2">{vIdx + 1}.</span>
                            {q.title}
                          </h2>
                          <p className="type-sm text-[var(--ink-muted)]">
                            {typeLabels[q.type]} · {q.lawReference}
                            {isFocused ? ' · Đang tập trung' : ''}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {isSubmitted && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleContinuousRedo(q.id);
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[var(--ink-muted)] hover:text-[var(--semantic-danger)] hover:bg-[var(--semantic-danger-bg)] type-sm font-medium transition-colors duration-150 ease-out"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Làm lại</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleBookmark(q.id);
                            }}
                            className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-colors duration-150 ease-out ${
                              isBookmarkedQ
                                ? 'bg-[var(--semantic-warn-bg)] text-[var(--semantic-warn)] border-[var(--semantic-warn-border)]'
                                : 'border-[var(--border-hairline)] text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)]'
                            }`}
                            aria-label="Lưu câu hỏi"
                          >
                            {isBookmarkedQ ? (
                              <BookmarkCheck className="w-4 h-4" />
                            ) : (
                              <Bookmark className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </header>

                      {q.content && !isContentDuplicatedInTitle(q.title, q.content) && (
                        <p className="type-body text-[var(--ink-secondary)] max-w-[65ch]">
                          {q.content}
                        </p>
                      )}

                      {q.type === 'multiple_choice' && q.options && (
                        <div className="space-y-2">
                          {q.options.map((opt, oIdx) => {
                            const isSelected = currentOpt === oIdx;
                            const isCorrect = oIdx === q.correctOptionIndex;
                            const keyLabel = ['A', 'B', 'C', 'D'][oIdx] || `${oIdx + 1}`;

                            let optClass =
                              'border-[var(--border-hairline)] bg-[var(--surface-primary)] text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]/65';
                            if (isSubmitted) {
                              if (isCorrect) {
                                optClass =
                                  'border-[var(--semantic-success-border)] bg-[var(--semantic-success-bg)] text-[var(--ink-primary)] font-medium';
                              } else if (isSelected && !isCorrect) {
                                optClass =
                                  'border-[var(--semantic-danger-border)] bg-[var(--semantic-danger-bg)] text-[var(--ink-primary)]';
                              }
                            } else if (isSelected) {
                              optClass =
                                'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--ink-primary)] font-medium';
                            }

                            return (
                              <label
                                key={oIdx}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (!isSubmitted) handleContinuousOptionSelect(q, oIdx);
                                }}
                                className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors duration-150 ease-out ${optClass}`}
                              >
                                <span
                                  className={`w-6 h-6 rounded-md border type-sm font-semibold flex items-center justify-center shrink-0 mt-0.5 ${
                                    isSelected
                                      ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                                      : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] border-[var(--border-hairline)]'
                                  }`}
                                >
                                  {keyLabel}
                                </span>
                                <span className="type-body flex-1">{opt}</span>
                              </label>
                            );
                          })}
                        </div>
                      )}

                      {q.type === 'true_false' && (
                        <div className="grid grid-cols-2 gap-3 max-w-md">
                          {[
                            { val: true, label: 'Đúng', keyLabel: 'A' },
                            { val: false, label: 'Sai', keyLabel: 'B' },
                          ].map((opt) => {
                            const currentBool =
                              qState?.selectedBool ?? (q.id === activeQuestion.id ? selectedBool : null);
                            const isSelected = currentBool === opt.val;
                            const isCorrect = q.correctBool === opt.val;

                            let btnClass =
                              'border-[var(--border-hairline)] bg-[var(--surface-primary)] text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]';
                            if (isSubmitted) {
                              if (isCorrect) {
                                btnClass =
                                  'border-[var(--semantic-success-border)] bg-[var(--semantic-success-bg)] text-[var(--semantic-success)]';
                              } else if (isSelected && !isCorrect) {
                                btnClass =
                                  'border-[var(--semantic-danger-border)] bg-[var(--semantic-danger-bg)] text-[var(--semantic-danger)]';
                              }
                            } else if (isSelected) {
                              btnClass =
                                'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]';
                            }

                            return (
                              <button
                                key={String(opt.val)}
                                type="button"
                                disabled={isSubmitted}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (!isSubmitted) handleContinuousBoolSelect(q, opt.val);
                                }}
                                className={`py-2.5 px-3 rounded-xl border type-body font-semibold flex items-center justify-center gap-2 transition-colors duration-150 ease-out ${btnClass}`}
                              >
                                <span
                                  className={`w-6 h-6 rounded-md border type-sm font-semibold flex items-center justify-center shrink-0 transition-colors duration-150 ${
                                    isSubmitted && isCorrect
                                      ? 'bg-[var(--semantic-success)] text-white border-[var(--semantic-success)]'
                                      : isSubmitted && isSelected && !isCorrect
                                      ? 'bg-[var(--semantic-danger)] text-white border-[var(--semantic-danger)]'
                                      : isSelected
                                      ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                                      : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] border-[var(--border-hairline)]'
                                  }`}
                                >
                                  {opt.keyLabel}
                                </span>
                                {opt.val ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                                <span>{opt.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {(isSubmitted || settings.showExplanationsImmediately) &&
                        (q.explanation || q.legalGround) && (
                          <div className="pt-4 border-t border-[var(--border-hairline)] space-y-1.5 max-w-[65ch]">
                            {q.legalGround && (
                              <p className="type-sm text-[var(--ink-secondary)]">
                                <strong className="font-semibold text-[var(--ink-primary)]">Căn cứ: </strong>
                                {q.legalGround}
                              </p>
                            )}
                            {q.explanation && (
                              <p className="type-body text-[var(--ink-secondary)]">
                                <strong className="font-semibold text-[var(--ink-primary)]">Giải thích: </strong>
                                {q.explanation}
                              </p>
                            )}
                          </div>
                        )}

                      {!isSubmitted && (
                        <div className="pt-2 flex justify-end">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleContinuousSubmit(q);
                            }}
                            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white type-sm font-semibold transition-colors duration-150 ease-out"
                          >
                            <span>Kiểm tra câu này</span>
                            <Check className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}

                {visibleQuestions.length < filteredQuestions.length ? (
                  <div className="py-6 text-center space-y-3">
                    <div ref={chunkSentinelRef} className="h-4" />
                    <button
                      type="button"
                      onClick={() => setLoadedChunkCount((prev) => prev + 1)}
                      className="px-6 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-primary)] hover:bg-[var(--surface-subtle)] text-[var(--ink-primary)] font-semibold type-sm tabular-nums transition-colors duration-150 ease-out"
                    >
                      Tải thêm 15 câu tiếp theo ({visibleQuestions.length} / {filteredQuestions.length})
                    </button>
                  </div>
                ) : (
                  <div className="py-8 text-center type-sm text-[var(--ink-muted)] tabular-nums">
                    Đã hiển thị toàn bộ {filteredQuestions.length} câu hỏi.
                  </div>
                )}
              </div>
            )}
          </main>
        </div>
        )}
      </div>

      {/* Lower-right floating Resume / Jump-to-Top button for Questions view */}
      {!(activeSubject === 'gdtmqt' && gdtmqtStudyView === 'oral_flashcards') && (
        <FloatingResumeButton
          mode={
            resumeQuestionTarget
              ? 'resume'
              : isScrolledDown || currentIndex > 0
              ? 'top'
              : 'hidden'
          }
          resumeLabel={
            resumeQuestionTarget ? `Tiếp tục ${resumeQuestionTarget.label}` : undefined
          }
          onResume={handleResumeLastQuestion}
          onDismissResume={() => {
            setResumeQuestionTarget(null);
            hasUserNavigatedQuestionRef.current = true;
          }}
          onJumpToTop={handleJumpToTop}
        />
      )}
    </div>
  );
};
