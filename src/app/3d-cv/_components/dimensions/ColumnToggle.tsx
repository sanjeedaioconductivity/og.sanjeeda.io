'use client';

import { useState } from 'react';
import { Columns2, Columns3, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Small icons that switch a card grid between 2 and 3 columns. Narrow screens
 * still fall back to fewer columns, so cards never get squeezed on a phone.
 */

export type Cols = 2 | 3;

/** Whole class strings so Tailwind sees them. */
export const GRID_COLS: Record<Cols, string> = {
  2: 'md:grid-cols-2',
  3: 'md:grid-cols-2 lg:grid-cols-3',
};

const ICONS: [Cols, LucideIcon][] = [
  [2, Columns2],
  [3, Columns3],
];

/** The chosen column count and its grid classes. Starts at 2. */
export function useColumns(initial: Cols = 2) {
  const [cols, setCols] = useState<Cols>(initial);
  return { cols, setCols, gridClass: GRID_COLS[cols] };
}

export default function ColumnToggle({ cols, onChange }: { cols: Cols; onChange: (cols: Cols) => void }) {
  return (
    <div role="group" aria-label="Columns" className="flex items-center gap-0.5 rounded-full bg-muted p-0.5">
      {ICONS.map(([n, Icon]) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          aria-pressed={cols === n}
          aria-label={`Show ${n} columns`}
          title={`${n} columns`}
          className={cn(
            'flex h-7 w-7 items-center justify-center rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--cv-primary))]',
            cols === n ? 'bg-card text-[hsl(var(--cv-primary-ink))] shadow-sm' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          <Icon className="h-4 w-4" aria-hidden />
        </button>
      ))}
    </div>
  );
}
