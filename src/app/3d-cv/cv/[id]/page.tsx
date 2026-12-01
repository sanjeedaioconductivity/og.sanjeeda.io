'use client';

import { use, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  FileDown,
  FileText,
  Mail,
  MoreVertical,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Target,
  Undo2,
  X,
  UserRound,
  UsersRound,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { cn } from '@/lib/utils';
import AppShell from '../../_components/AppShell';
import CvHeaderEditor from '../../_components/CvHeaderEditor';
import StrategySteps from '../../_components/StrategySteps';
import { useVersion } from '../../_components/useVersion';
import { CheckboxRow, VerificationBadge } from '../../_components/ui';
import { contactLines, safeFileName, type CvItem, type CvPlan } from '../../_lib/cv';
import { DIMENSIONS, type DimensionId } from '../../_lib/dimensions';
import { isGeneralJob } from '../../_lib/jobs';
import { downloadCvPdf, downloadCvWord } from '../../_lib/export';
import { useCv3d } from '../../_lib/store';

/**
 * Screen 19 — Generated CV Preview, on an A4 page. ATS-style single column, with
 * optional source tags under every item (traceability), light editing, and an
 * optional approval mark. A compact toolbar of icons (PDF, Word, sources, edit),
 * Approve on the right and a ⋯ menu for the rest; a small guide explains the icons.
 * Downloads are open to everyone, at any time.
 */
export default function GeneratedCvPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { plan, fallback } = useVersion(id);
  return plan ? <CvView key={plan.version.id} plan={plan} /> : fallback;
}

