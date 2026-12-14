import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  RotateCw,
  Shuffle,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  RotateCcw,
  CheckCircle2,
} from 'lucide-react';
import { GDTMQT_ORAL_QA, GDTMQT_ORAL_SECTIONS, OralQAItem } from '../../data/gdtmqtOralQA';
import {
  getLastVisitedOralFlashcard,
  saveLastVisitedOralFlashcard,
  LastVisitedOralFlashcard,
} from '../../utils/lastVisited';
import { CompletedItemRecord } from '../../utils/storage';
import { ScrubProgressBar } from '../ScrubProgressBar';
import { FloatingResumeButton } from '../FloatingResumeButton';

interface OralFlashcardDeckProps {
  items?: OralQAItem[];
  isActive: boolean;
  bookmarks?: string[];
  onToggleBookmark?: (id: string) => void;
  onOpenStudyBook?: () => void;
  completedQuestions?: Record<string, CompletedItemRecord>;
  onRecordProgress?: (itemId: string, status: 'auto' | 'mastered' | 'review') => void;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!target || !(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest('[contenteditable="true"]'));
}

function shuffleArray<T>(list: T[]): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function renderFormattedQaText(text: string): React.ReactNode {
  const lines = text.split('\n');
  return (
    <div className="space-y-2">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trimEnd();
        if (!line.trim()) {
          return <div key={idx} className="h-1" aria-hidden="true" />;
        }

        const trimmed = line.trim();

        // Nested sub-bullet ("+ " or "  + ")
        if (/^\+\s+/.test(trimmed)) {
          return (
            <div key={idx} className="pl-5 flex items-start gap-2 type-body text-[var(--ink-secondary)]">
              <span className="text-[var(--ink-muted)] select-none shrink-0 leading-[1.65]" aria-hidden="true">
                ◦
              </span>
              <span className="min-w-0 flex-1">{trimmed.replace(/^\+\s+/, '')}</span>
            </div>
          );
        }

        // Primary bullet ("- ")
        if (/^-\s+/.test(trimmed)) {
          return (
            <div key={idx} className="pl-1.5 flex items-start gap-2.5 type-body text-[var(--ink-primary)]">
              <span className="text-[var(--accent-primary)] font-semibold select-none shrink-0 leading-[1.65]" aria-hidden="true">
                –
              </span>
              <span className="min-w-0 flex-1">{trimmed.replace(/^-\s+/, '')}</span>
            </div>
          );
        }

        // Conclusion / verdict arrow line ("⇒ " or "→ ")
        if (/^(⇒|→)\s+/.test(trimmed)) {
          return (
            <p
              key={idx}
              className="type-body font-semibold text-[var(--ink-primary)] bg-[var(--accent-soft)]/70 border border-[var(--accent-border)]/70 rounded-xl px-3.5 py-2.5"
            >
              {trimmed}
            </p>
          );
        }

        // Numbered heading line (e.g., "1. Giống nhau:")
        if (/^\d+\.\s+/.test(trimmed) && trimmed.endsWith(':')) {
          return (
            <p key={idx} className="type-body font-semibold text-[var(--ink-primary)] pt-1">
              {trimmed}
            </p>
          );
        }

        return (
          <p key={idx} className="type-body text-[var(--ink-primary)]">
            {trimmed}
          </p>
        );
      })}
    </div>
  );
}

