export type NoteTint = 'default' | 'sand' | 'sage' | 'mist' | 'rose';

export type NoteFilter = 'all' | 'pinned' | 'trash';

export type LineSpacing = 'compact' | 'normal' | 'relaxed';

export interface Note {
  id: string;
  title: string;
  content: string;
  tint: NoteTint;
  pinned: boolean;
  deletedAt: number | null;
  createdAt: number;
  updatedAt: number;
}

export interface ReaderSettings {
  fontSize: number; // 14px to 48px
  lineSpacing: LineSpacing;
  theme: 'light' | 'dark';
}

export const MIN_FONT_SIZE = 16;
export const MAX_FONT_SIZE = 96;
export const DEFAULT_FONT_SIZE = 36;
export const FONT_SIZE_STEP = 4;

export const FONT_SIZE_PRESETS: Array<{ label: string; size: number }> = [
  { label: 'Small', size: 24 },
  { label: 'Medium', size: 36 },
  { label: 'Large', size: 48 },
  { label: 'Huge', size: 68 },
  { label: 'Max', size: 88 },
];

export const LINE_SPACING_MAP: Record<LineSpacing, number> = {
  compact: 1.32,
  normal: 1.5,
  relaxed: 1.75,
};

export const NOTE_TINTS: Array<{
  id: NoteTint;
  label: string;
  surfaceClass: string;
  cardClass: string;
  swatchClass: string;
}> = [
  {
    id: 'default',
    label: 'Default',
    surfaceClass: 'bg-white dark:bg-[#141B22]',
    cardClass: 'bg-white dark:bg-[#181F26]',
    swatchClass: 'bg-white dark:bg-[#1E2730] border-slate-300 dark:border-slate-600',
  },
  {
    id: 'sand',
    label: 'Warm',
    surfaceClass: 'bg-[#FCF8EE] dark:bg-[#231F16]',
    cardClass: 'bg-[#FCF8EE] dark:bg-[#231F16]',
    swatchClass: 'bg-[#F5E8C7] dark:bg-[#4F4226] border-[#DFC996] dark:border-[#6B5934]',
  },
  {
    id: 'sage',
    label: 'Sage',
    surfaceClass: 'bg-[#F1F7F4] dark:bg-[#15221E]',
    cardClass: 'bg-[#F1F7F4] dark:bg-[#15221E]',
    swatchClass: 'bg-[#D3E8DD] dark:bg-[#244538] border-[#A7CEB9] dark:border-[#346150]',
  },
  {
    id: 'mist',
    label: 'Mist',
    surfaceClass: 'bg-[#F1F6FC] dark:bg-[#141E2B]',
    cardClass: 'bg-[#F1F6FC] dark:bg-[#141E2B]',
    swatchClass: 'bg-[#D4E4F7] dark:bg-[#223B59] border-[#A9C7EC] dark:border-[#33557F]',
  },
  {
    id: 'rose',
    label: 'Blush',
    surfaceClass: 'bg-[#FBF3F4] dark:bg-[#25181B]',
    cardClass: 'bg-[#FBF3F4] dark:bg-[#25181B]',
    swatchClass: 'bg-[#F2D6DA] dark:bg-[#4E2A31] border-[#DEB2B8] dark:border-[#6E3C46]',
  },
];

export function getTintMeta(tint: NoteTint) {
  return NOTE_TINTS.find((t) => t.id === tint) ?? NOTE_TINTS[0];
}
