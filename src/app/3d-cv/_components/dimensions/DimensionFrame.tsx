'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, CheckCircle2, CircleDashed, Info, ListChecks, Plus, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import AppShell from '../AppShell';
import { StatusBadge } from '../ui';
import { DIMENSIONS, STAGE_ORDER, statusFromScore, type DimensionId } from '../../_lib/dimensions';
import { missingFields, type Entry, type ListDimensionId } from '../../_lib/entries';
import { useCv3d } from '../../_lib/store';

/**
 * Chrome shared by the nine dimension screens, laid out for a laptop:
 *   - a header card: the dimension's icon in its axis colour, title, subtitle,
 *     step and status, and the page's main action as a small rounded button
 *   - three small widgets: progress, items found, and what is left to do
 *   - the page's own content, which uses the width as it needs
 *   - "Save and Continue" to the next dimension in this candidate's career-stage
 *     order (the last returns to the dashboard)
 * Entries save as they are added, so the button only moves on.
 */

import { DIMENSION_LOOK } from './look';
export { DIMENSION_LOOK };

/** A small rounded button. `solid` for the main action, outline otherwise. */
export function PillButton({
  onClick,
  href,
  children,
  solid = false,
  icon: Icon = Plus,
  className,
}: {
  onClick?: () => void;
  href?: string;
  children: React.ReactNode;
  solid?: boolean;
  icon?: LucideIcon | null;
  className?: string;
}) {
  const cls = cn(
    'inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--cv-primary))]',
    solid
      ? 'bg-[hsl(var(--cv-primary))] text-white shadow-sm hover:brightness-110'
      : 'border border-[hsl(var(--cv-primary)/0.5)] bg-card text-[hsl(var(--cv-primary-ink))] hover:bg-[hsl(var(--cv-primary-soft))]',
    className,
  );
  const body = (
    <>
      {Icon && <Icon className="h-3.5 w-3.5" aria-hidden />}
      {children}
    </>
  );
  return href ? (
    <Link href={href} className={cls}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {body}
    </button>
  );
}

/** Kept for the pages that already use it: the dimension's add button. */
export function AddButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <PillButton onClick={onClick} solid>
      {children}
    </PillButton>
  );
}

/** A titled white card, the building block of each page. */
export function Widget({
  title,
  action,
  children,
  className,
}: {
  title?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn('rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4', className)}>
      {(title || action) && (
        <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
          {title && <h2 className="text-sm font-bold">{title}</h2>}
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

/** One small figure in the header bar: a coloured icon, the number, and a one-word label. */
function Stat({
  icon: Icon,
  label,
  title,
  value,
  tone,
}: {
  icon: LucideIcon;
  label: string;
  title: string;
  value: React.ReactNode;
  tone: string;
}) {
  return (
    <span title={title} className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
      <span className={cn('flex h-6 w-6 items-center justify-center rounded-md', tone)}>
        <Icon className="h-3.5 w-3.5" aria-hidden />
      </span>
      <span className="font-bold text-foreground">{value}</span>
      {label}
    </span>
  );
}

export default function DimensionFrame({
  dimension,
  heading,
  subtitle,
  action,
  hideFooter,
  children,
}: {
  dimension: DimensionId;
  heading: string;
  subtitle: string;
  action?: React.ReactNode;
  /** Hidden while an add/edit form is open, so there is one clear next step. */
  hideFooter?: boolean;
  children: React.ReactNode;
}) {
  const { state, scores } = useCv3d();
  const stage = state.basic.careerStage || state.account?.careerStage || 'junior';
  const order = STAGE_ORDER[stage];
  const index = order.indexOf(dimension);
  const next = order[index + 1];

  // What the three widgets count. Attribute Fitness counts ratings instead of entries.
  const isList = dimension !== 'attributes';
  const entries: Entry[] = isList ? state.entries[dimension as ListDimensionId] : [];
  const rated = Object.values(state.attributes).filter((a) => a.rating).length;
  const toDo = isList
    ? entries.filter((e) => missingFields(dimension as ListDimensionId, e).length > 0 || (e.origin && !e.origin.confirmed)).length
    : 0;

  return (
    <AppShell page tabs>
      <div className="flex flex-col">
        {/* One slim bar: icon and title with its step and status, the three figures, and the main action. */}
        <section className="flex flex-wrap items-center gap-x-4 gap-y-2 px-1 py-1">
          <div className="flex min-w-0 items-center gap-2">
            <h1 className="text-base font-bold leading-tight tracking-tight">{heading}</h1>
            <span title={subtitle} className="text-muted-foreground" aria-label={subtitle}>
              <Info className="h-3.5 w-3.5" aria-hidden />
            </span>
            <span className="text-xs text-muted-foreground">
              {index + 1}/{order.length}
            </span>
            <StatusBadge status={statusFromScore(scores[dimension])} />
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-x-4 gap-y-1">
            <Stat
              icon={ListChecks}
              label="done"
              title="Profile progress"
              value={`${scores[dimension]}%`}
              tone="bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"
            />
            {isList ? (
              <>
                <Stat
                  icon={CheckCircle2}
                  label="added"
                  title="Items added"
                  value={entries.length}
                  tone="bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                />
                <Stat
                  icon={CircleDashed}
                  label="to check"
                  title="Need details or confirming"
                  value={toDo}
                  tone="bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                />
              </>
            ) : (
              <>
                <Stat
                  icon={CheckCircle2}
                  label="rated"
                  title="Rated"
                  value={rated}
                  tone="bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                />
                <Stat
                  icon={CircleDashed}
                  label="to rate"
                  title="Still to rate"
                  value={Math.max(0, Object.keys(state.attributes).length - rated)}
                  tone="bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                />
              </>
            )}
            {action}
          </div>
        </section>

        <div className="mt-3 flex-1">{children}</div>

        {!hideFooter && (
          <div className="mt-4 flex flex-wrap items-center justify-end gap-3 pt-2">
            {next && <span className="text-xs text-muted-foreground">Next: {DIMENSIONS[next].label}</span>}
            <Link
              href={next ? `/3d-cv/profile/${next}` : '/3d-cv/home'}
              className="inline-flex items-center gap-1.5 rounded-full bg-[hsl(var(--cv-cta))] px-4 py-1.5 text-xs font-semibold text-white shadow-sm hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--cv-cta))] focus-visible:ring-offset-2"
            >
              {next ? 'Save and Continue' : 'Save and Finish'}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>
        )}
      </div>
    </AppShell>
  );
}

/** Which entry the inline editor is showing: none, a new one, or an existing one. */
export type EditorState = { open: false } | { open: true; entry: Entry | null; presets?: Record<string, string> };

export function useEditor() {
  const [editor, setEditor] = useState<EditorState>({ open: false });
  const open = (entry: Entry | null, presets?: Record<string, string>) => {
    // The form opens where it was clicked and scrolls itself into view (see EntryForm).
    setEditor({ open: true, entry, presets });
  };
  const close = () => setEditor({ open: false });
  return { editor, open, close };
}
