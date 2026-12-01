'use client';

import { use, useCallback, useEffect, useRef } from 'react';
import Link from 'next/link';
import { CheckCircle2, Gauge, GraduationCap, MessageSquareText, Paperclip, Plus, RefreshCw, Sprout, Wand2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import AppShell from '../../_components/AppShell';
import StrategySteps from '../../_components/StrategySteps';
import ProgressRing from '../../_components/ProgressRing';
import { useVersion } from '../../_components/useVersion';
import { VerificationBadge } from '../../_components/ui';
import { buildReadiness, type CvPlan } from '../../_lib/cv';
import { useCv3d } from '../../_lib/store';

/**
 * Screen 20 — Readiness Report. Role fit and what to build next. Tone is
 * developmental: gaps are "areas to develop", never failures.
 */
export default function ReadinessPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { plan, fallback } = useVersion(id);
  return plan ? <Report plan={plan} /> : fallback;
}

function Report({ plan }: { plan: CvPlan }) {
  const { remakeForJob, loadProfile, refreshVersion } = useCv3d();
  const refreshing = useRef(false);
  const refresh = useCallback(async () => {
    if (refreshing.current) return;
    refreshing.current = true;
    try {
      await loadProfile();
      refreshVersion(plan.version.id);
    } catch {
      // Offline or signed out: keep showing what we have.
    } finally {
      refreshing.current = false;
    }
  }, [loadProfile, refreshVersion, plan.version.id]);
  useEffect(() => {
    const onBack = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    document.addEventListener('visibilitychange', onBack);
    window.addEventListener('focus', onBack);
    return () => {
      document.removeEventListener('visibilitychange', onBack);
      window.removeEventListener('focus', onBack);
    };
  }, [refresh]);
  const router = useRouter();
  const { version, match } = plan;
  const r = buildReadiness(plan);
  const { experience, education } = match;

  const educationText = !education.asked ? 'Not specified' : education.met ? `Meets: ${education.best}` : `Asked: ${education.asked}`;
  const experienceText =
    experience.years === null
      ? 'Not specified'
      : experience.years === 0
        ? 'Entry level: fits'
        : `${experience.years}+ years asked · you have ${Math.floor(experience.months / 12)}y ${experience.months % 12}m`;
  const ringNote =
    r.readiness === null
      ? ''
      : r.readiness >= 75
        ? 'A strong fit. Polish the points below before you apply.'
        : r.readiness >= 50
          ? 'A good base. A few focused steps will raise your readiness.'
          : 'An early fit. Use the plan below to build towards this role.';

  const hasDevelopment = r.knowledgeToDevelop.length > 0 || r.skillGaps.length > 0 || r.developmentNotes.length > 0;
  // How many of the three "what to do next" steps there are, so the box fills its width.
  const stepCount = [r.evidenceMissing.length, r.interviewPoints.length, r.trainingTopics.length].filter((n) => n > 0).length;

  return (
    <AppShell page tabs>
      {/* Sanjeeda blue replaces the module's purple here, as on the landing, signup and login pages. */}
      <div className="[--cv-primary:222_77%_40%] [--cv-primary-ink:222_77%_40%] [--cv-primary-soft:224_100%_96%] dark:[--cv-primary:222_70%_55%] dark:[--cv-primary-ink:220_100%_78%] dark:[--cv-primary-soft:222_40%_26%]">
        {/* One slim row: the three steps on the left, the two ways onward on the right. */}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <StrategySteps current={2} hrefs={{ 1: '/3d-cv/job', 3: `/3d-cv/cv/${version.id}` }} compact />
          <div className="flex items-center gap-2">
            <Link
              href={`/3d-cv/cv/${version.id}`}
              className="inline-flex items-center rounded-full border border-border bg-card px-4 py-1.5 text-xs font-semibold text-muted-foreground transition hover:text-foreground"
            >
              Back to CV
            </Link>
            <Link
              href={`/3d-cv/downloads/${version.id}`}
              className="inline-flex items-center rounded-full bg-[hsl(var(--cv-primary))] px-4 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:brightness-110"
            >
              Cover letter &amp; downloads
            </Link>
          </div>
        </div>

        {/* The job, and the one action that follows from this report. */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[hsl(var(--cv-primary)/0.35)] bg-[hsl(var(--cv-primary-soft))] px-4 py-2.5">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[hsl(var(--cv-primary-ink))]">Readiness report</p>
            <h1 className="truncate text-lg font-bold leading-tight">
              {version.job.analysis.title}
              {version.job.analysis.company && (
                <span className="text-sm font-normal text-muted-foreground"> · {version.job.analysis.company}</span>
              )}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-xs text-muted-foreground">
              Add what is missing to your{' '}
              <Link href="/3d-cv/home" className="font-semibold text-foreground underline">
                profile
              </Link>{' '}
              or{' '}
              <Link href="/3d-cv/upload" className="font-semibold text-foreground underline">
                upload a newer CV
              </Link>
              , then convert again.
            </p>
            <button
              type="button"
              onClick={() => void refresh()}
              aria-label="Refresh readiness from your profile"
              title="Refresh: work out your readiness again with what you have added to your profile"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
              <RefreshCw className="h-4 w-4" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => router.push(`/3d-cv/cv/${remakeForJob(version)}`)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[hsl(var(--cv-cta))] px-4 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:brightness-110"
              title="Make a new 3D CV for this job from your profile as it is now"
            >
              <Wand2 className="h-3.5 w-3.5" aria-hidden />
              Convert into improved 3D CV
            </button>
          </div>
        </div>

        {/* One box, three columns split by light lines: the score, what already matches, what to develop. */}
        <div className="mt-4 grid divide-y divide-border overflow-hidden rounded-2xl border-2 border-blue-600/60 bg-card/10 shadow-md backdrop-blur-lg backdrop-saturate-200 dark:border-blue-400/50 lg:grid-cols-3 lg:divide-x lg:divide-y-0">
          <section aria-label="Job readiness" className="p-4">
            <h2 className="mb-2 flex items-center gap-1.5 text-sm font-bold">
              <Gauge className="h-4 w-4 text-[hsl(var(--cv-primary-ink))]" aria-hidden />
              Job readiness
            </h2>
            {r.readiness === null ? (
              <p className="text-xs text-muted-foreground">The job description had too little detail to score readiness.</p>
            ) : (
              <div className="flex items-center gap-3">
                <div className="shrink-0 origin-left scale-[0.8] [margin-right:-1.5rem]">
                  <ProgressRing percent={r.readiness} label="Job Readiness" note="" />
                </div>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <p className="text-[11px] leading-snug text-muted-foreground">{ringNote}</p>
                  <dl className="space-y-1 text-[11px]">
                    <div className="flex gap-1.5">
                      <dt className="w-16 shrink-0 font-semibold text-muted-foreground">Education</dt>
                      <dd>{educationText}</dd>
                    </div>
                    <div className="flex gap-1.5">
                      <dt className="w-16 shrink-0 font-semibold text-muted-foreground">Experience</dt>
                      <dd>{experienceText}</dd>
                    </div>
                  </dl>
                </div>
              </div>
            )}
          </section>

          <section aria-label="Matched strengths" className="p-4">
            <h2 className="mb-2 flex items-center gap-1.5 text-sm font-bold">
              <CheckCircle2 className="h-4 w-4 text-[hsl(var(--cv-primary-ink))]" aria-hidden />
              Matched strengths ({r.strengths.length})
            </h2>
            {r.strengths.length ? (
              <ul className="space-y-1">
                {r.strengths.map((m) => (
                  <li key={m.term.term} className="flex items-center justify-between gap-2">
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold">
                        {m.term.term}
                        {!m.term.required && <span className="font-normal text-muted-foreground"> (preferred)</span>}
                      </span>
                      <span className="block truncate text-[11px] text-muted-foreground">
                        Shown by{' '}
                        {m.sources
                          .slice(0, 3)
                          .map((s) => s.label)
                          .join(', ')}
                      </span>
                    </span>
                    <VerificationBadge status={m.proven ? 'evidence-uploaded' : 'candidate-stated'} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-muted-foreground">No direct matches yet. The areas to develop are where to start.</p>
            )}
          </section>

          <section aria-label="Areas to develop" className="p-4">
            <h2 className="mb-2 flex items-center gap-1.5 text-sm font-bold">
              <Sprout className="h-4 w-4 text-[hsl(var(--cv-primary-ink))]" aria-hidden />
              Areas to develop
            </h2>
            {hasDevelopment ? (
              <div className="space-y-2">
                {r.knowledgeToDevelop.length > 0 && (
                  <div>
                    <p className="mb-1 text-[11px] font-semibold text-muted-foreground">Knowledge to develop</p>
                    <Chips items={r.knowledgeToDevelop.map((g) => g.term)} />
                  </div>
                )}
                {r.skillGaps.length > 0 && (
                  <div>
                    <p className="mb-1 text-[11px] font-semibold text-muted-foreground">Skills and tools to build</p>
                    <Chips items={r.skillGaps.map((g) => g.term)} />
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">Nothing to develop for this role. Polish what you have before you apply.</p>
            )}
          </section>
        </div>

        {/* What to do next: three short steps in one box, each with a round icon, a one-line "why", and its list. */}
        {(r.evidenceMissing.length > 0 || r.interviewPoints.length > 0 || r.trainingTopics.length > 0) && (
          <section aria-label="What to do next" className="mt-4">
            <h2 className="mb-2 text-center text-sm font-bold text-red-600 dark:text-red-400">What to do next</h2>
            <div
              className={`grid divide-y divide-border overflow-hidden rounded-2xl border-2 border-blue-600/60 bg-card/10 shadow-md backdrop-blur-lg backdrop-saturate-200 dark:border-blue-400/50 ${STEP_COLS[stepCount]} lg:divide-x lg:divide-y-0`}
            >
              {r.evidenceMissing.length > 0 && (
                <Step
                  icon={Paperclip}
                  tone="bg-amber-500"
                  title="Show proof"
                  why="Your profile says you have these. Prove it with a certificate, project or link."
                >
                  <ul className="space-y-1.5">
                    {r.evidenceMissing.map((m) => {
                      const src = m.sources.find((x) => x.dimension !== 'attributes') ?? m.sources[0];
                      return (
                        <li key={m.term.term} className="flex items-center justify-between gap-2">
                          <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-200">
                            {m.term.term}
                          </span>
                          <Link
                            href={`/3d-cv/profile/${src.dimension}`}
                            className="shrink-0 rounded-full border border-[hsl(var(--cv-primary))] px-2.5 py-0.5 text-[11px] font-semibold text-[hsl(var(--cv-primary-ink))] transition hover:bg-[hsl(var(--cv-primary-soft))]"
                          >
                            Add proof
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </Step>
              )}

              {r.interviewPoints.length > 0 && (
                <Step
                  icon={MessageSquareText}
                  tone="bg-blue-600"
                  title="Prepare for questions"
                  why="What an interviewer is likely to ask you."
                >
                  <ol className="space-y-1.5">
                    {r.interviewPoints.map((point, i) => (
                      <li key={i} className="flex gap-2 text-xs leading-snug">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[hsl(var(--cv-primary-soft))] text-[11px] font-bold text-[hsl(var(--cv-primary-ink))]">
                          {i + 1}
                        </span>
                        <span className="pt-0.5">{point}</span>
                      </li>
                    ))}
                  </ol>
                </Step>
              )}

              {r.trainingTopics.length > 0 && (
                <Step
                  icon={GraduationCap}
                  tone="bg-emerald-600"
                  title="Learn these skills"
                  why="The job asks for them and your profile does not have them yet. Add each one to your profile when you have it. Sanjeeda training can help."
                >
                  <ul className="flex flex-wrap gap-1.5">
                    {r.trainingTopics.map((term) => {
                      // Knowledge areas go to the Knowledge page; skills and tools to the Skills page.
                      const page = r.knowledgeToDevelop.some((g) => g.term === term) ? 'knowledge' : 'skills';
                      return (
                        <li key={term}>
                          <Link
                            href={`/3d-cv/profile/${page}?add=${encodeURIComponent(term)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={`Add ${term} to your profile (opens in a new tab)`}
                            className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 transition hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-200"
                          >
                            <Plus className="h-3 w-3" aria-hidden />
                            {term}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </Step>
              )}
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}

/** One "what to do next" column: a round coloured icon, a title, a one-line reason, then its content. */
function Step({
  icon: Icon,
  tone,
  title,
  why,
  children,
}: {
  icon: typeof Paperclip;
  tone: string;
  title: string;
  why: string;
  children: React.ReactNode;
}) {
  return (
    <div className="p-4">
      <div className="mb-2 flex items-center gap-2.5">
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white shadow-sm ${tone}`}>
          <Icon className="h-4 w-4" aria-hidden />
        </span>
        <div className="min-w-0">
          <h3 className="text-sm font-bold leading-tight">{title}</h3>
          <p className="text-[11px] leading-snug text-muted-foreground">{why}</p>
        </div>
      </div>
      {children}
    </div>
  );
}

function Chips({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-wrap gap-1.5">
      {items.map((t) => (
        <li
          key={t}
          className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-200"
        >
          {t}
        </li>
      ))}
    </ul>
  );
}

/** Whole class names (so Tailwind generates them): the columns of the "what to do next" box, by number of steps. */
const STEP_COLS: Record<number, string> = { 0: 'lg:grid-cols-1', 1: 'lg:grid-cols-1', 2: 'lg:grid-cols-2', 3: 'lg:grid-cols-3' };
