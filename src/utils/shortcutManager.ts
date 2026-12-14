export type PageContext = 'study' | 'exam' | 'multiplayer' | 'review';
export type ExamPhase = 'config' | 'taking' | 'submitting' | 'result';
export type ShortcutCategory = 'navigation' | 'study_actions' | 'system';

export type ShortcutActionId =
  | 'prev_question'
  | 'next_question'
  | 'focus_search'
  | 'option_a'
  | 'option_b'
  | 'option_c'
  | 'option_d'
  | 'submit_or_next'
  | 'redo_question'
  | 'toggle_bookmark'
  | 'toggle_shortcuts'
  | 'open_settings'
  | 'switch_tab_study'
  | 'switch_tab_exam'
  | 'switch_tab_multiplayer'
  | 'switch_tab_review';

export interface ShortcutDefinition {
  id: ShortcutActionId;
  label: string;
  description: string;
  category: ShortcutCategory;
  defaultCombo: string;
  supportedPages: PageContext[];
  requiresActiveExam?: boolean;
}

export type ShortcutOverrides = Partial<Record<ShortcutActionId, string | null>>;

export interface ShortcutConfig {
  version: 1;
  enabled: boolean;
  overrides: ShortcutOverrides;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface KeyEventTargetLike {
  tagName?: string;
  isContentEditable?: boolean;
}

export interface KeyEventLike {
  key: string;
  ctrlKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
  metaKey?: boolean;
  target?: EventTarget | KeyEventTargetLike | null;
}

export interface ShortcutDispatchContext {
  page: PageContext;
  url?: string;
  examStatus?: ExamPhase;
  isModalOpen?: boolean;
  isRecording?: boolean;
}

export interface ShortcutValidationResult {
  ok: boolean;
  combo?: string;
  reason?: 'invalid' | 'reserved' | 'conflict';
  message?: string;
  conflictActionId?: ShortcutActionId;
}

export interface AssignShortcutResult {
  config: ShortcutConfig;
  result: ShortcutValidationResult & {
    swappedWith?: ShortcutActionId;
    unboundActionId?: ShortcutActionId;
  };
}

export interface PageSupportSummary {
  page: PageContext;
  pageLabel: string;
  supportedCount: number;
  totalCount: number;
  statusNote: string;
}

export const SHORTCUT_STORAGE_KEY = 'shtt_custom_shortcuts_v1';

export const ALL_PAGES: PageContext[] = ['study', 'exam', 'multiplayer', 'review'];

export const PAGE_LABELS: Record<PageContext, string> = {
  study: 'Học bài',
  exam: 'Luyện thi',
  multiplayer: 'Học cùng',
  review: 'Ôn tập',
};

export const SHORTCUT_CATEGORY_LABELS: Record<ShortcutCategory, string> = {
  navigation: 'Điều hướng câu hỏi',
  study_actions: 'Thao tác làm bài',
  system: 'Hệ thống và chuyển trang',
};

export const SHORTCUT_DEFINITIONS: ShortcutDefinition[] = [
  {
    id: 'prev_question',
    label: 'Câu hỏi trước',
    description: 'Chuyển về câu hỏi liền trước trong danh sách',
    category: 'navigation',
    defaultCombo: 'ArrowLeft',
    supportedPages: ['study', 'exam'],
    requiresActiveExam: true,
  },
  {
    id: 'next_question',
    label: 'Câu hỏi tiếp theo',
    description: 'Chuyển sang câu hỏi kế tiếp trong danh sách',
    category: 'navigation',
    defaultCombo: 'ArrowRight',
    supportedPages: ['study', 'exam'],
    requiresActiveExam: true,
  },
  {
    id: 'focus_search',
    label: 'Tìm kiếm câu hỏi',
    description: 'Đưa con trỏ vào ô tìm kiếm trong không gian học bài',
    category: 'navigation',
    defaultCombo: 'K',
    supportedPages: ['study'],
  },
  {
    id: 'option_a',
    label: 'Chọn đáp án A / Đúng',
    description: 'Chọn phương án đầu tiên của câu trắc nghiệm hoặc Đúng ở câu Đúng / Sai',
    category: 'study_actions',
    defaultCombo: 'A',
    supportedPages: ['study', 'exam'],
    requiresActiveExam: true,
  },
  {
    id: 'option_b',
    label: 'Chọn đáp án B / Sai',
    description: 'Chọn phương án thứ hai của câu trắc nghiệm hoặc Sai ở câu Đúng / Sai',
    category: 'study_actions',
    defaultCombo: 'B',
    supportedPages: ['study', 'exam'],
    requiresActiveExam: true,
  },
  {
    id: 'option_c',
    label: 'Chọn đáp án C',
    description: 'Chọn phương án thứ ba của câu trắc nghiệm',
    category: 'study_actions',
    defaultCombo: 'C',
    supportedPages: ['study', 'exam'],
    requiresActiveExam: true,
  },
  {
    id: 'option_d',
    label: 'Chọn đáp án D',
    description: 'Chọn phương án thứ tư của câu trắc nghiệm',
    category: 'study_actions',
    defaultCombo: 'D',
    supportedPages: ['study', 'exam'],
    requiresActiveExam: true,
  },
  {
    id: 'submit_or_next',
    label: 'Kiểm tra hoặc sang câu sau',
    description: 'Nộp đáp án đang chọn hoặc chuyển tiếp sau khi xem giải thích',
    category: 'study_actions',
    defaultCombo: 'Enter',
    supportedPages: ['study'],
  },
  {
    id: 'redo_question',
    label: 'Làm lại câu hiện tại',
    description: 'Xóa lựa chọn hiện tại để trả lời lại câu hỏi',
    category: 'study_actions',
    defaultCombo: 'R',
    supportedPages: ['study', 'exam'],
    requiresActiveExam: true,
  },
  {
    id: 'toggle_bookmark',
    label: 'Lưu hoặc bỏ lưu câu hỏi',
    description: 'Đánh dấu câu hỏi quan trọng để xem lại trong mục Ôn tập',
    category: 'study_actions',
    defaultCombo: 'S',
    supportedPages: ['study'],
  },
  {
    id: 'toggle_shortcuts',
    label: 'Mở bảng quản lý phím tắt',
    description: 'Mở nhanh cửa sổ xem và gán lại tổ hợp phím',
    category: 'system',
    defaultCombo: '/',
    supportedPages: ALL_PAGES,
  },
  {
    id: 'open_settings',
    label: 'Mở cài đặt hiển thị',
    description: 'Mở hộp thoại tùy chỉnh chế độ học và tự động chuyển câu',
    category: 'system',
    defaultCombo: ',',
    supportedPages: ALL_PAGES,
  },
  {
    id: 'switch_tab_study',
    label: 'Chuyển sang Học bài',
    description: 'Đi đến không gian học tập theo chương',
    category: 'system',
    defaultCombo: 'Alt+1',
    supportedPages: ALL_PAGES,
  },
  {
    id: 'switch_tab_exam',
    label: 'Chuyển sang Luyện thi',
    description: 'Đi đến khu vực cấu hình và làm đề thi thử',
    category: 'system',
    defaultCombo: 'Alt+2',
    supportedPages: ALL_PAGES,
  },
  {
    id: 'switch_tab_multiplayer',
    label: 'Chuyển sang Học cùng',
    description: 'Đi đến sảnh phòng thi trực tuyến nhiều người',
    category: 'system',
    defaultCombo: 'Alt+3',
    supportedPages: ALL_PAGES,
  },
  {
    id: 'switch_tab_review',
    label: 'Chuyển sang Ôn tập',
    description: 'Đi đến bảng tra cứu, án lệ, thẻ ghi nhớ và tiến độ',
    category: 'system',
    defaultCombo: 'Alt+4',
    supportedPages: ALL_PAGES,
  },
];

export const SHORTCUT_DEFINITION_MAP: Record<ShortcutActionId, ShortcutDefinition> =
  SHORTCUT_DEFINITIONS.reduce((acc, def) => {
    acc[def.id] = def;
    return acc;
  }, {} as Record<ShortcutActionId, ShortcutDefinition>);

export const DEFAULT_SHORTCUT_CONFIG: ShortcutConfig = {
  version: 1,
  enabled: true,
  overrides: {},
};

const MODIFIER_ONLY_KEYS = new Set([
  'Control',
  'Shift',
  'Alt',
  'Meta',
  'OS',
  'AltGraph',
  'CapsLock',
  'NumLock',
  'ScrollLock',
  'Dead',
  'Process',
  'Unidentified',
]);

const UNSUPPORTED_URL_PROTOCOLS = [
  'chrome:',
  'chrome-extension:',
  'edge:',
  'about:',
  'moz-extension:',
  'devtools:',
  'view-source:',
  'safari-extension:',
];

const RESERVED_SHORTCUT_REASONS: Record<string, string> = {
  Escape: 'Escape được dùng để đóng hộp thoại và thoát chế độ ghi phím.',
  Tab: 'Tab được dành riêng cho điều hướng bàn phím và trợ năng.',
  'Shift+Tab': 'Shift+Tab được dành riêng cho điều hướng ngược bằng bàn phím.',
  Backspace: 'Backspace được dành riêng cho chỉnh sửa văn bản và điều hướng trình duyệt.',
  PrintScreen: 'PrintScreen là phím hệ thống để chụp màn hình.',
  F1: 'F1 được trình duyệt dành riêng cho trợ giúp.',
  F3: 'F3 được trình duyệt dành riêng để tìm kiếm trong trang.',
  F5: 'F5 được trình duyệt dành riêng để tải lại trang.',
  F6: 'F6 được trình duyệt dành riêng để chọn thanh địa chỉ.',
  F11: 'F11 được trình duyệt dành riêng để bật hoặc tắt toàn màn hình.',
  F12: 'F12 được trình duyệt dành riêng cho công cụ nhà phát triển.',
  'Alt+F4': 'Alt+F4 là phím hệ thống để đóng cửa sổ.',
  'Alt+Tab': 'Alt+Tab là phím hệ thống để chuyển cửa sổ.',
  'Alt+ArrowLeft': 'Alt+← được trình duyệt dùng để quay lại trang trước.',
  'Alt+ArrowRight': 'Alt+→ được trình duyệt dùng để đi tới trang kế tiếp.',
  'Alt+Home': 'Alt+Home được trình duyệt dùng để mở trang chủ.',
  'Alt+Space': 'Alt+Space là phím hệ điều hành để mở trình đơn cửa sổ.',
  'Meta+Space': 'Meta+Space là phím hệ điều hành để mở tìm kiếm hệ thống.',
  'Meta+Tab': 'Meta+Tab là phím hệ điều hành để chuyển ứng dụng.',
  'Meta+H': 'Meta+H là phím hệ điều hành để ẩn cửa sổ.',
  'Meta+M': 'Meta+M là phím hệ điều hành để thu nhỏ cửa sổ.',
};

const PRIMARY_MODIFIER_RESERVED_KEYS: Record<string, string> = {
  T: 'mở tab trình duyệt mới',
  W: 'đóng tab hiện tại',
  N: 'mở cửa sổ trình duyệt mới',
  Q: 'thoát trình duyệt',
  R: 'tải lại trang',
  L: 'chọn thanh địa chỉ',
  H: 'mở lịch sử trình duyệt',
  J: 'mở danh sách tải xuống',
  D: 'đánh dấu trang hiện tại',
  U: 'xem mã nguồn trang',
  P: 'in trang hiện tại',
  O: 'mở tệp từ máy tính',
  S: 'lưu trang web',
  F: 'tìm kiếm trong trang',
  G: 'chuyển đến kết quả tìm kiếm tiếp theo',
  C: 'sao chép nội dung',
  V: 'dán nội dung',
  X: 'cắt nội dung',
  A: 'chọn toàn bộ nội dung',
  Z: 'hoàn tác thao tác',
  Y: 'làm lại thao tác',
  Tab: 'chuyển giữa các tab trình duyệt',
  '0': 'đặt lại mức thu phóng trang',
  '-': 'thu nhỏ trang',
  '=': 'phóng to trang',
  '+': 'phóng to trang',
  '1': 'chuyển sang tab trình duyệt số 1',
  '2': 'chuyển sang tab trình duyệt số 2',
  '3': 'chuyển sang tab trình duyệt số 3',
  '4': 'chuyển sang tab trình duyệt số 4',
  '5': 'chuyển sang tab trình duyệt số 5',
  '6': 'chuyển sang tab trình duyệt số 6',
  '7': 'chuyển sang tab trình duyệt số 7',
  '8': 'chuyển sang tab trình duyệt số 8',
  '9': 'chuyển sang tab trình duyệt cuối',
};

const PRIMARY_SHIFT_RESERVED_KEYS: Record<string, string> = {
  T: 'mở lại tab vừa đóng',
  N: 'mở cửa sổ ẩn danh',
  I: 'mở công cụ nhà phát triển',
  J: 'mở bảng điều khiển nhà phát triển',
  C: 'chọn phần tử kiểm tra',
  R: 'tải lại trang bỏ qua bộ nhớ đệm',
  P: 'mở bảng lệnh trình duyệt',
  Q: 'thoát trình duyệt',
  W: 'đóng toàn bộ cửa sổ',
  Delete: 'xóa dữ liệu duyệt web',
  Tab: 'chuyển về tab trình duyệt trước',
};

const SHIFTED_PUNCTUATION_MAP: Record<string, string> = {
  '?': '/',
  '<': ',',
  '>': '.',
  ':': ';',
  '{': '[',
  '}': ']',
  '_': '-',
  '+': '=',
  '~': '`',
};

export function normalizeBaseKey(rawKey: string, shiftKey = false): string | null {
  if (!rawKey) return null;
  if (MODIFIER_ONLY_KEYS.has(rawKey)) return null;

  if (rawKey === ' ' || rawKey === 'Spacebar' || rawKey.toLowerCase() === 'space') {
    return 'Space';
  }

  if (rawKey.length === 1) {
    if (shiftKey && rawKey in SHIFTED_PUNCTUATION_MAP) {
      return SHIFTED_PUNCTUATION_MAP[rawKey];
    }
    if (/^[a-z]$/i.test(rawKey)) {
      return rawKey.toUpperCase();
    }
    return rawKey;
  }

  const lower = rawKey.toLowerCase();
  const namedMap: Record<string, string> = {
    arrowleft: 'ArrowLeft',
    left: 'ArrowLeft',
    arrowright: 'ArrowRight',
    right: 'ArrowRight',
    arrowup: 'ArrowUp',
    up: 'ArrowUp',
    arrowdown: 'ArrowDown',
    down: 'ArrowDown',
    enter: 'Enter',
    return: 'Enter',
    escape: 'Escape',
    esc: 'Escape',
    tab: 'Tab',
    backspace: 'Backspace',
    delete: 'Delete',
    del: 'Delete',
    home: 'Home',
    end: 'End',
    pageup: 'PageUp',
    pagedown: 'PageDown',
    insert: 'Insert',
    printscreen: 'PrintScreen',
  };

  if (lower in namedMap) {
    return namedMap[lower];
  }

  if (/^f([1-9]|1[0-2])$/i.test(rawKey)) {
    return rawKey.toUpperCase();
  }

  return null;
}

export function normalizeKeyEvent(event: KeyEventLike): string | null {
  const baseKey = normalizeBaseKey(event.key, Boolean(event.shiftKey));
  if (!baseKey) return null;

  const parts: string[] = [];
  if (event.ctrlKey) parts.push('Ctrl');
  if (event.altKey) parts.push('Alt');
  // Omit redundant Shift for single printable punctuation symbols unless combined with Ctrl/Alt/Meta or non-symbol keys
  const isPrintableSymbol = baseKey.length === 1 && !/^[A-Z0-9]$/.test(baseKey);
  if (event.shiftKey && (!isPrintableSymbol || event.ctrlKey || event.altKey || event.metaKey)) {
    parts.push('Shift');
  }
  if (event.metaKey) parts.push('Meta');

  parts.push(baseKey);
  return parts.join('+');
}

export function normalizeComboString(combo: string): string | null {
  if (!combo || typeof combo !== 'string') return null;
  const trimmed = combo.trim();
  if (!trimmed) return null;

  // Handle literal '+' key or trailing '+'
  const tokens =
    trimmed === '+'
      ? ['+']
      : trimmed
          .split('+')
          .map((t) => t.trim())
          .filter((t) => t.length > 0);

  if (tokens.length === 0) return null;

  let ctrlKey = false;
  let altKey = false;
  let shiftKey = false;
  let metaKey = false;
  let keyToken: string | null = null;

  for (const token of tokens) {
    const lower = token.toLowerCase();
    if (lower === 'ctrl' || lower === 'control') {
      ctrlKey = true;
    } else if (lower === 'alt' || lower === 'option') {
      altKey = true;
    } else if (lower === 'shift') {
      shiftKey = true;
    } else if (lower === 'meta' || lower === 'cmd' || lower === 'command' || lower === 'super') {
      metaKey = true;
    } else {
      if (keyToken !== null) {
        return null; // More than one primary key is invalid
      }
      keyToken = token;
    }
  }

  if (!keyToken) return null;
  return normalizeKeyEvent({ key: keyToken, ctrlKey, altKey, shiftKey, metaKey });
}

export function formatComboTokens(combo: string | null): string[] {
  if (!combo) return [];
  const parts = combo.split('+');
  const symbolMap: Record<string, string> = {
    ArrowLeft: '←',
    ArrowRight: '→',
    ArrowUp: '↑',
    ArrowDown: '↓',
    Space: 'Space',
    Enter: 'Enter',
    Meta: 'Cmd',
  };
  return parts.map((p) => symbolMap[p] || p);
}

export function formatComboLabel(combo: string | null): string {
  if (!combo) return 'Chưa gán';
  return formatComboTokens(combo).join(' + ');
}

export function getReservedShortcutReason(combo: string): string | null {
  const normalized = normalizeComboString(combo);
  if (!normalized) return 'Tổ hợp phím không hợp lệ.';

  if (normalized in RESERVED_SHORTCUT_REASONS) {
    return RESERVED_SHORTCUT_REASONS[normalized];
  }

  const parts = normalized.split('+');
  const key = parts[parts.length - 1];
  const hasCtrl = parts.includes('Ctrl');
  const hasMeta = parts.includes('Meta');
  const hasShift = parts.includes('Shift');
  const hasAlt = parts.includes('Alt');

  if ((hasCtrl || hasMeta) && !hasAlt && !hasShift) {
    const reason = PRIMARY_MODIFIER_RESERVED_KEYS[key];
    if (reason) {
      return `${formatComboLabel(normalized)} được trình duyệt hoặc hệ thống dành riêng để ${reason}.`;
    }
  }

  if ((hasCtrl || hasMeta) && hasShift && !hasAlt) {
    const reason = PRIMARY_SHIFT_RESERVED_KEYS[key];
    if (reason) {
      return `${formatComboLabel(normalized)} được trình duyệt dành riêng để ${reason}.`;
    }
  }

  return null;
}

export function isSupportedPageUrl(url?: string): boolean {
  if (!url) return true;
  const trimmed = url.trim().toLowerCase();
  if (!trimmed) return true;
  return !UNSUPPORTED_URL_PROTOCOLS.some((protocol) => trimmed.startsWith(protocol));
}

export function isEditableTarget(target?: KeyEventLike['target']): boolean {
  if (!target || typeof target !== 'object') return false;
  const candidate = target as KeyEventTargetLike;
  const tag = typeof candidate.tagName === 'string' ? candidate.tagName.toUpperCase() : undefined;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    Boolean(candidate.isContentEditable)
  );
}

