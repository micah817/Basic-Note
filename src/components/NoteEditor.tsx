import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Copy,
  Download,
  Minus,
  Pencil,
  Pin,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { countWords, formatRelativeTime } from '../storage';
import {
  FONT_SIZE_STEP,
  getTintMeta,
  LINE_SPACING_MAP,
  MAX_FONT_SIZE,
  MIN_FONT_SIZE,
  Note,
  NOTE_TINTS,
  NoteTint,
  ReaderSettings,
} from '../types';

interface NoteEditorProps {
  note: Note;
  settings: ReaderSettings;
  isTrash?: boolean;
  autoFocusTitle?: boolean;
  onBack: () => void;
  onUpdate: (patch: Partial<Pick<Note, 'title' | 'content' | 'tint' | 'pinned'>>) => void;
  onChangeFontSize: (size: number) => void;
  onOpenTextSheet: () => void;
  onMoveToTrash: () => void;
  onRestore: () => void;
  onDeletePermanently: () => void;
}

export function NoteEditor({
  note,
  settings,
  isTrash = false,
  autoFocusTitle = false,
  onBack,
  onUpdate,
  onChangeFontSize,
  onOpenTextSheet,
  onMoveToTrash,
  onRestore,
  onDeletePermanently,
}: NoteEditorProps) {
  const [readMode, setReadMode] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showTintRow, setShowTintRow] = useState(false);
  const [pinchFeedback, setPinchFeedback] = useState<number | null>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const pinchStateRef = useRef<{ startDist: number; startSize: number } | null>(null);
  const pinchTimerRef = useRef<number | null>(null);
  const tintMenuRef = useRef<HTMLDivElement>(null);

  const tintMeta = getTintMeta(note.tint);
  const { fontSize, lineSpacing } = settings;
  const lineHeight = LINE_SPACING_MAP[lineSpacing];
  const titleFontSize = Math.round(Math.min(104, Math.max(24, fontSize * 1.2)));
  const wordCount = countWords(note.content);

  // Reset read mode when switching notes
  useEffect(() => {
    setReadMode(isTrash);
    setShowTintRow(false);
    setCopied(false);
  }, [note.id, isTrash]);

  useEffect(() => {
    if (autoFocusTitle && !isTrash) {
      titleRef.current?.focus();
    }
  }, [autoFocusTitle, note.id, isTrash]);

  // Auto-grow textarea whenever content or font size changes
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(el.scrollHeight, 260)}px`;
  }, [note.content, fontSize, lineSpacing, readMode]);

  // Close tint popover on outside click
  useEffect(() => {
    if (!showTintRow) return;
    const handleOutside = (e: MouseEvent) => {
      if (tintMenuRef.current && !tintMenuRef.current.contains(e.target as Node)) {
        setShowTintRow(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [showTintRow]);

  useEffect(() => {
    return () => {
      if (pinchTimerRef.current) window.clearTimeout(pinchTimerRef.current);
    };
  }, []);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStateRef.current = {
        startDist: Math.hypot(dx, dy),
        startSize: fontSize,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchStateRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      if (pinchStateRef.current.startDist > 20) {
        const scale = dist / pinchStateRef.current.startDist;
        const nextSize = Math.round(
          Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, pinchStateRef.current.startSize * scale))
        );
        if (nextSize !== fontSize) {
          onChangeFontSize(nextSize);
        }
        setPinchFeedback(nextSize);
        if (pinchTimerRef.current) window.clearTimeout(pinchTimerRef.current);
        pinchTimerRef.current = window.setTimeout(() => setPinchFeedback(null), 900);
      }
    }
  };

  const handleTouchEnd = () => {
    if (pinchStateRef.current) {
      pinchStateRef.current = null;
    }
  };

  const handleCopy = async () => {
    const fullText = note.title.trim() ? `${note.title.trim()}\n\n${note.content}` : note.content;
    try {
      await navigator.clipboard.writeText(fullText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback copy
      const helper = document.createElement('textarea');
      helper.value = fullText;
      helper.style.position = 'fixed';
      helper.style.opacity = '0';
      document.body.appendChild(helper);
      helper.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      } finally {
        document.body.removeChild(helper);
      }
    }
  };

  const handleDownload = () => {
    const title = note.title.trim() || 'note';
    const safeFileName = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'note';
    const fullText = note.title.trim() ? `${note.title.trim()}\n\n${note.content}` : note.content;
    const blob = new Blob([fullText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeFileName}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleTintChange = (tint: NoteTint) => {
    onUpdate({ tint });
    setShowTintRow(false);
  };

  const canDecrease = fontSize > MIN_FONT_SIZE;
  const canIncrease = fontSize < MAX_FONT_SIZE;

  return (
    <section
      className={`flex flex-col h-full w-full transition-colors duration-200 ${tintMeta.surfaceClass}`}
      aria-label="Note editor"
    >
      {/* Top App Bar (52px mobile, 60px desktop) */}
      <header className={`shrink-0 sticky top-0 z-20 h-[52px] lg:h-[60px] pt-safe px-2 sm:px-4 flex items-center justify-between gap-2 border-b border-slate-200/70 dark:border-slate-800/80 ${tintMeta.surfaceClass}`}>
        <div className="flex items-center gap-1 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to notes list"
            className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-slate-700 dark:text-slate-200 hover:bg-black/5 dark:hover:bg-white/10 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          {!isTrash && (
            <button
              type="button"
              onClick={() => setReadMode((v) => !v)}
              aria-label={readMode ? 'Switch to edit mode' : 'Switch to reading mode'}
              title={readMode ? 'Edit note' : 'Read mode (hides keyboard)'}
              className={`min-h-[40px] px-3 rounded-xl inline-flex items-center gap-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                readMode
                  ? 'bg-teal-700 dark:bg-teal-600 text-white'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-black/5 dark:hover:bg-white/10'
              }`}
            >
              {readMode ? <Pencil className="w-4 h-4" /> : <BookOpen className="w-4 h-4" />}
              <span>{readMode ? 'Edit' : 'Read'}</span>
            </button>
          )}

          {isTrash && (
            <span className="px-2 text-sm font-medium text-rose-700 dark:text-rose-300 whitespace-nowrap">
              In Trash
            </span>
          )}
        </div>

        {/* Desktop inline font-size adjustment bar (A- slider A+ + readout) */}
        <div className="hidden lg:flex items-center gap-2 px-2 py-1 rounded-2xl bg-black/[0.04] dark:bg-white/[0.06]">
          <button
            type="button"
            onClick={() => onChangeFontSize(Math.max(MIN_FONT_SIZE, fontSize - FONT_SIZE_STEP))}
            disabled={!canDecrease}
            aria-label="Decrease font size"
            title="Decrease font size"
            className="h-8 px-2.5 rounded-xl flex items-center gap-0.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-35 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            <span className="font-display text-sm">A</span>
            <Minus className="w-3 h-3" />
          </button>

          <input
            type="range"
            min={MIN_FONT_SIZE}
            max={MAX_FONT_SIZE}
            step={1}
            value={fontSize}
            onChange={(e) => onChangeFontSize(Number(e.target.value))}
            aria-label="Adjust note font size"
            className="text-size-slider w-28 xl:w-36 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded-full"
          />

          <button
            type="button"
            onClick={() => onChangeFontSize(Math.min(MAX_FONT_SIZE, fontSize + FONT_SIZE_STEP))}
            disabled={!canIncrease}
            aria-label="Increase font size"
            title="Increase font size"
            className="h-8 px-2.5 rounded-xl flex items-center gap-0.5 text-xs font-semibold text-teal-800 dark:text-teal-200 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-35 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            <span className="font-display text-sm">A</span>
            <Plus className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onOpenTextSheet}
            aria-label="More text size options"
            title="Presets & line spacing"
            className="h-8 px-2.5 rounded-xl text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            <span>{fontSize}px</span>
            <SlidersHorizontal className="w-3.5 h-3.5 opacity-70" />
          </button>
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-0.5 shrink-0">
          {!isTrash ? (
            <>
              <button
                type="button"
                onClick={() => onUpdate({ pinned: !note.pinned })}
                aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
                title={note.pinned ? 'Unpin' : 'Pin'}
                className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                  note.pinned
                    ? 'text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-900/40'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10'
                }`}
              >
                <Pin className={`w-4.5 h-4.5 ${note.pinned ? 'fill-current' : ''}`} />
              </button>

              <button
                type="button"
                onClick={handleCopy}
                aria-label={copied ? 'Copied note text' : 'Copy note text'}
                title={copied ? 'Copied!' : 'Copy text'}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-slate-600 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              >
                {copied ? (
                  <Check className="w-4.5 h-4.5 text-teal-700 dark:text-teal-300" />
                ) : (
                  <Copy className="w-4.5 h-4.5" />
                )}
              </button>

              <button
                type="button"
                onClick={handleDownload}
                aria-label="Download note as text file"
                title="Download .txt"
                className="hidden sm:flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-slate-600 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              >
                <Download className="w-4.5 h-4.5" />
              </button>

              <div className="relative hidden lg:block" ref={tintMenuRef}>
                <button
                  type="button"
                  onClick={() => setShowTintRow((v) => !v)}
                  aria-label="Change note background tint"
                  title="Note color"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                >
                  <span
                    className={`w-5 h-5 rounded-full border ${tintMeta.swatchClass}`}
                  />
                </button>
                {showTintRow && (
                  <div className="absolute right-0 top-12 z-30 flex items-center gap-2 p-2.5 rounded-2xl bg-white dark:bg-[#1E2730] border border-slate-200 dark:border-slate-700 shadow-lg animate-fade-in">
                    {NOTE_TINTS.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => handleTintChange(t.id)}
                        aria-label={`${t.label} background`}
                        title={t.label}
                        className={`w-8 h-8 rounded-full border transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                          t.swatchClass
                        } ${note.tint === t.id ? 'ring-2 ring-teal-700 dark:ring-teal-400 ring-offset-2 dark:ring-offset-[#1E2730]' : ''}`}
                      />
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={onMoveToTrash}
                aria-label="Move note to trash"
                title="Move to trash"
                className="hidden lg:flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
              >
                <Trash2 className="w-4.5 h-4.5" />
              </button>
            </>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onRestore}
                className="min-h-[40px] px-3 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800 dark:text-teal-200 bg-teal-50 dark:bg-teal-900/40 hover:bg-teal-100 dark:hover:bg-teal-900/60 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Restore
              </button>
              <button
                type="button"
                onClick={onDeletePermanently}
                className="min-h-[40px] px-3 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Scrollable Note Content Area (supports two-finger pinch-to-zoom on Android) */}
      <div
        className="flex-1 overflow-y-auto px-5 sm:px-8 lg:px-12 py-6 lg:py-10 relative"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
      >
        {/* Subtle pinch zoom feedback overlay */}
        {pinchFeedback !== null && (
          <div className="fixed top-20 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full bg-slate-900/90 dark:bg-white/90 text-white dark:text-slate-900 text-sm font-semibold tabular-nums shadow-lg pointer-events-none">
            Text size: {pinchFeedback}px
          </div>
        )}

        <div className="max-w-3xl mx-auto">
          {/* Quiet unboxed metadata line */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mb-4 tabular-nums">
            <span>
              {isTrash && note.deletedAt
                ? `Deleted ${formatRelativeTime(note.deletedAt)}`
                : `Edited ${formatRelativeTime(note.updatedAt)}`}
            </span>
            <span aria-hidden="true">·</span>
            <span>{wordCount} {wordCount === 1 ? 'word' : 'words'}</span>
            <span aria-hidden="true">·</span>
            <span>Saved locally</span>
            {copied && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-teal-700 dark:text-teal-300 font-medium">Copied</span>
              </>
            )}
          </div>

          {/* Note Title */}
          {readMode || isTrash ? (
            <h1
              className="font-display font-bold text-slate-900 dark:text-slate-100 leading-tight break-words"
              style={{ fontSize: `${titleFontSize}px` }}
            >
              {note.title.trim() || 'Untitled note'}
            </h1>
          ) : (
            <input
              ref={titleRef}
              type="text"
              value={note.title}
              onChange={(e) => onUpdate({ title: e.target.value })}
              placeholder="Note title"
              aria-label="Note title"
              className="w-full bg-transparent font-display font-bold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 leading-tight focus:outline-none"
              style={{ fontSize: `${titleFontSize}px` }}
            />
          )}

          {/* Note Body */}
          <div className="mt-4">
            {readMode || isTrash ? (
              <div
                className="text-slate-800 dark:text-slate-200 whitespace-pre-wrap break-words"
                style={{ fontSize: `${fontSize}px`, lineHeight }}
              >
                {note.content || (
                  <span className="italic text-slate-400 dark:text-slate-500">
                    Nothing written yet.
                  </span>
                )}
              </div>
            ) : (
              <textarea
                ref={textareaRef}
                value={note.content}
                onChange={(e) => onUpdate({ content: e.target.value })}
                placeholder="Start writing your note..."
                aria-label="Note content"
                className="w-full min-h-[320px] resize-none bg-transparent text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none overflow-hidden"
                style={{ fontSize: `${fontSize}px`, lineHeight }}
              />
            )}
          </div>
        </div>
      </div>

      {/* Mobile Bottom Thumb-Zone Text Size Toolbar (54px — combined with 52px header stays <15% viewport height) */}
      {!isTrash && (
        <div className={`lg:hidden shrink-0 sticky bottom-0 z-20 pb-safe border-t border-slate-200/80 dark:border-slate-800/80 ${tintMeta.surfaceClass}`}>
          {showTintRow && (
            <div className="px-4 py-2.5 flex items-center justify-between border-b border-slate-200/70 dark:border-slate-800 animate-fade-in">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Note color
              </span>
              <div className="flex items-center gap-2.5">
                {NOTE_TINTS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleTintChange(t.id)}
                    aria-label={`${t.label} background`}
                    className={`w-7 h-7 rounded-full border ${t.swatchClass} ${
                      note.tint === t.id ? 'ring-2 ring-teal-700 dark:ring-teal-400 ring-offset-2 dark:ring-offset-[#141B22]' : ''
                    }`}
                  />
                ))}
              </div>
            </div>
          )}

          <div className="h-[54px] px-2 flex items-center justify-between gap-1">
            {/* Primary Font Size Cluster right under the thumb */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onChangeFontSize(Math.max(MIN_FONT_SIZE, fontSize - FONT_SIZE_STEP))}
                disabled={!canDecrease}
                aria-label="Decrease text size"
                className="min-h-[44px] min-w-[46px] px-2.5 rounded-xl bg-black/[0.04] dark:bg-white/[0.07] text-slate-900 dark:text-slate-100 inline-flex items-center justify-center gap-0.5 font-semibold text-sm disabled:opacity-35 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              >
                <span className="font-display">A</span>
                <Minus className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={onOpenTextSheet}
                aria-label="Open text size slider and options"
                className="min-h-[44px] px-2.5 rounded-xl hover:bg-black/[0.04] dark:hover:bg-white/[0.07] inline-flex items-center gap-1 text-xs font-semibold tabular-nums text-slate-800 dark:text-slate-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              >
                <span>{fontSize}px</span>
                <SlidersHorizontal className="w-3.5 h-3.5 text-teal-700 dark:text-teal-300" />
              </button>

              <button
                type="button"
                onClick={() => onChangeFontSize(Math.min(MAX_FONT_SIZE, fontSize + FONT_SIZE_STEP))}
                disabled={!canIncrease}
                aria-label="Increase text size"
                className="min-h-[44px] min-w-[46px] px-2.5 rounded-xl bg-teal-700 dark:bg-teal-600 text-white inline-flex items-center justify-center gap-0.5 font-semibold text-sm disabled:opacity-35 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              >
                <span className="font-display">A</span>
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Secondary quick actions */}
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => setShowTintRow((v) => !v)}
                aria-label="Note color"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              >
                <span className={`w-5 h-5 rounded-full border ${tintMeta.swatchClass}`} />
              </button>

              <button
                type="button"
                onClick={handleDownload}
                aria-label="Download note"
                className="min-h-[44px] min-w-[44px] sm:hidden flex items-center justify-center rounded-full text-slate-600 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              >
                <Download className="w-4.5 h-4.5" />
              </button>

              <button
                type="button"
                onClick={onMoveToTrash}
                aria-label="Move note to trash"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
              >
                <Trash2 className="w-4.5 h-4.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
