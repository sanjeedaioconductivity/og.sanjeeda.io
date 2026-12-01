'use client';

import { use, useRef, useState } from 'react';
import Link from 'next/link';
import { Pencil, RotateCcw, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import { cn } from '@/lib/utils';
import AppShell from '../../_components/AppShell';
import { useVersion } from '../../_components/useVersion';
import { Field, TextInput } from '../../_components/ui';
import { buildCoverLetter, safeFileName, type CvPlan } from '../../_lib/cv';
import { downloadCvPdf, downloadCvWord, downloadLetterPdf, downloadLetterWord } from '../../_lib/export';
import { useCv3d } from '../../_lib/store';

/**
 * Screen 21 — Cover letter, downloads and version naming for one CV version.
 * Two columns on a laptop: the cover letter on the left, the downloads and the version name on the right.
 */
export default function VersionDownloadsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { plan, fallback } = useVersion(id);
  return plan ? <Downloads key={plan.version.id} plan={plan} /> : fallback;
}

/** A white card with a slim blue header carrying its name, and room for a small action at the right of it. */
function Card({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-blue-700 to-blue-500 px-4 py-2">
        <h2 className="text-sm font-bold text-white">{title}</h2>
        {action}
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}

/** A small download icon: a red PDF tile or a blue Word tile, with its name as the tooltip and for screen readers. */
function DownloadIcon({ kind, label, disabled, onClick }: { kind: 'pdf' | 'doc'; label: string; disabled?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn(
        'flex h-6 w-6 items-center justify-center rounded-md font-black leading-none text-white ring-1 ring-white/70 transition hover:-translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-50 disabled:hover:translate-y-0',
        kind === 'pdf' ? 'bg-red-600 text-[8px]' : 'bg-blue-600 text-xs',
      )}
    >
      {kind === 'pdf' ? 'PDF' : 'W'}
    </button>
  );
}

function Downloads({ plan }: { plan: CvPlan }) {
  const { updateVersion } = useCv3d();
  const { version, doc } = plan;
  const generated = buildCoverLetter(plan);
  const letter = version.coverLetterOverride ?? generated;
  const [name, setName] = useState(version.name);
  const [busy, setBusy] = useState<string | null>(null);
  const letterRef = useRef<HTMLTextAreaElement>(null);
  const base = safeFileName(doc.name, version.job.analysis.title);

  async function run(key: string, fn: () => void | Promise<void>) {
    setBusy(key);
    try {
      await fn();
    } finally {
      setBusy(null);
    }
  }

  return (
    <AppShell page tabs>
      {/* Sanjeeda blue replaces the module's purple here, as on the landing, signup and login pages. */}
      <div className="[--cv-primary:222_77%_40%] [--cv-primary-ink:222_77%_40%] [--cv-primary-soft:224_100%_96%] dark:[--cv-primary:222_70%_55%] dark:[--cv-primary-ink:220_100%_78%] dark:[--cv-primary-soft:222_40%_26%]">
        {/* One slim row: the title and the job on the left, the two places onward on the right. */}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <div className="min-w-0">
            <h1 className="text-lg font-bold leading-tight tracking-tight">Cover letter &amp; downloads</h1>
            <p className="truncate text-xs text-muted-foreground">
              {version.job.analysis.title}
              {version.job.analysis.company && ` · ${version.job.analysis.company}`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={`/3d-cv/readiness/${version.id}`}
              className="inline-flex items-center rounded-full border border-border bg-card px-4 py-1.5 text-xs font-semibold text-muted-foreground transition hover:text-foreground"
            >
              Readiness report
            </Link>
            <Link
              href="/3d-cv/downloads"
              className="inline-flex items-center rounded-full border border-border bg-card px-4 py-1.5 text-xs font-semibold text-muted-foreground transition hover:text-foreground"
            >
              All my CVs
            </Link>
          </div>
        </div>

        <div className="mx-auto mt-4 max-w-4xl">
          <Card
            title="Cover letter"
            action={
              <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-1">
                {version.coverLetterOverride !== null && (
                  <button
                    type="button"
                    onClick={() => updateVersion(version.id, { coverLetterOverride: null })}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-white/90 hover:text-white hover:underline"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden />
                    Use generated letter
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const el = letterRef.current;
                    if (!el) return;
                    el.focus();
                    el.setSelectionRange(el.value.length, el.value.length);
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white ring-1 ring-white/40 transition hover:bg-white/25"
                >
                  <Pencil className="h-3 w-3" aria-hidden />
                  Edit
                </button>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-white/80">CV</span>
                  <DownloadIcon
                    kind="pdf"
                    label="Download CV as PDF"
                    disabled={busy !== null}
                    onClick={() => run('cv-pdf', () => downloadCvPdf(doc, `${base}-CV`))}
                  />
                  <DownloadIcon kind="doc" label="Download CV as Word" onClick={() => downloadCvWord(doc, `${base}-CV`)} />
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-white/80">Letter</span>
                  <DownloadIcon
                    kind="pdf"
                    label="Download cover letter as PDF"
                    disabled={busy !== null}
                    onClick={() => run('cl-pdf', () => downloadLetterPdf(letter, `${base}-Cover-Letter`))}
                  />
                  <DownloadIcon
                    kind="doc"
                    label="Download cover letter as Word"
                    onClick={() => downloadLetterWord(letter, `${base}-Cover-Letter`)}
                  />
                </div>
              </div>
            }
          >
            <textarea
              ref={letterRef}
              aria-label="Cover letter"
              rows={16}
              value={letter}
              onChange={(e) => updateVersion(version.id, { coverLetterOverride: e.target.value })}
              className="w-full rounded-lg border border-input bg-white p-4 font-serif text-sm leading-relaxed text-[#141414] focus:border-[hsl(var(--cv-primary))] focus:outline-none focus:ring-2 focus:ring-[hsl(var(--cv-primary)/0.25)]"
            />
            <p className="mt-1.5 text-[11px] text-muted-foreground">Written only from your profile. Click Edit, or click in the letter, to change any line; keep every claim true.</p>

            <form
              className="mt-3 flex items-end gap-2 border-t border-border pt-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!name.trim()) return;
                updateVersion(version.id, { name: name.trim() });
                toast.success('Version saved.');
              }}
            >
              <div className="min-w-0 flex-1 [&_input]:py-1.5 [&_input]:text-xs [&_label]:text-[11px]">
                <Field id="version-name" label="Version name">
                  <TextInput id="version-name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
                </Field>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-full bg-[hsl(var(--cv-primary))] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:brightness-110"
              >
                <Save className="h-3.5 w-3.5" aria-hidden />
                Save
              </button>
            </form>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
