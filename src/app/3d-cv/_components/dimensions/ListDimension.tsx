'use client';

import { Info, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import ColumnToggle, { useColumns } from './ColumnToggle';
import { DIMENSION_LOOK } from './look';
import ExposureSuggestions from './ExposureSuggestions';
import DimensionFrame, { PillButton, useEditor, Widget } from './DimensionFrame';
import InlineEntryList from './InlineEntryList';
import type { DimensionId } from '../../_lib/dimensions';
import { SPECS, type ListDimensionId } from '../../_lib/entries';
import { useCv3d } from '../../_lib/store';

/**
 * Projects, Education, Certifications, Trainings, Experience and Exposure: the
 * entries as cards in a grid (2 or 3 columns, picked with the icons in the card
 * header), a small rounded "Add" button in the header, and an
 * inline editor (mockups 10–13, 15; Exposure has no mockup and follows the same pattern,
 * plus suggestions worked out from the rest of the profile).
 */
export default function ListDimension({ dimension }: { dimension: ListDimensionId }) {
  const spec = SPECS[dimension];
  const { state, addSampleEntries } = useCv3d();
  const { editor, open, close } = useEditor();
  const { cols, setCols, gridClass } = useColumns();
  const entries = state.entries[dimension];
  const stage = state.basic.careerStage || state.account?.careerStage;
  const hasExperience = state.entries.experience.length > 0;

  return (
    <DimensionFrame
      dimension={dimension}
      heading={spec.heading}
      subtitle={spec.subtitle}
      action={
        !editor.open && (
          <PillButton solid onClick={() => open(null)}>
            Add {spec.noun.toLowerCase()}
          </PillButton>
        )
      }
    >
      <>
        {dimension === 'projects' && stage === 'junior' && entries.length === 0 && (
          <div className="mb-4 flex gap-3 rounded-2xl bg-[hsl(var(--cv-primary-soft))] p-3 text-sm text-[hsl(var(--cv-primary-ink))]">
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <p className="text-sm">
              {hasExperience
                ? 'Projects are strongly recommended for junior candidates, even with internship experience.'
                : 'Junior candidates need at least one project. Academic, self-initiated and training projects all count.'}
            </p>
          </div>
        )}

        {/* Most CVs have no Exposure heading, so suggest it from the jobs, projects and tools. */}
        {dimension === 'exposure' && !editor.open && <ExposureSuggestions onPick={(values) => open(null, values)} />}

        {entries.length > 0 || editor.open ? (
          <Widget
            title={`${spec.noun === 'Education' ? 'Education' : `${spec.noun}s`} (${entries.length})`}
            action={entries.length > 0 && <ColumnToggle cols={cols} onChange={setCols} />}
          >
            <InlineEntryList
              dimension={dimension}
              entries={entries}
              editor={editor}
              onEdit={(entry) => open(entry)}
              onClose={close}
              gridClass={gridClass}
              empty={null}
            />
          </Widget>
        ) : (
          <EmptyState noun={spec.noun} dimension={dimension} onSample={() => addSampleEntries(dimension)} />
        )}
      </>
    </DimensionFrame>
  );
}

/** The empty state: a big centred box with the dimension's icon and one light line. The add button is in the header bar, so it is not repeated. */
export function EmptyState({ noun, dimension, onSample }: { noun: string; dimension: DimensionId; onSample?: () => void }) {
  const { icon: Icon, tile } = DIMENSION_LOOK[dimension];
  return (
    <div className="flex min-h-[16rem] flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-border bg-card/80 px-5 py-10 text-center">
      <span className={cn('flex h-14 w-14 items-center justify-center rounded-2xl text-white opacity-90 shadow-sm', tile)}>
        <Icon className="h-7 w-7" aria-hidden />
      </span>
      <p className="text-base text-muted-foreground/80">No {noun.toLowerCase()} entries yet</p>
      {onSample && (
        <PillButton icon={Sparkles} onClick={onSample}>
          Use sample entries
        </PillButton>
      )}
    </div>
  );
}
