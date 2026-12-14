import * as THREE from 'three';
import { BookPageSlot, PageLayoutResult, PageRenderOptions, PageSide } from './types';

// High-DPI crisp canvas dimensions (matches PAGE_WIDTH 2.62 : PAGE_HEIGHT 2.96 aspect ratio)
export const PAGE_TEX_WIDTH = 1280;
export const PAGE_TEX_HEIGHT = 1446;

const PAD_X = 94;
const CONTENT_W = PAGE_TEX_WIDTH - PAD_X * 2;
const HEADER_BOTTOM = 134;
const FOOTER_TOP = PAGE_TEX_HEIGHT - 104;
const VIEWPORT_TOP = HEADER_BOTTOM + 18;
const VIEWPORT_BOTTOM = FOOTER_TOP - 16;
const VIEWPORT_H = VIEWPORT_BOTTOM - VIEWPORT_TOP;

const FONT_DISPLAY = '"Bricolage Grotesque", "Be Vietnam Pro", system-ui, sans-serif';
const FONT_BODY = '"Be Vietnam Pro", system-ui, -apple-system, sans-serif';

interface WrappedLine {
  text: string;
  isLastInParagraph: boolean;
}

interface DrawOp {
  y: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, yOffset: number) => void;
}

interface CachedLayout {
  ops: DrawOp[];
  contentHeight: number;
  maxScrollY: number;
  centerVertically: boolean;
  restartBox?: { x: number; y: number; w: number; h: number };
}

function wrapTextToLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): WrappedLine[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const lines: WrappedLine[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push({ text: current, isLastInParagraph: false });
      current = words[i];
    }
  }
  lines.push({ text: current, isLastInParagraph: true });
  return lines;
}

function drawJustifiedLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  justify: boolean
) {
  if (!justify) {
    ctx.fillText(text, x, y);
    return;
  }

  const words = text.split(' ').filter(Boolean);
  if (words.length <= 1) {
    ctx.fillText(text, x, y);
    return;
  }

  let totalWordsWidth = 0;
  for (let i = 0; i < words.length; i++) {
    totalWordsWidth += ctx.measureText(words[i]).width;
  }

  const gapCount = words.length - 1;
  const extraSpace = maxWidth - totalWordsWidth;
  const spaceWidth = ctx.measureText(' ').width;

  if (extraSpace <= 0 || extraSpace / gapCount > spaceWidth * 4.2) {
    ctx.fillText(text, x, y);
    return;
  }

  const gap = extraSpace / gapCount;
  let cursorX = x;
  for (let i = 0; i < words.length; i++) {
    ctx.fillText(words[i], cursorX, y);
    cursorX += ctx.measureText(words[i]).width + gap;
  }
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawPaperBackground(ctx: CanvasRenderingContext2D, side: PageSide) {
  // Crisp off-white paper (not pure #fff) with a clean subtle stitched spine gutter crease
  const grad = ctx.createLinearGradient(0, 0, PAGE_TEX_WIDTH, 0);
  if (side === 'left') {
    grad.addColorStop(0, '#f8f8f5');
    grad.addColorStop(0.08, '#fbfbfa');
    grad.addColorStop(0.78, '#fcfcfb');
    grad.addColorStop(0.91, '#f4f3ef');
    grad.addColorStop(0.97, '#eceae4');
    grad.addColorStop(1, '#e3e0d8');
  } else if (side === 'right') {
    grad.addColorStop(0, '#e3e0d8');
    grad.addColorStop(0.03, '#eceae4');
    grad.addColorStop(0.09, '#f4f3ef');
    grad.addColorStop(0.22, '#fcfcfb');
    grad.addColorStop(0.92, '#fbfbfa');
    grad.addColorStop(1, '#f8f8f5');
  } else {
    grad.addColorStop(0, '#e6e4dd');
    grad.addColorStop(0.06, '#f5f4f0');
    grad.addColorStop(0.16, '#fcfcfb');
    grad.addColorStop(0.92, '#fbfbfa');
    grad.addColorStop(1, '#f8f8f5');
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, PAGE_TEX_WIDTH, PAGE_TEX_HEIGHT);

  // Subtle hair-thin spine crease shadow right at the stitched center seam
  if (side === 'left') {
    ctx.fillStyle = 'rgba(60, 64, 72, 0.12)';
    ctx.fillRect(PAGE_TEX_WIDTH - 2, 0, 2, PAGE_TEX_HEIGHT);
  } else if (side === 'right') {
    ctx.fillStyle = 'rgba(60, 64, 72, 0.12)';
    ctx.fillRect(0, 0, 2, PAGE_TEX_HEIGHT);
  }

  // Clean hairline separators for header and footer
  ctx.strokeStyle = 'rgba(138, 131, 116, 0.18)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(PAD_X, HEADER_BOTTOM);
  ctx.lineTo(PAGE_TEX_WIDTH - PAD_X, HEADER_BOTTOM);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(PAD_X, FOOTER_TOP);
  ctx.lineTo(PAGE_TEX_WIDTH - PAD_X, FOOTER_TOP);
  ctx.stroke();
}

function drawBookmarkIcon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  isBookmarked: boolean
) {
  ctx.save();
  drawRoundedRectPath(ctx, x, y, size, size, 16);
  ctx.fillStyle = isBookmarked ? '#fffbeb' : 'rgba(15, 23, 42, 0.035)';
  ctx.fill();
  ctx.strokeStyle = isBookmarked ? '#f59e0b' : 'rgba(118, 112, 96, 0.28)';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  const cx = x + size / 2;
  const top = y + size * 0.25;
  const bot = y + size * 0.77;
  const halfW = size * 0.19;
  const notchY = y + size * 0.62;

  ctx.beginPath();
  ctx.moveTo(cx - halfW, top);
  ctx.lineTo(cx + halfW, top);
  ctx.lineTo(cx + halfW, bot);
  ctx.lineTo(cx, notchY);
  ctx.lineTo(cx - halfW, bot);
  ctx.closePath();

  if (isBookmarked) {
    ctx.fillStyle = '#b45309';
    ctx.fill();
  }
  ctx.strokeStyle = isBookmarked ? '#b45309' : '#5e584b';
  ctx.lineWidth = 3.5;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

function buildSlotLayout(ctx: CanvasRenderingContext2D, slot: BookPageSlot): CachedLayout {
  const ops: DrawOp[] = [];
  let cursorY = 0;

  if (slot.kind === 'cover') {
    const titleFont = `700 72px ${FONT_DISPLAY}`;
    const bodyFont = `500 37px ${FONT_BODY}`;
    const hintFont = `400 31px ${FONT_BODY}`;

    ctx.font = titleFont;
    const titleLines = wrapTextToLines(ctx, 'Đề vấn đáp', CONTENT_W);
    for (const line of titleLines) {
      const y = cursorY;
      ops.push({
        y,
        height: 88,
        draw: (c, off) => {
          c.font = titleFont;
          c.fillStyle = '#0b1220';
          c.textBaseline = 'top';
          drawJustifiedLine(c, line.text, PAD_X, y + off, CONTENT_W, !line.isLastInParagraph);
        },
      });
      cursorY += 88;
    }
    cursorY += 24;

    ctx.font = bodyFont;
    const subText = `${slot.sectionLabel} · ${slot.totalCount} câu hỏi và đáp án chi tiết.`;
    const subLines = wrapTextToLines(ctx, subText, CONTENT_W);
    for (const line of subLines) {
      const y = cursorY;
      ops.push({
        y,
        height: 58,
        draw: (c, off) => {
          c.font = bodyFont;
          c.fillStyle = '#334155';
          c.textBaseline = 'top';
          drawJustifiedLine(c, line.text, PAD_X, y + off, CONTENT_W, !line.isLastInParagraph);
        },
      });
      cursorY += 58;
    }
    cursorY += 32;

    const barY = cursorY;
    ops.push({
      y: barY,
      height: 10,
      draw: (c, off) => {
        c.fillStyle = '#1d4ed8';
        drawRoundedRectPath(c, PAD_X, barY + off, 88, 6, 3);
        c.fill();
      },
    });
    cursorY += 42;

    ctx.font = hintFont;
    const tipText =
      'Đọc câu hỏi ở trang phải, sau đó kéo mép trang hoặc nhấn Space để lật và đối chiếu đáp án ở mặt sau.';
    const tipLines = wrapTextToLines(ctx, tipText, CONTENT_W);
    for (const line of tipLines) {
      const y = cursorY;
      ops.push({
        y,
        height: 50,
        draw: (c, off) => {
          c.font = hintFont;
          c.fillStyle = '#575145';
          c.textBaseline = 'top';
          drawJustifiedLine(c, line.text, PAD_X, y + off, CONTENT_W, !line.isLastInParagraph);
        },
      });
      cursorY += 50;
    }

    return {
      ops,
      contentHeight: cursorY,
      maxScrollY: Math.max(0, cursorY - VIEWPORT_H),
      centerVertically: true,
    };
  }

  if (slot.kind === 'end') {
    const titleFont = `700 54px ${FONT_DISPLAY}`;
    const bodyFont = `500 36px ${FONT_BODY}`;

    ctx.font = titleFont;
    const titleLines = wrapTextToLines(ctx, `Hoàn thành ${slot.totalCount} câu vấn đáp`, CONTENT_W);
    for (const line of titleLines) {
      const y = cursorY;
      ops.push({
        y,
        height: 72,
        draw: (c, off) => {
          c.font = titleFont;
          c.fillStyle = '#0b1220';
          c.textBaseline = 'top';
          drawJustifiedLine(c, line.text, PAD_X, y + off, CONTENT_W, !line.isLastInParagraph);
        },
      });
      cursorY += 72;
    }
    cursorY += 24;

    ctx.font = bodyFont;
    const descLines = wrapTextToLines(
      ctx,
      'Bạn đã xem hết bộ câu hỏi và đáp án trong phần này. Nhấn nút bên dưới để quay lại câu đầu tiên.',
      CONTENT_W
    );
    for (const line of descLines) {
      const y = cursorY;
      ops.push({
        y,
        height: 56,
        draw: (c, off) => {
          c.font = bodyFont;
          c.fillStyle = '#334155';
          c.textBaseline = 'top';
          drawJustifiedLine(c, line.text, PAD_X, y + off, CONTENT_W, !line.isLastInParagraph);
        },
      });
      cursorY += 56;
    }
    cursorY += 44;

    const btnW = 380;
    const btnH = 84;
    const btnY = cursorY;
    ops.push({
      y: btnY,
      height: btnH,
      draw: (c, off) => {
        c.save();
        drawRoundedRectPath(c, PAD_X, btnY + off, btnW, btnH, 22);
        c.fillStyle = '#1d4ed8';
        c.fill();
        c.font = `600 32px ${FONT_BODY}`;
        c.fillStyle = '#ffffff';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('↺  Xem lại từ câu 1', PAD_X + btnW / 2, btnY + off + btnH / 2 + 1);
        c.restore();
      },
    });
    cursorY += btnH;

    return {
      ops,
      contentHeight: cursorY,
      maxScrollY: Math.max(0, cursorY - VIEWPORT_H),
      centerVertically: true,
      restartBox: { x: PAD_X, y: btnY, w: btnW, h: btnH },
    };
  }

  if (slot.kind === 'question') {
    const sectionFont = `500 30px ${FONT_BODY}`;
    const qFont = `700 47px ${FONT_DISPLAY}`;
    const refFont = `500 30px ${FONT_BODY}`;

    ctx.font = sectionFont;
    const secLines = wrapTextToLines(ctx, slot.item.section, CONTENT_W);
    for (const line of secLines) {
      const y = cursorY;
      ops.push({
        y,
        height: 44,
        draw: (c, off) => {
          c.font = sectionFont;
          c.fillStyle = '#5e584b';
          c.textBaseline = 'top';
          drawJustifiedLine(c, line.text, PAD_X, y + off, CONTENT_W, !line.isLastInParagraph);
        },
      });
      cursorY += 44;
    }
    cursorY += 26;

    ctx.font = qFont;
    const qParas = slot.item.question.split('\n');
    for (let pIdx = 0; pIdx < qParas.length; pIdx++) {
      const para = qParas[pIdx].trim();
      if (!para) {
        cursorY += 22;
        continue;
      }
      const qLines = wrapTextToLines(ctx, para, CONTENT_W);
      for (const line of qLines) {
        const y = cursorY;
        ops.push({
          y,
          height: 68,
          draw: (c, off) => {
            c.font = qFont;
            c.fillStyle = '#0b1220';
            c.textBaseline = 'top';
            drawJustifiedLine(c, line.text, PAD_X, y + off, CONTENT_W, !line.isLastInParagraph);
          },
        });
        cursorY += 68;
      }
      if (pIdx < qParas.length - 1) cursorY += 16;
    }

    if (slot.item.reference) {
      cursorY += 32;
      ctx.font = refFont;
      const refLines = wrapTextToLines(ctx, slot.item.reference, CONTENT_W);
      for (const line of refLines) {
        const y = cursorY;
        ops.push({
          y,
          height: 44,
          draw: (c, off) => {
            c.font = refFont;
            c.fillStyle = '#5e584b';
            c.textBaseline = 'top';
            drawJustifiedLine(c, line.text, PAD_X, y + off, CONTENT_W, !line.isLastInParagraph);
          },
        });
        cursorY += 44;
      }
    }

    return {
      ops,
      contentHeight: cursorY,
      maxScrollY: Math.max(0, cursorY - VIEWPORT_H),
      centerVertically: cursorY < VIEWPORT_H * 0.78,
    };
  }

  // Answer page layout: high-contrast deep ink (#0b1220) and crisp medium-regular stroke weight
  const bodyFont = `500 35px ${FONT_BODY}`;
  const boldFont = `700 35px ${FONT_BODY}`;
  const subFont = `500 33px ${FONT_BODY}`;
  const refFont = `500 30px ${FONT_BODY}`;
  const LINE_H = 55;

  const rawLines = slot.item.answer.split('\n');
  for (let i = 0; i < rawLines.length; i++) {
    const trimmed = rawLines[i].trim();
    if (!trimmed) {
      cursorY += 18;
      continue;
    }

    // Nested sub-bullet ("+ ")
    if (/^\+\s+/.test(trimmed)) {
      const content = trimmed.replace(/^\+\s+/, '');
      const indent = 66;
      const textX = PAD_X + indent + 30;
      const maxW = CONTENT_W - indent - 30;
      ctx.font = subFont;
      const wrapped = wrapTextToLines(ctx, content, maxW);
      wrapped.forEach((line, lIdx) => {
        const y = cursorY;
        ops.push({
          y,
          height: LINE_H,
          draw: (c, off) => {
            c.font = subFont;
            c.textBaseline = 'top';
            if (lIdx === 0) {
              c.fillStyle = '#475569';
              c.fillText('◦', PAD_X + indent, y + off);
            }
            c.fillStyle = '#1e293b';
            drawJustifiedLine(c, line.text, textX, y + off, maxW, !line.isLastInParagraph);
          },
        });
        cursorY += LINE_H;
      });
      cursorY += 12;
      continue;
    }

    // Primary bullet ("- ")
    if (/^-\s+/.test(trimmed)) {
      const content = trimmed.replace(/^-\s+/, '');
      const indent = 12;
      const textX = PAD_X + indent + 36;
      const maxW = CONTENT_W - indent - 36;
      ctx.font = bodyFont;
      const wrapped = wrapTextToLines(ctx, content, maxW);
      wrapped.forEach((line, lIdx) => {
        const y = cursorY;
        ops.push({
          y,
          height: LINE_H,
          draw: (c, off) => {
            c.font = bodyFont;
            c.textBaseline = 'top';
            if (lIdx === 0) {
              c.font = boldFont;
              c.fillStyle = '#1d4ed8';
              c.fillText('–', PAD_X + indent, y + off);
              c.font = bodyFont;
            }
            c.fillStyle = '#0b1220';
            drawJustifiedLine(c, line.text, textX, y + off, maxW, !line.isLastInParagraph);
          },
        });
        cursorY += LINE_H;
      });
      cursorY += 14;
      continue;
    }

    // Verdict callout ("⇒ " or "→ ")
    if (/^(⇒|→)\s+/.test(trimmed)) {
      const boxPadX = 30;
      const boxPadY = 24;
      const maxW = CONTENT_W - boxPadX * 2;
      ctx.font = boldFont;
      const wrapped = wrapTextToLines(ctx, trimmed, maxW);
      const boxH = wrapped.length * LINE_H + boxPadY * 2 - 10;
      const boxY = cursorY;
      ops.push({
        y: boxY,
        height: boxH,
        draw: (c, off) => {
          c.save();
          drawRoundedRectPath(c, PAD_X, boxY + off, CONTENT_W, boxH, 20);
          c.fillStyle = '#eff4ff';
          c.fill();
          c.strokeStyle = '#bfdbfe';
          c.lineWidth = 2.5;
          c.stroke();

          c.font = boldFont;
          c.fillStyle = '#0b1220';
          c.textBaseline = 'top';
          wrapped.forEach((line, lIdx) => {
            drawJustifiedLine(
              c,
              line.text,
              PAD_X + boxPadX,
              boxY + off + boxPadY + lIdx * LINE_H,
              maxW,
              !line.isLastInParagraph
            );
          });
          c.restore();
        },
      });
      cursorY += boxH + 20;
      continue;
    }

    // Numbered heading ("1. Giống nhau:")
    if (/^\d+\.\s+/.test(trimmed) && trimmed.endsWith(':')) {
      cursorY += 10;
      ctx.font = boldFont;
      const wrapped = wrapTextToLines(ctx, trimmed, CONTENT_W);
      for (const line of wrapped) {
        const y = cursorY;
        ops.push({
          y,
          height: LINE_H,
          draw: (c, off) => {
            c.font = boldFont;
            c.fillStyle = '#0b1220';
            c.textBaseline = 'top';
            drawJustifiedLine(c, line.text, PAD_X, y + off, CONTENT_W, !line.isLastInParagraph);
          },
        });
        cursorY += LINE_H;
      }
      cursorY += 8;
      continue;
    }

    // Standard paragraph
    ctx.font = bodyFont;
    const wrapped = wrapTextToLines(ctx, trimmed, CONTENT_W);
    for (const line of wrapped) {
      const y = cursorY;
      ops.push({
        y,
        height: LINE_H,
        draw: (c, off) => {
          c.font = bodyFont;
          c.fillStyle = '#0b1220';
          c.textBaseline = 'top';
          drawJustifiedLine(c, line.text, PAD_X, y + off, CONTENT_W, !line.isLastInParagraph);
        },
      });
      cursorY += LINE_H;
    }
    cursorY += 16;
  }

  if (slot.item.reference) {
    cursorY += 18;
    const sepY = cursorY;
    ops.push({
      y: sepY,
      height: 2,
      draw: (c, off) => {
        c.strokeStyle = '#dfd9cb';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(PAD_X, sepY + off);
        c.lineTo(PAGE_TEX_WIDTH - PAD_X, sepY + off);
        c.stroke();
      },
    });
    cursorY += 24;

    ctx.font = refFont;
    const refLines = wrapTextToLines(ctx, slot.item.reference, CONTENT_W);
    for (const line of refLines) {
      const y = cursorY;
      ops.push({
        y,
        height: 44,
        draw: (c, off) => {
          c.font = refFont;
          c.fillStyle = '#575145';
          c.textBaseline = 'top';
          drawJustifiedLine(c, line.text, PAD_X, y + off, CONTENT_W, !line.isLastInParagraph);
        },
      });
      cursorY += 44;
    }
  }

  return {
    ops,
    contentHeight: cursorY,
    maxScrollY: Math.max(0, cursorY - VIEWPORT_H),
    centerVertically: false,
  };
}

export class PageTextureSurface {
  public readonly canvas: HTMLCanvasElement;
  public readonly texture: THREE.CanvasTexture;
  private readonly ctx: CanvasRenderingContext2D;
  private lastKey = '';
  private layoutCache = new Map<string, CachedLayout>();
  public metrics: PageLayoutResult = {
    maxScrollY: 0,
    contentHeight: 0,
    viewportHeight: VIEWPORT_H,
  };

  constructor(maxAnisotropy: number) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = PAGE_TEX_WIDTH;
    this.canvas.height = PAGE_TEX_HEIGHT;
    const ctx = this.canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not acquire 2D canvas context for book page');
    }
    this.ctx = ctx;

    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = Math.min(8, maxAnisotropy);
    // Disable mipmaps so crisp Vietnamese glyphs stay needle-sharp like native DOM text
    this.texture.generateMipmaps = false;
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.magFilter = THREE.LinearFilter;
    this.texture.wrapS = THREE.ClampToEdgeWrapping;
    this.texture.wrapT = THREE.ClampToEdgeWrapping;
  }

  public clearLayoutCache() {
    this.layoutCache.clear();
    this.lastKey = '';
  }

  private getSlotKey(slot: BookPageSlot): string {
    if (slot.kind === 'cover') return `cover:${slot.sectionLabel}:${slot.totalCount}`;
    if (slot.kind === 'end') return `end:${slot.totalCount}`;
    return `${slot.kind}:${slot.item.id}:${slot.folio}`;
  }

  public render(options: PageRenderOptions, force = false): PageLayoutResult {
    const { slot, side, isBookmarked } = options;
    const slotKey = this.getSlotKey(slot);

    let layout = this.layoutCache.get(slotKey);
    if (!layout || force) {
      layout = buildSlotLayout(this.ctx, slot);
      if (this.layoutCache.size > 40) {
        const firstKey = this.layoutCache.keys().next().value;
        if (firstKey) this.layoutCache.delete(firstKey);
      }
      this.layoutCache.set(slotKey, layout);
    }

    const clampedScroll = Math.max(0, Math.min(layout.maxScrollY, Math.round(options.scrollY)));
    const renderKey = `${slotKey}|${side}|${isBookmarked ? 1 : 0}|${clampedScroll}`;
    if (!force && renderKey === this.lastKey) {
      return this.metrics;
    }
    this.lastKey = renderKey;

    const ctx = this.ctx;
    ctx.save();
    drawPaperBackground(ctx, side);

    // Running Header
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    const headerY = 76;

    let bookmarkHitUv: PageLayoutResult['bookmarkHitUv'];
    if (slot.kind === 'cover') {
      ctx.font = `600 30px ${FONT_BODY}`;
      ctx.fillStyle = '#5e584b';
      ctx.fillText('GDTMQT · Câu hỏi vấn đáp', PAD_X, headerY);
    } else if (slot.kind === 'end') {
      ctx.font = `600 30px ${FONT_BODY}`;
      ctx.fillStyle = '#5e584b';
      ctx.fillText('GDTMQT · Đề vấn đáp', PAD_X, headerY);
    } else {
      const isQ = slot.kind === 'question';
      ctx.font = `700 31px ${FONT_BODY}`;
      ctx.fillStyle = '#0b1220';
      const numLabel = `Câu ${slot.item.number}`;
      ctx.fillText(numLabel, PAD_X, headerY);
      const numW = ctx.measureText(numLabel).width;

      ctx.font = `500 30px ${FONT_BODY}`;
      ctx.fillStyle = '#6f695b';
      const sep = '  ·  ';
      ctx.fillText(sep, PAD_X + numW, headerY);
      const sepW = ctx.measureText(sep).width;

      ctx.font = `600 30px ${FONT_BODY}`;
      ctx.fillStyle = isQ ? '#1d4ed8' : '#4a453a';
      ctx.fillText(isQ ? 'Câu hỏi' : 'Đáp án', PAD_X + numW + sepW, headerY);

      if (isQ) {
        const iconSize = 68;
        const iconX = PAGE_TEX_WIDTH - PAD_X - iconSize;
        const iconY = headerY - iconSize / 2;
        drawBookmarkIcon(ctx, iconX, iconY, iconSize, isBookmarked);
        bookmarkHitUv = {
          uMin: (iconX - 16) / PAGE_TEX_WIDTH,
          uMax: (iconX + iconSize + 16) / PAGE_TEX_WIDTH,
          vMin: 1 - (iconY + iconSize + 16) / PAGE_TEX_HEIGHT,
          vMax: 1 - (iconY - 16) / PAGE_TEX_HEIGHT,
        };
      }
    }

    // Clipped Content Viewport
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, VIEWPORT_TOP, PAGE_TEX_WIDTH, VIEWPORT_H);
    ctx.clip();

    const baseOffsetY =
      layout.centerVertically && layout.maxScrollY === 0
        ? VIEWPORT_TOP + Math.round((VIEWPORT_H - layout.contentHeight) * 0.46)
        : VIEWPORT_TOP - clampedScroll;

    for (let i = 0; i < layout.ops.length; i++) {
      const op = layout.ops[i];
      const screenY = op.y + baseOffsetY;
      if (screenY + op.height < VIEWPORT_TOP - 24 || screenY > VIEWPORT_BOTTOM + 24) continue;
      op.draw(ctx, baseOffsetY);
    }

    // Subtle top/bottom fade masks when scrolled / scrollable
    if (clampedScroll > 4) {
      const topFade = ctx.createLinearGradient(0, VIEWPORT_TOP, 0, VIEWPORT_TOP + 42);
      topFade.addColorStop(0, 'rgba(252, 252, 251, 0.96)');
      topFade.addColorStop(1, 'rgba(252, 252, 251, 0)');
      ctx.fillStyle = topFade;
      ctx.fillRect(PAD_X - 10, VIEWPORT_TOP, CONTENT_W + 20, 42);
    }
    if (layout.maxScrollY > 0 && clampedScroll < layout.maxScrollY - 4) {
      const botFade = ctx.createLinearGradient(0, VIEWPORT_BOTTOM - 56, 0, VIEWPORT_BOTTOM);
      botFade.addColorStop(0, 'rgba(252, 252, 251, 0)');
      botFade.addColorStop(1, 'rgba(252, 252, 251, 0.97)');
      ctx.fillStyle = botFade;
      ctx.fillRect(PAD_X - 10, VIEWPORT_BOTTOM - 56, CONTENT_W + 20, 56);
    }
    ctx.restore();

    // Crisp visible scrollbar track & thumb when content overflows
    if (layout.maxScrollY > 0) {
      const trackX = side === 'left' ? 32 : PAGE_TEX_WIDTH - 42;
      const trackY = VIEWPORT_TOP + 14;
      const trackH = VIEWPORT_H - 28;
      const visibleRatio = Math.max(0.14, VIEWPORT_H / layout.contentHeight);
      const thumbH = Math.max(64, trackH * visibleRatio);
      const scrollRatio = clampedScroll / layout.maxScrollY;
      const thumbY = trackY + scrollRatio * (trackH - thumbH);

      ctx.fillStyle = 'rgba(118, 112, 96, 0.16)';
      drawRoundedRectPath(ctx, trackX, trackY, 10, trackH, 5);
      ctx.fill();

      ctx.fillStyle = 'rgba(87, 81, 69, 0.58)';
      drawRoundedRectPath(ctx, trackX, thumbY, 10, thumbH, 5);
      ctx.fill();
    }

    // Running Footer
    const footerY = FOOTER_TOP + 48;
    ctx.font = `500 28px ${FONT_BODY}`;
    ctx.fillStyle = '#686153';
    ctx.textBaseline = 'middle';

    if (slot.kind === 'cover') {
      ctx.textAlign = 'left';
      ctx.fillText('Kéo mép trang hoặc nhấn Space để lật', PAD_X, footerY);
    } else if (slot.kind === 'end') {
      ctx.textAlign = 'left';
      ctx.fillText('Kết thúc', PAD_X, footerY);
    } else {
      const isQ = slot.kind === 'question';
      if (side === 'left') {
        ctx.textAlign = 'left';
        ctx.fillText(String(slot.folio), PAD_X, footerY);
        if (layout.maxScrollY > 0) {
          ctx.textAlign = 'right';
          ctx.fillStyle = '#1d4ed8';
          const pct = Math.round((clampedScroll / layout.maxScrollY) * 100);
          ctx.fillText(
            clampedScroll < layout.maxScrollY - 6
              ? `Cuộn trang để đọc tiếp (${pct}%) ↓`
              : 'Đã cuộn hết trang ✓',
            PAGE_TEX_WIDTH - PAD_X,
            footerY
          );
        }
      } else {
        ctx.textAlign = 'left';
        if (layout.maxScrollY > 0) {
          ctx.fillStyle = '#1d4ed8';
          const pct = Math.round((clampedScroll / layout.maxScrollY) * 100);
          ctx.fillText(
            clampedScroll < layout.maxScrollY - 6
              ? `Cuộn trang để đọc tiếp (${pct}%) ↓`
              : 'Đã cuộn hết trang ✓',
            PAD_X,
            footerY
          );
        } else if (isQ) {
          ctx.fillText('Lật trang để xem đáp án', PAD_X, footerY);
        }
        ctx.textAlign = 'right';
        ctx.fillStyle = '#686153';
        ctx.fillText(String(slot.folio), PAGE_TEX_WIDTH - PAD_X, footerY);
      }
    }

    ctx.restore();
    this.texture.needsUpdate = true;

    let restartHitUv: PageLayoutResult['restartHitUv'];
    if (layout.restartBox) {
      const rx = layout.restartBox.x;
      const ry = layout.restartBox.y + baseOffsetY;
      const rw = layout.restartBox.w;
      const rh = layout.restartBox.h;
      restartHitUv = {
        uMin: rx / PAGE_TEX_WIDTH,
        uMax: (rx + rw) / PAGE_TEX_WIDTH,
        vMin: 1 - (ry + rh) / PAGE_TEX_HEIGHT,
        vMax: 1 - ry / PAGE_TEX_HEIGHT,
      };
    }

    this.metrics = {
      maxScrollY: layout.maxScrollY,
      contentHeight: layout.contentHeight,
      viewportHeight: VIEWPORT_H,
      bookmarkHitUv,
      restartHitUv,
    };

    return this.metrics;
  }

  public renderBlankPaper(side: PageSide = 'left') {
    const key = `blank:${side}`;
    if (this.lastKey === key) return;
    this.lastKey = key;
    this.ctx.save();
    drawPaperBackground(this.ctx, side);
    this.ctx.restore();
    this.texture.needsUpdate = true;
    this.metrics = { maxScrollY: 0, contentHeight: 0, viewportHeight: VIEWPORT_H };
  }

  public dispose() {
    this.texture.dispose();
    this.layoutCache.clear();
  }
}

/** Procedural striated edge texture for the stacked page block sides */
export function createPageBlockEdgeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 512;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f5f5f2';
    ctx.fillRect(0, 0, 64, 512);
    for (let x = 0; x < 64; x += 2) {
      const shade = x % 4 === 0 ? 'rgba(120, 120, 114, 0.18)' : 'rgba(255, 255, 253, 0.65)';
      ctx.fillStyle = shade;
      ctx.fillRect(x, 0, 1, 512);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(4, maxAnisotropy);
  return tex;
}

/** Procedural crisp off-white stone linen outer book frame texture */
export function createBookCoverTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#ecebe6';
    ctx.fillRect(0, 0, 256, 256);

    for (let y = 0; y < 256; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.18)' : 'rgba(100,104,112,0.03)';
      ctx.fillRect(0, y, 256, 1);
    }
    for (let x = 0; x < 256; x += 3) {
      ctx.fillStyle = x % 6 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(100,104,112,0.025)';
      ctx.fillRect(x, 0, 1, 256);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 5);
  tex.anisotropy = Math.min(4, maxAnisotropy);
  return tex;
}