export function isActionSupportedOnPage(
  actionId: ShortcutActionId,
  page: PageContext,
  examStatus?: ExamPhase
): boolean {
  const def = SHORTCUT_DEFINITION_MAP[actionId];
  if (!def) return false;
  if (!def.supportedPages.includes(page)) return false;
  if (page === 'exam' && def.requiresActiveExam && examStatus !== 'taking') {
    return false;
  }
  return true;
}

export function getPageSupportSummary(page: PageContext, examStatus?: ExamPhase): PageSupportSummary {
  const totalCount = SHORTCUT_DEFINITIONS.length;
  const supportedCount = SHORTCUT_DEFINITIONS.filter((def) =>
    isActionSupportedOnPage(def.id, page, examStatus)
  ).length;

  if (page === 'study') {
    return {
      page,
      pageLabel: PAGE_LABELS[page],
      supportedCount,
      totalCount,
      statusNote: 'Trang Học bài hỗ trợ đầy đủ phím tắt học tập và điều hướng.',
    };
  }

  if (page === 'exam') {
    return {
      page,
      pageLabel: PAGE_LABELS[page],
      supportedCount,
      totalCount,
      statusNote:
        examStatus === 'taking'
          ? 'Đang làm bài thi: phím chọn đáp án, chuyển câu và điều hướng đang hoạt động.'
          : 'Màn hình cấu hình hoặc kết quả thi chỉ kích hoạt phím điều hướng toàn cục; phím học bài được bỏ qua để tránh cản trở nhập liệu.',
    };
  }

  return {
    page,
    pageLabel: PAGE_LABELS[page],
    supportedCount,
    totalCount,
    statusNote: `Trang ${PAGE_LABELS[page]} chỉ áp dụng phím tắt hệ thống. Các phím thao tác làm bài tự động nhường quyền cho thao tác gốc của trang.`,
  };
}

