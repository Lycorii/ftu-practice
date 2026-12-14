import React, { useRef, useState, useCallback } from 'react';

interface ScrubProgressBarProps {
  current: number; // 0-indexed
  total: number;
  onScrub: (index: number) => void;
  onScrubEnd?: (index: number) => void;
  getPreviewLabel?: (index: number) => string;
  leftLabel?: React.ReactNode;
  rightLabel?: React.ReactNode;
  ariaLabel?: string;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export const ScrubProgressBar: React.FC<ScrubProgressBarProps> = ({
  current,
  total,
  onScrub,
  onScrubEnd,
  getPreviewLabel,
  leftLabel,
  rightLabel,
  ariaLabel = 'Thanh tiến độ',
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const lastIndexRef = useRef(current);

  const [isDragging, setIsDragging] = useState(false);
  const [hoverState, setHoverState] = useState<{ index: number; ratio: number } | null>(null);

  const safeTotal = Math.max(1, total);
  const safeCurrent = clamp(current, 0, safeTotal - 1);
  const progressPercent = safeTotal <= 1 ? 100 : (safeCurrent / (safeTotal - 1)) * 100;
  // Minimum visible fill when on first item so bar never looks completely empty
  const visualFillPercent =
    safeTotal <= 1 ? 100 : ((safeCurrent + 1) / safeTotal) * 100;

  const resolveFromClientX = useCallback(
    (clientX: number): { index: number; ratio: number } => {
      const rect = trackRef.current?.getBoundingClientRect();
      if (!rect || rect.width <= 0 || safeTotal <= 1) {
        return { index: 0, ratio: 0 };
      }
      const ratio = clamp((clientX - rect.left) / rect.width, 0, 1);
      const index = Math.round(ratio * (safeTotal - 1));
      return { index, ratio };
    },
    [safeTotal]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (safeTotal <= 1) return;

    draggingRef.current = true;
    setIsDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors
    }

    const { index, ratio } = resolveFromClientX(e.clientX);
    lastIndexRef.current = index;
    setHoverState({ index, ratio });
    if (index !== safeCurrent) {
      onScrub(index);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (safeTotal <= 1) return;
    const { index, ratio } = resolveFromClientX(e.clientX);

    if (draggingRef.current) {
      setHoverState({ index, ratio });
      if (index !== lastIndexRef.current) {
        lastIndexRef.current = index;
        onScrub(index);
      }
    } else if (e.pointerType === 'mouse') {
      setHoverState({ index, ratio });
    }
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setIsDragging(false);

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }

    const { index } = resolveFromClientX(e.clientX);
    lastIndexRef.current = index;
    onScrubEnd?.(index);
    if (e.pointerType !== 'mouse') {
      setHoverState(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (safeTotal <= 1) return;
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      nextIdx = clamp(safeCurrent + 1, 0, safeTotal - 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      nextIdx = clamp(safeCurrent - 1, 0, safeTotal - 1);
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = safeTotal - 1;
    } else if (e.key === 'PageUp') {
      nextIdx = clamp(safeCurrent + 5, 0, safeTotal - 1);
    } else if (e.key === 'PageDown') {
      nextIdx = clamp(safeCurrent - 5, 0, safeTotal - 1);
    }

    if (nextIdx !== null) {
      e.preventDefault();
      e.stopPropagation();
      onScrub(nextIdx);
      onScrubEnd?.(nextIdx);
    }
  };

  const activeTooltip = hoverState && getPreviewLabel ? getPreviewLabel(hoverState.index) : null;
  const tooltipPercent = hoverState ? clamp(hoverState.ratio * 100, 6, 94) : progressPercent;

  return (
    <div className="space-y-1.5 select-none">
      {(leftLabel || rightLabel) && (
        <div className="flex items-center justify-between gap-4 type-sm text-[var(--ink-muted)]">
          <div className="font-semibold text-[var(--ink-primary)] tabular-nums shrink-0">
            {leftLabel}
          </div>
          {rightLabel && <div className="truncate text-right">{rightLabel}</div>}
        </div>
      )}

      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label={ariaLabel}
        aria-valuemin={1}
        aria-valuemax={safeTotal}
        aria-valuenow={safeCurrent + 1}
        aria-valuetext={getPreviewLabel ? getPreviewLabel(safeCurrent) : `${safeCurrent + 1} / ${safeTotal}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onPointerLeave={() => {
          if (!draggingRef.current) setHoverState(null);
        }}
        onKeyDown={handleKeyDown}
        style={{ touchAction: 'none' }}
        className="group relative py-2.5 cursor-pointer flex items-center"
      >
        {/* Preview Tooltip while hovering or scrubbing */}
        {activeTooltip && (
          <div
            aria-hidden="true"
            style={{ left: `${tooltipPercent}%` }}
            className="pointer-events-none absolute -top-7 -translate-x-1/2 px-2.5 py-1 rounded-lg bg-[var(--ink-primary)] text-white text-[12px] leading-none font-semibold tabular-nums whitespace-nowrap shadow-[0_6px_16px_rgba(15,23,42,0.18)] z-20"
          >
            {activeTooltip}
          </div>
        )}

        {/* Rail */}
        <div
          className={`relative w-full rounded-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)]/80 overflow-hidden transition-[height] duration-150 ease-out ${
            isDragging ? 'h-2.5' : 'h-2 group-hover:h-2.5'
          }`}
        >
          <div
            className={`h-full bg-[var(--accent-primary)] rounded-full ${
              isDragging ? '' : 'transition-[width] duration-150 ease-out'
            }`}
            style={{ width: `${visualFillPercent}%` }}
          />
        </div>

        {/* Scrub Thumb */}
        {safeTotal > 1 && (
          <div
            aria-hidden="true"
            style={{ left: `${progressPercent}%` }}
            className={`pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--surface-primary)] border-2 border-[var(--accent-primary)] shadow-[0_2px_6px_rgba(15,23,42,0.18)] transition-[width,height,transform] duration-150 ease-out ${
              isDragging
                ? 'w-4 h-4 scale-110'
                : 'w-3.5 h-3.5 opacity-90 group-hover:opacity-100 group-hover:scale-110'
            }`}
          />
        )}
      </div>
    </div>
  );
};
