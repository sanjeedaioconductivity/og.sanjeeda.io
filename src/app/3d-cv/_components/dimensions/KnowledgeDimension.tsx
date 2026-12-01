'use client';

import { Check, Plus } from 'lucide-react';
import ColumnToggle, { useColumns } from './ColumnToggle';
import DimensionFrame, { PillButton, useEditor, Widget } from './DimensionFrame';
import InlineEntryList from './InlineEntryList';
import { SPECS, suggestedKnowledge } from '../../_lib/entries';
import { useCv3d } from '../../_lib/store';
import { useAddFromUrl } from './useAddFromUrl';

/**
 * Screen 8 — Knowledge Status. On a laptop: suggested areas for the candidate's
 * target job family on the left as small rounded buttons (click one to add it with
 * a level), and what they have added on the right, in 2 or 3 columns.
 */
export default function KnowledgeDimension() {
  const spec = SPECS.knowledge;
  const { state } = useCv3d();
  const { editor, open, close } = useEditor();
  useAddFromUrl('area', open);
  const { cols, setCols, gridClass } = useColumns();
  const entries = state.entries.knowledge;
  const suggested = suggestedKnowledge(state.basic.jobFamilies);
  const added = new Set(entries.map((e) => e.values.area?.toLowerCase()));

  return (
    <DimensionFrame
      dimension="knowledge"
      heading={spec.heading}
      subtitle={spec.subtitle}
      action={
        !editor.open && (
          <PillButton solid onClick={() => open(null)}>
            Add your own
          </PillButton>
        )
      }
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:items-start">
        <Widget title={suggested.label}>
          <p className="mb-3 text-xs text-muted-foreground">Click an area to add it with your level.</p>
          <ul className="flex flex-wrap gap-2">
            {suggested.areas.map((area) => {
              const isAdded = added.has(area.toLowerCase());
              return (
                <li key={area}>
                  <button
                    type="button"
                    disabled={isAdded}
                    onClick={() => open(null, { area })}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium transition hover:border-[hsl(var(--cv-primary))] hover:bg-[hsl(var(--cv-primary-soft))] disabled:cursor-default disabled:border-emerald-300 disabled:bg-emerald-50 disabled:text-emerald-800 dark:disabled:bg-emerald-500/10 dark:disabled:text-emerald-200"
                  >
                    {isAdded ? (
                      <Check className="h-3.5 w-3.5" aria-label="Added" />
                    ) : (
                      <Plus className="h-3.5 w-3.5 text-[hsl(var(--cv-primary-ink))]" aria-hidden />
                    )}
                    {area}
                  </button>
                </li>
              );
            })}
          </ul>
        </Widget>

        <Widget
          title={`Added knowledge (${entries.length})`}
          action={entries.length > 0 && <ColumnToggle cols={cols} onChange={setCols} />}
        >
          <InlineEntryList
            dimension="knowledge"
            entries={entries}
            editor={editor}
            onEdit={(entry) => open(entry)}
            onClose={close}
            gridClass={gridClass}
            empty={
              <p className="rounded-2xl bg-muted p-4 text-center text-sm text-muted-foreground">
                Nothing added yet. Pick a suggestion, or add your own.
              </p>
            }
          />
        </Widget>
      </div>
    </DimensionFrame>
  );
}