export function hasOverlappingPages(
  actionA: ShortcutActionId,
  actionB: ShortcutActionId
): boolean {
  const defA = SHORTCUT_DEFINITION_MAP[actionA];
  const defB = SHORTCUT_DEFINITION_MAP[actionB];
  if (!defA || !defB) return false;
  return defA.supportedPages.some((p) => defB.supportedPages.includes(p));
}

export function getEffectiveCombo(
  actionId: ShortcutActionId,
  config: ShortcutConfig
): string | null {
  const def = SHORTCUT_DEFINITION_MAP[actionId];
  if (!def) return null;
  if (!config.enabled) return def.defaultCombo;
  if (Object.prototype.hasOwnProperty.call(config.overrides, actionId)) {
    return config.overrides[actionId] ?? null;
  }
  return def.defaultCombo;
}

export function isActionCustomized(
  actionId: ShortcutActionId,
  config: ShortcutConfig
): boolean {
  return Object.prototype.hasOwnProperty.call(config.overrides, actionId);
}

export function countCustomOverrides(config: ShortcutConfig): number {
  return Object.keys(config.overrides).length;
}

export function findConflictingAction(
  actionId: ShortcutActionId,
  normalizedCombo: string,
  config: ShortcutConfig
): ShortcutActionId | null {
  for (const def of SHORTCUT_DEFINITIONS) {
    if (def.id === actionId) continue;
    if (!hasOverlappingPages(actionId, def.id)) continue;
    const activeCombo = getEffectiveCombo(def.id, config);
    if (activeCombo === normalizedCombo) {
      return def.id;
    }
  }
  return null;
}

