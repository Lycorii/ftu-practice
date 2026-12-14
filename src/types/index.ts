export type QuestionType = 'cloze' | 'multiple_choice' | 'true_false' | 'essay';

export type ChapterId = 'ch1' | 'ch2' | 'ch3' | 'ch4' | 'ch5' | 'ch6' | 'ch7';

export type SubjectId = 'shtt' | 'imk' | 'tma301' | 'gdtmqt';

export interface Question {
  id: string;
  chapterId: ChapterId;
  chapterTitle: string;
  topic: string;
  type: QuestionType;
  lawReference: string; // e.g. "Điều 72 - Điều kiện bảo hộ nhãn hiệu"
  title: string;
  content: string; // text or prompt
  // For Cloze
  clozeTemplate?: string; // Text with placeholders like {{1}}, {{2}}
  clozeBlanks?: {
    id: number;
    answer: string;
    acceptableAnswers?: string[];
    hint?: string;
  }[];
  // For Multiple Choice
  options?: string[];
  correctOptionIndex?: number;
  correctOptionText?: string;
  // For True / False
  correctBool?: boolean;
  // Explanations and Legal Grounds
  legalGround: string;
  explanation: string;
  // For Essay / Case Study
  modelAnswer?: string;
  evaluationCriteria?: {
    legalBasis: string;
    reasoning: string;
    conclusion: string;
  };
  ref?: string;
  ground?: string;
  tags?: string[];
  difficulty?: 'easy' | 'medium' | 'hard' | string;
  sourceDataset?: string;
}

export interface ChapterMeta {
  id: ChapterId;
  title: string;
  shortName: string;
  description: string;
  subtopics: string[];
  articleRange: string;
}

export interface GeminiEvaluation {
  score: number; // 0 to 10
  legal_basis_evaluation: string;
  argument_evaluation: string;
  feedback: string;
  suggested_answer: string;
}

export interface PlayerAnswer {
  questionId: string;
  type: QuestionType;
  selectedOption?: number;
  selectedOptionText?: string;
  selectedBool?: boolean;
  clozeAnswers?: Record<number, string>;
  essayText?: string;
  legalReasoningText?: string;
  isCorrect?: boolean;
  score?: number;
  geminiReview?: GeminiEvaluation;
}

export interface Player {
  id: string;
  name: string;
  avatar: string;
  isHost: boolean;
  isReady: boolean;
  progress: number; // e.g. 5 out of 10
  totalQuestions: number;
  disconnected?: boolean;
  submitted: boolean;
  submittedAt?: number;
  totalScore: number;
  answers: Record<string, PlayerAnswer>;
}

export interface RoomConfig {
  roomName: string;
  isPrivate: boolean;
  pinCode?: string;
  maxPlayers: number;
  timeLimitMinutes: number; // 0 = unlimited
  questionCount: number;
  questionTypes: QuestionType[];
  chapters: ChapterId[];
  specificTopics?: string[];
  perTypeCounts?: Record<QuestionType, number>;
  questionSource?: 'all' | 'google_docs' | 'bank_b' | 'core' | 'unattempted' | 'wrong' | 'bookmarked';
  subject?: SubjectId;
}

export type RoomStatus = 'waiting' | 'in_exam' | 'grading' | 'review';

export interface GameRoom {
  id: string;
  code: string;
  config: RoomConfig;
  status: RoomStatus;
  hostId: string;
  players: Record<string, Player>;
  questions: Question[];
  startedAt?: number;
  endsAt?: number;
  roundNumber: number;
}

export interface DurationEntry {
  id: string;
  subject: string;
  category: string;
  duration: string;
  renewal: string;
  legalBasis: string;
  note: string;
}

export interface DisputeCase {
  id: string;
  title: string;
  parties: string;
  category: string;
  summary: string;
  conflictPoint: string;
  resolution: string;
  legalLesson: string;
  keyArticles: string;
}

export interface Flashcard {
  id: string;
  chapterId: ChapterId;
  term: string;
  definition: string;
  legalBasis: string;
  practicalExample: string;
}
