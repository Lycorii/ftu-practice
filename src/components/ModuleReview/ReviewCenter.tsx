import React, { useState, useMemo, useRef, useCallback } from 'react';
import {
  Search,
  RotateCw,
  ChevronLeft,
  ChevronRight,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  RotateCcw,
} from 'lucide-react';
import { DURATION_TABLE, DISPUTE_CASES, FLASHCARDS, CHAPTERS, QUESTIONS } from '../../data/ipLawData';
import { IMK_SUMMARY_TABLE, IMK_CASES, IMK_FLASHCARDS, IMK_CHAPTERS, IMK_QUESTIONS } from '../../data/imkData';
import { TMA301_SUMMARY_TABLE, TMA301_CASES, TMA301_FLASHCARDS, TMA301_CHAPTERS, TMA301_QUESTIONS } from '../../data/tma301Data';
import { GDTMQT_SUMMARY_TABLE, GDTMQT_CASES, GDTMQT_FLASHCARDS, GDTMQT_CHAPTERS, GDTMQT_QUESTIONS } from '../../data/gdtmqtData';
import { SubjectId } from '../../types';
import {
  UserStudyData,
  StudyProgressSource,
  recordStudyItemProgress,
  getInitialStudyData,
  saveStudyData,
} from '../../utils/storage';
import { LearningHeatmap, TrackableItem } from './LearningHeatmap';
import { StudyBook3D } from './StudyBook3D';
import { OralFlashcardDeck } from '../ModuleStudy/OralFlashcardDeck';
import { GDTMQT_ORAL_QA, getOralQAChapterId } from '../../data/gdtmqtOralQA';
import {
  getLastVisitedTermFlashcard,
  saveLastVisitedTermFlashcard,
  LastVisitedTermFlashcard,
} from '../../utils/lastVisited';
import { ScrubProgressBar } from '../ScrubProgressBar';
import { FloatingResumeButton } from '../FloatingResumeButton';

interface ReviewCenterProps {
  studyData: UserStudyData;
  onUpdateStudyData: (newData: UserStudyData) => void;
  subTab: 'duration' | 'cases' | 'flashcards' | 'studybook' | 'progress';
  setSubTab: (subTab: 'duration' | 'cases' | 'flashcards' | 'studybook' | 'progress') => void;
  activeSubject?: SubjectId;
  isModalOpen?: boolean;
}