export function validateShortcutAssignment(
  actionId: ShortcutActionId,
  rawCombo: string,
  config: ShortcutConfig
): ShortcutValidationResult {
  if (!SHORTCUT_DEFINITION_MAP[actionId]) {
    return { ok: false, reason: 'invalid', message: 'Hành động phím tắt không tồn tại.' };
  }

  const normalized = normalizeComboString(rawCombo);
  if (!normalized) {
    return {
      ok: false,
      reason: 'invalid',
      message: 'Hãy nhấn một phím hợp lệ hoặc kết hợp cùng Alt, Ctrl, Shift.',
    };
  }

  const reservedReason = getReservedShortcutReason(normalized);
  if (reservedReason) {
    return {
      ok: false,
      reason: 'reserved',
      combo: normalized,
      message: reservedReason,
    };
  }

  const conflictActionId = findConflictingAction(actionId, normalized, config);
  if (conflictActionId) {
    const conflictDef = SHORTCUT_DEFINITION_MAP[conflictActionId];
    return {
      ok: false,
      reason: 'conflict',
      combo: normalized,
      conflictActionId,
      message: `Tổ hợp ${formatComboLabel(normalized)} đang được gán cho "${conflictDef.label}".`,
    };
  }

  return { ok: true, combo: normalized };
}

