import { useEffect } from 'react';
import { Minus, Moon, Plus, RotateCcw, Sun, X } from 'lucide-react';
import {
  DEFAULT_FONT_SIZE,
  FONT_SIZE_PRESETS,
  FONT_SIZE_STEP,
  LINE_SPACING_MAP,
  LineSpacing,
  MAX_FONT_SIZE,
  MIN_FONT_SIZE,
  ReaderSettings,
} from '../types';

interface TextSizeSheetProps {
  open: boolean;
  settings: ReaderSettings;
  onChangeFontSize: (size: number) => void;
  onChangeLineSpacing: (spacing: LineSpacing) => void;
  onToggleTheme: () => void;
  onClose: () => void;
}

const SPACING_OPTIONS: Array<{ id: LineSpacing; label: string }> = [
  { id: 'compact', label: 'Tight' },
  { id: 'normal', label: 'Normal' },
  { id: 'relaxed', label: 'Airy' },
];

export function TextSizeSheet({
  open,
  settings,
  onChangeFontSize,
  onChangeLineSpacing,
  onToggleTheme,
  onClose,
}: TextSizeSheetProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const { fontSize, lineSpacing, theme } = settings;
  const canDecrease = fontSize > MIN_FONT_SIZE;
  const canIncrease = fontSize < MAX_FONT_SIZE;

  const previewSize = Math.min(fontSize, 52);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="text-size-sheet-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#181F26] border-t sm:border border-slate-200/80 dark:border-slate-700/80 shadow-2xl pb-safe animate-sheet-up max-h-[90dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-600" />
        </div>

        <div className="px-6 pt-3 sm:pt-6 pb-6">
          {/* Header */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2
                id="text-size-sheet-title"
                className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100"
              >
                Text size & reading
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Applies across all notes and saves on this device
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close text size settings"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:focus-visible:ring-teal-400"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Live sample preview */}
          <div className="mt-5 rounded-2xl bg-[#F7F8FA] dark:bg-[#0F1419] border border-slate-200/70 dark:border-slate-800 px-4 py-3.5 min-h-[76px] flex items-center">
            <p
              className="text-slate-900 dark:text-slate-100 transition-all duration-150 break-words w-full"
              style={{
                fontSize: `${previewSize}px`,
                lineHeight: LINE_SPACING_MAP[lineSpacing],
              }}
            >
              Easy to read notes, at any size.
            </p>
          </div>

          {/* Slider + A- / A+ controls */}
          <div className="mt-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                Font size
              </span>
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold tabular-nums text-teal-700 dark:text-teal-300">
                  {fontSize}px
                </span>
                {fontSize !== DEFAULT_FONT_SIZE && (
                  <button
                    type="button"
                    onClick={() => onChangeFontSize(DEFAULT_FONT_SIZE)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onChangeFontSize(Math.max(MIN_FONT_SIZE, fontSize - FONT_SIZE_STEP))}
                disabled={!canDecrease}
                aria-label="Decrease text size"
                className="min-h-[48px] min-w-[52px] flex items-center justify-center gap-0.5 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold text-sm hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-all shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:focus-visible:ring-teal-400"
              >
                <span className="font-display">A</span>
                <Minus className="w-3.5 h-3.5" />
              </button>

              <div className="flex-1 flex flex-col justify-center min-h-[48px]">
                <input
                  type="range"
                  min={MIN_FONT_SIZE}
                  max={MAX_FONT_SIZE}
                  step={1}
                  value={fontSize}
                  onChange={(e) => onChangeFontSize(Number(e.target.value))}
                  aria-label="Note text size slider"
                  className="text-size-slider w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded-full"
                />
                <div className="flex justify-between text-[11px] tabular-nums text-slate-400 dark:text-slate-500 mt-1.5 px-0.5">
                  <span>{MIN_FONT_SIZE}px</span>
                  <span>{MAX_FONT_SIZE}px</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onChangeFontSize(Math.min(MAX_FONT_SIZE, fontSize + FONT_SIZE_STEP))}
                disabled={!canIncrease}
                aria-label="Increase text size"
                className="min-h-[48px] min-w-[52px] flex items-center justify-center gap-0.5 rounded-2xl bg-teal-700 dark:bg-teal-600 text-white font-semibold text-base hover:bg-teal-800 dark:hover:bg-teal-500 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-all shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:focus-visible:ring-teal-400"
              >
                <span className="font-display">A</span>
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {/* Quick size presets */}
            <div className="mt-4 grid grid-cols-5 gap-1.5">
              {FONT_SIZE_PRESETS.map((preset) => {
                const isActive = Math.abs(fontSize - preset.size) <= 2;
                return (
                  <button
                    key={preset.size}
                    type="button"
                    onClick={() => onChangeFontSize(preset.size)}
                    className={`min-h-[44px] flex flex-col items-center justify-center rounded-xl border text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:focus-visible:ring-teal-400 ${
                      isActive
                        ? 'bg-teal-50 dark:bg-teal-900/40 border-teal-600 dark:border-teal-400 text-teal-800 dark:text-teal-200 font-semibold'
                        : 'bg-white dark:bg-[#1E2730] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="text-xs leading-tight whitespace-nowrap">{preset.label}</span>
                    <span className="text-[11px] tabular-nums opacity-75 leading-tight mt-0.5">
                      {preset.size}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Line spacing */}
          <div className="mt-6 pt-5 border-t border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                Line spacing
              </span>
              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                {SPACING_OPTIONS.map((opt) => {
                  const active = lineSpacing === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeLineSpacing(opt.id)}
                      className={`min-h-[36px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                        active
                          ? 'bg-white dark:bg-[#181F26] text-slate-900 dark:text-slate-100 shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Theme toggle */}
            <div className="mt-4 flex items-center justify-between gap-4">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                Appearance
              </span>
              <button
                type="button"
                onClick={onToggleTheme}
                className="min-h-[44px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-medium inline-flex items-center gap-2 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:focus-visible:ring-teal-400"
              >
                {theme === 'dark' ? (
                  <>
                    <Sun className="w-4 h-4 text-amber-400" />
                    Switch to light
                  </>
                ) : (
                  <>
                    <Moon className="w-4 h-4 text-slate-600" />
                    Switch to dark
                  </>
                )}
              </button>
            </div>
          </div>

          <p className="mt-5 text-xs text-slate-500 dark:text-slate-400">
            Tip: You can also pinch with two fingers inside any open note on Android to resize text.
          </p>
        </div>
      </div>
    </div>
  );
}
