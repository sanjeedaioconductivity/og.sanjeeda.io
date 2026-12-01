'use client';

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { DIMENSIONS, STAGE_ORDER, statusFromScore, type CareerStage, type DimensionId } from '../_lib/dimensions';
import { StatusBadge } from './ui';

/**
 * Number-tile colours cycle through the mockups' five accents. Whole literal
 * strings so Tailwind generates them.
 */
export const TILE_COLORS = [
  'bg-blue-600 text-white',
  'bg-emerald-600 text-white',
  'bg-orange-500 text-white',
  'bg-red-600 text-white',
  'bg-violet-600 text-white',
];

/**
 * The nine dimension rows of screens 5 and 7, in the order this career stage's
 * CV will print them (junior by default, like the mockups).
 */
export default function DimensionList({
  scores,
  stage,
  grid = false,
  notes,
}: {
  scores: Record<DimensionId, number>;
  stage: CareerStage | '';
  /** Two columns from the sm breakpoint up, for wide layouts. */
  grid?: boolean;
  /** A short "why" under each name, on the single-column list. */
  notes?: Partial<Record<DimensionId, string>>;
}) {
  const order = STAGE_ORDER[stage || 'junior'];
  // The first dimension that is not done yet: its button pulses (grid layout only).
  const next = order.find((id) => statusFromScore(scores[id]) !== 'good');
  return (
    <ol className={grid ? 'cv3d-dim-grid grid gap-2.5 sm:grid-cols-2' : 'space-y-2'}>
      {order.map((id, i) => (
        <li key={id} className={grid ? 'cv3d-dim-pop' : undefined} style={grid ? ({ '--i': i } as React.CSSProperties) : undefined}>
          <Link
            href={`/3d-cv/profile/${id}`}
            className={`${grid && id === next ? 'cv3d-dim-next ' : ''}flex border border-border bg-card transition hover:border-[hsl(var(--cv-primary))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--cv-primary))] ${
              grid
                ? 'h-full min-h-[2.5rem] items-center gap-2 rounded-3xl py-1.5 pl-2 pr-1.5 shadow-sm hover:-translate-y-0.5 hover:shadow-md'
                : 'items-center gap-3 rounded-xl px-3 py-3'
            }`}
          >
            {/* Grid cards are one line: index, name and status side by side. */}
            <span className={grid ? 'flex min-w-0 flex-1 items-center gap-2' : 'contents'}>
              <span
                className={`${grid ? 'cv3d-dim-num ' : ''}flex shrink-0 items-center justify-center font-bold ${grid ? 'h-5 w-5 rounded-full text-[11px]' : 'h-6 w-6 rounded-md text-xs'} ${TILE_COLORS[i % TILE_COLORS.length]}`}
              >
                {i + 1}
              </span>
              <span className={grid ? 'min-w-0 flex-1 text-xs font-semibold leading-tight' : 'min-w-0 flex-1 truncate text-sm font-medium'}>
                {DIMENSIONS[id].label}
                {notes?.[id] && <span className="block truncate text-xs font-normal text-muted-foreground">{notes[id]}</span>}
              </span>
            </span>
            {grid ? (
              <span className="-mr-1 shrink-0 origin-right scale-[0.8]">
                <StatusBadge status={statusFromScore(scores[id])} />
              </span>
            ) : (
              <StatusBadge status={statusFromScore(scores[id])} />
            )}
            {!grid && <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />}
          </Link>
        </li>
      ))}
    </ol>
  );
}