export function assignShortcut(
  config: ShortcutConfig,
  actionId: ShortcutActionId,
  rawCombo: string,
  options?: { resolveConflict?: 'reject' | 'swap' | 'unbind' }
): AssignShortcutResult {
  const resolveMode = options?.resolveConflict ?? 'reject';
  const validation = validateShortcutAssignment(actionId, rawCombo, config);

  if (!validation.ok) {
    if (validation.reason !== 'conflict' || !validation.conflictActionId || !validation.combo || resolveMode === 'reject') {
      return { config, result: validation };
    }

    const conflictId = validation.conflictActionId;
    const normalized = validation.combo;
    const previousCombo = getEffectiveCombo(actionId, config);
    const nextOverrides: ShortcutOverrides = { ...config.overrides };

    // Assign new combo to target action
    if (normalized === SHORTCUT_DEFINITION_MAP[actionId].defaultCombo) {
      delete nextOverrides[actionId];
    } else {
      nextOverrides[actionId] = normalized;
    }

    if (resolveMode === 'swap' && previousCombo) {
      // Check if previousCombo conflicts with any third action on conflictId's pages
      const tempConfig: ShortcutConfig = { ...config, overrides: nextOverrides };
      const thirdConflict = SHORTCUT_DEFINITIONS.find(
        (d) =>
          d.id !== conflictId &&
          d.id !== actionId &&
          hasOverlappingPages(conflictId, d.id) &&
          getEffectiveCombo(d.id, tempConfig) === previousCombo
      );

      if (!thirdConflict) {
        if (previousCombo === SHORTCUT_DEFINITION_MAP[conflictId].defaultCombo) {
          delete nextOverrides[conflictId];
        } else {
          nextOverrides[conflictId] = previousCombo;
        }
        return {
          config: { ...config, overrides: nextOverrides },
          result: { ok: true, combo: normalized, swappedWith: conflictId },
        };
      }
    }

    // Fallback or explicit 'unbind': unbind conflicting action cleanly
    nextOverrides[conflictId] = null;
    return {
      config: { ...config, overrides: nextOverrides },
      result: { ok: true, combo: normalized, unboundActionId: conflictId },
    };
  }

  const normalized = validation.combo!;
  const nextOverrides: ShortcutOverrides = { ...config.overrides };
  if (normalized === SHORTCUT_DEFINITION_MAP[actionId].defaultCombo) {
    delete nextOverrides[actionId];
  } else {
    nextOverrides[actionId] = normalized;
  }

  return {
    config: { ...config, overrides: nextOverrides },
    result: { ok: true, combo: normalized },
  };
}