function CvView({ plan }: { plan: CvPlan }) {
  const { updateVersion, loadProfile, refreshVersion } = useCv3d();
  const { version, doc } = plan;
  const [showSources, setShowSources] = useState(true);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const general = isGeneralJob(version.job);
  const fileBase = safeFileName(doc.name, general ? '3D' : version.job.analysis.title, 'CV');

  /** Any edit withdraws approval: the candidate approves what they download. */
  const edit = (patch: Parameters<typeof updateVersion>[1]) => {
    updateVersion(version.id, { ...patch, approved: false });
  };

  const hiddenItems = version.hidden;
  const contact = contactLines(doc.contact);

  /** The header (name, email, phone, city, links) is edited on this CV's own copy of the profile. */
  const flushLinks = useRef<(() => string) | null>(null);
  const setBasic = (patch: Partial<typeof version.profile.basic>) =>
    edit({ profile: { ...version.profile, basic: { ...version.profile.basic, ...patch } } });
  /** Loads the latest profile (it may have been changed in another tab) and brings it into this CV. */
  const [refreshing, setRefreshing] = useState(false);
  async function refresh() {
    setRefreshing(true);
    try {
      await loadProfile();
      refreshVersion(version.id);
      toast.success('CV refreshed from your profile.');
    } catch {
      toast.error('Could not refresh. Please try again.');
    } finally {
      setRefreshing(false);
    }
  }

  const toggleEditing = () => {
    // Leaving edit mode adds a link that was typed but not yet added.
    if (editing && flushLinks.current) {
      const links = flushLinks.current();
      if (links !== version.profile.basic.portfolio) setBasic({ portfolio: links });
    }
    setEditing((v) => !v);
  };

  async function pdf() {
    setBusy(true);
    try {
      await downloadCvPdf(doc, fileBase);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell tabs page>
      {/* A little room under the ribbon, so the title and the toolbar are not cut off by it. */}
      <div className="mt-2 sm:mt-3">
        {!general && <StrategySteps current={3} hrefs={{ 1: '/3d-cv/job', 2: `/3d-cv/readiness/${version.id}` }} />}

        <div className="mx-auto grid max-w-[1130px] gap-4 lg:grid-cols-[4.5rem_minmax(0,794px)_13rem] lg:items-start">
          {/* The icons: a column at the left of the CV on a laptop, a row above it on a small screen. */}
          <div className="flex flex-wrap items-center gap-1 lg:sticky lg:top-[calc(var(--header-h,4.75rem)+1rem)] lg:mt-14 lg:flex-col lg:flex-nowrap lg:gap-1.5">
            <IconButton label="Download PDF" onClick={pdf} disabled={busy}>
              <FileDown className="h-4 w-4" aria-hidden />
              <span className="text-[10px] font-bold">PDF</span>
            </IconButton>
            <IconButton label="Download Word" onClick={() => downloadCvWord(doc, fileBase)}>
              <FileText className="h-4 w-4" aria-hidden />
              <span className="text-[10px] font-bold">DOC</span>
            </IconButton>
            <span className="mx-1 h-5 w-px bg-border lg:mx-0 lg:my-1 lg:h-px lg:w-6" aria-hidden />
            <IconButton
              label={showSources ? 'Hide sources' : 'Show sources'}
              pressed={showSources}
              onClick={() => setShowSources((v) => !v)}
            >
              {showSources ? <Eye className="h-4 w-4" aria-hidden /> : <EyeOff className="h-4 w-4" aria-hidden />}
            </IconButton>
            <IconButton label={editing ? 'Done editing' : 'Edit'} pressed={editing} onClick={toggleEditing}>
              {editing ? <Check className="h-4 w-4" aria-hidden /> : <Pencil className="h-4 w-4" aria-hidden />}
            </IconButton>
            <IconButton label="Refresh from your profile" onClick={refresh} disabled={refreshing}>
              <RefreshCw className={cn('h-4 w-4', refreshing && 'animate-spin')} aria-hidden />
            </IconButton>
            <span className="mx-1 h-5 w-px bg-border lg:mx-0 lg:my-1 lg:h-px lg:w-6" aria-hidden />
            <ApproveButton
              approved={version.approved}
              onApprove={() => {
                updateVersion(version.id, { approved: true });
                toast.success('CV marked as approved.');
              }}
            />
            <MoreMenu
              items={[
                general
                  ? { label: 'Tailor it to a job (CV Strategy)', href: '/3d-cv/job', icon: Target }
                  : { label: 'View readiness report', href: `/3d-cv/readiness/${version.id}`, icon: Target },
                { label: 'Cover letter & downloads', href: `/3d-cv/downloads/${version.id}`, icon: Mail },
                { label: 'Update your profile', href: '/3d-cv/home', icon: UserRound },
                ...(hiddenItems.length > 0
                  ? [
                      {
                        label: `Restore ${hiddenItems.length} removed ${hiddenItems.length === 1 ? 'item' : 'items'}`,
                        icon: Undo2,
                        onClick: () => edit({ hidden: [] }),
                      },
                    ]
                  : []),
                {
                  label: version.mentorRequested ? 'Mentor review requested' : 'Request mentor review',
                  icon: UsersRound,
                  disabled: version.mentorRequested,
                  onClick: () => {
                    updateVersion(version.id, { mentorRequested: true });
                    toast.success('Mentor review requested for this CV.');
                  },
                },
              ]}
            />
          </div>

          <div className="min-w-0">
            {/* The title, above the CV. */}
            <div className="mb-3 min-w-0">
              <h1 className="truncate text-xl font-bold leading-tight">{general ? 'My 3D CV' : version.job.analysis.title}</h1>
              {!general && (
                <p className="truncate text-xs text-muted-foreground">
                  {version.mode === 'verified' ? 'Verified CV' : 'Standard CV'}
                  {version.job.analysis.company && ` · ${version.job.analysis.company}`}
                </p>
              )}
            </div>

            {/* The CV on an A4 page (210 × 297 mm at 96 dpi), deliberately plain like the exported file. */}
            <article className="mx-auto w-full max-w-[794px] bg-white px-6 py-8 text-[#141414] shadow-[0_2px_14px_rgba(15,23,42,0.12)] ring-1 ring-black/5 sm:min-h-[1123px] sm:px-[60px] sm:py-[56px]">
              {/* Centred: the name, then email, phone and city, then the links on their own line. */}
              <header className="text-center">
                {editing ? (
                  <CvHeaderEditor basic={version.profile.basic} onChange={setBasic} flushLinks={flushLinks} />
                ) : (
                  <>
                    <h2 className="text-2xl font-bold">{doc.name}</h2>
                    {contact.details && <p className="mt-1 text-xs text-neutral-600">{contact.details}</p>}
                    {contact.links && <p className="break-all text-xs text-neutral-600">{contact.links}</p>}
                  </>
                )}
              </header>

              <CvHeading>Professional Summary</CvHeading>
              {editing ? (
                <div>
                  <textarea
                    aria-label="Professional summary"
                    rows={4}
                    value={doc.summary}
                    onChange={(e) => edit({ summaryOverride: e.target.value })}
                    className="w-full rounded-lg border border-neutral-300 bg-white p-2 text-sm focus:border-[hsl(var(--cv-primary))] focus:outline-none"
                  />
                  {version.summaryOverride !== null && (
                    <button
                      type="button"
                      onClick={() => edit({ summaryOverride: null })}
                      className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[hsl(251_60%_48%)]"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden />
                      Use generated summary
                    </button>
                  )}
                  <p className="mt-1 text-xs text-neutral-500">Keep it factual. Only claims you can back up.</p>
                </div>
              ) : (
                <p className="text-xs leading-relaxed">{doc.summary}</p>
              )}
              {showSources && !editing && version.summaryOverride === null && (
                <SourceTag>Built from your basic profile, education, experience and matched skills</SourceTag>
              )}

              {doc.sections.map((section) => (
                <section key={section.dimension}>
                  <CvHeading>{section.heading}</CvHeading>
                  {section.grid ? (
                    <GridItems
                      items={section.items}
                      showSources={showSources}
                      editing={editing}
                      onRemove={(id) => edit({ hidden: [...hiddenItems, id] })}
                    />
                  ) : section.inline ? (
                    <InlineItems
                      items={section.items}
                      showSources={showSources}
                      editing={editing}
                      onRemove={(id) => edit({ hidden: [...hiddenItems, id] })}
                    />
                  ) : (
                    <div className="space-y-3">
                      {section.items.map((item) => (
                        <Item
                          key={item.id}
                          item={item}
                          showSources={showSources}
                          editing={editing}
                          onRemove={() => edit({ hidden: [...hiddenItems, item.id] })}
                        />
                      ))}
                    </div>
                  )}
                  {editing && <AddHint dimension={section.dimension} />}
                </section>
              ))}
            </article>

            {!general && (
              <LeftOut
                plan={plan}
                onShow={(d) => edit({ sections: { ...(version.sections ?? {}), [d]: 'show' } })}
                onReset={() => edit({ sections: {} })}
              />
            )}
          </div>

          <HelpNote />
        </div>
      </div>
    </AppShell>
  );
}

/**
 * A CV made for a job leaves out what does not match that job (for example skills the job never
 * mentions). This box, under the CV and not part of the downloads, says what was left out and lets
 * the candidate put it back with one click. "Show only what matches this job" undoes it.
 */
/** "3 skills", "1 project": the count with the right noun. */
const PLURAL: Record<DimensionId, string> = {
  skills: 'skills',
  knowledge: 'knowledge areas',
  exposure: 'exposure items',
  experience: 'jobs',
  projects: 'projects',
  attributes: 'attributes',
  education: 'degrees',
  certifications: 'certifications',
  trainings: 'trainings',
};
const counted = (d: DimensionId, n: number) => `${n} ${n === 1 ? ADD_NOUN[d] : PLURAL[d]}`;

function LeftOut({ plan, onShow, onReset }: { plan: CvPlan; onShow: (dimension: DimensionId) => void; onReset: () => void }) {
  const hidden = plan.hiddenSections.filter((h) => h.canShow && h.reason === 'Not relevant to this job');
  const partial = plan.doc.sections.filter((s) => (s.moreCount ?? 0) > 0);
  const shownByChoice = Object.values(plan.version.sections ?? {}).includes('show');
  if (!hidden.length && !partial.length && !shownByChoice) return null;
  const chip =
    'inline-flex items-center gap-1 rounded-full border border-[hsl(var(--cv-primary))] bg-card px-2.5 py-1 text-[11px] font-semibold text-[hsl(var(--cv-primary-ink))] transition hover:bg-[hsl(var(--cv-primary-soft))]';
  return (
    <section aria-label="Left out of this CV" className="mx-auto mt-3 w-full max-w-[794px] rounded-xl border border-border bg-card p-3">
      <h2 className="text-xs font-bold">Left out of this CV</h2>
      <p className="mb-2 text-[11px] text-muted-foreground">
        This CV shows what matches the job. Add anything else from your profile back, such as your other skills.
      </p>
      <ul className="flex flex-wrap items-center gap-1.5">
        {partial.map((s) => (
          <li key={s.dimension}>
            <button type="button" className={chip} onClick={() => onShow(s.dimension)}>
              <Plus className="h-3 w-3" aria-hidden />
              {s.moreCount} more {(s.moreCount ?? 0) === 1 ? ADD_NOUN[s.dimension] : PLURAL[s.dimension]}
            </button>
          </li>
        ))}
        {hidden.map((h) => (
          <li key={h.dimension}>
            <button type="button" className={chip} onClick={() => onShow(h.dimension)}>
              <Plus className="h-3 w-3" aria-hidden />
              {counted(h.dimension, h.count)}
            </button>
          </li>
        ))}
        {shownByChoice && (
          <li>
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-[11px] font-semibold text-muted-foreground transition hover:text-foreground"
            >
              <Undo2 className="h-3 w-3" aria-hidden />
              Show only what matches this job
            </button>
          </li>
        )}
      </ul>
    </section>
  );
}

/** What one entry of each section is called, for the "Add …" button and its message. */
const ADD_NOUN: Record<DimensionId, string> = {
  skills: 'skill',
  knowledge: 'knowledge area',
  exposure: 'exposure',
  experience: 'job',
  projects: 'project',
  attributes: 'attribute rating',
  education: 'degree',
  certifications: 'certification',
  trainings: 'training',
};

/** The message that pops up at the right of the screen when someone tries to add a line in edit mode. */
function showAddMessage(dimension: DimensionId) {
  const noun = ADD_NOUN[dimension];
  toast.custom(
    (t) => (
      <div
        role="status"
        className={cn(
          'pointer-events-auto w-80 max-w-[92vw] rounded-xl bg-white p-3 text-xs text-neutral-800 shadow-lg ring-1 ring-black/10 transition-opacity duration-200',
          t.visible ? 'opacity-100' : 'opacity-0',
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-bold">You can&rsquo;t add a {noun} here</p>
          <button
            type="button"
            onClick={() => toast.dismiss(t.id)}
            aria-label="Close this message"
            className="-mr-1 -mt-1 rounded-full p-1 text-neutral-500 hover:bg-neutral-100"
          >
            <X className="h-3.5 w-3.5" aria-hidden />
          </button>
        </div>
        <p className="mt-1 text-[11px] leading-snug text-neutral-600">
          Add it to your profile first. It shows here the next time you open your 3D CV.
        </p>
        <Link
          href={`/3d-cv/profile/${dimension}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => toast.dismiss(t.id)}
          className="mt-1.5 inline-block text-[11px] font-semibold text-[hsl(var(--cv-primary-ink))] underline"
        >
          Add a {noun} in your profile
        </Link>
      </div>
    ),
    { id: `cv-add-${dimension}`, position: 'top-right', duration: 9000 },
  );
}

/**
 * Edit mode can remove a line from this CV but cannot add one: the CV only shows what is in the
 * profile, so every line can be backed up. This "Add …" button says so in a pop-up at the right
 * of the screen (not inside the CV), with a link to the right page of the profile.
 */
function AddHint({ dimension }: { dimension: DimensionId }) {
  return (
    <div className="mt-2 text-left">
      <button
        type="button"
        onClick={() => showAddMessage(dimension)}
        className="inline-flex items-center gap-1 rounded border border-dashed border-neutral-300 px-2 py-0.5 text-[11px] font-semibold text-neutral-500 transition hover:border-[hsl(var(--cv-primary))] hover:text-[hsl(var(--cv-primary-ink))]"
      >
        <Plus className="h-3 w-3" aria-hidden />
        Add {ADD_NOUN[dimension]}
      </button>
    </div>
  );
}

/** A small square icon button with a tooltip; `pressed` marks a toggle that is on. */
function IconButton({
  label,
  onClick,
  pressed,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  pressed?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      className={cn(
        'inline-flex h-8 min-w-8 items-center justify-center gap-0.5 rounded-lg border px-1.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--cv-primary))] disabled:opacity-50',
        pressed
          ? 'border-transparent bg-transparent text-[hsl(var(--cv-primary-ink))]'
          : 'border-transparent bg-transparent text-muted-foreground hover:text-foreground',
      )}
    >
      {children}
    </button>
  );
}

/** Approve, top right: opens a small confirmation with the candidate's statement. */
function ApproveButton({ approved, onApprove }: { approved: boolean; onApprove: () => void }) {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  if (approved) {
    return (
      <span
        className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-50 px-2 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300 lg:h-auto lg:w-14 lg:flex-col lg:gap-0.5 lg:px-1 lg:py-1.5 lg:text-[10px]"
        title="You approved this CV"
      >
        <CheckCircle2 className="h-4 w-4" aria-hidden />
        Approved
      </span>
    );
  }
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="inline-flex h-8 items-center gap-1 rounded-lg bg-[hsl(var(--cv-primary))] px-2.5 text-xs font-semibold text-white shadow-sm transition hover:brightness-110 lg:h-auto lg:w-14 lg:flex-col lg:gap-0.5 lg:px-1 lg:py-1.5 lg:text-[10px]"
      >
        <ShieldCheck className="h-4 w-4" aria-hidden />
        Approve
      </button>
      {open && (
        <div className="absolute left-0 top-10 z-20 w-64 rounded-xl border border-border bg-card p-3 shadow-lg lg:left-full lg:top-0 lg:ml-2">
          <CheckboxRow id="approve" checked={confirm} onChange={setConfirm}>
            <span className="text-xs">I have reviewed this CV. Everything in it is accurate and describes my own work.</span>
          </CheckboxRow>
          <button
            type="button"
            disabled={!confirm}
            onClick={() => {
              onApprove();
              setOpen(false);
            }}
            className="mt-2 w-full rounded-lg bg-[hsl(var(--cv-primary))] py-1.5 text-xs font-semibold text-white disabled:opacity-50"
          >
            Approve CV
          </button>
        </div>
      )}
    </div>
  );
}

type MenuItem = { label: string; icon: typeof Eye; href?: string; onClick?: () => void; disabled?: boolean };

/** The ⋯ menu with the less-used actions. Closes on a click outside or Escape. */
function MoreMenu({ items }: { items: MenuItem[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const row =
    'flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition hover:bg-muted disabled:cursor-default disabled:opacity-50 disabled:hover:bg-transparent';
  return (
    <div ref={ref} className="relative">
      <IconButton label="More options" pressed={open} onClick={() => setOpen((o) => !o)}>
        <MoreVertical className="h-4 w-4" aria-hidden />
      </IconButton>
      {open && (
        <div
          role="menu"
          className="absolute left-0 top-10 z-20 w-60 rounded-xl border border-border bg-card p-1 shadow-lg lg:left-full lg:top-0 lg:ml-2"
        >
          {items.map(({ label, icon: Icon, href, onClick, disabled }) =>
            href ? (
              <Link key={label} role="menuitem" href={href} className={row} onClick={() => setOpen(false)}>
                <Icon className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
                {label}
              </Link>
            ) : (
              <button
                key={label}
                role="menuitem"
                type="button"
                disabled={disabled}
                className={row}
                onClick={() => {
                  onClick?.();
                  setOpen(false);
                }}
              >
                <Icon className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
                {label}
              </button>
            ),
          )}
        </div>
      )}
    </div>
  );
}

/** A small notebook-style guide to the toolbar icons, beside the page on a laptop. */
function HelpNote() {
  const keys: [React.ReactNode, string][] = [
    [<FileDown key="pdf" className="h-3.5 w-3.5" />, 'PDF: download as PDF'],
    [<FileText key="doc" className="h-3.5 w-3.5" />, 'DOC: download as Word'],
    [<Eye key="eye" className="h-3.5 w-3.5" />, 'Sources: show or hide where each line came from'],
    [<Pencil key="edit" className="h-3.5 w-3.5" />, 'Edit: change the summary, hide items'],
    [<ShieldCheck key="ok" className="h-3.5 w-3.5" />, 'Approve: mark the CV as checked by you'],
    [<MoreVertical key="more" className="h-3.5 w-3.5" />, 'More: job readiness, cover letter, mentor'],
  ];
  return (
    <aside
      aria-label="How to use this page"
      className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-950 shadow-sm dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100 lg:sticky lg:top-24 lg:mt-11"
      style={{ backgroundImage: 'repeating-linear-gradient(transparent 0 21px, rgba(180,140,40,0.18) 21px 22px)' }}
    >
      <p className="mb-1.5 flex items-center gap-1.5 text-xs font-bold">
        <BookOpen className="h-3.5 w-3.5" aria-hidden />
        Quick guide
      </p>
      <ul className="space-y-1 text-[11px] leading-[21px]">
        {keys.map(([icon, text]) => (
          <li key={text} className="flex items-start gap-1.5">
            <span className="mt-[3px] shrink-0" aria-hidden>
              {icon}
            </span>
            <span>{text}</span>
          </li>
        ))}
      </ul>
    </aside>
  );
}

/**
 * Knowledge and Skills: names only, on one line, separated by " | ", as in the
 * downloaded file. In Edit mode each name gets a small × to leave it out.
 */
function InlineItems({
  items,
  showSources,
  editing,
  onRemove,
}: {
  items: CvItem[];
  showSources: boolean;
  editing: boolean;
  onRemove: (id: string) => void;
}) {
  const dimension = items[0]?.dimension;
  return (
    <div>
      <p className="text-xs leading-relaxed">
        {items.map((item, i) => (
          <span key={item.id}>
            {i > 0 && <span className="px-1.5 text-neutral-400">|</span>}
            <span className={cn(editing && 'rounded border border-dashed border-neutral-300 px-1')}>
              {item.heading}
              {editing && (
                <button
                  type="button"
                  onClick={() => onRemove(item.id)}
                  aria-label={`Remove ${item.heading}`}
                  title="Remove"
                  className="ml-1 font-bold text-rose-600 hover:text-rose-700"
                >
                  ×
                </button>
              )}
            </span>
          </span>
        ))}
      </p>
      {showSources && dimension && <SourceTag>From {DIMENSIONS[dimension].label}</SourceTag>}
    </div>
  );
}

/** Five dots, the first `filled` dark: the attribute's rating (High 5, Medium 3, Low 2). */
function Dots({ filled }: { filled: number }) {
  return (
    <span className="flex shrink-0 gap-0.5" role="img" aria-label={`${filled} out of 5`}>
      {[1, 2, 3, 4, 5].map((d) => (
        <span key={d} className={cn('h-1.5 w-1.5 rounded-full', d <= filled ? 'bg-neutral-800' : 'bg-neutral-300')} />
      ))}
    </span>
  );
}

/** Attributes side by side in three columns, each name with its rating dots. */
function GridItems({
  items,
  showSources,
  editing,
  onRemove,
}: {
  items: CvItem[];
  showSources: boolean;
  editing: boolean;
  onRemove: (id: string) => void;
}) {
  const dimension = items[0]?.dimension;
  return (
    <div>
      <ul className="grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-3">
        {items.map((item) => (
          <li
            key={item.id}
            className={cn(
              'flex items-center justify-between gap-2 text-xs',
              editing && 'rounded border border-dashed border-neutral-300 px-1',
            )}
          >
            <span className="truncate text-xs" title={item.heading}>
              {item.heading}
            </span>
            <span className="flex items-center gap-1">
              <Dots filled={item.dots ?? 0} />
              {editing && (
                <button
                  type="button"
                  onClick={() => onRemove(item.id)}
                  aria-label={`Remove ${item.heading}`}
                  className="font-bold text-rose-600"
                >
                  ×
                </button>
              )}
            </span>
          </li>
        ))}
      </ul>
      {showSources && dimension && <SourceTag>From {DIMENSIONS[dimension].label}</SourceTag>}
    </div>
  );
}

function CvHeading({ children }: { children: React.ReactNode }) {
  return <h3 className="mt-5 mb-2 border-b border-neutral-300 pb-1 text-sm font-bold uppercase tracking-wide">{children}</h3>;
}

function SourceTag({ children }: { children: React.ReactNode }) {
  return <p className="mt-1 text-[11px] leading-snug text-[hsl(251_60%_48%)]">↳ {children}</p>;
}

function Item({ item, showSources, editing, onRemove }: { item: CvItem; showSources: boolean; editing: boolean; onRemove: () => void }) {
  return (
    <div className={cn(editing && 'rounded-lg border border-dashed border-neutral-300 p-2')}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-sm font-bold">{item.heading}</p>
            {/* A project's link sits on the right of its name. */}
            {item.link && (
              <a
                href={/^https?:/i.test(item.link) ? item.link : `https://${item.link}`}
                target="_blank"
                rel="noopener noreferrer"
                className="max-w-[50%] shrink-0 truncate text-[11px] text-blue-700 hover:underline"
                title={item.link}
              >
                {item.link.replace(/^https?:\/\/(www\.)?/i, '')}
              </a>
            )}
            {/* An education's years sit on the right of the degree. */}
            {item.subRight && <p className="shrink-0 whitespace-nowrap text-xs text-neutral-600">{item.subRight}</p>}
          </div>
          {(item.sub || item.subEnd) && (
            <div className="flex items-baseline justify-between gap-3 text-[10px] leading-snug text-neutral-600">
              <p className="text-[10px] leading-snug">{item.sub}</p>
              {/* A certificate's issue date sits on the right of the issuer. */}
              {item.subEnd && <p className="shrink-0 whitespace-nowrap text-[10px] leading-snug">{item.subEnd}</p>}
            </div>
          )}
          {item.note && <p className="text-[10px] leading-snug text-neutral-500">{item.note}</p>}
          {item.intro && <p className="mt-0.5 text-xs leading-relaxed">{item.intro}</p>}
        </div>
        {editing && (
          <button type="button" onClick={onRemove} className="shrink-0 text-xs font-semibold text-rose-600 hover:underline">
            Remove
          </button>
        )}
      </div>
      {item.bullets.length > 0 && (
        <ul className="mt-1 space-y-0.5 text-xs leading-relaxed [&>li]:text-xs">
          {item.bullets.map((b, i) => (
            <li key={i} className="flex gap-2">
              <span aria-hidden>•</span>
              <span>{b}</span>
            </li>
          ))}
        </ul>
      )}
      {showSources && (
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <SourceTag>
            From {DIMENSIONS[item.dimension].label}
            {item.matched ? ' · matches this job' : ''}
          </SourceTag>
          {item.dimension !== 'attributes' && (
            <span className="inline-block origin-left scale-90">
              <VerificationBadge status={item.evidence ? 'evidence-uploaded' : 'candidate-stated'} />
            </span>
          )}
        </div>
      )}
    </div>
  );
}
