'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import ColumnToggle, { useColumns } from './ColumnToggle';
import DimensionFrame, { PillButton, useEditor, Widget } from './DimensionFrame';
import InlineEntryList from './InlineEntryList';
import { useAddFromUrl } from './useAddFromUrl';
import { EmptyState } from './ListDimension';
import { SKILL_CATEGORIES, SPECS } from '../../_lib/entries';
import { useCv3d } from '../../_lib/store';

/**
 * Screen 9 — Skill Status. Small rounded filters by the four skill categories, then the
 * skills as cards in a grid. Icons on the right switch the grid between 2 and 3 columns.
 */

const TAB_LABEL: Record<(typeof SKILL_CATEGORIES)[number], string> = {
  Technical: 'Technical',
  Functional: 'Functional',
  'Soft / Behavioral': 'Soft Skills',
  'Tools / Software': 'Tools',
};

export default function SkillsDimension() {
  const spec = SPECS.skills;
  const { state } = useCv3d();
  const { editor, open, close } = useEditor();
  useAddFromUrl('name', open);
  const [tab, setTab] = useState<(typeof SKILL_CATEGORIES)[number] | 'all'>('all');
  const { cols, setCols, gridClass } = useColumns();
  const entries = state.entries.skills;
  const shown = tab === 'all' ? entries : entries.filter((e) => e.values.category === tab);

  return (
    <DimensionFrame
      dimension="skills"
      heading={spec.heading}
      subtitle={spec.subtitle}
      action={
        !editor.open && (
          <PillButton solid onClick={() => open(null, tab === 'all' ? undefined : { category: tab })}>
            Add skill
          </PillButton>
        )
      }
    >
      <Widget>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          {/* A small red bar, only as wide as its tabs: the selected one is white. */}
          <div
            role="tablist"
            aria-label="Skill category"
            className="inline-flex w-fit max-w-full flex-wrap items-center gap-0.5 rounded-full bg-brand-accent p-1 shadow-sm"
          >
            {(['all', ...SKILL_CATEGORIES] as const).map((c) => (
              <button
                key={c}
                role="tab"
                type="button"
                aria-selected={tab === c}
                onClick={() => setTab(c)}
                className={cn(
                  'rounded-full px-2.5 py-1 text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white',
                  tab === c ? 'bg-white text-brand-accent shadow-sm' : 'text-white/90 hover:bg-white/15 hover:text-white',
                )}
              >
                {c === 'all' ? `All (${entries.length})` : TAB_LABEL[c]}
              </button>
            ))}
          </div>

          {/* Grid view: 2 or 3 columns. */}
          <ColumnToggle cols={cols} onChange={setCols} />
        </div>

        <InlineEntryList
          dimension="skills"
          entries={shown}
          editor={editor}
          onEdit={(entry) => open(entry)}
          onClose={close}
          gridClass={gridClass}
          empty={
            // Built on every render (InlineEntryList decides when to show it), so it must
            // also work on the "All" tab, which has no category label.
            entries.length === 0 || tab === 'all' ? (
              <EmptyState noun="Skill" dimension="skills" />
            ) : (
              <p className="rounded-xl bg-muted p-3 text-sm text-muted-foreground">No skills under {TAB_LABEL[tab]} yet.</p>
            )
          }
        />

        {tab !== 'all' && entries.length > 0 && (
          <div className="mt-4 flex justify-center">
            <PillButton icon={null} onClick={() => setTab('all')}>
              View all skills ({entries.length})
            </PillButton>
          </div>
        )}
      </Widget>
    </DimensionFrame>
  );
}