export const ReviewCenter: React.FC<ReviewCenterProps> = ({
  studyData,
  onUpdateStudyData,
  subTab,
  setSubTab,
  activeSubject = 'shtt',
  isModalOpen = false,
}) => {
  const currentDurationTable =
    activeSubject === 'gdtmqt'
      ? GDTMQT_SUMMARY_TABLE
      : activeSubject === 'tma301'
      ? TMA301_SUMMARY_TABLE
      : activeSubject === 'imk'
      ? IMK_SUMMARY_TABLE
      : DURATION_TABLE;
  const currentDisputeCases =
    activeSubject === 'gdtmqt'
      ? GDTMQT_CASES
      : activeSubject === 'tma301'
      ? TMA301_CASES
      : activeSubject === 'imk'
      ? IMK_CASES
      : DISPUTE_CASES;
  const currentFlashcards =
    activeSubject === 'gdtmqt'
      ? GDTMQT_FLASHCARDS
      : activeSubject === 'tma301'
      ? TMA301_FLASHCARDS
      : activeSubject === 'imk'
      ? IMK_FLASHCARDS
      : FLASHCARDS;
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

  const [durationSearch, setDurationSearch] = useState('');
  const [selectedDurationCategory, setSelectedDurationCategory] = useState<string>('all');

  const [caseSearch, setCaseSearch] = useState('');
  const [selectedCaseId, setSelectedCaseId] = useState<string>(() => currentDisputeCases[0].id);

  const [currentCardIdx, setCurrentCardIdx] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [flashcardFilter, setFlashcardFilter] = useState<'all' | 'bookmarked'>('all');
  const [gdtmqtFlashcardSource, setGdtmqtFlashcardSource] = useState<'oral' | 'terms'>('oral');
  const [resumeTermTarget, setResumeTermTarget] = useState<LastVisitedTermFlashcard | null>(() => {
    const saved = getLastVisitedTermFlashcard(activeSubject);
    if (!saved) return null;
    const idx = currentFlashcards.findIndex((f) => f.id === saved.cardId);
    if (idx <= 0) return null;
    return { ...saved, index: idx, label: `Thẻ ${idx + 1}` };
  });
  const hasInteractedTermRef = React.useRef(false);

  const studyDataRef = useRef(studyData);
  studyDataRef.current = studyData;

  const handleToggleBookmark = (id: string) => {
    const nextB = studyData.bookmarks.includes(id)
      ? studyData.bookmarks.filter((b) => b !== id)
      : [...studyData.bookmarks, id];
    onUpdateStudyData({ ...studyData, bookmarks: nextB });
  };

  const handleRecordItemProgress = useCallback(
    (itemId: string, status: 'auto' | 'mastered' | 'review', source: StudyProgressSource) => {
      // If user reviews the GDTMQT 3D Study Book while another subject is selected, persist into GDTMQT data too
      if (source === 'book' && activeSubject !== 'gdtmqt') {
        const gdtmqtData = getInitialStudyData('gdtmqt');
        const nextGdtmqt = recordStudyItemProgress(gdtmqtData, itemId, status, 'book');
        if (nextGdtmqt !== gdtmqtData) {
          saveStudyData(nextGdtmqt, 'gdtmqt');
        }
        return;
      }
      const latest = studyDataRef.current;
      const next = recordStudyItemProgress(latest, itemId, status, source);
      if (next !== latest) {
        onUpdateStudyData(next);
      }
    },
    [activeSubject, onUpdateStudyData]
  );

  const durationCategories = ['all', ...Array.from(new Set(currentDurationTable.map((d) => d.category)))];

  React.useEffect(() => {
    setSelectedCaseId(currentDisputeCases[0]?.id || '');
    setSelectedDurationCategory('all');
    setCurrentCardIdx(0);
    setIsFlipped(false);
    setFlashcardFilter('all');
    hasInteractedTermRef.current = false;

    const saved = getLastVisitedTermFlashcard(activeSubject);
    if (saved) {
      const idx = currentFlashcards.findIndex((f) => f.id === saved.cardId);
      if (idx > 0) {
        setResumeTermTarget({ ...saved, index: idx, label: `Thẻ ${idx + 1}` });
      } else {
        setResumeTermTarget(null);
      }
    } else {
      setResumeTermTarget(null);
    }
  }, [activeSubject]);

  const filteredDurations = currentDurationTable.filter((d) => {
    const matchCat = selectedDurationCategory === 'all' || d.category === selectedDurationCategory;
    const matchSearch =
      durationSearch.trim() === '' ||
      d.subject.toLowerCase().includes(durationSearch.toLowerCase()) ||
      d.duration.toLowerCase().includes(durationSearch.toLowerCase()) ||
      d.legalBasis.toLowerCase().includes(durationSearch.toLowerCase());
    return matchCat && matchSearch;
  });

  const filteredCases = currentDisputeCases.filter(
    (c) =>
      caseSearch.trim() === '' ||
      c.title.toLowerCase().includes(caseSearch.toLowerCase()) ||
      c.parties.toLowerCase().includes(caseSearch.toLowerCase()) ||
      c.summary.toLowerCase().includes(caseSearch.toLowerCase())
  );

  const activeCase =
    currentDisputeCases.find((c) => c.id === selectedCaseId) || currentDisputeCases[0];

  const filteredFlashcards = currentFlashcards.filter((f) => {
    if (flashcardFilter === 'bookmarked') {
      return studyData.bookmarks.includes(f.id);
    }
    return true;
  });

  const activeFlashcard = filteredFlashcards[currentCardIdx] || filteredFlashcards[0];

  const isViewingTermFlashcards =
    subTab === 'flashcards' && !(activeSubject === 'gdtmqt' && gdtmqtFlashcardSource === 'oral');

  // Persist last visited term flashcard
  React.useEffect(() => {
    if (!isViewingTermFlashcards || !activeFlashcard) return;
    const fullIdx = currentFlashcards.findIndex((f) => f.id === activeFlashcard.id);
    if (fullIdx < 0) return;

    if (resumeTermTarget) {
      if (activeFlashcard.id === resumeTermTarget.cardId || fullIdx >= resumeTermTarget.index) {
        setResumeTermTarget(null);
        hasInteractedTermRef.current = true;
        saveLastVisitedTermFlashcard(activeSubject, {
          cardId: activeFlashcard.id,
          index: fullIdx,
          label: `Thẻ ${fullIdx + 1}`,
          updatedAt: Date.now(),
        });
      }
      return;
    }

    if (hasInteractedTermRef.current || fullIdx > 0) {
      saveLastVisitedTermFlashcard(activeSubject, {
        cardId: activeFlashcard.id,
        index: fullIdx,
        label: `Thẻ ${fullIdx + 1}`,
        updatedAt: Date.now(),
      });
    }
  }, [
    isViewingTermFlashcards,
    activeFlashcard,
    currentFlashcards,
    activeSubject,
    resumeTermTarget,
  ]);

  const handleResumeTermFlashcard = () => {
    if (!resumeTermTarget) return;
    hasInteractedTermRef.current = true;
    const targetId = resumeTermTarget.cardId;
    setResumeTermTarget(null);
    setFlashcardFilter('all');
    setIsFlipped(false);
    const idx = currentFlashcards.findIndex((f) => f.id === targetId);
    setCurrentCardIdx(idx >= 0 ? idx : Math.min(resumeTermTarget.index, currentFlashcards.length - 1));
  };

  const hasOralItems = activeSubject === 'gdtmqt';
  const currentOralItems = useMemo(
    () => (hasOralItems ? GDTMQT_ORAL_QA : []),
    [hasOralItems]
  );

  // Unified trackable items: Question Bank + Book / Oral Flashcards + Term Flashcards
  const allTrackableItems = useMemo<TrackableItem[]>(() => {
    const list: TrackableItem[] = currentQuestions.map((q) => ({
      id: q.id,
      chapterId: q.chapterId,
      source: 'question',
    }));
    for (const oral of currentOralItems) {
      list.push({
        id: oral.id,
        chapterId: getOralQAChapterId(oral),
        source: 'oral',
      });
    }
    for (const fc of currentFlashcards) {
      list.push({
        id: fc.id,
        chapterId: fc.chapterId,
        source: 'flashcard',
      });
    }
    return list;
  }, [currentQuestions, currentOralItems, currentFlashcards]);

  const progressSummary = useMemo(() => {
    const computeBucket = (itemsList: TrackableItem[]) => {
      let attempted = 0;
      let mastered = 0;
      let needsReview = 0;
      for (const it of itemsList) {
        const rec = studyData.completedQuestions[it.id];
        if (rec) {
          attempted += 1;
          if (rec.isCorrect) mastered += 1;
          else needsReview += 1;
        }
      }
      return {
        total: itemsList.length,
        attempted,
        mastered,
        needsReview,
        completionRate: itemsList.length > 0 ? Math.round((mastered / itemsList.length) * 100) : 0,
        accuracy: attempted > 0 ? Math.round((mastered / attempted) * 100) : 0,
      };
    };

    const questionItems = allTrackableItems.filter((it) => it.source === 'question');
    const oralItems = allTrackableItems.filter((it) => it.source === 'oral');
    const flashcardItems = allTrackableItems.filter((it) => it.source === 'flashcard');

    const overall = computeBucket(allTrackableItems);
    const questions = computeBucket(questionItems);
    const oral = computeBucket(oralItems);
    const flashcards = computeBucket(flashcardItems);

    const quizWrongSet = new Set(studyData.wrongQuestionIds);
    let totalNeedReview = 0;
    for (const it of allTrackableItems) {
      const rec = studyData.completedQuestions[it.id];
      if (it.source === 'question') {
        if (quizWrongSet.has(it.id) || (rec && !rec.isCorrect)) {
          totalNeedReview += 1;
        }
      } else if (rec && !rec.isCorrect) {
        totalNeedReview += 1;
      }
    }

    return { overall, questions, oral, flashcards, totalNeedReview };
  }, [allTrackableItems, studyData.completedQuestions, studyData.wrongQuestionIds]);

  const chapterStats = useMemo(
    () =>
      currentChapters.map((chap) => {
        const chapAll = allTrackableItems.filter((it) => it.chapterId === chap.id);
        const chapQuiz = chapAll.filter((it) => it.source === 'question');
        const chapOral = chapAll.filter((it) => it.source === 'oral');
        const chapFlash = chapAll.filter((it) => it.source === 'flashcard');

        const completedInChap = chapAll.filter((it) => studyData.completedQuestions[it.id]?.isCorrect);
        const attemptedInChap = chapAll.filter((it) => studyData.completedQuestions[it.id]);
        const accuracy =
          attemptedInChap.length > 0
            ? Math.round((completedInChap.length / attemptedInChap.length) * 100)
            : 0;
        const completionRate =
          chapAll.length > 0 ? Math.round((completedInChap.length / chapAll.length) * 100) : 0;

        return {
          chapter: chap,
          total: chapAll.length,
          completed: completedInChap.length,
          attempted: attemptedInChap.length,
          accuracy,
          completionRate,
          quizTotal: chapQuiz.length,
          quizCompleted: chapQuiz.filter((it) => studyData.completedQuestions[it.id]?.isCorrect).length,
          oralTotal: chapOral.length,
          oralCompleted: chapOral.filter((it) => studyData.completedQuestions[it.id]?.isCorrect).length,
          flashTotal: chapFlash.length,
          flashCompleted: chapFlash.filter((it) => studyData.completedQuestions[it.id]?.isCorrect).length,
        };
      }),
    [currentChapters, allTrackableItems, studyData.completedQuestions]
  );

  const activeTermProgressRecord = activeFlashcard
    ? studyData.completedQuestions[activeFlashcard.id]
    : undefined;

  const handleToggleTermFlip = () => {
    if (!activeFlashcard) return;
    setIsFlipped((prev) => {
      const next = !prev;
      if (next) {
        handleRecordItemProgress(activeFlashcard.id, 'auto', 'flashcard');
      }
      return next;
    });
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[var(--bg-canvas)] text-[var(--ink-primary)] overflow-x-clip">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">

        {/* ================= 1. REFERENCE / DURATION TABLE ================= */}
        {subTab === 'duration' && (
          <div className="bg-[var(--surface-primary)] border border-[var(--border-hairline)] rounded-2xl overflow-hidden">
            {/* Table Toolbar */}
            <div className="p-4 sm:p-5 border-b border-[var(--border-hairline)] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--ink-muted)] pointer-events-none" />
                <input
                  type="text"
                  value={durationSearch}
                  onChange={(e) => setDurationSearch(e.target.value)}
                  placeholder="Tìm đối tượng, thời hạn hoặc căn cứ..."
                  className="w-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] rounded-xl pl-10 pr-3.5 py-2 type-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:bg-[var(--surface-primary)] focus:border-[var(--accent-primary)] transition-colors duration-150 ease-out"
                />
              </div>

              {durationCategories.length > 2 && (
                <div className="flex items-center gap-2.5">
                  <label
                    htmlFor="duration-category-select"
                    className="type-sm font-medium text-[var(--ink-muted)] whitespace-nowrap"
                  >
                    Nhóm nội dung
                  </label>
                  <select
                    id="duration-category-select"
                    value={selectedDurationCategory}
                    onChange={(e) => setSelectedDurationCategory(e.target.value)}
                    className="bg-[var(--surface-subtle)] border border-[var(--border-hairline)] rounded-xl px-3 py-2 type-sm font-medium text-[var(--ink-primary)] focus:bg-[var(--surface-primary)] focus:border-[var(--accent-primary)] transition-colors duration-150 ease-out"
                  >
                    {durationCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat === 'all' ? 'Tất cả nhóm' : cat}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-[var(--surface-subtle)]/70 border-b border-[var(--border-hairline)]">
                  <tr className="type-sm font-semibold text-[var(--ink-muted)]">
                    <th className="py-3.5 px-5">
                      {activeSubject === 'gdtmqt'
                        ? 'Quy tắc hoặc nội dung'
                        : activeSubject === 'tma301'
                        ? 'Khái niệm và công thức'
                        : activeSubject === 'imk'
                        ? 'Chiến lược và mô hình'
                        : 'Đối tượng bảo hộ'}
                    </th>
                    <th className="py-3.5 px-5">
                      {activeSubject === 'gdtmqt'
                        ? 'Chuyển rủi ro và chi phí'
                        : activeSubject === 'tma301'
                        ? 'Công thức định lượng'
                        : 'Thời hạn bảo hộ'}
                    </th>
                    <th className="py-3.5 px-5">
                      {activeSubject === 'gdtmqt'
                        ? 'Thông quan và bảo hiểm'
                        : activeSubject === 'tma301'
                        ? 'Cơ chế tác động'
                        : 'Gia hạn và duy trì'}
                    </th>
                    <th className="py-3.5 px-5">Căn cứ pháp lý</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {filteredDurations.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-10 px-5 text-center type-body text-[var(--ink-muted)]">
                        Không tìm thấy mục nào khớp với từ khóa tìm kiếm.
                      </td>
                    </tr>
                  ) : (
                    filteredDurations.map((item) => (
                      <tr
                        key={item.id}
                        className="hover:bg-[var(--surface-subtle)]/45 transition-colors duration-150 ease-out align-top"
                      >
                        <td className="py-4 px-5 min-w-[210px]">
                          <div className="type-body font-semibold text-[var(--ink-primary)]">
                            {item.subject}
                          </div>
                          {item.note && (
                            <div className="type-sm text-[var(--ink-muted)] mt-0.5">
                              {item.note}
                            </div>
                          )}
                        </td>
                        <td className="py-4 px-5 type-body font-semibold text-[var(--accent-primary)] tabular-nums min-w-[180px]">
                          {item.duration}
                        </td>
                        <td className="py-4 px-5 type-body text-[var(--ink-secondary)] min-w-[200px]">
                          {item.renewal}
                        </td>
                        <td className="py-4 px-5 type-sm text-[var(--ink-muted)] tabular-nums min-w-[160px]">
                          {item.legalBasis}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================= 2. DISPUTE CASES ================= */}
        {subTab === 'cases' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Case List Sidebar */}
            <div className="lg:col-span-4 bg-[var(--surface-primary)] border border-[var(--border-hairline)] rounded-2xl overflow-hidden">
              <div className="p-4 border-b border-[var(--border-hairline)]">
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--ink-muted)] pointer-events-none" />
                  <input
                    type="text"
                    value={caseSearch}
                    onChange={(e) => setCaseSearch(e.target.value)}
                    placeholder="Tìm vụ việc hoặc các bên..."
                    className="w-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] rounded-xl pl-10 pr-3.5 py-2 type-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:bg-[var(--surface-primary)] focus:border-[var(--accent-primary)] transition-colors duration-150 ease-out"
                  />
                </div>
              </div>

              <div className="divide-y divide-[var(--border-hairline)] max-h-[600px] overflow-y-auto">
                {filteredCases.length === 0 ? (
                  <p className="p-6 text-center type-sm text-[var(--ink-muted)]">
                    Không tìm thấy vụ việc phù hợp.
                  </p>
                ) : (
                  filteredCases.map((c) => {
                    const isSelected = c.id === activeCase.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedCaseId(c.id)}
                        className={`w-full text-left p-4 transition-colors duration-150 ease-out block ${
                          isSelected
                            ? 'bg-[var(--accent-soft)]'
                            : 'bg-[var(--surface-primary)] hover:bg-[var(--surface-subtle)]/60'
                        }`}
                      >
                        <div
                          className={`type-body font-semibold leading-snug line-clamp-2 ${
                            isSelected ? 'text-[var(--accent-primary)]' : 'text-[var(--ink-primary)]'
                          }`}
                        >
                          {c.title}
                        </div>
                        <div className="type-sm text-[var(--ink-muted)] mt-1 truncate">
                          {c.category} · {c.parties}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Editorial Case Dossier */}
            <article className="lg:col-span-8 bg-[var(--surface-primary)] border border-[var(--border-hairline)] rounded-2xl p-6 sm:p-8 space-y-6">
              <header className="space-y-2 pb-5 border-b border-[var(--border-hairline)]">
                <h2 className="type-heading text-[var(--ink-primary)]">{activeCase.title}</h2>
                <p className="type-sm text-[var(--ink-muted)]">
                  {activeCase.category} · {activeCase.parties}
                </p>
              </header>

              <div className="divide-y divide-[var(--border-hairline)] max-w-[65ch]">
                <section className="pb-5 space-y-1.5">
                  <h3 className="type-body font-semibold text-[var(--ink-primary)] font-body">
                    Tóm tắt vụ việc
                  </h3>
                  <p className="type-body text-[var(--ink-secondary)]">{activeCase.summary}</p>
                </section>

                <section className="py-5 space-y-1.5">
                  <h3 className="type-body font-semibold text-[var(--semantic-warn)] font-body">
                    Điểm tranh chấp chính
                  </h3>
                  <p className="type-body text-[var(--ink-secondary)]">{activeCase.conflictPoint}</p>
                </section>

                <section className="py-5 space-y-1.5">
                  <h3 className="type-body font-semibold text-[var(--semantic-success)] font-body">
                    Phán quyết và lập luận
                  </h3>
                  <p className="type-body text-[var(--ink-secondary)]">{activeCase.resolution}</p>
                </section>

                <section className="pt-5 space-y-2">
                  <h3 className="type-body font-semibold text-[var(--accent-primary)] font-body">
                    Bài học pháp lý rút ra
                  </h3>
                  <p className="type-body text-[var(--ink-primary)]">{activeCase.legalLesson}</p>
                  <p className="type-sm text-[var(--ink-muted)] tabular-nums pt-1">
                    Căn cứ điều luật: {activeCase.keyArticles}
                  </p>
                </section>
              </div>
            </article>
          </div>
        )}

        {/* ================= 3. FLASHCARDS ================= */}
        {subTab === 'flashcards' && (
          <div className="space-y-6">
            {activeSubject === 'gdtmqt' && (
              <div className="flex justify-center">
                <div
                  role="tablist"
                  aria-label="Chọn bộ thẻ GDTMQT"
                  className="inline-flex items-center p-1 bg-[var(--surface-subtle)] rounded-xl border border-[var(--border-hairline)]"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={gdtmqtFlashcardSource === 'oral'}
                    onClick={() => setGdtmqtFlashcardSource('oral')}
                    className={`px-4 py-2 rounded-lg type-sm font-semibold whitespace-nowrap shrink-0 tabular-nums transition-colors duration-150 ease-out ${
                      gdtmqtFlashcardSource === 'oral'
                        ? 'bg-[var(--surface-primary)] text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                        : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    Câu hỏi vấn đáp ({GDTMQT_ORAL_QA.length})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={gdtmqtFlashcardSource === 'terms'}
                    onClick={() => setGdtmqtFlashcardSource('terms')}
                    className={`px-4 py-2 rounded-lg type-sm font-semibold whitespace-nowrap shrink-0 tabular-nums transition-colors duration-150 ease-out ${
                      gdtmqtFlashcardSource === 'terms'
                        ? 'bg-[var(--surface-primary)] text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                        : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    Thuật ngữ ({currentFlashcards.length})
                  </button>
                </div>
              </div>
            )}

            {activeSubject === 'gdtmqt' && gdtmqtFlashcardSource === 'oral' ? (
              <OralFlashcardDeck
                items={GDTMQT_ORAL_QA}
                isActive={subTab === 'flashcards' && gdtmqtFlashcardSource === 'oral' && !isModalOpen}
                bookmarks={studyData.bookmarks}
                onToggleBookmark={handleToggleBookmark}
                onOpenStudyBook={() => setSubTab('studybook')}
                completedQuestions={studyData.completedQuestions}
                onRecordProgress={(itemId, status) =>
                  handleRecordItemProgress(itemId, status, 'flashcard')
                }
              />
            ) : (
            <div className="max-w-2xl mx-auto space-y-6">
              {/* Segmented Filter */}
              <div className="flex justify-center">
                <div
                  role="tablist"
                  aria-label="Bộ lọc flashcard"
                  className="inline-flex items-center p-1 bg-[var(--surface-subtle)] rounded-xl border border-[var(--border-hairline)]"
                >
                <button
                  type="button"
                  role="tab"
                  aria-selected={flashcardFilter === 'all'}
                  onClick={() => {
                    setFlashcardFilter('all');
                    setCurrentCardIdx(0);
                    setIsFlipped(false);
                  }}
                  className={`px-4 py-2 rounded-lg type-sm font-semibold tabular-nums transition-colors duration-150 ease-out ${
                    flashcardFilter === 'all'
                      ? 'bg-[var(--surface-primary)] text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  Tất cả ({currentFlashcards.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={flashcardFilter === 'bookmarked'}
                  onClick={() => {
                    setFlashcardFilter('bookmarked');
                    setCurrentCardIdx(0);
                    setIsFlipped(false);
                  }}
                  className={`px-4 py-2 rounded-lg type-sm font-semibold tabular-nums transition-colors duration-150 ease-out ${
                    flashcardFilter === 'bookmarked'
                      ? 'bg-[var(--surface-primary)] text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  Đã lưu ({currentFlashcards.filter((f) => studyData.bookmarks.includes(f.id)).length})
                </button>
              </div>
            </div>

            {filteredFlashcards.length === 0 ? (
              <div className="bg-[var(--surface-primary)] border border-[var(--border-hairline)] rounded-2xl p-10 text-center space-y-3">
                <p className="type-body text-[var(--ink-muted)]">
                  Chưa có thẻ thuật ngữ nào được lưu trong mục này.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setFlashcardFilter('all');
                    setCurrentCardIdx(0);
                  }}
                  className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white type-sm font-semibold transition-colors duration-150 ease-out"
                >
                  Xem toàn bộ thẻ
                </button>
              </div>
            ) : (
              activeFlashcard && (
                <div className="space-y-4">
                  {/* Interactive Progress & Scrub Bar for Term Flashcards */}
                  <ScrubProgressBar
                    current={currentCardIdx}
                    total={filteredFlashcards.length}
                    onScrub={(idx) => {
                      hasInteractedTermRef.current = true;
                      setIsFlipped(false);
                      setCurrentCardIdx(idx);
                    }}
                    leftLabel={`Thẻ ${currentCardIdx + 1} / ${filteredFlashcards.length}`}
                    rightLabel={activeFlashcard.term}
                    getPreviewLabel={(idx) =>
                      filteredFlashcards[idx]
                        ? `Thẻ ${idx + 1} · ${filteredFlashcards[idx].term}`
                        : `Thẻ ${idx + 1}`
                    }
                    ariaLabel="Thanh tiến độ và tua nhanh thẻ thuật ngữ"
                  />

                  <div
                    role="button"
                    tabIndex={0}
                    onClick={handleToggleTermFlip}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleToggleTermFlip();
                      }
                    }}
                    className="w-full min-h-[320px] bg-[var(--surface-primary)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] rounded-2xl p-6 sm:p-9 flex flex-col justify-between cursor-pointer transition-colors duration-150 ease-out select-none"
                  >
                    <div className="flex items-center justify-between gap-4 type-sm text-[var(--ink-muted)]">
                      <span className="font-semibold text-[var(--ink-primary)] tabular-nums">
                        Thẻ {currentCardIdx + 1} / {filteredFlashcards.length}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <RotateCw className="w-3.5 h-3.5" />
                        <span>Nhấn để lật thẻ</span>
                      </span>
                    </div>

                    <div className="py-6">
                      {!isFlipped ? (
                        <div className="text-center space-y-2">
                          <h2 className="type-page-title text-[var(--ink-primary)]">
                            {activeFlashcard.term}
                          </h2>
                          <p className="type-sm text-[var(--ink-muted)]">Thuật ngữ cần ghi nhớ</p>
                        </div>
                      ) : (
                        <div className="space-y-4 text-left max-w-[65ch] mx-auto">
                          <div className="space-y-1">
                            <div className="type-sm font-semibold text-[var(--accent-primary)]">
                              Định nghĩa
                            </div>
                            <p className="type-body text-[var(--ink-primary)]">
                              {activeFlashcard.definition}
                            </p>
                          </div>

                          <div className="pt-3.5 border-t border-[var(--border-hairline)] space-y-1">
                            <div className="type-sm font-semibold text-[var(--semantic-success)]">
                              Ví dụ thực tiễn
                            </div>
                            <p className="type-body text-[var(--ink-secondary)]">
                              {activeFlashcard.practicalExample}
                            </p>
                          </div>

                          <p className="type-sm text-[var(--ink-muted)] tabular-nums pt-1">
                            Căn cứ: {activeFlashcard.legalBasis}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="text-center type-sm text-[var(--ink-muted)]">
                      {isFlipped ? 'Mặt sau · Định nghĩa và ví dụ' : 'Mặt trước · Thuật ngữ'}
                    </div>
                  </div>

                  {/* Card Navigation */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        hasInteractedTermRef.current = true;
                        setIsFlipped(false);
                        setCurrentCardIdx((prev) => Math.max(0, prev - 1));
                      }}
                      disabled={currentCardIdx === 0}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-primary)] hover:bg-[var(--surface-subtle)] type-sm font-semibold text-[var(--ink-primary)] disabled:opacity-40 transition-colors duration-150 ease-out"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>Thẻ trước</span>
                    </button>

                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          handleRecordItemProgress(activeFlashcard.id, 'mastered', 'flashcard')
                        }
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border type-sm font-semibold transition-colors duration-150 ease-out ${
                          activeTermProgressRecord?.isCorrect
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : 'border-[var(--border-hairline)] bg-[var(--surface-primary)] text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Đã thuộc</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleRecordItemProgress(activeFlashcard.id, 'review', 'flashcard')
                        }
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border type-sm font-semibold transition-colors duration-150 ease-out ${
                          activeTermProgressRecord && !activeTermProgressRecord.isCorrect
                            ? 'border-rose-200 bg-rose-50 text-rose-700'
                            : 'border-[var(--border-hairline)] bg-[var(--surface-primary)] text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]'
                        }`}
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Cần ôn lại</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const nextB = studyData.bookmarks.includes(activeFlashcard.id)
                            ? studyData.bookmarks.filter((b) => b !== activeFlashcard.id)
                            : [...studyData.bookmarks, activeFlashcard.id];
                          onUpdateStudyData({ ...studyData, bookmarks: nextB });
                        }}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border type-sm font-semibold transition-colors duration-150 ease-out ${
                          studyData.bookmarks.includes(activeFlashcard.id)
                            ? 'bg-[var(--semantic-warn-bg)] text-[var(--semantic-warn)] border-[var(--semantic-warn-border)]'
                            : 'border-[var(--border-hairline)] bg-[var(--surface-primary)] text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]'
                        }`}
                      >
                        {studyData.bookmarks.includes(activeFlashcard.id) ? (
                          <BookmarkCheck className="w-4 h-4" />
                        ) : (
                          <Bookmark className="w-4 h-4" />
                        )}
                        <span className="hidden sm:inline">
                          {studyData.bookmarks.includes(activeFlashcard.id) ? 'Đã lưu' : 'Lưu thẻ'}
                        </span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        hasInteractedTermRef.current = true;
                        setIsFlipped(false);
                        setCurrentCardIdx((prev) =>
                          Math.min(filteredFlashcards.length - 1, prev + 1)
                        );
                      }}
                      disabled={currentCardIdx === filteredFlashcards.length - 1}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-primary)] hover:bg-[var(--surface-subtle)] type-sm font-semibold text-[var(--ink-primary)] disabled:opacity-40 transition-colors duration-150 ease-out"
                    >
                      <span>Thẻ sau</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )
            )}
            {isViewingTermFlashcards && !isModalOpen && (
              <FloatingResumeButton
                mode={resumeTermTarget ? 'resume' : 'hidden'}
                resumeLabel={resumeTermTarget ? `Tiếp tục ${resumeTermTarget.label}` : undefined}
                onResume={handleResumeTermFlashcard}
                onDismissResume={() => {
                  setResumeTermTarget(null);
                  hasInteractedTermRef.current = true;
                }}
              />
            )}
            </div>
            )}
          </div>
        )}

        {/* ================= 3B. 3D STUDY BOOK ================= */}
        {subTab === 'studybook' && (
          <StudyBook3D
            items={GDTMQT_ORAL_QA}
            isActive={subTab === 'studybook' && !isModalOpen}
            bookmarks={studyData.bookmarks}
            onToggleBookmark={handleToggleBookmark}
            completedQuestions={studyData.completedQuestions}
            onRecordProgress={(itemId, status) =>
              handleRecordItemProgress(itemId, status, 'book')
            }
          />
        )}

        {/* ================= 4. LEARNING PROGRESS ================= */}
        {subTab === 'progress' && (
          <div className="space-y-6">
            {/* Single-elevation Summary Bar */}
            <div className="bg-[var(--surface-primary)] border border-[var(--border-hairline)] rounded-2xl grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-hairline)]">
              <div className="p-6 space-y-1">
                <div className="type-sm font-medium text-[var(--ink-muted)]">Số mục đã luyện tập</div>
                <div className="type-page-title text-[var(--ink-primary)] tabular-nums">
                  {progressSummary.overall.attempted}
                </div>
                <p className="type-sm text-[var(--ink-muted)] tabular-nums">
                  Trên tổng số {progressSummary.overall.total} mục (câu hỏi{hasOralItems ? ', đề vấn đáp' : ''} và flashcard)
                </p>
              </div>

              <div className="p-6 space-y-1">
                <div className="type-sm font-medium text-[var(--ink-muted)]">Tỷ lệ nắm vững</div>
                <div className="type-page-title text-[var(--accent-primary)] tabular-nums">
                  {progressSummary.overall.accuracy}%
                </div>
                <p className="type-sm text-[var(--ink-muted)] tabular-nums">
                  {progressSummary.overall.mastered} mục đã trả lời đúng hoặc đã thuộc
                </p>
              </div>

              <div className="p-6 space-y-1">
                <div className="type-sm font-medium text-[var(--ink-muted)]">Mục cần ôn lại</div>
                <div className="type-page-title text-[var(--semantic-danger)] tabular-nums">
                  {progressSummary.totalNeedReview}
                </div>
                <p className="type-sm text-[var(--ink-muted)]">
                  Tổng hợp từ câu làm sai, sách và flashcard cần ôn
                </p>
              </div>
            </div>

            {/* Progress Breakdown by Study Format */}
            <div className="bg-[var(--surface-primary)] border border-[var(--border-hairline)] rounded-2xl p-6 sm:p-8 space-y-5">
              <h2 className="type-heading text-[var(--ink-primary)]">
                Tiến độ theo từng hình thức học
              </h2>

              <div
                className={`grid grid-cols-1 ${
                  hasOralItems ? 'md:grid-cols-3' : 'md:grid-cols-2'
                } gap-6`}
              >
                {/* Question Bank */}
                <div className="space-y-2.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="type-body font-semibold text-[var(--ink-primary)]">
                      Ngân hàng câu hỏi
                    </span>
                    <span className="type-sm font-semibold text-[var(--ink-primary)] tabular-nums">
                      {progressSummary.questions.mastered} / {progressSummary.questions.total}
                    </span>
                  </div>
                  <div className="h-2 w-full bg-[var(--surface-subtle)] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[var(--accent-primary)] rounded-full transition-[width] duration-300 ease-out"
                      style={{ width: `${progressSummary.questions.completionRate}%` }}
                    />
                  </div>
                  <p className="type-sm text-[var(--ink-muted)] tabular-nums">
                    Đã làm {progressSummary.questions.attempted} câu · Chính xác{' '}
                    {progressSummary.questions.accuracy}%
                  </p>
                </div>

                {/* Book & Oral Flashcards (GDTMQT) */}
                {hasOralItems && (
                  <div className="space-y-2.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="type-body font-semibold text-[var(--ink-primary)]">
                        Đề vấn đáp (Sách & Flashcard)
                      </span>
                      <span className="type-sm font-semibold text-[var(--ink-primary)] tabular-nums">
                        {progressSummary.oral.mastered} / {progressSummary.oral.total}
                      </span>
                    </div>
                    <div className="h-2 w-full bg-[var(--surface-subtle)] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 rounded-full transition-[width] duration-300 ease-out"
                        style={{ width: `${progressSummary.oral.completionRate}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 type-sm text-[var(--ink-muted)] tabular-nums">
                      <span>
                        Đã ôn {progressSummary.oral.attempted} câu · Nắm vững{' '}
                        {progressSummary.oral.completionRate}%
                      </span>
                      <button
                        type="button"
                        onClick={() => setSubTab('studybook')}
                        className="font-semibold text-[var(--accent-primary)] hover:underline shrink-0"
                      >
                        Mở sách
                      </button>
                    </div>
                  </div>
                )}

                {/* Term Flashcards */}
                <div className="space-y-2.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="type-body font-semibold text-[var(--ink-primary)]">
                      Flashcard thuật ngữ
                    </span>
                    <span className="type-sm font-semibold text-[var(--ink-primary)] tabular-nums">
                      {progressSummary.flashcards.mastered} / {progressSummary.flashcards.total}
                    </span>
                  </div>
                  <div className="h-2 w-full bg-[var(--surface-subtle)] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-amber-500 rounded-full transition-[width] duration-300 ease-out"
                      style={{ width: `${progressSummary.flashcards.completionRate}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 type-sm text-[var(--ink-muted)] tabular-nums">
                    <span>
                      Đã lật {progressSummary.flashcards.attempted} thẻ · Nắm vững{' '}
                      {progressSummary.flashcards.completionRate}%
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (hasOralItems) setGdtmqtFlashcardSource('terms');
                        setSubTab('flashcards');
                      }}
                      className="font-semibold text-[var(--accent-primary)] hover:underline shrink-0"
                    >
                      Ôn thẻ
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <LearningHeatmap
              chapters={currentChapters}
              items={allTrackableItems}
              studyData={studyData}
              hasOralItems={hasOralItems}
            />

            {/* Mastery by Chapter */}
            <div className="bg-[var(--surface-primary)] border border-[var(--border-hairline)] rounded-2xl p-6 sm:p-8 space-y-5">
              <h2 className="type-heading text-[var(--ink-primary)]">
                Mức độ nắm vững kiến thức theo chương
              </h2>

              <div className="divide-y divide-[var(--border-hairline)]">
                {chapterStats.map((stat) => (
                  <div key={stat.chapter.id} className="py-4 first:pt-0 last:pb-0 space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <span className="type-body font-semibold text-[var(--ink-primary)]">
                        {stat.chapter.title}
                      </span>
                      <span className="type-sm text-[var(--ink-muted)] tabular-nums">
                        {stat.completed} / {stat.total} mục · Hoàn thành{' '}
                        <strong className="text-[var(--ink-primary)] font-semibold">
                          {stat.completionRate}%
                        </strong>
                        {stat.attempted > 0 && ` · Chính xác ${stat.accuracy}%`}
                      </span>
                    </div>

                    <div className="h-2 w-full bg-[var(--surface-subtle)] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[var(--accent-primary)] rounded-full transition-[width] duration-300 ease-out"
                        style={{ width: `${stat.completionRate}%` }}
                      />
                    </div>

                    <p className="type-sm text-[var(--ink-muted)] tabular-nums">
                      Câu hỏi: {stat.quizCompleted}/{stat.quizTotal}
                      {stat.oralTotal > 0 ? ` · Đề vấn đáp: ${stat.oralCompleted}/${stat.oralTotal}` : ''}
                      {stat.flashTotal > 0 ? ` · Flashcard: ${stat.flashCompleted}/${stat.flashTotal}` : ''}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