export function unbindShortcut(
  config: ShortcutConfig,
  actionId: ShortcutActionId
): ShortcutConfig {
  if (!SHORTCUT_DEFINITION_MAP[actionId]) return config;
  return {
    ...config,
    overrides: {
      ...config.overrides,
      [actionId]: null,
    },
  };
}

export function resetShortcut(
  config: ShortcutConfig,
  actionId: ShortcutActionId
): ShortcutConfig {
  const def = SHORTCUT_DEFINITION_MAP[actionId];
  if (!def) return config;

  const nextOverrides: ShortcutOverrides = { ...config.overrides };
  delete nextOverrides[actionId];

  // Ensure restoring default doesn't create a duplicate with another custom-mapped action
  for (const other of SHORTCUT_DEFINITIONS) {
    if (other.id === actionId) continue;
    if (!hasOverlappingPages(actionId, other.id)) continue;
    if (nextOverrides[other.id] === def.defaultCombo) {
      nextOverrides[other.id] = null;
    }
  }

  return {
    ...config,
    overrides: nextOverrides,
  };
}

export function resetAllShortcuts(): ShortcutConfig {
  return {
    version: 1,
    enabled: true,
    overrides: {},
  };
}

export function resolveActionForEvent(
  event: KeyEventLike,
  config: ShortcutConfig,
  context: ShortcutDispatchContext
): ShortcutActionId | null {
  if (!isSupportedPageUrl(context.url)) return null;
  if (context.isRecording) return null;
  if (context.isModalOpen) return null;
  if (isEditableTarget(event.target)) return null;

  const combo = normalizeKeyEvent(event);
  if (!combo) return null;

  // Never intercept reserved browser/system shortcuts at runtime
  if (getReservedShortcutReason(combo)) return null;

  const candidates = SHORTCUT_DEFINITIONS.filter((def) => {
    if (!isActionSupportedOnPage(def.id, context.page, context.examStatus)) {
      return false;
    }
    return getEffectiveCombo(def.id, config) === combo;
  });

  if (candidates.length === 0) return null;

  // Precedence:
  // 1. Custom mapping over default mapping (+100)
  // 2. Page-specific action over global action (+10)
  candidates.sort((a, b) => {
    const score = (def: ShortcutDefinition) => {
      const isCustom = config.enabled && isActionCustomized(def.id, config) ? 100 : 0;
      const isPageSpecific = def.supportedPages.length < ALL_PAGES.length ? 10 : 0;
      return isCustom + isPageSpecific;
    };
    return score(b) - score(a);
  });

  return candidates[0].id;
}

function getDefaultStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function sanitizeShortcutConfig(raw: unknown): ShortcutConfig {
  if (!raw || typeof raw !== 'object') {
    return resetAllShortcuts();
  }

  const candidate = raw as Partial<ShortcutConfig>;
  const enabled = typeof candidate.enabled === 'boolean' ? candidate.enabled : true;
  const rawOverrides =
    candidate.overrides && typeof candidate.overrides === 'object'
      ? (candidate.overrides as Record<string, unknown>)
      : {};

  let sanitized: ShortcutConfig = {
    version: 1,
    enabled,
    overrides: {},
  };

  for (const def of SHORTCUT_DEFINITIONS) {
    if (!Object.prototype.hasOwnProperty.call(rawOverrides, def.id)) continue;
    const value = rawOverrides[def.id];
    if (value === null) {
      sanitized = unbindShortcut(sanitized, def.id);
      continue;
    }
    if (typeof value === 'string') {
      const normalized = normalizeComboString(value);
      if (!normalized || getReservedShortcutReason(normalized)) {
        continue;
      }
      if (normalized === def.defaultCombo) {
        continue;
      }
      sanitized = {
        ...sanitized,
        overrides: {
          ...sanitized.overrides,
          [def.id]: normalized,
        },
      };
    }
  }

  return sanitized;
}

