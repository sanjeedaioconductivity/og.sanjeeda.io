'use client';

import Link from 'next/link';
import { cn } from '@/lib/utils';
import AppShell from '../_components/AppShell';
import { CountUp, useCountUp } from '../_components/CountUp';
import DimensionList from '../_components/DimensionList';
import ProgressRing from '../_components/ProgressRing';
import ScoreRadar from '../_components/ScoreRadar';
import { DIMENSION_LOOK } from '../_components/dimensions/look';
import { DIMENSION_ORDER, DIMENSIONS, type DimensionId } from '../_lib/dimensions';
import { useCv3d } from '../_lib/store';

/** The three axes of the 3D chart and the dimensions on each. */
const AXES: { label: string; ids: DimensionId[] }[] = [
  { label: 'Capability', ids: ['skills', 'knowledge', 'attributes'] },
  { label: 'Real-world', ids: ['exposure', 'experience', 'projects'] },
  { label: 'Credentials', ids: ['education', 'certifications', 'trainings'] },
];

/**
 * Home (it was the dashboard, and the analytics page is part of it now): the nine dimension
 * buttons in this career stage's order, a quotation heading, and one row of three panels split
 * by light lines: the completion graph (the three axis scores in red, counting up when the page
 * opens, with the ring below them), the 3D profile radar, and a bar per dimension. The places
 * to go next (upload, review, open the 3D CV) are in the ribbon above. Every candidate can view
 * and download their 3D CV at any time: there is no completion lock and no job description needed.
 */
export default function HomePage() {
  const { state, scores, completion, hydrated } = useCv3d();
  // The ring counts up with the numbers above it.
  const ringPercent = useCountUp(completion);
  const stage = state.basic.careerStage || state.account?.careerStage || '';

  if (!hydrated) return <AppShell tabs>{null}</AppShell>;

  const avg = (ids: DimensionId[]) => Math.round(ids.reduce((sum, id) => sum + (scores[id] ?? 0), 0) / ids.length);
  const firstName = state.basic.fullName.split(' ')[0];

  return (
    <AppShell page extraWide tabs>
      {/* Sanjeeda blue replaces the module's purple here, as on the landing, signup and login pages. */}
      <div className="[--cv-primary:222_77%_40%] [--cv-primary-ink:222_77%_40%] [--cv-primary-soft:224_100%_96%] dark:[--cv-primary:222_70%_55%] dark:[--cv-primary-ink:220_100%_78%] dark:[--cv-primary-soft:222_40%_26%]">
        {/* The greeting is in the ribbon; the page keeps a heading for screen readers only. */}
        <h1 className="sr-only">{firstName ? `Hi ${firstName}` : 'Welcome'}</h1>

        <div className="mt-4">
          <DimensionList scores={scores} stage={stage} grid />
        </div>

        {/* The quotation heading, centred. */}
        <blockquote className="mx-auto mt-8 max-w-3xl text-center">
          <p className="text-xl font-semibold italic tracking-tight text-black dark:text-white sm:text-2xl">
            &ldquo;The more you <span className="text-red-600 dark:text-red-400">complete</span>, the stronger your{' '}
            <span className="text-red-600 dark:text-red-400">3D CV</span>.&rdquo;
          </p>
        </blockquote>

        {/* Graph, 3D Profile and Progress by Dimension in one row, split by light lines. */}
        <div className="mx-auto mt-6 grid max-w-6xl divide-y divide-border overflow-hidden rounded-3xl border-2 border-blue-600/60 bg-card/10 shadow-md backdrop-blur-lg backdrop-saturate-200 dark:border-blue-400/50 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.35fr)_minmax(0,1.15fr)] lg:divide-x lg:divide-y-0">
          {/* Graph: the three scores (big number, small name, all red), then the ring. */}
          <section aria-label="Completion" className="flex flex-col items-center justify-center p-4 text-center">
            <ul className="grid w-full max-w-sm grid-cols-3 gap-3">
              {AXES.map((a) => (
                <li key={a.label}>
                  <CountUp
                    to={avg(a.ids)}
                    className="block text-3xl font-extrabold leading-none tabular-nums text-red-600 dark:text-red-400"
                  />
                  <span className="mt-1 block text-xs font-semibold text-red-600 dark:text-red-400">{a.label}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4">
              <ProgressRing percent={ringPercent} note="" />
            </div>
          </section>

          <section aria-label="3D Profile" className="flex flex-col p-3">
            <ScoreRadar scores={scores} className="mx-auto w-full" />
            <h2 className="mt-auto pt-2 text-center text-sm font-bold text-red-600 dark:text-red-400">3D Profile</h2>
          </section>

          <section aria-label="Progress by Dimension" className="flex flex-col p-4 pb-3">
            <ul className="space-y-1">
              {DIMENSION_ORDER.map((id) => {
                const { icon: Icon, tile } = DIMENSION_LOOK[id];
                const score = Math.round(scores[id] ?? 0);
                return (
                  <li key={id}>
                    <Link href={`/3d-cv/profile/${id}`} className="group flex items-center gap-2 rounded-lg px-1 py-0.5 hover:bg-muted/60">
                      <span className={cn('flex h-5 w-5 shrink-0 items-center justify-center rounded', tile)}>
                        <Icon className="h-3 w-3 text-white" aria-hidden />
                      </span>
                      <span className="w-24 shrink-0 truncate text-[11px] font-medium">{DIMENSIONS[id].label}</span>
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-700">
                        <span className="block h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${score}%` }} />
                      </span>
                      <span className="w-8 text-right text-[11px] font-bold tabular-nums">{score}%</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <h2 className="mt-auto pt-3 text-center text-sm font-bold text-red-600 dark:text-red-400">Progress by Dimension</h2>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
