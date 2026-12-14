import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { ChevronLeft, ChevronRight, Bookmark, BookmarkCheck, CheckCircle2, RotateCcw } from 'lucide-react';
import { GDTMQT_ORAL_QA, GDTMQT_ORAL_SECTIONS, OralQAItem } from '../../data/gdtmqtOralQA';
import {
  getLastVisitedBookPage,
  saveLastVisitedBookPage,
  LastVisitedBookPage,
} from '../../utils/lastVisited';
import { CompletedItemRecord } from '../../utils/storage';
import { ScrubProgressBar } from '../ScrubProgressBar';
import { FloatingResumeButton } from '../FloatingResumeButton';
import { ThreeBookEngine, BookViewData } from './book3d/ThreeBookEngine';
import { BookPageSlot, SinglePageModel } from './book3d/types';

interface StudyBook3DProps {
  items?: OralQAItem[];
  isActive: boolean;
  bookmarks?: string[];
  onToggleBookmark?: (id: string) => void;
  completedQuestions?: Record<string, CompletedItemRecord>;
  onRecordProgress?: (itemId: string, status: 'auto' | 'mastered' | 'review') => void;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!target || !(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest('[contenteditable="true"]'));
}

export const StudyBook3D: React.FC<StudyBook3DProps> = ({
  items = GDTMQT_ORAL_QA,
  isActive,
  bookmarks = [],
  onToggleBookmark,
  completedQuestions = {},
  onRecordProgress,
}) => {
  const [selectedSection, setSelectedSection] = useState<string>(GDTMQT_ORAL_SECTIONS[0]);
  const [isSpreadMode, setIsSpreadMode] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 900px)').matches : true
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [jumpInput, setJumpInput] = useState('');
  const [resumeTarget, setResumeTarget] = useState<LastVisitedBookPage | null>(() => {
    const saved = getLastVisitedBookPage();
    if (!saved) return null;
    const exists = items.some((it) => it.id === saved.itemId);
    if (!exists) return null;
    if (saved.itemIndex <= 0 && !saved.isAnswerSide && saved.section === GDTMQT_ORAL_SECTIONS[0]) {
      return null;
    }
    return saved;
  });

  const filteredItems = useMemo(() => {
    if (selectedSection === GDTMQT_ORAL_SECTIONS[0]) return items;
    return items.filter((item) => item.section === selectedSection);
  }, [items, selectedSection]);

  // Mobile single-page sequence: Q1 (p1), A1 (p2), Q2 (p3), A2 (p4), ...
  const singlePages = useMemo<SinglePageModel[]>(() => {
    const pages: SinglePageModel[] = [];
    filteredItems.forEach((item, idx) => {
      pages.push({ kind: 'question', item, folio: idx * 2 + 1 });
      pages.push({ kind: 'answer', item, folio: idx * 2 + 2 });
    });
    return pages;
  }, [filteredItems]);

  // Desktop spread layout:
  // Spread 0: [Cover | Q1]
  // Spread 1: [A1    | Q2]  (User turns Q1 over to reveal A1 on the left!)
  // Spread N: [AN    | End]
  const totalUnits = isSpreadMode
    ? filteredItems.length > 0
      ? filteredItems.length + 1
      : 0
    : singlePages.length;

  const safeIndex = totalUnits > 0 ? Math.min(currentIndex, totalUnits - 1) : 0;

  // Refs for stable Three.js lifecycle & callbacks
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const hitTargetRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<ThreeBookEngine | null>(null);
  const hasInteractedRef = useRef(false);
  const pendingResumeRef = useRef<LastVisitedBookPage | null>(null);
  const filteredItemsRef = useRef(filteredItems);
  const isSpreadModeRef = useRef(isSpreadMode);
  const totalUnitsRef = useRef(totalUnits);
  const onToggleBookmarkRef = useRef(onToggleBookmark);
  const onRecordProgressRef = useRef(onRecordProgress);
  const lastIndexKeyRef = useRef('');

  filteredItemsRef.current = filteredItems;
  isSpreadModeRef.current = isSpreadMode;
  totalUnitsRef.current = totalUnits;
  onToggleBookmarkRef.current = onToggleBookmark;
  onRecordProgressRef.current = onRecordProgress;

  const handleRestart = useCallback(() => {
    hasInteractedRef.current = true;
    engineRef.current?.cancelActiveTurn();
    setCurrentIndex(0);
  }, []);

  const handleRestartRef = useRef(handleRestart);
  handleRestartRef.current = handleRestart;

  // Mount Three.js WebGL Book Engine ONCE inside expanded transparent canvasMountRef with slot-sized hitTargetRef
  useEffect(() => {
    const container = canvasMountRef.current;
    const hitTarget = hitTargetRef.current;
    if (!container || !hitTarget) return;

    const engine = new ThreeBookEngine(
      container,
      {
        onTurnCommitted: (direction) => {
          hasInteractedRef.current = true;
          setCurrentIndex((prev) => {
            const maxIdx = Math.max(0, totalUnitsRef.current - 1);
            return clamp(direction === 'next' ? prev + 1 : prev - 1, 0, maxIdx);
          });
        },
        onToggleBookmark: (itemId) => {
          onToggleBookmarkRef.current?.(itemId);
        },
        onRestart: () => {
          handleRestartRef.current();
        },
        onInteractionStart: () => {
          hasInteractedRef.current = true;
        },
      },
      hitTarget
    );

    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Responsive switch between two-page spread and single-page view preserving reading position
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 900px)');
    const handleChange = (e: MediaQueryListEvent) => {
      const nextSpread = e.matches;
      engineRef.current?.cancelActiveTurn();
      setIsSpreadMode((prevSpread) => {
        if (prevSpread === nextSpread) return prevSpread;
        setCurrentIndex((prevIdx) => {
          const count = filteredItemsRef.current.length;
          if (count === 0) return 0;
          if (nextSpread) {
            return prevIdx % 2 === 0
              ? clamp(prevIdx / 2, 0, count)
              : clamp((prevIdx + 1) / 2, 0, count);
          }
          return prevIdx >= count ? count * 2 - 1 : clamp(prevIdx * 2, 0, count * 2 - 1);
        });
        return nextSpread;
      });
    };
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  // Handle section filter change & pending launch resume target
  useEffect(() => {
    engineRef.current?.cancelActiveTurn();
    if (pendingResumeRef.current) {
      const target = pendingResumeRef.current;
      pendingResumeRef.current = null;
      const list = filteredItemsRef.current;
      const itemIdx = list.findIndex((it) => it.id === target.itemId);
      const resolvedItemIdx =
        itemIdx >= 0 ? itemIdx : clamp(target.itemIndex, 0, Math.max(0, list.length - 1));
      if (isSpreadModeRef.current) {
        setCurrentIndex(
          target.isAnswerSide && resolvedItemIdx === list.length - 1
            ? list.length
            : resolvedItemIdx
        );
      } else {
        setCurrentIndex(
          clamp(
            resolvedItemIdx * 2 + (target.isAnswerSide ? 1 : 0),
            0,
            Math.max(0, list.length * 2 - 1)
          )
        );
      }
      return;
    }

    setCurrentIndex(0);
  }, [selectedSection]);

  const getSpreadSlots = useCallback(
    (spreadIdx: number): { left: BookPageSlot; right: BookPageSlot } => {
      const count = filteredItems.length;
      const left: BookPageSlot =
        spreadIdx === 0
          ? { kind: 'cover', totalCount: count, sectionLabel: selectedSection }
          : {
              kind: 'answer',
              item: filteredItems[spreadIdx - 1],
              folio: (spreadIdx - 1) * 2 + 2,
            };

      const right: BookPageSlot =
        spreadIdx >= count
          ? { kind: 'end', totalCount: count }
          : {
              kind: 'question',
              item: filteredItems[spreadIdx],
              folio: spreadIdx * 2 + 1,
            };

      return { left, right };
    },
    [filteredItems, selectedSection]
  );

  const isSlotBookmarked = useCallback(
    (slot: BookPageSlot | null) =>
      slot && (slot.kind === 'question' || slot.kind === 'answer')
        ? bookmarks.includes(slot.item.id)
        : false,
    [bookmarks]
  );

  // Build synchronized Three.js BookViewData and push into engine
  const viewData = useMemo<BookViewData | null>(() => {
    if (totalUnits === 0) return null;

    const bookRatio = totalUnits > 1 ? safeIndex / (totalUnits - 1) : 0;

    if (isSpreadMode) {
      const curr = getSpreadSlots(safeIndex);
      const canTurnNext = safeIndex < totalUnits - 1;
      const canTurnPrev = safeIndex > 0;
      const nextSpread = canTurnNext ? getSpreadSlots(safeIndex + 1) : null;
      const prevSpread = canTurnPrev ? getSpreadSlots(safeIndex - 1) : null;

      return {
        isSpreadMode: true,
        bookRatio,
        canTurnPrev,
        canTurnNext,
        staticLeft: curr.left,
        staticRight: curr.right,
        nextLeafFront: canTurnNext ? curr.right : null,
        nextLeafBack: nextSpread ? nextSpread.left : null,
        nextRevealRight: nextSpread ? nextSpread.right : null,
        prevLeafFront: prevSpread ? prevSpread.right : null,
        prevLeafBack: canTurnPrev ? curr.left : null,
        prevRevealLeft: prevSpread ? prevSpread.left : null,
        isSlotBookmarked,
      };
    }

    const toSlot = (p: SinglePageModel): BookPageSlot => ({
      kind: p.kind,
      item: p.item,
      folio: p.folio,
    });

    const currSlot = toSlot(singlePages[safeIndex]);
    const canTurnNext = safeIndex < singlePages.length - 1;
    const canTurnPrev = safeIndex > 0;
    const nextSlot = canTurnNext ? toSlot(singlePages[safeIndex + 1]) : null;
    const prevSlot = canTurnPrev ? toSlot(singlePages[safeIndex - 1]) : null;

    return {
      isSpreadMode: false,
      bookRatio,
      canTurnPrev,
      canTurnNext,
      staticLeft: null,
      staticRight: currSlot,
      nextLeafFront: canTurnNext ? currSlot : null,
      nextLeafBack: null,
      nextRevealRight: nextSlot,
      prevLeafFront: prevSlot,
      prevLeafBack: null,
      prevRevealLeft: null,
      isSlotBookmarked,
    };
  }, [totalUnits, safeIndex, isSpreadMode, getSpreadSlots, singlePages, isSlotBookmarked]);

  useEffect(() => {
    if (!engineRef.current || !viewData) return;
    const indexKey = `${selectedSection}|${isSpreadMode}|${safeIndex}`;
    const resetScroll = lastIndexKeyRef.current !== indexKey;
    lastIndexKeyRef.current = indexKey;
    engineRef.current.setViewData(viewData, resetScroll);
  }, [viewData, selectedSection, isSpreadMode, safeIndex]);

  // Scoped Keyboard Navigation (ArrowRight / Spacebar -> Next, ArrowLeft -> Previous)
  useEffect(() => {
    if (!isActive) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isEditableElement(e.target) || isEditableElement(document.activeElement)) return;

      if (e.key === 'ArrowRight' || e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        engineRef.current?.triggerProgrammaticTurn('next');
        return;
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        engineRef.current?.triggerProgrammaticTurn('prev');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isActive]);

  // Persist last visited book page without clobbering a pending launch resume target prematurely
  useEffect(() => {
    if (filteredItems.length === 0) return;

    let item: OralQAItem | undefined;
    let itemIdx = 0;
    let isAnswerSide = false;

    if (isSpreadMode) {
      if (safeIndex < filteredItems.length) {
        itemIdx = safeIndex;
        item = filteredItems[safeIndex];
        isAnswerSide = false;
      } else {
        itemIdx = filteredItems.length - 1;
        item = filteredItems[itemIdx];
        isAnswerSide = true;
      }
    } else {
      const page = singlePages[safeIndex];
      if (!page) return;
      item = page.item;
      itemIdx = Math.floor(safeIndex / 2);
      isAnswerSide = page.kind === 'answer';
    }

    if (!item) return;

    if (resumeTarget) {
      const reachedTarget =
        item.id === resumeTarget.itemId ||
        (selectedSection === resumeTarget.section && itemIdx >= resumeTarget.itemIndex);
      if (reachedTarget) {
        setResumeTarget(null);
        hasInteractedRef.current = true;
        saveLastVisitedBookPage({
          itemId: item.id,
          itemNumber: item.number,
          itemIndex: itemIdx,
          section: selectedSection,
          isAnswerSide,
          updatedAt: Date.now(),
        });
      }
      return;
    }

    if (hasInteractedRef.current || safeIndex > 0) {
      saveLastVisitedBookPage({
        itemId: item.id,
        itemNumber: item.number,
        itemIndex: itemIdx,
        section: selectedSection,
        isAnswerSide,
        updatedAt: Date.now(),
      });
    }
  }, [safeIndex, isSpreadMode, filteredItems, singlePages, selectedSection, resumeTarget]);

  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseInt(jumpInput.trim(), 10);
    if (Number.isNaN(num) || filteredItems.length === 0) return;

    let targetItemIdx = filteredItems.findIndex((it) => it.number === num);
    if (targetItemIdx === -1) {
      targetItemIdx = clamp(num - 1, 0, filteredItems.length - 1);
    }

    hasInteractedRef.current = true;
    engineRef.current?.cancelActiveTurn();
    setCurrentIndex(isSpreadMode ? targetItemIdx : targetItemIdx * 2);
    setJumpInput('');
  };

  // Automatically record progress whenever an answer page is viewed in the book
  useEffect(() => {
    if (!isActive || filteredItems.length === 0) return;

    let revealedItem: OralQAItem | null = null;
    if (isSpreadMode) {
      if (safeIndex > 0 && safeIndex <= filteredItems.length) {
        revealedItem = filteredItems[safeIndex - 1] ?? null;
      }
    } else {
      const page = singlePages[safeIndex];
      if (page?.kind === 'answer') {
        revealedItem = page.item;
      }
    }

    if (revealedItem) {
      onRecordProgressRef.current?.(revealedItem.id, 'auto');
    }
  }, [isActive, safeIndex, isSpreadMode, filteredItems, singlePages]);

  // Current active question for quick bookmark & mastery controls in footer bar
  const activeQuestionItem = useMemo<OralQAItem | null>(() => {
    if (filteredItems.length === 0) return null;
    if (isSpreadMode) {
      if (safeIndex < filteredItems.length) return filteredItems[safeIndex];
      return filteredItems[filteredItems.length - 1];
    }
    return singlePages[safeIndex]?.item ?? null;
  }, [filteredItems, isSpreadMode, safeIndex, singlePages]);

  const activeProgressRecord = activeQuestionItem
    ? completedQuestions[activeQuestionItem.id]
    : undefined;

  const isCurrentBookmarked = activeQuestionItem
    ? bookmarks.includes(activeQuestionItem.id)
    : false;

  const progressLabel = useMemo(() => {
    if (filteredItems.length === 0) return '';
    if (isSpreadMode) {
      if (safeIndex < filteredItems.length) {
        return `Câu ${filteredItems[safeIndex].number} (${safeIndex + 1} / ${filteredItems.length})`;
      }
      return `Đáp án câu ${filteredItems[filteredItems.length - 1].number} · Hoàn thành`;
    }
    const page = singlePages[safeIndex];
    if (!page) return '';
    return `Câu ${page.item.number} · ${page.kind === 'question' ? 'Câu hỏi' : 'Đáp án'} (${
      safeIndex + 1
    } / ${singlePages.length})`;
  }, [filteredItems, isSpreadMode, safeIndex, singlePages]);

  return (
    <section aria-label="Đề vấn đáp GDTMQT" className="w-full space-y-5">
      {/* Minimal Header Toolbar */}
      <div className="relative z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="type-heading text-[var(--ink-primary)]">Đề vấn đáp</h2>
          <p className="type-sm text-[var(--ink-muted)]">
            GDTMQT · {filteredItems.length} câu hỏi vấn đáp
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Chọn chương đề vấn đáp"
            value={selectedSection}
            onChange={(e) => setSelectedSection(e.target.value)}
            className="bg-[var(--surface-primary)] border border-[var(--border-hairline)] rounded-xl px-3 py-2 type-sm font-medium text-[var(--ink-primary)] focus:border-[var(--accent-primary)] transition-colors duration-150 ease-out max-w-[240px]"
          >
            {GDTMQT_ORAL_SECTIONS.map((sec) => (
              <option key={sec} value={sec}>
                {sec}
              </option>
            ))}
          </select>

          <form onSubmit={handleJumpSubmit} className="flex items-center gap-1.5">
            <label htmlFor="book-jump-input" className="sr-only">
              Chuyển nhanh tới câu số
            </label>
            <input
              id="book-jump-input"
              type="number"
              min={1}
              max={items.length}
              value={jumpInput}
              onChange={(e) => setJumpInput(e.target.value)}
              placeholder="Câu..."
              className="w-20 bg-[var(--surface-primary)] border border-[var(--border-hairline)] rounded-xl px-3 py-2 type-sm tabular-nums text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] transition-colors duration-150 ease-out"
            />
            <button
              type="submit"
              className="px-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-primary)] hover:bg-[var(--surface-subtle)] type-sm font-semibold text-[var(--ink-primary)] whitespace-nowrap shrink-0 transition-colors duration-150 ease-out"
            >
              Đi tới
            </button>
          </form>
        </div>
      </div>

      {/* THREE.JS 3D BOOK STAGE */}
      {filteredItems.length === 0 && (
        <div className="bg-[var(--surface-primary)] border border-[var(--border-hairline)] rounded-2xl p-10 text-center">
          <p className="type-body text-[var(--ink-muted)]">
            Không có câu hỏi nào trong phần đã chọn.
          </p>
        </div>
      )}
      <div
        className={`relative mx-auto w-full max-w-[1120px] overflow-visible ${
          filteredItems.length === 0 ? 'hidden' : ''
        }`}
      >
        <div
          className={`relative w-full overflow-visible ${
            isSpreadMode ? 'h-[580px] lg:h-[640px]' : 'h-[540px] sm:h-[600px]'
          }`}
        >
          {/* Exact layout-sized hit target: captures pointer/wheel strictly over the book, never blocking toolbar or scrub bar */}
          <div
            ref={hitTargetRef}
            role="region"
            aria-label="Sách vấn đáp 3D tương tác"
            className="absolute inset-0 z-10 overscroll-contain"
          />
          {/* Expanded transparent WebGL bleed overlay so flipped 3D pages pop cleanly out of the book box without clipping */}
          <div
            ref={canvasMountRef}
            aria-hidden="true"
            className="pointer-events-none absolute -top-[140px] -bottom-[140px] -left-[72px] -right-[72px] sm:-left-[110px] sm:-right-[110px] z-30 bg-transparent"
          />
        </div>
      </div>

      {/* Interactive Progress & Scrub Bar + Navigation Controls */}
      {totalUnits > 0 && (
        <div className="relative z-20 max-w-[1100px] mx-auto space-y-3">
          <ScrubProgressBar
            current={safeIndex}
            total={totalUnits}
            onScrub={(idx) => {
              hasInteractedRef.current = true;
              engineRef.current?.cancelActiveTurn();
              setCurrentIndex(idx);
            }}
            leftLabel={progressLabel}
            rightLabel={selectedSection}
            getPreviewLabel={(idx) => {
              if (isSpreadMode) {
                if (idx < filteredItems.length) {
                  return `Câu ${filteredItems[idx].number} (${idx + 1}/${filteredItems.length})`;
                }
                return 'Kết thúc';
              }
              const page = singlePages[idx];
              if (!page) return `${idx + 1}/${totalUnits}`;
              return `Câu ${page.item.number} · ${page.kind === 'question' ? 'Câu hỏi' : 'Đáp án'}`;
            }}
            ariaLabel="Thanh tiến độ và tua nhanh trang sách"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                hasInteractedRef.current = true;
                engineRef.current?.triggerProgrammaticTurn('prev');
              }}
              disabled={safeIndex === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-primary)] hover:bg-[var(--surface-subtle)] type-sm font-semibold text-[var(--ink-primary)] disabled:opacity-40 whitespace-nowrap shrink-0 transition-colors duration-150 ease-out"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Trang trước</span>
            </button>

            <div className="flex flex-wrap items-center justify-center gap-2">
              {activeQuestionItem && onRecordProgress && (
                <>
                  <button
                    type="button"
                    onClick={() => onRecordProgress(activeQuestionItem.id, 'mastered')}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border type-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 ease-out ${
                      activeProgressRecord?.isCorrect
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-[var(--border-hairline)] bg-[var(--surface-primary)] hover:bg-[var(--surface-subtle)] text-[var(--ink-secondary)]'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Đã thuộc</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRecordProgress(activeQuestionItem.id, 'review')}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border type-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 ease-out ${
                      activeProgressRecord && !activeProgressRecord.isCorrect
                        ? 'border-rose-200 bg-rose-50 text-rose-700'
                        : 'border-[var(--border-hairline)] bg-[var(--surface-primary)] hover:bg-[var(--surface-subtle)] text-[var(--ink-secondary)]'
                    }`}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Cần ôn lại</span>
                  </button>
                </>
              )}

              {activeQuestionItem && onToggleBookmark && (
                <button
                  type="button"
                  onClick={() => onToggleBookmark(activeQuestionItem.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border type-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 ease-out ${
                    isCurrentBookmarked
                      ? 'border-[var(--semantic-warn-border)] bg-[var(--semantic-warn-bg)] text-[var(--semantic-warn)]'
                      : 'border-[var(--border-hairline)] bg-[var(--surface-primary)] hover:bg-[var(--surface-subtle)] text-[var(--ink-secondary)]'
                  }`}
                >
                  {isCurrentBookmarked ? (
                    <BookmarkCheck className="w-4 h-4" />
                  ) : (
                    <Bookmark className="w-4 h-4" />
                  )}
                  <span className="hidden sm:inline">
                    {isCurrentBookmarked ? 'Đã lưu' : 'Lưu câu hỏi'}
                  </span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                hasInteractedRef.current = true;
                engineRef.current?.triggerProgrammaticTurn('next');
              }}
              disabled={safeIndex === totalUnits - 1}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white type-sm font-semibold disabled:opacity-40 whitespace-nowrap shrink-0 transition-colors duration-150 ease-out"
            >
              <span>Trang tiếp</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {isActive && (
        <FloatingResumeButton
          mode={resumeTarget ? 'resume' : 'hidden'}
          resumeLabel={resumeTarget ? `Tiếp tục Câu ${resumeTarget.itemNumber}` : undefined}
          onResume={() => {
            if (!resumeTarget) return;
            hasInteractedRef.current = true;
            const target = resumeTarget;
            const targetSection = (GDTMQT_ORAL_SECTIONS as readonly string[]).includes(
              target.section
            )
              ? target.section
              : GDTMQT_ORAL_SECTIONS[0];

            engineRef.current?.cancelActiveTurn();
            setResumeTarget(null);

            if (selectedSection !== targetSection) {
              pendingResumeRef.current = target;
              setSelectedSection(targetSection);
            } else {
              const itemIdx = filteredItems.findIndex((it) => it.id === target.itemId);
              const resolvedItemIdx =
                itemIdx >= 0
                  ? itemIdx
                  : clamp(target.itemIndex, 0, Math.max(0, filteredItems.length - 1));
              if (isSpreadMode) {
                setCurrentIndex(
                  target.isAnswerSide && resolvedItemIdx === filteredItems.length - 1
                    ? filteredItems.length
                    : resolvedItemIdx
                );
              } else {
                setCurrentIndex(
                  clamp(
                    resolvedItemIdx * 2 + (target.isAnswerSide ? 1 : 0),
                    0,
                    Math.max(0, singlePages.length - 1)
                  )
                );
              }
            }
          }}
          onDismissResume={() => {
            setResumeTarget(null);
            hasInteractedRef.current = true;
          }}
        />
      )}
    </section>
  );
};
