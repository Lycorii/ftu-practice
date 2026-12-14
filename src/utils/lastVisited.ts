import { SubjectId } from '../types';

export interface LastVisitedQuestion {
  questionId: string;
  questionIndex: number;
  label: string;
  updatedAt: number;
}

export interface LastVisitedOralFlashcard {
  itemId: string;
  itemNumber: number;
  index: number;
  section: string;
  updatedAt: number;
}

export interface LastVisitedTermFlashcard {
  cardId: string;
  index: number;
  label: string;
  updatedAt: number;
}

export interface LastVisitedBookPage {
  itemId: string;
  itemNumber: number;
  itemIndex: number;
  section: string;
  isAnswerSide?: boolean;
  updatedAt: number;
}

const STORAGE_PREFIX = 'ftu_study_last_visited_v1';

function readJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota/storage errors
  }
}

// 1. Questions page (per subject)
export function getLastVisitedQuestion(subject: SubjectId): LastVisitedQuestion | null {
  return readJson<LastVisitedQuestion>(`${STORAGE_PREFIX}:questions:${subject}`);
}

export function saveLastVisitedQuestion(subject: SubjectId, data: LastVisitedQuestion): void {
  writeJson(`${STORAGE_PREFIX}:questions:${subject}`, data);
}

// 2. Oral Flashcards (GDTMQT Câu hỏi vấn đáp)
export function getLastVisitedOralFlashcard(): LastVisitedOralFlashcard | null {
  return readJson<LastVisitedOralFlashcard>(`${STORAGE_PREFIX}:oral_flashcards:gdtmqt`);
}

export function saveLastVisitedOralFlashcard(data: LastVisitedOralFlashcard): void {
  writeJson(`${STORAGE_PREFIX}:oral_flashcards:gdtmqt`, data);
}

// 3. Term Flashcards (per subject in ReviewCenter)
export function getLastVisitedTermFlashcard(subject: SubjectId): LastVisitedTermFlashcard | null {
  return readJson<LastVisitedTermFlashcard>(`${STORAGE_PREFIX}:term_flashcards:${subject}`);
}

export function saveLastVisitedTermFlashcard(
  subject: SubjectId,
  data: LastVisitedTermFlashcard
): void {
  writeJson(`${STORAGE_PREFIX}:term_flashcards:${subject}`, data);
}

// 4. 3D Study Book (Đề vấn đáp)
export function getLastVisitedBookPage(): LastVisitedBookPage | null {
  return readJson<LastVisitedBookPage>(`${STORAGE_PREFIX}:study_book:gdtmqt`);
}

export function saveLastVisitedBookPage(data: LastVisitedBookPage): void {
  writeJson(`${STORAGE_PREFIX}:study_book:gdtmqt`, data);
}