export function loadShortcutConfig(storage?: StorageLike | null): ShortcutConfig {
  const store = storage === undefined ? getDefaultStorage() : storage;
  if (!store) return resetAllShortcuts();

  try {
    const raw = store.getItem(SHORTCUT_STORAGE_KEY);
    if (!raw) return resetAllShortcuts();
    const parsed = JSON.parse(raw);
    return sanitizeShortcutConfig(parsed);
  } catch (err) {
    console.error('Failed to load custom keyboard shortcuts:', err);
    return resetAllShortcuts();
  }
}

export function saveShortcutConfig(
  config: ShortcutConfig,
  storage?: StorageLike | null
): void {
  const store = storage === undefined ? getDefaultStorage() : storage;
  if (!store) return;

  try {
    const clean = sanitizeShortcutConfig(config);
    store.setItem(SHORTCUT_STORAGE_KEY, JSON.stringify(clean));
  } catch (err) {
    console.error('Failed to save custom keyboard shortcuts:', err);
  }
}

export function clearShortcutConfig(storage?: StorageLike | null): ShortcutConfig {
  const store = storage === undefined ? getDefaultStorage() : storage;
  if (store) {
    try {
      store.removeItem(SHORTCUT_STORAGE_KEY);
    } catch (err) {
      console.error('Failed to clear custom keyboard shortcuts:', err);
    }
  }
  return resetAllShortcuts();
}
