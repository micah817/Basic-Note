import {
  DEFAULT_FONT_SIZE,
  MAX_FONT_SIZE,
  MIN_FONT_SIZE,
  Note,
  ReaderSettings,
} from './types';

const NOTES_STORAGE_KEY = 'clearnote_notes_v1';
const SETTINGS_STORAGE_KEY = 'clearnote_settings_v2';
const LEGACY_SETTINGS_STORAGE_KEY = 'clearnote_settings_v1';

function createInitialNotes(): Note[] {
  const now = Date.now();
  return [
    {
      id: 'welcome-note',
      title: 'Welcome to ClearNote',
      content:
        'Everything here saves right on your device — no account needed.\n\nTo resize text:\n• Tap A+ or A− anytime while reading or writing.\n• Open the Text Size slider for presets up to 88px.\n• On Android, pinch with two fingers inside any note to zoom text smoothly.\n\nTip: Tap the book icon when you just want to read without the keyboard popping up.',
      tint: 'sage',
      pinned: true,
      deletedAt: null,
      createdAt: now - 1000 * 60 * 60 * 3,
      updatedAt: now - 1000 * 60 * 5,
    },
    {
      id: 'grocery-note',
      title: 'Grocery List',
      content:
        '• Fresh berries and bananas\n• Sourdough bread\n• Eggs and Greek yogurt\n• Olive oil\n• Coffee beans\n• Sparkling water',
      tint: 'sand',
      pinned: false,
      deletedAt: null,
      createdAt: now - 1000 * 60 * 60 * 24,
      updatedAt: now - 1000 * 60 * 48,
    },
    {
      id: 'quick-ideas',
      title: 'Weekend Plans',
      content:
        'Saturday morning walk at the park.\nCall Mom in the afternoon.\nClean out the bookshelf and drop off donations before 5 PM.',
      tint: 'default',
      pinned: false,
      deletedAt: null,
      createdAt: now - 1000 * 60 * 60 * 50,
      updatedAt: now - 1000 * 60 * 60 * 26,
    },
  ];
}

export function getInitialTheme(): 'light' | 'dark' {
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

export function loadNotes(): Note[] {
  try {
    const raw = window.localStorage.getItem(NOTES_STORAGE_KEY);
    if (raw === null) {
      const initial = createInitialNotes();
      saveNotes(initial);
      return initial;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is Note =>
        item &&
        typeof item.id === 'string' &&
        typeof item.title === 'string' &&
        typeof item.content === 'string'
    );
  } catch {
    return createInitialNotes();
  }
}

export function saveNotes(notes: Note[]): void {
  try {
    window.localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notes));
  } catch {
    // Storage quota full or unavailable — ignore silently
  }
}

export function loadSettings(): ReaderSettings {
  let inheritedTheme: 'light' | 'dark' = getInitialTheme();
  try {
    const legacyRaw = window.localStorage.getItem(LEGACY_SETTINGS_STORAGE_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw);
      if (legacy.theme === 'dark' || legacy.theme === 'light') {
        inheritedTheme = legacy.theme;
      }
    }
  } catch {
    // Ignore legacy read errors
  }

  const fallback: ReaderSettings = {
    fontSize: DEFAULT_FONT_SIZE,
    lineSpacing: 'normal',
    theme: inheritedTheme,
  };
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    const size =
      typeof parsed.fontSize === 'number' && !Number.isNaN(parsed.fontSize)
        ? Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, Math.round(parsed.fontSize)))
        : fallback.fontSize;
    const lineSpacing =
      parsed.lineSpacing === 'compact' ||
      parsed.lineSpacing === 'normal' ||
      parsed.lineSpacing === 'relaxed'
        ? parsed.lineSpacing
        : fallback.lineSpacing;
    const theme = parsed.theme === 'dark' || parsed.theme === 'light' ? parsed.theme : fallback.theme;
    return { fontSize: size, lineSpacing, theme };
  } catch {
    return fallback;
  }
}

export function saveSettings(settings: ReaderSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

export function createNoteId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `note_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function formatRelativeTime(timestamp: number): string {
  const diff = Date.now() - timestamp;
  const seconds = Math.floor(diff / 1000);
  if (seconds < 45) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: new Date(timestamp).getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
  });
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}
