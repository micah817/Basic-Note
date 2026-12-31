import { Pin } from 'lucide-react';
import { formatRelativeTime } from '../storage';
import { getTintMeta, Note } from '../types';

interface NoteCardProps {
  note: Note;
  selected: boolean;
  readerFontSize: number;
  isTrash?: boolean;
  onSelect: () => void;
  onTogglePin: (e: React.MouseEvent) => void;
}

export function NoteCard({
  note,
  selected,
  readerFontSize,
  isTrash = false,
  onSelect,
  onTogglePin,
}: NoteCardProps) {
  const tintMeta = getTintMeta(note.tint);
  const titleText = note.title.trim() || 'Untitled note';
  const snippet = note.content.replace(/\s+/g, ' ').trim();

  // Scale list preview proportionally while staying clean inside the card
  const titleSize = Math.round(Math.min(34, Math.max(18, 14 + readerFontSize * 0.25)));
  const snippetSize = Math.round(Math.min(28, Math.max(15, 11 + readerFontSize * 0.22)));

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
      className={`group w-full text-left rounded-2xl px-4 py-3.5 transition-all duration-150 cursor-pointer border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:focus-visible:ring-teal-400 ${
        tintMeta.cardClass
      } ${
        selected
          ? 'border-teal-600 dark:border-teal-400 ring-1 ring-teal-600/20 dark:ring-teal-400/20'
          : 'border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <h3
          className="font-display font-semibold text-slate-900 dark:text-slate-100 leading-snug line-clamp-1"
          style={{ fontSize: `${titleSize}px` }}
        >
          {titleText}
        </h3>
        {!isTrash && (
          <button
            type="button"
            onClick={onTogglePin}
            aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
            className={`-mr-2 -mt-1.5 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
              note.pinned
                ? 'text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-900/40'
                : 'text-slate-400 dark:text-slate-500 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-black/5 dark:hover:bg-white/10'
            }`}
          >
            <Pin className={`w-4 h-4 ${note.pinned ? 'fill-current' : ''}`} />
          </button>
        )}
      </div>

      {snippet ? (
        <p
          className="mt-1 text-slate-600 dark:text-slate-300 line-clamp-2 leading-snug break-words"
          style={{ fontSize: `${snippetSize}px` }}
        >
          {snippet}
        </p>
      ) : (
        <p className="mt-1 text-sm italic text-slate-400 dark:text-slate-500">
          Empty note
        </p>
      )}

      <div className="mt-2.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
        <span>{isTrash && note.deletedAt ? `Deleted ${formatRelativeTime(note.deletedAt)}` : formatRelativeTime(note.updatedAt)}</span>
        {note.pinned && !isTrash && (
          <>
            <span aria-hidden="true">·</span>
            <span className="text-teal-700 dark:text-teal-300 font-medium">Pinned</span>
          </>
        )}
      </div>
    </div>
  );
}
