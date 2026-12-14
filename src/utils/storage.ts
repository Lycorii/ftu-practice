import { SubjectId } from '../types';

export interface SavedQuestionState {
  clozeInputs?: Record<number, string>;
  selectedOption?: number | null;
  selectedOptionText?: string | null;
  selectedBool?: boolean | null;
  legalReasoningText?: string;
  essayText?: string;
  showResult?: boolean;
  score?: number;
  isCorrect?: boolean;
  geminiResult?: any;
  updatedAt: number;
}

export type StudyProgressSource = 'question' | 'book' | 'flashcard';

export interface CompletedItemRecord {
  score: number;
  lastAttemptAt: number;
  isCorrect: boolean;
  source?: StudyProgressSource;
}

export interface UserStudyData {
  bookmarks: string[]; // Question IDs, book oral IDs, or flashcard IDs
  completedQuestions: Record<string, CompletedItemRecord>;
  wrongQuestionIds: string[];
  questionStates?: Record<string, SavedQuestionState>;
  userProfile: {
    name: string;
    avatar: string;
  };
}

export function recordStudyItemProgress(
  prev: UserStudyData,
  itemId: string,
  status: 'auto' | 'mastered' | 'review',
  source: StudyProgressSource
): UserStudyData {
  const existing = prev.completedQuestions[itemId];
  const now = Date.now();

  if (status === 'auto') {
    // Preserve explicit "review needed" flag if user manually flagged this item
    if (existing && !existing.isCorrect) {
      if (now - existing.lastAttemptAt < 15000) return prev;
      return {
        ...prev,
        completedQuestions: {
          ...prev.completedQuestions,
          [itemId]: {
            ...existing,
            lastAttemptAt: now,
            source: existing.source ?? source,
          },
        },
      };
    }
    if (existing && existing.isCorrect && now - existing.lastAttemptAt < 15000) {
      return prev;
    }
    return {
      ...prev,
      completedQuestions: {
        ...prev.completedQuestions,
        [itemId]: {
          score: 10,
          lastAttemptAt: now,
          isCorrect: true,
          source,
        },
      },
    };
  }

  const isCorrect = status === 'mastered';
  return {
    ...prev,
    completedQuestions: {
      ...prev.completedQuestions,
      [itemId]: {
        score: isCorrect ? 10 : 0,
        lastAttemptAt: now,
        isCorrect,
        source,
      },
    },
  };
}

const SHTT_STORAGE_KEY = 'shtt_learning_platform_data_v2';
const IMK_STORAGE_KEY = 'imk_learning_platform_data_v1';
const TMA301_STORAGE_KEY = 'tma301_learning_platform_data_v1';
const GDTMQT_STORAGE_KEY = 'gdtmqt_learning_platform_data_v1';
const ACTIVE_SUBJECT_KEY = 'shtt_active_subject';

export const AVATAR_OPTIONS = [
  '🐱', '🐰', '🦊', '🐼', '🐻', '🐸',
  '🐧', '🐨', '🐥', '🐶', '🦄', '🐭', '🐮',
  '🌐', '📈', '🎯', '🚀', '💼', '💡', '🚢', '🏛️'
];

function getSubjectKey(subject: SubjectId): string {
  if (subject === 'gdtmqt') return GDTMQT_STORAGE_KEY;
  if (subject === 'tma301') return TMA301_STORAGE_KEY;
  if (subject === 'imk') return IMK_STORAGE_KEY;
  return SHTT_STORAGE_KEY;
}

export function getActiveSubject(): SubjectId {
  try {
    const searchParams = new URLSearchParams(window.location.search);
    const sub = (searchParams.get('subject') || searchParams.get('course') || '').toLowerCase();
    if (sub === 'gdtmqt') return 'gdtmqt';
    if (sub === 'tma301' || sub === 'tma' || sub === 'itl') return 'tma301';
    if (sub === 'imk') return 'imk';
    if (sub === 'shtt') return 'shtt';
    const saved = localStorage.getItem(ACTIVE_SUBJECT_KEY);
    if (saved === 'gdtmqt' || saved === 'tma301' || saved === 'imk' || saved === 'shtt') return saved;
  } catch (e) {
    console.error(e);
  }
  return 'shtt';
}

export function saveActiveSubject(subject: SubjectId): void {
  try {
    localStorage.setItem(ACTIVE_SUBJECT_KEY, subject);
  } catch (e) {
    console.error(e);
  }
}

export function getInitialStudyData(subject: SubjectId = 'shtt'): UserStudyData {
  const key = getSubjectKey(subject);
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (!parsed.questionStates) parsed.questionStates = {};
      return parsed;
    }
  } catch (e) {
    console.error(`Failed to load ${subject} study data from localStorage`, e);
  }

  const defaultBookmarks = subject === 'gdtmqt'
    ? ['q-gdtmqt-001', 'q-gdtmqt-163']
    : subject === 'tma301'
      ? ['q-tma301-cau-001', 'q-tma301-cau-031']
      : subject === 'imk'
        ? ['q-imk-ch1-01', 'q-imk-ch2-01']
        : ['q-ch3-01', 'q-ch3-06'];

  const defaultName = subject === 'gdtmqt'
    ? 'Học viên GDTMQT'
    : subject === 'tma301'
      ? 'Học viên TMA301'
      : subject === 'imk'
        ? 'Học viên IMK'
        : 'Sinh viên SHTT';

  const defaultAvatar = subject === 'gdtmqt'
    ? '🚢'
    : subject === 'tma301'
      ? '🚢'
      : subject === 'imk'
        ? '🌐'
        : '🐧';

  return {
    bookmarks: defaultBookmarks,
    completedQuestions: {},
    wrongQuestionIds: [],
    questionStates: {},
    userProfile: {
      name: defaultName,
      avatar: defaultAvatar,
    },
  };
}

export function saveStudyData(data: UserStudyData, subject: SubjectId = 'shtt'): void {
  const key = getSubjectKey(subject);
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.error(`Failed to save ${subject} study data to localStorage`, e);
  }
}
