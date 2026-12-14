import React from 'react';
import { ArrowUp, CornerDownRight, X } from 'lucide-react';

interface FloatingResumeButtonProps {
  mode: 'resume' | 'top' | 'hidden';
  resumeLabel?: string;
  onResume?: () => void;
  onDismissResume?: () => void;
  onJumpToTop?: () => void;
}

export const FloatingResumeButton: React.FC<FloatingResumeButtonProps> = ({
  mode,
  resumeLabel,
  onResume,
  onDismissResume,
  onJumpToTop,
}) => {
  if (mode === 'hidden') return null;

  if (mode === 'resume' && resumeLabel && onResume) {
    return (
      <div className="fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-40 flex items-center rounded-xl bg-[var(--ink-primary)] text-white shadow-[0_12px_28px_rgba(15,23,42,0.22)] border border-white/10 overflow-hidden">
        <button
          type="button"
          onClick={onResume}
          className="inline-flex items-center gap-2 pl-3.5 pr-3 py-2.5 hover:bg-white/10 type-sm font-semibold tabular-nums whitespace-nowrap transition-colors duration-150 ease-out"
        >
          <CornerDownRight className="w-4 h-4 text-[#93c5fd] shrink-0" />
          <span>{resumeLabel}</span>
        </button>

        {onDismissResume && (
          <>
            <span className="w-px h-5 bg-white/15 shrink-0" aria-hidden="true" />
            <button
              type="button"
              onClick={onDismissResume}
              aria-label="Đóng gợi ý tiếp tục"
              title="Đóng"
              className="inline-flex items-center justify-center px-2.5 py-2.5 text-white/70 hover:text-white hover:bg-white/10 transition-colors duration-150 ease-out"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </>
        )}
      </div>
    );
  }

  if (mode === 'top' && onJumpToTop) {
    return (
      <button
        type="button"
        onClick={onJumpToTop}
        aria-label="Lên đầu trang"
        className="fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-40 inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[var(--surface-primary)] border border-[var(--border-strong)] text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] shadow-[0_10px_24px_rgba(15,23,42,0.12)] type-sm font-semibold whitespace-nowrap transition-colors duration-150 ease-out"
      >
        <ArrowUp className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
        <span>Lên đầu trang</span>
      </button>
    );
  }

  return null;
};
