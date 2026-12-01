'use client';

import Link from 'next/link';
import { ChevronRight, FileText, ScrollText, Sparkles, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * The three steps of CV Strategy, shown at the top of each of its pages:
 *   1. Job description: the job the candidate wants
 *   2. Readiness: how ready they are and what to improve
 *   3. 3D CV for this job: the readiness turned into a tailored CV
 * Steps already reachable are links; the current one is highlighted.
 */

type Step = { n: 1 | 2 | 3; label: string; icon: LucideIcon };

const STEPS: Step[] = [
  { n: 1, label: 'Job description', icon: ScrollText },
  { n: 2, label: 'Readiness & suggestions', icon: Sparkles },
  { n: 3, label: '3D CV for this job', icon: FileText },
];

export default function StrategySteps({
  current,
  hrefs = {},
  compact = false,
}: {
  current: 1 | 2 | 3;
  hrefs?: Partial<Record<1 | 2 | 3, string>>;
  /** No "CV Strategy" caption and no space below, for a slim header row. */
  compact?: boolean;
}) {
  return (
    <nav aria-label="CV Strategy steps" className={compact ? undefined : 'mb-5'}>
      {!compact && (
        <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[hsl(var(--cv-primary-ink))]">CV Strategy</p>
      )}
      <ol className="flex flex-wrap items-center gap-1.5">
        {STEPS.map(({ n, label, icon: Icon }, i) => {
          const on = n === current;
          const done = n < current;
          const href = hrefs[n];
          const body = (
            <>
              <span
                className={cn(
                  'flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold',
                  on
                    ? 'bg-white/25 text-white'
                    : done
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                      : 'bg-muted text-muted-foreground',
                )}
              >
                {n}
              </span>
              <Icon className="h-3.5 w-3.5" aria-hidden />
              {label}
            </>
          );
          const cls = cn(
            'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold',
            on ? 'bg-[hsl(var(--cv-primary))] text-white shadow-sm' : 'border border-border bg-card text-muted-foreground',
            href && !on && 'hover:text-foreground',
          );
          return (
            <li key={n} className="flex items-center gap-1.5">
              {href && !on ? (
                <Link href={href} className={cls}>
                  {body}
                </Link>
              ) : (
                <span className={cls} aria-current={on ? 'step' : undefined}>
                  {body}
                </span>
              )}
              {i < STEPS.length - 1 && <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
