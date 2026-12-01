'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Briefcase, ClipboardPaste, FileUp, Info, Link2, ScanSearch, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import AppShell from '../_components/AppShell';
import StrategySteps from '../_components/StrategySteps';
import { Action, Field, TextInput, WarningNote } from '../_components/ui';
import { newId } from '../_lib/entries';
import { analyzeJob, SAVED_ROLES, type JobAnalysis, type JobDescription, type JobTerm, type TermKind } from '../_lib/jobs';
import { profileTerms } from '../_lib/matching';
import { snapshotOf, useCv3d } from '../_lib/store';

/** Screen 17 — Job Description input and extraction. */

type Source = JobDescription['source'];
const SOURCES: { id: Source; label: string; icon: typeof ClipboardPaste }[] = [
  { id: 'paste', label: 'Paste', icon: ClipboardPaste },
  { id: 'file', label: 'Upload', icon: FileUp },
  { id: 'link', label: 'Job link', icon: Link2 },
  { id: 'saved', label: 'Saved roles', icon: Briefcase },
];
const MIN_CHARS = 80;

export default function JobPage() {
  const { hydrated } = useCv3d();
  if (!hydrated) return <AppShell tabs>{null}</AppShell>;
  return <JobForm />;
}

function JobForm() {
  const router = useRouter();
  const { state, setJob, createVersion } = useCv3d();
  const existing = state.currentJob;
  // The newest CV made for the job in progress: step 2 of the steps links to its readiness report.
  const latestForJob = existing ? state.versions.find((v) => v.job.id === existing.id) : undefined;
  const [source, setSource] = useState<Source>(existing?.source ?? 'paste');
  const [text, setText] = useState(existing?.text ?? '');
  const [link, setLink] = useState(existing?.link ?? '');
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const [analysis, setAnalysis] = useState<JobAnalysis | null>(existing?.analysis ?? null);

  function analyze() {
    if (text.trim().length < MIN_CHARS) {
      setError(`Please add the full job description (at least ${MIN_CHARS} characters) so we can read its requirements.`);
      return;
    }
    if (source === 'link' && link && !/^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(link.trim())) {
      setError('That job link does not look valid.');
      return;
    }
    setError('');
    setAnalysis(analyzeJob(text, profileTerms(state.entries)));
  }

  const [reading, setReading] = useState(false);

  /** .txt is read here; PDF and Word go to the server, which pulls out the text (no AI, no cost). */
  async function readFile(file: File | undefined) {
    if (!file) return;
    setFileName(file.name);
    setError('');
    setAnalysis(null);
    if (/\.txt$/i.test(file.name)) {
      if (file.size > 200_000) return setError('That text file is too large to be a job description.');
      setText(await file.text());
      return;
    }
    if (/\.doc$/i.test(file.name)) {
      return setError('Old .doc files cannot be read. Please save it as .docx or PDF, or paste the text below.');
    }
    setReading(true);
    try {
      const body = new FormData();
      body.append('file', file);
      const res = await fetch('/api/3d-cv/job-text', { method: 'POST', body, credentials: 'include' });
      const data = (await res.json().catch(() => ({}))) as { text?: string; code?: string };
      if (res.ok && data.text) {
        setText(data.text);
      } else {
        setError(
          data.code === 'no_text'
            ? 'We could not find text in that file (it may be a scan). Please paste the job description below.'
            : data.code === 'too_large'
              ? 'That file is over 4 MB. Please paste the job description below.'
              : data.code === 'not_signed_in'
                ? 'Your session has ended. Please log in again.'
                : 'We could not read that file. Please use a PDF or .docx, or paste the text below.',
        );
      }
    } catch {
      setError('We could not reach the server. Please paste the job description below.');
    } finally {
      setReading(false);
    }
  }

  function proceed() {
    if (!analysis) return;
    const job: JobDescription = {
      id: existing && existing.text === text ? existing.id : newId(),
      source,
      link: source === 'link' ? link.trim() : undefined,
      text,
      analysis,
    };
    setJob(job);
    // The readiness report belongs to a CV for this job: reuse the one already made while the profile
    // is unchanged, otherwise make a new one, then open its report.
    const again = state.versions.find((v) => v.job.id === job.id && v.mode === 'standard');
    const reuse = again && JSON.stringify(again.profile) === JSON.stringify(snapshotOf(state)) ? again.id : null;
    router.push(`/3d-cv/readiness/${reuse ?? createVersion('standard', {}, job)}`);
  }

  const sourceHint: Record<Source, string> = {
    paste: 'Paste the whole job post below.',
    file: 'Upload the job post as a PDF, Word file or .txt.',
    link: 'Add the link, then paste the job text below.',
    saved: 'Pick one of the sample roles to try it out.',
    general: 'Add the job post below.',
  };

  return (
    <AppShell page tabs>
      {/* Sanjeeda blue replaces the module's purple here, as on the landing, signup and login pages. */}
      <div className="[--cv-primary:222_77%_40%] [--cv-primary-ink:222_77%_40%] [--cv-primary-soft:224_100%_96%] dark:[--cv-primary:222_70%_55%] dark:[--cv-primary-ink:220_100%_78%] dark:[--cv-primary-soft:222_40%_26%]">
        {/* One slim row: the three steps on the left, the title on the right. */}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <StrategySteps current={1} hrefs={{ 2: latestForJob ? `/3d-cv/readiness/${latestForJob.id}` : undefined }} compact />
          <h1 className="flex items-center gap-1.5 text-lg font-bold tracking-tight">
            Add the job you want
            <span
              title="Paste or upload the job description. We will read its requirements and tailor your CV to it."
              className="text-muted-foreground"
            >
              <Info className="h-4 w-4" aria-hidden />
            </span>
          </h1>
        </div>

        {/* The input on the left; what we found on the right (or a placeholder until we have read it). */}
        <div className="mt-4 grid gap-4 lg:grid-cols-2 lg:items-start">
          <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <div role="tablist" aria-label="Job description source" className="inline-flex flex-wrap gap-1 rounded-full bg-muted p-1">
              {SOURCES.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  role="tab"
                  type="button"
                  aria-selected={source === id}
                  onClick={() => {
                    setSource(id);
                    setError('');
                  }}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--cv-primary))]',
                    source === id ? 'bg-[hsl(var(--cv-primary))] text-white shadow-sm' : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden />
                  {label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-muted-foreground">{sourceHint[source]}</p>

            <div className="mt-3 space-y-3">
              {source === 'file' && (
                <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-[hsl(var(--cv-primary)/0.45)] px-4 py-3 text-sm transition hover:bg-[hsl(var(--cv-primary-soft))]">
                  <FileUp className="h-6 w-6 shrink-0 text-[hsl(var(--cv-primary-ink))]" aria-hidden />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">
                      {reading ? 'Reading the file…' : fileName || 'Choose a job description file'}
                    </span>
                    <span className="block text-[11px] text-muted-foreground">PDF, Word (.docx) or .txt, up to 4 MB</span>
                  </span>
                  <input
                    type="file"
                    accept=".txt,.pdf,.docx"
                    disabled={reading}
                    className="sr-only"
                    onChange={(e) => readFile(e.target.files?.[0])}
                  />
                </label>
              )}

              {source === 'link' && (
                <Field id="job-link" label="Job link">
                  <TextInput id="job-link" inputMode="url" placeholder="https://…" value={link} onChange={(e) => setLink(e.target.value)} />
                  <p className="text-[11px] text-muted-foreground">
                    We keep the link with your CV. Job sites block automatic reading, so please also paste the job text below.
                  </p>
                </Field>
              )}

              {source === 'saved' && (
                <ul className="grid gap-2 sm:grid-cols-2">
                  {SAVED_ROLES.map((r) => (
                    <li key={r.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setText(r.text);
                          setError('');
                          setAnalysis(null);
                        }}
                        className="flex w-full items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-left text-xs font-medium transition hover:border-[hsl(var(--cv-primary))] hover:bg-[hsl(var(--cv-primary-soft))]"
                      >
                        {r.label}
                        <span className="text-[11px] font-semibold text-[hsl(var(--cv-primary-ink))]">Use</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <Field id="job-text" label="Job description" required error={error || undefined}>
                <textarea
                  id="job-text"
                  rows={9}
                  value={text}
                  onChange={(e) => {
                    setText(e.target.value);
                    setAnalysis(null);
                  }}
                  placeholder="Paste the full job description: title, responsibilities, requirements and preferred skills."
                  aria-invalid={!!error || undefined}
                  className="w-full rounded-lg border border-input bg-card px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground/80 focus:border-[hsl(var(--cv-primary))] focus:outline-none focus:ring-2 focus:ring-[hsl(var(--cv-primary)/0.25)] aria-[invalid=true]:border-rose-500"
                />
              </Field>

              <div className="flex items-center justify-between gap-3">
                <span className="text-[11px] text-muted-foreground">{text.trim().length} characters</span>
                {!analysis && (
                  <Action look="primary" onClick={analyze} className="w-auto rounded-full px-5 py-1.5 text-xs">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden />
                    Analyze
                  </Action>
                )}
              </div>
            </div>
          </section>

          {analysis ? (
            <AnalysisPanel analysis={analysis} onChange={setAnalysis} onContinue={proceed} />
          ) : (
            <section className="flex min-h-[16rem] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-card/60 p-6 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[hsl(var(--cv-primary-soft))] text-[hsl(var(--cv-primary-ink))]">
                <ScanSearch className="h-5 w-5" aria-hidden />
              </span>
              <p className="text-sm font-semibold">What we find will show here</p>
              <p className="max-w-xs text-xs text-muted-foreground">
                The job title, the skills and tools it asks for, and what it wants from you.
              </p>
            </section>
          )}
        </div>
      </div>
    </AppShell>
  );
}

const KIND_LABEL: Record<TermKind, string> = {
  skill: 'Skills',
  tool: 'Tools',
  knowledge: 'Knowledge areas',
  attribute: 'Attributes',
};

function TermChips({ terms }: { terms: JobTerm[] }) {
  if (!terms.length) return <p className="text-xs text-muted-foreground">None found.</p>;
  const kinds = (['knowledge', 'skill', 'tool', 'attribute'] as TermKind[]).filter((k) => terms.some((t) => t.kind === k));
  return (
    <div className="space-y-1.5">
      {kinds.map((k) => (
        <div key={k} className="flex flex-wrap items-center gap-1">
          <span className="mr-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{KIND_LABEL[k]}</span>
          {terms
            .filter((t) => t.kind === k)
            .map((t) => (
              <span key={t.term} className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium">
                {t.term}
              </span>
            ))}
        </div>
      ))}
    </div>
  );
}

function AnalysisPanel({
  analysis,
  onChange,
  onContinue,
}: {
  analysis: JobAnalysis;
  onChange: (a: JobAnalysis) => void;
  onContinue: () => void;
}) {
  const required = analysis.terms.filter((t) => t.required);
  const preferred = analysis.terms.filter((t) => !t.required);
  const experience =
    analysis.experienceYears === null
      ? 'Not specified'
      : analysis.experienceYears === 0
        ? 'Entry level'
        : `${analysis.experienceYears}+ years`;
  return (
    <section className="rounded-2xl border border-border bg-card shadow-sm" aria-live="polite" aria-label="What we found">
      <h2 className="rounded-t-2xl bg-gradient-to-r from-blue-700 to-blue-500 px-4 py-2 text-sm font-bold text-white">What we found</h2>
      <div className="space-y-3 p-4">
        <div className="grid gap-2 sm:grid-cols-2">
          <Field id="job-title" label="Job title" required>
            <TextInput id="job-title" value={analysis.title} onChange={(e) => onChange({ ...analysis, title: e.target.value })} />
          </Field>
          <Field id="job-company" label="Company" optional>
            <TextInput id="job-company" value={analysis.company} onChange={(e) => onChange({ ...analysis, company: e.target.value })} />
          </Field>
        </div>

        <dl className="flex flex-wrap gap-2 text-xs">
          <div className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-1">
            <dt className="font-semibold text-muted-foreground">Education</dt>
            <dd>{analysis.education ?? 'Not specified'}</dd>
          </div>
          <div className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-1">
            <dt className="font-semibold text-muted-foreground">Experience</dt>
            <dd>{experience}</dd>
          </div>
        </dl>

        <div>
          <h3 className="mb-1 text-xs font-bold">Required ({required.length})</h3>
          <TermChips terms={required} />
        </div>
        <div>
          <h3 className="mb-1 text-xs font-bold">Preferred ({preferred.length})</h3>
          <TermChips terms={preferred} />
        </div>

        {analysis.responsibilities.length > 0 && (
          <div>
            <h3 className="mb-1 text-xs font-bold">Responsibilities</h3>
            <ul className="max-h-40 space-y-0.5 overflow-y-auto pr-1 text-xs">
              {analysis.responsibilities.map((r, i) => (
                <li key={i} className="flex gap-1.5">
                  <span aria-hidden>•</span>
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {analysis.terms.length === 0 && (
          <WarningNote>
            We could not find specific skills or requirements in this text. Try pasting the full description including its requirements
            section.
          </WarningNote>
        )}

        <div className="flex justify-end">
          <Action
            look="cta"
            onClick={onContinue}
            disabled={!analysis.title.trim() || analysis.terms.length === 0}
            className="w-auto rounded-full px-5 py-1.5 text-xs"
          >
            See Readiness & Suggestions
          </Action>
        </div>
      </div>
    </section>
  );
}
