'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronRight, Info, TriangleAlert } from 'lucide-react';
import { cn } from '@/lib/utils';
import AppShell from '../_components/AppShell';
import { TILE_COLORS } from '../_components/DimensionList';
import { Action, PageHeading, StatusBadge, WarningNote } from '../_components/ui';
import { DIMENSIONS, STAGE_ORDER, statusFromScore, type DimensionId } from '../_lib/dimensions';
import { dimensionNote, type ListDimensionId } from '../_lib/entries';
import { hasSampleData } from '../_lib/sample';
import { useCv3d } from '../_lib/store';

/**
 * Screen 5 — 3D Profile Extraction Review. Shows what was read from the CV across
 * the nine dimensions and what is left to do. Each row says why it has its status,
 * and nothing counts as done until the candidate has checked it.
 */
export default function ReviewPage() {
  const router = useRouter();
  const { state, scores, completion, hydrated, loadSampleData } = useCv3d();
  const stage = state.basic.careerStage || state.account?.careerStage || '';

  if (!hydrated) return <AppShell tabs>{null}</AppShell>;

  if (!state.extracted) {
    return (
      <AppShell tabs>
        <PageHeading title="Nothing to review yet" subtitle="Upload a CV first and we will organize it into your 9 career dimensions." />
        <Action look="primary" href="/3d-cv/upload">
          Upload Existing CV
        </Action>
      </AppShell>
    );
  }

  // Nothing in the profile: reading was unavailable, or the CV gave us nothing we could trust.
  // Say that plainly rather than show scores for data that is not the candidate's.
  if (completion === 0) {
    return (
      <AppShell wide tabs>
        <div className="[--cv-primary:222_77%_40%] [--cv-primary-ink:222_77%_40%] [--cv-primary-soft:224_100%_96%] dark:[--cv-primary:222_70%_55%] dark:[--cv-primary-ink:220_100%_78%] dark:[--cv-primary-soft:222_40%_26%]">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">We could not read your CV automatically</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {state.lastRead
              ? 'We read your file but found nothing we could match to your 9 dimensions, so no score has been calculated.'
              : 'Scanned CVs and photos cannot be read yet, so nothing was filled in and no score has been calculated. A PDF with selectable text or a Word file will work.'}
          </p>
          <div className="mt-6">
            <WarningNote>Your profile is empty (0%). Add your details yourself and the scores will be based on what you enter.</WarningNote>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Action look="cta" href="/3d-cv/basic-profile" className="w-auto rounded-full px-6 py-2 text-sm">
              Add my details
            </Action>
            <Action look="outline" onClick={loadSampleData} className="w-auto rounded-full px-6 py-2 text-sm">
              Load sample data (demo only)
            </Action>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Sample data is made-up information for trying the product. It is not from your CV.
          </p>
        </div>
      </AppShell>
    );
  }

  const order = STAGE_ORDER[stage || 'junior'];
  const firstGap = order.find((id) => statusFromScore(scores[id]) !== 'good');
  const sample = hasSampleData(state.entries);
  const { lastRead } = state;

  const rated = Object.values(state.attributes).filter((a) => a.rating).length;
  const notes = Object.fromEntries(
    (Object.keys(DIMENSIONS) as DimensionId[]).map((id) => [
      id,
      id === 'attributes'
        ? rated
          ? `${rated} rated by you`
          : 'A CV cannot show these. Rate them yourself'
        : dimensionNote(id as ListDimensionId, state.entries[id as ListDimensionId]),
    ]),
  );

  const doneCount = order.filter((id) => statusFromScore(scores[id]) === 'good').length;

  // The reading notes: one short line each, with an icon.
  const notices: { tone: 'warn' | 'info'; text: string }[] = [];
  if (sample)
    notices.push({
      tone: 'warn',
      text: 'This profile contains sample data. It is made up and is not from your CV. Upload your CV to replace it.',
    });
  if (!sample && lastRead?.method === 'headings')
    notices.push({
      tone: 'warn',
      text: 'Basic reading was used (it looks for section headings), so it can miss items or misplace them. Check each one.',
    });
  if (!sample && lastRead && lastRead.rejected > 0)
    notices.push({
      tone: 'info',
      text: `${lastRead.rejected} ${lastRead.rejected === 1 ? 'item was' : 'items were'} left out because ${lastRead.rejected === 1 ? 'it' : 'they'} could not be traced to a line in your CV. Add ${lastRead.rejected === 1 ? 'it' : 'them'} yourself if needed.`,
    });
  if (!sample && lastRead && lastRead.unverified > 0)
    notices.push({
      tone: 'warn',
      text: 'Your CV looks like a scan or photo, so items could not be checked against the file. Read each one carefully.',
    });

  return (
    <AppShell page tabs>
      <div className="[--cv-primary:222_77%_40%] [--cv-primary-ink:222_77%_40%] [--cv-primary-soft:224_100%_96%] dark:[--cv-primary:222_70%_55%] dark:[--cv-primary-ink:220_100%_78%] dark:[--cv-primary-soft:222_40%_26%]">
        {/* Title, one line of help, and the completion in a small ring. */}
        <header className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight">Review your 3D profile</h1>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {lastRead && !sample
                ? `${lastRead.found} ${lastRead.found === 1 ? 'item' : 'items'} found in your CV. Open each dimension, check it against your CV and confirm it.`
                : 'How your information is spread across the 9 dimensions. Review and complete the missing areas.'}
            </p>
          </div>
          <MiniRing percent={completion} done={doneCount} total={order.length} />
        </header>

        {notices.length > 0 && (
          <ul className="mt-3 space-y-1">
            {notices.map((n) => (
              <li
                key={n.text}
                className={cn(
                  'flex items-start gap-2 rounded-lg px-3 py-1.5 text-xs',
                  n.tone === 'warn'
                    ? 'bg-rose-50 text-rose-800 dark:bg-rose-500/15 dark:text-rose-100'
                    : 'bg-blue-50 text-blue-900 dark:bg-blue-500/15 dark:text-blue-100',
                )}
              >
                {n.tone === 'warn' ? (
                  <TriangleAlert className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
                ) : (
                  <Info className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
                )}
                {n.text}
              </li>
            ))}
          </ul>
        )}

        {/* The nine dimensions: three small cards across on a laptop. */}
        <ol className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {order.map((id, i) => (
            <li key={id}>
              <Link
                href={`/3d-cv/profile/${id}`}
                className="flex items-center gap-2.5 rounded-xl border border-border bg-card px-3 py-2 shadow-sm transition hover:-translate-y-0.5 hover:border-[hsl(var(--cv-primary))] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--cv-primary))]"
              >
                <span
                  className={cn(
                    'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold',
                    TILE_COLORS[i % TILE_COLORS.length],
                  )}
                >
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold leading-tight">{DIMENSIONS[id].label}</span>
                  <span className="block truncate text-[11px] text-muted-foreground">{notes[id]}</span>
                </span>
                <StatusBadge status={statusFromScore(scores[id])} />
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
              </Link>
            </li>
          ))}
        </ol>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {firstGap && (
            <Action look="primary" href={`/3d-cv/profile/${firstGap}`} className="w-auto rounded-full px-4 py-1.5 text-xs">
              Review missing areas
            </Action>
          )}
          <Action
            look="outline"
            onClick={() => router.push(state.basic.confirmed ? '/3d-cv/home' : '/3d-cv/basic-profile')}
            className="w-auto rounded-full px-4 py-1.5 text-xs"
          >
            {state.basic.confirmed ? 'Continue to dashboard' : 'Confirm basic profile'}
          </Action>
        </div>
      </div>
    </AppShell>
  );
}

/** A small completion ring with the number of finished dimensions beside it. */
function MiniRing({ percent, done, total }: { percent: number; done: number; total: number }) {
  const size = 52;
  const stroke = 6;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div
      className="flex shrink-0 items-center gap-2.5"
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="Profile complete"
    >
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-muted" />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - clamped / 100)}
            className="stroke-[hsl(var(--cv-primary))] transition-[stroke-dashoffset] duration-700"
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-xs font-bold">{clamped}%</span>
      </div>
      <div className="text-[11px] leading-tight text-muted-foreground">
        <div className="text-xs font-semibold text-foreground">Profile complete</div>
        {done} of {total} dimensions good
      </div>
    </div>
  );
}