export const OralFlashcardDeck: React.FC<OralFlashcardDeckProps> = ({
  items = GDTMQT_ORAL_QA,
  isActive,
  bookmarks = [],
  onToggleBookmark,
  onOpenStudyBook,
  completedQuestions = {},
  onRecordProgress,
}) => {
  const [selectedSection, setSelectedSection] = useState<string>(GDTMQT_ORAL_SECTIONS[0]);
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [isShuffled, setIsShuffled] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [swipeHint, setSwipeHint] = useState<'next' | 'prev' | null>(null);
  const [slideAnimClass, setSlideAnimClass] = useState<'none' | 'enter-left' | 'enter-right'>('none');
  const [resumeTarget, setResumeTarget] = useState<LastVisitedOralFlashcard | null>(() => {
    const saved = getLastVisitedOralFlashcard();
    if (!saved) return null;
    const exists = items.some((it) => it.id === saved.itemId);
    if (!exists) return null;
    if (saved.index <= 0 && saved.section === GDTMQT_ORAL_SECTIONS[0]) return null;
    return saved;
  });

  const stageRef = useRef<HTMLDivElement>(null);
  const dragWrapperRef = useRef<HTMLDivElement>(null);
  const hasInteractedRef = useRef(false);
  const pendingJumpItemIdRef = useRef<string | null>(null);

  // Pointer gesture tracking refs (no re-renders during drag -> smooth 60fps)
  const gestureRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    lastX: number;
    lastTime: number;
    velocityX: number;
    axis: 'undecided' | 'horizontal' | 'vertical';
    dragX: number;
    rafId: number | null;
    startedOnButton: boolean;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastTime: 0,
    velocityX: 0,
    axis: 'undecided',
    dragX: 0,
    rafId: null,
    startedOnButton: false,
  });

  const filteredItems = useMemo(() => {
    let base = items;
    if (selectedSection !== GDTMQT_ORAL_SECTIONS[0]) {
      base = base.filter((item) => item.section === selectedSection);
    }
    if (onlyBookmarked) {
      base = base.filter((item) => bookmarks.includes(item.id));
    }
    return base;
  }, [items, selectedSection, onlyBookmarked, bookmarks]);

  const deck = useMemo(() => {
    if (!isShuffled) return filteredItems;
    // Use shuffleSeed to trigger fresh Fisher-Yates order when toggled or re-shuffled
    void shuffleSeed;
    return shuffleArray(filteredItems);
  }, [filteredItems, isShuffled, shuffleSeed]);

  const deckRef = useRef(deck);
  deckRef.current = deck;

  // Keep index in bounds when filter changes, or land on a pending resume jump target
  useEffect(() => {
    if (pendingJumpItemIdRef.current) {
      const targetIdx = deckRef.current.findIndex((it) => it.id === pendingJumpItemIdRef.current);
      pendingJumpItemIdRef.current = null;
      setCurrentIndex(targetIdx >= 0 ? targetIdx : 0);
      setIsFlipped(false);
      return;
    }
    setCurrentIndex(0);
    setIsFlipped(false);
  }, [selectedSection, onlyBookmarked, isShuffled, shuffleSeed]);

  const safeIndex = deck.length > 0 ? Math.min(currentIndex, deck.length - 1) : 0;
  const activeCard = deck[safeIndex] || null;
  const total = deck.length;

  // Persist last visited flashcard without clobbering a pending launch resume target prematurely
  useEffect(() => {
    if (!activeCard) return;

    if (resumeTarget) {
      const reachedTarget =
        activeCard.id === resumeTarget.itemId ||
        (selectedSection === resumeTarget.section &&
          !onlyBookmarked &&
          !isShuffled &&
          safeIndex >= resumeTarget.index);
      if (reachedTarget) {
        setResumeTarget(null);
        hasInteractedRef.current = true;
        saveLastVisitedOralFlashcard({
          itemId: activeCard.id,
          itemNumber: activeCard.number,
          index: safeIndex,
          section: selectedSection,
          updatedAt: Date.now(),
        });
      }
      return;
    }

    if (hasInteractedRef.current || safeIndex > 0) {
      saveLastVisitedOralFlashcard({
        itemId: activeCard.id,
        itemNumber: activeCard.number,
        index: safeIndex,
        section: selectedSection,
        updatedAt: Date.now(),
      });
    }
  }, [activeCard, safeIndex, selectedSection, onlyBookmarked, isShuffled, resumeTarget]);

  const handleResumeSavedCard = useCallback(() => {
    if (!resumeTarget) return;
    hasInteractedRef.current = true;
    const targetId = resumeTarget.itemId;
    const targetSection = (GDTMQT_ORAL_SECTIONS as readonly string[]).includes(
      resumeTarget.section
    )
      ? resumeTarget.section
      : GDTMQT_ORAL_SECTIONS[0];

    setResumeTarget(null);
    setIsFlipped(false);

    const needsFilterChange =
      selectedSection !== targetSection || onlyBookmarked || isShuffled;

    if (needsFilterChange) {
      pendingJumpItemIdRef.current = targetId;
      setSelectedSection(targetSection);
      setOnlyBookmarked(false);
      setIsShuffled(false);
    } else {
      const idx = deck.findIndex((it) => it.id === targetId);
      setCurrentIndex(idx >= 0 ? idx : Math.min(resumeTarget.index, Math.max(0, deck.length - 1)));
    }
  }, [resumeTarget, selectedSection, onlyBookmarked, isShuffled, deck]);

  const triggerSlideEnter = useCallback((direction: 'enter-left' | 'enter-right') => {
    setSlideAnimClass(direction);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setSlideAnimClass('none');
      });
    });
  }, []);

  const goNext = useCallback(() => {
    if (total <= 1) return;
    hasInteractedRef.current = true;
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev < total - 1 ? prev + 1 : prev));
    if (safeIndex < total - 1) {
      triggerSlideEnter('enter-right');
    }
  }, [total, safeIndex, triggerSlideEnter]);

  const goPrev = useCallback(() => {
    if (total <= 1) return;
    hasInteractedRef.current = true;
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : prev));
    if (safeIndex > 0) {
      triggerSlideEnter('enter-left');
    }
  }, [total, safeIndex, triggerSlideEnter]);

  const handleScrub = useCallback((idx: number) => {
    hasInteractedRef.current = true;
    setIsFlipped(false);
    setCurrentIndex(idx);
  }, []);

  const onRecordProgressRef = useRef(onRecordProgress);
  onRecordProgressRef.current = onRecordProgress;

  const toggleFlip = useCallback(() => {
    if (!activeCard) return;
    setIsFlipped((prev) => {
      const next = !prev;
      if (next) {
        onRecordProgressRef.current?.(activeCard.id, 'auto');
      }
      return next;
    });
  }, [activeCard]);

  // Scoped Keyboard Navigation (Space to flip, ArrowRight / ArrowLeft to navigate)
  useEffect(() => {
    if (!isActive) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isEditableElement(e.target) || isEditableElement(document.activeElement)) return;

      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        toggleFlip();
        return;
      }

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
        return;
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isActive, toggleFlip, goNext, goPrev]);

  const applyDragTransform = useCallback((dx: number, immediate: boolean) => {
    const el = dragWrapperRef.current;
    if (!el) return;
    if (immediate) {
      el.style.transition = 'none';
    } else {
      el.style.transition = 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)';
    }
    if (dx === 0) {
      el.style.transform = 'translate3d(0px, 0px, 0px) rotateZ(0deg)';
    } else {
      const damped = dx * 0.42;
      const rot = Math.max(-5, Math.min(5, dx * 0.018));
      el.style.transform = `translate3d(${damped.toFixed(1)}px, 0px, 0px) rotateZ(${rot.toFixed(2)}deg)`;
    }
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Only primary mouse button or touch/pen
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    const targetEl = e.target as HTMLElement | null;
    const startedOnButton = Boolean(targetEl?.closest('button, a, select, input'));
    if (startedOnButton) return;

    const g = gestureRef.current;
    g.active = true;
    g.pointerId = e.pointerId;
    g.startX = e.clientX;
    g.startY = e.clientY;
    g.lastX = e.clientX;
    g.lastTime = performance.now();
    g.velocityX = 0;
    g.axis = 'undecided';
    g.dragX = 0;
    g.startedOnButton = false;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (!g.active || g.pointerId !== e.pointerId) return;

    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;
    const now = performance.now();
    const dt = Math.max(1, now - g.lastTime);

    if (g.axis === 'undecided') {
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);
      if (absX < 10 && absY < 10) return;

      // Respect vertical scrolling strictly when vertical delta dominates
      if (absY > absX * 1.1) {
        g.axis = 'vertical';
        g.active = false;
        return;
      }

      g.axis = 'horizontal';
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failures on synthetic events
      }
    }

    if (g.axis !== 'horizontal') return;

    g.velocityX = (e.clientX - g.lastX) / dt;
    g.lastX = e.clientX;
    g.lastTime = now;

    // Gentle rubber-band resistance at deck boundaries
    const atStart = safeIndex === 0 && dx > 0;
    const atEnd = safeIndex === total - 1 && dx < 0;
    g.dragX = atStart || atEnd ? dx * 0.25 : dx;

    if (Math.abs(g.dragX) > 36) {
      setSwipeHint(g.dragX < 0 ? 'next' : 'prev');
    } else {
      setSwipeHint(null);
    }

    if (g.rafId === null) {
      g.rafId = requestAnimationFrame(() => {
        g.rafId = null;
        applyDragTransform(g.dragX, true);
      });
    }
  };

  const finishGesture = (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const g = gestureRef.current;
    if (!g.active || g.pointerId !== e.pointerId) return;

    if (g.rafId !== null) {
      cancelAnimationFrame(g.rafId);
      g.rafId = null;
    }

    const axis = g.axis;
    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;
    const velocityX = g.velocityX;

    g.active = false;
    g.pointerId = null;
    g.axis = 'undecided';
    g.dragX = 0;
    setSwipeHint(null);

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }

    applyDragTransform(0, false);

    if (cancelled) return;

    // Clean tap/click -> flip card
    if (axis === 'undecided' && Math.hypot(dx, dy) < 10) {
      // Avoid flipping if the user actually selected text inside the card
      const selection = window.getSelection()?.toString();
      if (selection && selection.length > 0) return;
      toggleFlip();
      return;
    }

    if (axis === 'horizontal') {
      const cardWidth = stageRef.current?.clientWidth || 600;
      const threshold = Math.min(84, cardWidth * 0.18);
      const isFastSwipe = Math.abs(velocityX) >= 0.45 && Math.abs(dx) >= 24;

      if ((dx <= -threshold || (isFastSwipe && velocityX < 0)) && safeIndex < total - 1) {
        goNext();
      } else if ((dx >= threshold || (isFastSwipe && velocityX > 0)) && safeIndex > 0) {
        goPrev();
      }
    }
  };

  const handleToggleShuffle = () => {
    if (isShuffled) {
      setIsShuffled(false);
    } else {
      setIsShuffled(true);
      setShuffleSeed((s) => s + 1);
    }
  };

  const isBookmarked = activeCard ? bookmarks.includes(activeCard.id) : false;
  const activeProgressRecord = activeCard ? completedQuestions[activeCard.id] : undefined;

  return (
    <section
      aria-label="Bộ thẻ Flashcard Câu hỏi vấn đáp GDTMQT"
      className="w-full max-w-4xl mx-auto space-y-5"
    >
      {/* Deck Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
        <div className="space-y-1">
          <h2 className="type-heading text-[var(--ink-primary)]">
            Câu hỏi vấn đáp GDTMQT
          </h2>
          <p className="type-sm text-[var(--ink-muted)]">
            GDTMQT · Câu hỏi vấn đáp · {items.length} câu trích xuất nguyên bản từ tài liệu môn học
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Chọn phần kiến thức vấn đáp"
            value={selectedSection}
            onChange={(e) => setSelectedSection(e.target.value)}
            className="bg-[var(--surface-primary)] border border-[var(--border-hairline)] rounded-xl px-3 py-2 type-sm font-medium text-[var(--ink-primary)] focus:border-[var(--accent-primary)] transition-colors duration-150 ease-out max-w-[260px]"
          >
            {GDTMQT_ORAL_SECTIONS.map((sec) => (
              <option key={sec} value={sec}>
                {sec}
              </option>
            ))}
          </select>

          {onToggleBookmark && (
            <button
              type="button"
              onClick={() => setOnlyBookmarked((prev) => !prev)}
              aria-pressed={onlyBookmarked}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border type-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 ease-out ${
                onlyBookmarked
                  ? 'bg-[var(--semantic-warn-bg)] border-[var(--semantic-warn-border)] text-[var(--semantic-warn)]'
                  : 'bg-[var(--surface-primary)] border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span className="tabular-nums">
                Đã lưu ({items.filter((it) => bookmarks.includes(it.id)).length})
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={handleToggleShuffle}
            aria-pressed={isShuffled}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border type-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 ease-out ${
              isShuffled
                ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-primary)]'
                : 'bg-[var(--surface-primary)] border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]'
            }`}
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>{isShuffled ? 'Đang xáo trộn' : 'Xáo trộn'}</span>
          </button>

          {isShuffled && (
            <button
              type="button"
              onClick={() => setShuffleSeed((s) => s + 1)}
              title="Trộn lại bộ thẻ"
              aria-label="Trộn lại bộ thẻ"
              className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-primary)] text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] transition-colors duration-150 ease-out shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Interactive Progress & Scrub Bar */}
      {total > 0 && (
        <ScrubProgressBar
          current={safeIndex}
          total={total}
          onScrub={handleScrub}
          leftLabel={`${safeIndex + 1} / ${total}`}
          rightLabel={activeCard?.section}
          getPreviewLabel={(idx) =>
            deck[idx] ? `Câu ${deck[idx].number} (${idx + 1}/${total})` : `${idx + 1}/${total}`
          }
          ariaLabel="Thanh tiến độ và tua nhanh thẻ flashcard"
        />
      )}

      {/* Main 3D Flashcard Stage */}
      {!activeCard ? (
        <div className="bg-[var(--surface-primary)] border border-[var(--border-hairline)] rounded-2xl p-10 text-center space-y-3">
          <p className="type-body text-[var(--ink-muted)]">
            Chưa có câu hỏi vấn đáp nào trong bộ lọc hiện tại.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedSection(GDTMQT_ORAL_SECTIONS[0]);
              setOnlyBookmarked(false);
            }}
            className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white type-sm font-semibold transition-colors duration-150 ease-out"
          >
            Xem toàn bộ {items.length} câu hỏi
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div
            ref={stageRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={(e) => finishGesture(e, false)}
            onPointerCancel={(e) => finishGesture(e, true)}
            style={{ touchAction: 'pan-y' }}
            className="scene-3d relative w-full select-none cursor-pointer"
          >
            {/* Subtle Swipe Direction Indicator */}
            {swipeHint && (
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute top-4 z-20 px-3 py-1.5 rounded-lg bg-[var(--ink-primary)]/85 text-white type-sm font-medium ${
                  swipeHint === 'next' ? 'right-4' : 'left-4'
                }`}
              >
                {swipeHint === 'next' ? 'Thẻ tiếp theo →' : '← Thẻ trước'}
              </div>
            )}

            <div
              ref={dragWrapperRef}
              className={`w-full will-change-transform ${
                slideAnimClass === 'enter-right'
                  ? 'translate-x-5 opacity-75'
                  : slideAnimClass === 'enter-left'
                  ? '-translate-x-5 opacity-75'
                  : 'translate-x-0 opacity-100 transition-[transform,opacity] duration-200 ease-out'
              }`}
            >
              <div
                data-flipped={isFlipped ? 'true' : 'false'}
                className="flashcard-inner relative w-full h-[460px] sm:h-[490px]"
              >
                {/* FRONT FACE: QUESTION */}
                <div
                  aria-hidden={isFlipped}
                  className="backface-hidden absolute inset-0 bg-[var(--surface-primary)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] rounded-2xl shadow-[0_12px_30px_rgba(15,23,42,0.06)] flex flex-col overflow-hidden transition-colors duration-150 ease-out"
                >
                  {/* Card Top Bar */}
                  <div className="px-5 sm:px-7 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between gap-3 shrink-0">
                    <span className="type-sm text-[var(--ink-muted)] truncate">
                      GDTMQT · Câu hỏi vấn đáp · Câu{' '}
                      <strong className="font-semibold text-[var(--ink-primary)] tabular-nums">
                        {activeCard.number}
                      </strong>
                    </span>
                    <span className="inline-flex items-center gap-1.5 type-sm font-medium text-[var(--accent-primary)] whitespace-nowrap shrink-0">
                      <RotateCw className="w-3.5 h-3.5" />
                      <span>Mặt trước · Câu hỏi</span>
                    </span>
                  </div>

                  {/* Scrollable Question Body */}
                  <div
                    style={{ touchAction: 'pan-y' }}
                    className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-6 sm:px-10 py-7 flex flex-col justify-center"
                  >
                    <div className="max-w-[60ch] mx-auto w-full space-y-4">
                      <h3 className="type-heading sm:text-[1.375rem] leading-[1.45] text-[var(--ink-primary)] font-semibold whitespace-pre-line">
                        {activeCard.question}
                      </h3>
                      {activeCard.reference && (
                        <p className="type-sm text-[var(--ink-muted)] pt-2 border-t border-[var(--border-hairline)]/80">
                          Căn cứ: {activeCard.reference}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Card Footer Cue */}
                  <div className="px-5 sm:px-7 py-3.5 border-t border-[var(--border-hairline)]/80 bg-[var(--surface-subtle)]/45 flex items-center justify-between gap-3 type-sm text-[var(--ink-muted)] shrink-0">
                    <span>Chạm thẻ hoặc nhấn Space để xem đáp án</span>
                    <span className="hidden sm:inline">Vuốt ngang hoặc phím ← / → để đổi thẻ</span>
                  </div>
                </div>

                {/* BACK FACE: ANSWER */}
                <div
                  aria-hidden={!isFlipped}
                  className="backface-hidden flashcard-face-back absolute inset-0 bg-[#fafcff] border border-[var(--accent-border)] rounded-2xl shadow-[0_14px_34px_rgba(29,78,216,0.08)] flex flex-col overflow-hidden"
                >
                  {/* Card Top Bar */}
                  <div className="px-5 sm:px-7 py-4 border-b border-[var(--accent-border)]/70 bg-[var(--accent-soft)]/50 flex items-center justify-between gap-3 shrink-0">
                    <span className="type-sm text-[var(--ink-secondary)] truncate">
                      Đáp án chi tiết · Câu{' '}
                      <strong className="font-semibold text-[var(--ink-primary)] tabular-nums">
                        {activeCard.number}
                      </strong>
                    </span>
                    <span className="inline-flex items-center gap-1.5 type-sm font-semibold text-[var(--accent-primary)] whitespace-nowrap shrink-0">
                      <RotateCw className="w-3.5 h-3.5" />
                      <span>Mặt sau · Đáp án</span>
                    </span>
                  </div>

                  {/* Scrollable Answer Body */}
                  <div
                    style={{ touchAction: 'pan-y' }}
                    className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-6 sm:px-9 py-6"
                  >
                    <div className="max-w-[65ch] mx-auto w-full space-y-4">
                      {renderFormattedQaText(activeCard.answer)}

                      {activeCard.reference && (
                        <p className="type-sm text-[var(--ink-muted)] pt-3 border-t border-[var(--border-hairline)]">
                          Nguồn tham chiếu: {activeCard.reference}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Card Footer Cue */}
                  <div className="px-5 sm:px-7 py-3.5 border-t border-[var(--border-hairline)]/80 bg-[var(--surface-primary)] flex items-center justify-between gap-3 type-sm text-[var(--ink-muted)] shrink-0">
                    <span>Chạm thẻ hoặc nhấn Space để quay lại câu hỏi</span>
                    <span className="hidden sm:inline">← / → chuyển câu (tự về mặt câu hỏi)</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Action & Navigation Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={goPrev}
              disabled={safeIndex === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-primary)] hover:bg-[var(--surface-subtle)] type-sm font-semibold text-[var(--ink-primary)] disabled:opacity-40 whitespace-nowrap shrink-0 transition-colors duration-150 ease-out"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Thẻ trước</span>
            </button>

            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={toggleFlip}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white type-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 ease-out"
              >
                <RotateCw className="w-4 h-4" />
                <span>{isFlipped ? 'Xem câu hỏi' : 'Lật xem đáp án'}</span>
              </button>

              {onRecordProgress && (
                <>
                  <button
                    type="button"
                    onClick={() => onRecordProgress(activeCard.id, 'mastered')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border type-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 ease-out ${
                      activeProgressRecord?.isCorrect
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-[var(--border-hairline)] bg-[var(--surface-primary)] text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Đã thuộc</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRecordProgress(activeCard.id, 'review')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border type-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 ease-out ${
                      activeProgressRecord && !activeProgressRecord.isCorrect
                        ? 'border-rose-200 bg-rose-50 text-rose-700'
                        : 'border-[var(--border-hairline)] bg-[var(--surface-primary)] text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]'
                    }`}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Cần ôn lại</span>
                  </button>
                </>
              )}

              {onToggleBookmark && (
                <button
                  type="button"
                  onClick={() => onToggleBookmark(activeCard.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border type-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 ease-out ${
                    isBookmarked
                      ? 'bg-[var(--semantic-warn-bg)] text-[var(--semantic-warn)] border-[var(--semantic-warn-border)]'
                      : 'border-[var(--border-hairline)] bg-[var(--surface-primary)] text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]'
                  }`}
                >
                  {isBookmarked ? (
                    <BookmarkCheck className="w-4 h-4" />
                  ) : (
                    <Bookmark className="w-4 h-4" />
                  )}
                  <span className="hidden sm:inline">{isBookmarked ? 'Đã lưu' : 'Lưu thẻ'}</span>
                </button>
              )}

              {onOpenStudyBook && (
                <button
                  type="button"
                  onClick={onOpenStudyBook}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-primary)] hover:bg-[var(--surface-subtle)] type-sm font-semibold text-[var(--ink-secondary)] whitespace-nowrap shrink-0 transition-colors duration-150 ease-out"
                >
                  <BookOpen className="w-4 h-4" />
                  <span className="hidden sm:inline">Mở Đề vấn đáp</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={goNext}
              disabled={safeIndex === total - 1}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-primary)] hover:bg-[var(--surface-subtle)] type-sm font-semibold text-[var(--ink-primary)] disabled:opacity-40 whitespace-nowrap shrink-0 transition-colors duration-150 ease-out"
            >
              <span>Thẻ sau</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {isActive && (
        <FloatingResumeButton
          mode={resumeTarget ? 'resume' : 'hidden'}
          resumeLabel={resumeTarget ? `Tiếp tục Câu ${resumeTarget.itemNumber}` : undefined}
          onResume={handleResumeSavedCard}
          onDismissResume={() => {
            setResumeTarget(null);
            hasInteractedRef.current = true;
          }}
        />
      )}
    </section>
  );
};
