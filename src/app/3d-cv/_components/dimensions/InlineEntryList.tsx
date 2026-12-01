'use client';

import toast from 'react-hot-toast';
import { cn } from '@/lib/utils';
import EntryForm from '../EntryForm';
import EntryCard from './EntryCard';
import type { EditorState } from './DimensionFrame';
import { SPECS, type Entry, type ListDimensionId } from '../../_lib/entries';
import { useCv3d } from '../../_lib/store';

/**
 * A dimension's entries as cards in a grid, with the add/edit form opening inside
 * the same card, not as a separate screen:
 *   - adding: the form appears at the top of the list
 *   - editing: the form takes the place of the card that was clicked
 * Everything else on the page (suggestions, filters, stats) stays where it was.
 */
export default function InlineEntryList({
  dimension,
  entries,
  editor,
  onEdit,
  onClose,
  gridClass = 'md:grid-cols-2 xl:grid-cols-3',
  empty,
}: {
  dimension: ListDimensionId;
  /** The entries to show (may be filtered, e.g. by skill category). */
  entries: Entry[];
  editor: EditorState;
  onEdit: (entry: Entry) => void;
  onClose: () => void;
  /** Column classes for the card grid. */
  gridClass?: string;
  /** Shown when there are no entries and no form is open. */
  empty: React.ReactNode;
}) {
  const spec = SPECS[dimension];
  const { saveEntry, removeEntry } = useCv3d();
  const adding = editor.open && !editor.entry;
  const editingId = editor.open ? editor.entry?.id : undefined;

  const form = (initial: Entry | null) => (
    <EntryForm
      key={initial?.id ?? `new-${JSON.stringify(editor.open ? (editor.presets ?? {}) : {})}`}
      spec={spec}
      initial={initial}
      presets={editor.open ? editor.presets : undefined}
      onCancel={onClose}
      onSave={(entry) => {
        saveEntry(dimension, entry);
        toast.success(initial ? `${spec.noun} updated.` : `${spec.noun} added.`);
        onClose();
      }}
      onDelete={
        initial
          ? () => {
              removeEntry(dimension, initial.id);
              toast.success(`${spec.noun} deleted.`);
              onClose();
            }
          : undefined
      }
    />
  );

  return (
    <>
      {adding && <div className={cn('max-w-lg', entries.length > 0 && 'mb-3')}>{form(null)}</div>}

      {entries.length > 0 ? (
        <ul className={cn('grid gap-2', gridClass)}>
          {entries.map((entry) =>
            entry.id === editingId ? (
              <li key={entry.id} className="col-span-full">
                <div className="max-w-lg">{form(entry)}</div>
              </li>
            ) : (
              <li key={entry.id}>
                <EntryCard dimension={dimension} entry={entry} onEdit={() => onEdit(entry)} />
              </li>
            ),
          )}
        </ul>
      ) : (
        !adding && empty
      )}
    </>
  );
}
