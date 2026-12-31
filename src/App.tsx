import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Minus,
  Moon,
  Plus,
  Search,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import { ConfirmDialog } from './components/ConfirmDialog';
import { NoteCard } from './components/NoteCard';
import { NoteEditor } from './components/NoteEditor';
import { TextSizeSheet } from './components/TextSizeSheet';
import {
  createNoteId,
  loadNotes,
  loadSettings,
  saveNotes,
  saveSettings,
} from './storage';
import {
  FONT_SIZE_STEP,
  LineSpacing,
  MAX_FONT_SIZE,
  MIN_FONT_SIZE,
  Note,
  NoteFilter,
  ReaderSettings,
} from './types';

export default function App() {
  const [notes, setNotes] = useState<Note[]>(() => loadNotes());
  const [settings, setSettings] = useState<ReaderSettings>(() => loadSettings());
  const [filter, setFilter] = useState<NoteFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(() => {
    const firstActive = notes.find((n) => n.deletedAt === null);
    return firstActive?.id ?? null;
  });
  // On mobile (< lg), start on the notes list view rather than jumping straight into a note
  const [mobileEditorOpen, setMobileEditorOpen] = useState(false);
  const [newNoteCreatedId, setNewNoteCreatedId] = useState<string | null>(null);
  const [textSheetOpen, setTextSheetOpen] = useState(false);
  const [confirmState, setConfirmState] = useState<
    | { type: 'delete-one'; noteId: string; title: string }
    | { type: 'empty-trash' }
    | null
  >(null);

  const searchInputRef = useRef<HTMLInputElement>(null);

  // Persist notes locally whenever they change
  useEffect(() => {
    saveNotes(notes);
  }, [notes]);

  // Persist settings locally & sync Tailwind v4 dark class
  useEffect(() => {
    saveSettings(settings);
    document.documentElement.classList.toggle('dark', settings.theme === 'dark');
  }, [settings]);

  // Derived note lists
  const activeNotes = useMemo(
    () => notes.filter((n) => n.deletedAt === null),
    [notes]
  );
  const pinnedNotes = useMemo(
    () => activeNotes.filter((n) => n.pinned),
    [activeNotes]
  );
  const trashedNotes = useMemo(
    () => notes.filter((n) => n.deletedAt !== null),
    [notes]
  );

  const visibleNotes = useMemo(() => {
    const base =
      filter === 'trash'
        ? trashedNotes
        : filter === 'pinned'
        ? pinnedNotes
        : activeNotes;

    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? base.filter(
          (n) =>
            n.title.toLowerCase().includes(q) ||
            n.content.toLowerCase().includes(q)
        )
      : base;

    return [...filtered].sort((a, b) => {
      if (filter === 'all' && a.pinned !== b.pinned) {
        return a.pinned ? -1 : 1;
      }
      if (filter === 'trash') {
        return (b.deletedAt ?? 0) - (a.deletedAt ?? 0);
      }
      return b.updatedAt - a.updatedAt;
    });
  }, [activeNotes, pinnedNotes, trashedNotes, filter, searchQuery]);

  const pinnedSection = useMemo(
    () => (filter === 'all' ? visibleNotes.filter((n) => n.pinned) : []),
    [visibleNotes, filter]
  );
  const otherSection = useMemo(
    () => (filter === 'all' ? visibleNotes.filter((n) => !n.pinned) : visibleNotes),
    [visibleNotes, filter]
  );

  const selectedNote = useMemo(
    () => notes.find((n) => n.id === selectedNoteId) ?? null,
    [notes, selectedNoteId]
  );

  const handleChangeFontSize = (nextSize: number) => {
    const clamped = Math.round(
      Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, nextSize))
    );
    setSettings((prev) => ({ ...prev, fontSize: clamped }));
  };

  const handleChangeLineSpacing = (lineSpacing: LineSpacing) => {
    setSettings((prev) => ({ ...prev, lineSpacing }));
  };

  const handleToggleTheme = () => {
    setSettings((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  };

  const handleCreateNote = () => {
    const now = Date.now();
    const id = createNoteId();
    const newNote: Note = {
      id,
      title: '',
      content: '',
      tint: 'default',
      pinned: filter === 'pinned',
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    setNotes((prev) => [newNote, ...prev]);
    if (filter === 'trash') setFilter('all');
    setSearchQuery('');
    setSelectedNoteId(id);
    setNewNoteCreatedId(id);
    setMobileEditorOpen(true);
  };

  const handleSelectNote = (noteId: string) => {
    setSelectedNoteId(noteId);
    setNewNoteCreatedId(null);
    setMobileEditorOpen(true);
  };

  const handleUpdateNote = (
    noteId: string,
    patch: Partial<Pick<Note, 'title' | 'content' | 'tint' | 'pinned'>>
  ) => {
    const shouldBumpTime = patch.title !== undefined || patch.content !== undefined;
    setNotes((prev) =>
      prev.map((n) =>
        n.id === noteId
          ? {
              ...n,
              ...patch,
              updatedAt: shouldBumpTime ? Date.now() : n.updatedAt,
            }
          : n
      )
    );
  };

  const handleMoveToTrash = (noteId: string) => {
    const now = Date.now();
    setNotes((prev) =>
      prev.map((n) =>
        n.id === noteId ? { ...n, deletedAt: now, pinned: false } : n
      )
    );
    setMobileEditorOpen(false);
    // Select next available note on desktop
    const next = activeNotes.find((n) => n.id !== noteId);
    setSelectedNoteId(next?.id ?? null);
  };

  const handleRestoreNote = (noteId: string) => {
    setNotes((prev) =>
      prev.map((n) =>
        n.id === noteId ? { ...n, deletedAt: null, updatedAt: Date.now() } : n
      )
    );
    setFilter('all');
    setSelectedNoteId(noteId);
  };

  const handleDeletePermanentlyConfirmed = (noteId: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== noteId));
    if (selectedNoteId === noteId) {
      const next = trashedNotes.find((n) => n.id !== noteId);
      setSelectedNoteId(next?.id ?? null);
    }
    setMobileEditorOpen(false);
    setConfirmState(null);
  };

  const handleEmptyTrashConfirmed = () => {
    setNotes((prev) => prev.filter((n) => n.deletedAt === null));
    if (selectedNote?.deletedAt !== null) {
      setSelectedNoteId(null);
    }
    setMobileEditorOpen(false);
    setConfirmState(null);
  };

  const handleExportAll = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      settings,
      notes: activeNotes,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `clearnote-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleSwitchFilter = (next: NoteFilter) => {
    setFilter(next);
    setSearchQuery('');
    const pool =
      next === 'trash'
        ? trashedNotes
        : next === 'pinned'
        ? pinnedNotes
        : activeNotes;
    if (!selectedNote || !pool.some((n) => n.id === selectedNote.id)) {
      setSelectedNoteId(pool[0]?.id ?? null);
    }
  };

  const canDecrease = settings.fontSize > MIN_FONT_SIZE;
  const canIncrease = settings.fontSize < MAX_FONT_SIZE;

  return (
    <div className="h-[100dvh] w-full flex overflow-hidden bg-[#F7F8FA] dark:bg-[#0F1419] text-slate-900 dark:text-slate-100">
      {/* Left Pane: Notes List (full screen on mobile when editor is closed, sidebar on desktop) */}
      <aside
        className={`${
          mobileEditorOpen ? 'hidden lg:flex' : 'flex'
        } flex-col w-full lg:w-[360px] xl:w-[400px] shrink-0 h-full border-r border-slate-200/80 dark:border-slate-800 bg-[#F7F8FA] dark:bg-[#0F1419]`}
      >
        {/* Top bar: Single-line brand + theme + quick text size */}
        <header className="shrink-0 h-[56px] lg:h-[60px] pt-safe px-4 flex items-center justify-between gap-3 border-b border-slate-200/70 dark:border-slate-800/80">
          <h1 className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
            ClearNote
          </h1>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setTextSheetOpen(true)}
              aria-label="Open text size controls"
              title="Text size"
              className="min-h-[40px] px-2.5 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            >
              <SlidersHorizontal className="w-4 h-4 text-teal-700 dark:text-teal-300" />
              <span>{settings.fontSize}px</span>
            </button>

            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={settings.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={settings.theme === 'dark' ? 'Light mode' : 'Dark mode'}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            >
              {settings.theme === 'dark' ? (
                <Sun className="w-4.5 h-4.5 text-amber-400" />
              ) : (
                <Moon className="w-4.5 h-4.5" />
              )}
            </button>
          </div>
        </header>

        {/* Search + Filter Tabs + Desktop New Note + Mobile Quick Font Slider */}
        <div className="shrink-0 px-4 pt-3 pb-2 space-y-2.5">
          {/* Search input */}
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notes..."
              aria-label="Search notes"
              className="w-full min-h-[44px] pl-10 pr-9 rounded-2xl bg-white dark:bg-[#181F26] border border-slate-200/80 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-600/40 dark:focus:ring-teal-400/40 focus:border-teal-600 dark:focus:border-teal-400 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  searchInputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="absolute right-1.5 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Mobile quick font size bar right on the list screen for instant readability */}
          <div className="lg:hidden flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-white dark:bg-[#181F26] border border-slate-200/80 dark:border-slate-800">
            <button
              type="button"
              onClick={() =>
                handleChangeFontSize(settings.fontSize - FONT_SIZE_STEP)
              }
              disabled={!canDecrease}
              aria-label="Decrease text size"
              className="min-h-[38px] min-w-[40px] flex items-center justify-center gap-0.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold disabled:opacity-35 shrink-0"
            >
              <span className="font-display">A</span>
              <Minus className="w-3 h-3" />
            </button>

            <input
              type="range"
              min={MIN_FONT_SIZE}
              max={MAX_FONT_SIZE}
              step={1}
              value={settings.fontSize}
              onChange={(e) => handleChangeFontSize(Number(e.target.value))}
              aria-label="Note text size"
              className="text-size-slider flex-1 min-w-0"
            />

            <button
              type="button"
              onClick={() =>
                handleChangeFontSize(settings.fontSize + FONT_SIZE_STEP)
              }
              disabled={!canIncrease}
              aria-label="Increase text size"
              className="min-h-[38px] min-w-[40px] flex items-center justify-center gap-0.5 rounded-xl bg-teal-700 dark:bg-teal-600 text-white text-xs font-semibold disabled:opacity-35 shrink-0"
            >
              <span className="font-display">A</span>
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Filter tabs + desktop New Note */}
          <div className="flex items-center justify-between gap-2">
            <div
              className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/60 dark:bg-slate-800/80"
              role="tablist"
              aria-label="Filter notes"
            >
              {(
                [
                  { id: 'all', label: 'All', count: activeNotes.length },
                  { id: 'pinned', label: 'Pinned', count: pinnedNotes.length },
                  { id: 'trash', label: 'Trash', count: trashedNotes.length },
                ] as const
              ).map((tab) => {
                const active = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleSwitchFilter(tab.id)}
                    className={`min-h-[34px] px-2.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                      active
                        ? 'bg-white dark:bg-[#181F26] text-slate-900 dark:text-slate-100 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className="tabular-nums opacity-65">{tab.count}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleCreateNote}
              className="hidden lg:inline-flex min-h-[38px] px-3.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0F1419]"
            >
              <Plus className="w-4 h-4" />
              New note
            </button>
          </div>

          {filter === 'trash' && trashedNotes.length > 0 && (
            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Tap a note to restore or delete
              </span>
              <button
                type="button"
                onClick={() => setConfirmState({ type: 'empty-trash' })}
                className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline whitespace-nowrap shrink-0"
              >
                Empty trash
              </button>
            </div>
          )}
        </div>

        {/* Scrollable Notes List */}
        <div className="flex-1 overflow-y-auto px-4 pb-24 lg:pb-6 pt-1 space-y-4">
          {visibleNotes.length === 0 ? (
            <div className="pt-14 pb-8 px-4 text-center">
              <p className="font-display text-base font-semibold text-slate-800 dark:text-slate-200">
                {searchQuery
                  ? 'No matching notes'
                  : filter === 'pinned'
                  ? 'No pinned notes'
                  : filter === 'trash'
                  ? 'Trash is empty'
                  : 'No notes yet'}
              </p>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                {searchQuery
                  ? 'Try a different word or clear your search.'
                  : filter === 'pinned'
                  ? 'Pin important notes to keep them at the top.'
                  : filter === 'trash'
                  ? 'Deleted notes will show up here.'
                  : 'Tap New note to start writing.'}
              </p>
              {!searchQuery && filter === 'all' && (
                <button
                  type="button"
                  onClick={handleCreateNote}
                  className="mt-5 min-h-[44px] px-5 rounded-2xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Create first note
                </button>
              )}
            </div>
          ) : filter === 'all' && pinnedSection.length > 0 ? (
            <>
              <div className="space-y-2.5">
                <h2 className="px-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Pinned
                </h2>
                {pinnedSection.map((note) => (
                  <NoteCard
                    key={note.id}
                    note={note}
                    selected={note.id === selectedNoteId}
                    readerFontSize={settings.fontSize}
                    onSelect={() => handleSelectNote(note.id)}
                    onTogglePin={(e) => {
                      e.stopPropagation();
                      handleUpdateNote(note.id, { pinned: !note.pinned });
                    }}
                  />
                ))}
              </div>

              {otherSection.length > 0 && (
                <div className="space-y-2.5">
                  <h2 className="px-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Others
                  </h2>
                  {otherSection.map((note) => (
                    <NoteCard
                      key={note.id}
                      note={note}
                      selected={note.id === selectedNoteId}
                      readerFontSize={settings.fontSize}
                      onSelect={() => handleSelectNote(note.id)}
                      onTogglePin={(e) => {
                        e.stopPropagation();
                        handleUpdateNote(note.id, { pinned: !note.pinned });
                      }}
                    />
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="space-y-2.5">
              {visibleNotes.map((note) => (
                <NoteCard
                  key={note.id}
                  note={note}
                  selected={note.id === selectedNoteId}
                  readerFontSize={settings.fontSize}
                  isTrash={filter === 'trash'}
                  onSelect={() => handleSelectNote(note.id)}
                  onTogglePin={(e) => {
                    e.stopPropagation();
                    handleUpdateNote(note.id, { pinned: !note.pinned });
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Quiet local backup footer on desktop */}
        <footer className="hidden lg:flex shrink-0 h-11 px-4 items-center justify-between border-t border-slate-200/70 dark:border-slate-800/80 text-xs text-slate-500 dark:text-slate-400">
          <span>Saved locally · {activeNotes.length} {activeNotes.length === 1 ? 'note' : 'notes'}</span>
          {activeNotes.length > 0 && (
            <button
              type="button"
              onClick={handleExportAll}
              className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Backup
            </button>
          )}
        </footer>

        {/* Mobile Android-style Floating Action Button (FAB) */}
        <button
          type="button"
          onClick={handleCreateNote}
          aria-label="New note"
          className="lg:hidden fixed right-5 bottom-[calc(1.25rem+env(safe-area-inset-bottom,0px))] z-30 h-14 px-5 rounded-2xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-[#0B1F1C] shadow-lg shadow-teal-900/25 inline-flex items-center gap-2 font-display font-semibold text-sm active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-teal-600"
        >
          <Plus className="w-5 h-5" />
          <span>New note</span>
        </button>
      </aside>

      {/* Right Pane: Note Editor (full screen on mobile when a note is open) */}
      <main
        className={`${
          mobileEditorOpen ? 'flex' : 'hidden lg:flex'
        } flex-1 min-w-0 h-full`}
      >
        {selectedNote ? (
          <NoteEditor
            note={selectedNote}
            settings={settings}
            isTrash={selectedNote.deletedAt !== null}
            autoFocusTitle={newNoteCreatedId === selectedNote.id}
            onBack={() => setMobileEditorOpen(false)}
            onUpdate={(patch) => handleUpdateNote(selectedNote.id, patch)}
            onChangeFontSize={handleChangeFontSize}
            onOpenTextSheet={() => setTextSheetOpen(true)}
            onMoveToTrash={() => handleMoveToTrash(selectedNote.id)}
            onRestore={() => handleRestoreNote(selectedNote.id)}
            onDeletePermanently={() =>
              setConfirmState({
                type: 'delete-one',
                noteId: selectedNote.id,
                title: selectedNote.title.trim() || 'Untitled note',
              })
            }
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-white dark:bg-[#141B22]">
            <p className="font-display text-xl font-semibold text-slate-800 dark:text-slate-100">
              {filter === 'trash' ? 'Select a deleted note' : 'Select or create a note'}
            </p>
            <p className="mt-2 max-w-sm text-sm text-slate-500 dark:text-slate-400">
              Your notes stay saved locally on this device. Adjust text size anytime from 16px up to 96px.
            </p>
            {filter !== 'trash' && (
              <button
                type="button"
                onClick={handleCreateNote}
                className="mt-6 min-h-[44px] px-5 rounded-2xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <Plus className="w-4 h-4" />
                New note
              </button>
            )}
          </div>
        )}
      </main>

      {/* Text Size Slider & Presets Sheet / Dialog */}
      <TextSizeSheet
        open={textSheetOpen}
        settings={settings}
        onChangeFontSize={handleChangeFontSize}
        onChangeLineSpacing={handleChangeLineSpacing}
        onToggleTheme={handleToggleTheme}
        onClose={() => setTextSheetOpen(false)}
      />

      {/* Permanent Delete / Empty Trash Confirmation Dialog */}
      <ConfirmDialog
        open={confirmState !== null}
        title={
          confirmState?.type === 'empty-trash'
            ? 'Empty trash?'
            : 'Delete note forever?'
        }
        description={
          confirmState?.type === 'empty-trash'
            ? `This will permanently remove ${trashedNotes.length} ${trashedNotes.length === 1 ? 'note' : 'notes'} from this device.`
            : `"${confirmState?.title ?? ''}" will be permanently removed from this device and cannot be recovered.`
        }
        confirmLabel={confirmState?.type === 'empty-trash' ? 'Empty trash' : 'Delete'}
        destructive
        onCancel={() => setConfirmState(null)}
        onConfirm={() => {
          if (!confirmState) return;
          if (confirmState.type === 'empty-trash') {
            handleEmptyTrashConfirmed();
          } else {
            handleDeletePermanentlyConfirmed(confirmState.noteId);
          }
        }}
      />
    </div>
  );
}
