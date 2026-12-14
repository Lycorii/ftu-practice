import { OralQAItem } from '../../../data/gdtmqtOralQA';

export type BookPageSlot =
  | {
      kind: 'cover';
      totalCount: number;
      sectionLabel: string;
    }
  | {
      kind: 'question';
      item: OralQAItem;
      folio: number;
    }
  | {
      kind: 'answer';
      item: OralQAItem;
      folio: number;
    }
  | {
      kind: 'end';
      totalCount: number;
    };

export interface SinglePageModel {
  kind: 'question' | 'answer';
  item: OralQAItem;
  folio: number;
}

export type PageSide = 'left' | 'right' | 'single';

export interface PageRenderOptions {
  slot: BookPageSlot;
  side: PageSide;
  isBookmarked: boolean;
  scrollY: number;
}

export interface PageLayoutResult {
  maxScrollY: number;
  contentHeight: number;
  viewportHeight: number;
  /** Normalized UV rect [uMin, vMin, uMax, vMax] in Three.js UV space (v=0 bottom, v=1 top) */
  bookmarkHitUv?: { uMin: number; uMax: number; vMin: number; vMax: number };
  restartHitUv?: { uMin: number; uMax: number; vMin: number; vMax: number };
}

export interface TurnCommitPayload {
  direction: 'next' | 'prev';
  toIndex: number;
}
