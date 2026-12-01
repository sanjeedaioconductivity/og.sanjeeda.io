'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Check, CheckCircle2, Download, Pencil, Plus, Share2, Trash2, Upload, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { cn } from '@/lib/utils';
import AppShell from '../_components/AppShell';
import { planCv, safeFileName, type CvVersion } from '../_lib/cv';
import { cvPdfFile, cvWordFile, download, shareOrDownload } from '../_lib/export';
import { isGeneralJob } from '../_lib/jobs';
import { duplicateUploads, duplicateVersions, type UploadInfo } from '../_lib/myCvs';
import { useCv3d } from '../_lib/store';

/**
 * My CVs, laid out like files on a computer: a grid of document icons with the name
 * underneath and almost no other text.
 *   - 3D CVs: click to open; on hover, icons share or download as PDF or Word, rename, delete
 *   - Uploaded: click to download; on hover, icons share and delete
 * A "+" tile starts a new one in each group. Duplicates get a small "Copy" tag and one
 * button in the header removes them.
 */

type Uploads = { status: 'loading' } | { status: 'error' } | { status: 'ready'; items: UploadInfo[]; max: number };

/** "Tarb Mohsin" → "TM". */
const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');

const shortDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

const GRID = 'grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-2';

/**
 * The file icon at the top of each tile: a mini CV page with a coloured band, the
 * candidate's initials, a few text lines and a file-type label, like a thumbnail.
 */
function PaperIcon({ label, tone, band, initials }: { label: string; tone: string; band: string; initials?: string }) {
  return (
    <span className="relative mx-auto block h-28 w-[5.25rem] transition duration-200 group-hover:-translate-y-1">
      <span className="absolute inset-0 overflow-hidden rounded-lg border border-border bg-white shadow-sm transition group-hover:shadow-md dark:bg-neutral-100">
        <span className={cn('block h-6', band)} />
        {initials && (
          <span className="absolute left-1/2 top-2.5 flex h-7 w-7 -translate-x-1/2 items-center justify-center rounded-full bg-white text-[10px] font-bold text-neutral-700 shadow ring-2 ring-white">
            {initials}
          </span>
        )}
        <span className="absolute inset-x-2.5 top-12 space-y-1.5">
          <span className="mx-auto block h-0.5 w-3/5 rounded bg-neutral-300" />
          <span className="block h-0.5 rounded bg-neutral-200" />
          <span className="block h-0.5 w-4/5 rounded bg-neutral-200" />
          <span className="block h-0.5 rounded bg-neutral-200" />
          <span className="block h-0.5 w-2/3 rounded bg-neutral-200" />
        </span>
      </span>
      <span
        className={cn('absolute -right-1.5 bottom-2 rounded-md px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-white shadow', tone)}
      >
        {label}
      </span>
    </span>
  );
}

/** File-type marks for the task bar: a red PDF and a blue Word "W", like the apps' own icons. */
function PdfMark() {
  return (
    <span className="flex h-4 w-4 items-center justify-center rounded-[3px] bg-red-600 text-[6px] font-black leading-none tracking-tighter text-white">
      PDF
    </span>
  );
}
function WordMark() {
  return (
    <span className="flex h-4 w-4 items-center justify-center rounded-[3px] bg-blue-600 text-[10px] font-black leading-none text-white">
      W
    </span>
  );
}

/** A hand-drawn dashed arrow that curls down to the left, for the little "start here" notes. */
function DoodleArrow({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 80 40"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M74 6 C 52 0, 22 6, 12 32" strokeDasharray="4 4" />
      <path d="M5 24 L12 34 L21 27" />
    </svg>
  );
}

/** A friendly note with a curly arrow pointing at the "+" tile below. */
function DoodleNote({ children }: { children: React.ReactNode }) {
  return (
    <span className="ml-1 inline-flex -rotate-3 items-center gap-0.5 text-[11px] font-semibold italic text-rose-600 dark:text-rose-400">
      <DoodleArrow className="h-5 w-10 translate-y-1.5" />
      {children}
    </span>
  );
}

/** ATS words that float around the picture in the header. */
const ATS_WORDS = [
  { text: 'ATS-friendly ✓', tone: 'bg-emerald-100 text-emerald-800', at: 'left-0 top-3 -rotate-6' },
  { text: 'Keywords matched', tone: 'bg-blue-100 text-blue-800', at: '-right-2 top-0 rotate-6' },
  { text: 'Recruiter-ready', tone: 'bg-amber-100 text-amber-900', at: '-left-4 bottom-3 rotate-3' },
  { text: 'Impact', tone: 'bg-rose-100 text-rose-700', at: 'right-0 bottom-8 -rotate-3' },
];

/** The header picture: two CV pages, a magnifier that has found a match, a few sparkles. */
function HeroArt() {
  return (
    <div className="relative hidden h-36 w-72 shrink-0 sm:block" aria-hidden>
      <svg viewBox="0 0 200 130" className="absolute inset-x-6 inset-y-1 h-[calc(100%-0.5rem)] w-[calc(100%-3rem)]">
        <defs>
          <linearGradient id="cvBand" x1="0" x2="1">
            <stop offset="0" stopColor="#1d4ed8" />
            <stop offset="1" stopColor="#60a5fa" />
          </linearGradient>
        </defs>
        {/* back page */}
        <g transform="rotate(-9 80 65)">
          <rect x="48" y="22" width="62" height="84" rx="6" fill="#fff" stroke="#e5e7eb" />
          <rect x="48" y="22" width="62" height="13" rx="6" fill="#e11d48" />
          {[48, 56, 64, 72, 80].map((y) => (
            <rect key={y} x="56" y={y} width={y % 16 ? 38 : 46} height="2.5" rx="1.25" fill="#e5e7eb" />
          ))}
        </g>
        {/* front page */}
        <rect x="80" y="12" width="68" height="94" rx="7" fill="#fff" stroke="#dbe3f0" />
        <path d="M80 19 a7 7 0 0 1 7 -7 h54 a7 7 0 0 1 7 7 v8 h-68 z" fill="url(#cvBand)" />
        <circle cx="114" cy="30" r="9" fill="#fff" stroke="#bfdbfe" strokeWidth="2" />
        <circle cx="114" cy="28" r="3" fill="#93c5fd" />
        <path d="M108 35 a6 5 0 0 1 12 0" fill="#93c5fd" />
        {[48, 56, 64, 72, 80, 88].map((y, i) => (
          <rect key={y} x="89" y={y} width={[50, 40, 46, 34, 48, 28][i]} height="2.5" rx="1.25" fill={i === 0 ? '#cbd5e1' : '#e5e7eb'} />
        ))}
        <rect x="89" y="64" width="20" height="2.5" rx="1.25" fill="#fbbf24" />
        <rect x="89" y="80" width="16" height="2.5" rx="1.25" fill="#34d399" />
        {/* magnifier with a tick */}
        <line x1="166" y1="104" x2="180" y2="118" stroke="#334155" strokeWidth="6" strokeLinecap="round" />
        <circle cx="154" cy="92" r="17" fill="#ecfdf5" stroke="#334155" strokeWidth="4" />
        <path d="M146 92 l6 6 l10 -12" fill="none" stroke="#059669" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        {/* sparkles */}
        {[
          [36, 14, '#f59e0b'],
          [174, 34, '#e11d48'],
          [28, 100, '#3b82f6'],
        ].map(([x, y, c]) => (
          <path
            key={`${x}`}
            d={`M${x} ${Number(y) - 6} L${Number(x) + 1.6} ${Number(y) - 1.6} L${Number(x) + 6} ${y} L${Number(x) + 1.6} ${Number(y) + 1.6} L${x} ${Number(y) + 6} L${Number(x) - 1.6} ${Number(y) + 1.6} L${Number(x) - 6} ${y} L${Number(x) - 1.6} ${Number(y) - 1.6} Z`}
            fill={String(c)}
          />
        ))}
      </svg>
      {ATS_WORDS.map((w) => (
        <span key={w.text} className={cn('absolute rounded-full px-2 py-0.5 text-[10px] font-bold shadow-sm', w.tone, w.at)}>
          {w.text}
        </span>
      ))}
    </div>
  );
}

/** A small round button on a tile's task bar. */
function TileAction({
  label,
  onClick,
  danger,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  danger?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onClick();
      }}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn(
        'flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground transition hover:-translate-y-px disabled:opacity-40',
        danger ? 'hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15' : 'hover:bg-muted hover:text-foreground',
      )}
    >
      {children}
    </button>
  );
}

/** The shell of every tile: the icon, the name, a tiny date, and the hover actions. */
function Tile({
  icon,
  name,
  meta,
  badge,
  actions,
  confirming,
  onConfirm,
  onCancel,
  children,
}: {
  icon: React.ReactNode;
  name: React.ReactNode;
  meta: string;
  badge?: React.ReactNode;
  actions: React.ReactNode;
  confirming?: boolean;
  onConfirm?: () => void;
  onCancel?: () => void;
  children?: React.ReactNode;
}) {
  return (
    <div className="group relative rounded-2xl p-2 text-center transition hover:bg-[hsl(var(--cv-primary-soft))/0.6] focus-within:bg-[hsl(var(--cv-primary-soft))/0.6]">
      {children}
      {icon}
      <div className="mt-2 line-clamp-2 text-xs font-semibold leading-snug">{name}</div>
      <div className="text-[10px] text-muted-foreground">{meta}</div>
      {badge && <div className="absolute left-2 top-2">{badge}</div>}

      {confirming ? (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 rounded-2xl bg-card/95 text-xs font-semibold">
          Delete?
          <span className="flex gap-1.5">
            <TileAction label="Yes, delete" danger onClick={() => onConfirm?.()}>
              <Check className="h-3.5 w-3.5" aria-hidden />
            </TileAction>
            <TileAction label="Keep it" onClick={() => onCancel?.()}>
              <X className="h-3.5 w-3.5" aria-hidden />
            </TileAction>
          </span>
        </div>
      ) : (
        // The task bar: always there, under the name, above the click-to-open layer.
        <div className="relative z-10 mx-auto mt-1.5 flex w-fit items-center gap-px rounded-full border border-border bg-card p-0.5 shadow-sm">
          {actions}
        </div>
      )}
    </div>
  );
}

/** The "+" tile that starts something new: the same size as a file, a dashed page with a plus. */
function AddTile({ href, label, icon: Icon }: { href: string; label: string; icon: typeof Plus }) {
  return (
    <Link
      href={href}
      className="group rounded-2xl p-2 text-center transition hover:bg-[hsl(var(--cv-primary-soft))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--cv-primary))]"
    >
      <span className="mx-auto flex h-28 w-[5.25rem] items-center justify-center rounded-lg border-2 border-dashed border-border text-muted-foreground transition group-hover:-translate-y-1 group-hover:border-[hsl(var(--cv-primary))] group-hover:text-[hsl(var(--cv-primary-ink))]">
        <Icon className="h-6 w-6" aria-hidden />
      </span>
      <span className="mt-2 block text-xs font-semibold text-muted-foreground group-hover:text-[hsl(var(--cv-primary-ink))]">{label}</span>
    </Link>
  );
}

/** One group of files in a light panel, with its name and count. */
function Panel({
  id,
  title,
  count,
  note,
  children,
}: {
  id: string;
  title: string;
  count: string;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="mt-5 scroll-mt-24 rounded-3xl border border-border bg-card/70 p-4 shadow-sm">
      <h2 className="mb-1 flex items-center gap-2 text-sm font-bold">
        {title}
        <span className="rounded-full bg-muted px-2 py-px text-[10px] font-semibold text-muted-foreground">{count}</span>
        {note && <DoodleNote>{note}</DoodleNote>}
      </h2>
      {children}
    </section>
  );
}

function CopyBadge({ of }: { of: string }) {
  return (
    <span className="rounded-full bg-amber-400 px-1.5 py-px text-[9px] font-bold text-amber-950" title={`Duplicate of “${of}”`}>
      Copy
    </span>
  );
}

export default function MyCvsPage() {
  const { state, hydrated, deleteVersion } = useCv3d();
  const [uploads, setUploads] = useState<Uploads>({ status: 'loading' });
  const [confirmCleanup, setConfirmCleanup] = useState(false);

  const loadUploads = useCallback(async () => {
    try {
      const res = await fetch('/api/3d-cv/uploads', { credentials: 'include', cache: 'no-store' });
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as { uploads: UploadInfo[]; max: number };
      setUploads({ status: 'ready', items: data.uploads, max: data.max });
    } catch {
      setUploads({ status: 'error' });
    }
  }, []);

  useEffect(() => {
    if (hydrated) void loadUploads();
  }, [hydrated, loadUploads]);

  const versions = state.versions;
  const versionDupes = useMemo(() => duplicateVersions(versions), [versions]);
  const uploadItems = useMemo(() => (uploads.status === 'ready' ? uploads.items : []), [uploads]);
  const uploadDupes = useMemo(() => duplicateUploads(uploadItems), [uploadItems]);
  const dupeCount = versionDupes.size + uploadDupes.size;

  async function deleteUpload(id: string, quiet = false) {
    const res = await fetch(`/api/3d-cv/uploads/${id}`, { method: 'DELETE', credentials: 'include' });
    if (!res.ok && !quiet) toast.error('Could not delete that file. Please try again.');
    return res.ok;
  }

  async function removeDuplicates() {
    for (const id of versionDupes.keys()) deleteVersion(id);
    const results = await Promise.all([...uploadDupes.keys()].map((id) => deleteUpload(id, true)));
    await loadUploads();
    setConfirmCleanup(false);
    const failed = results.filter((ok) => !ok).length;
    if (failed) toast.error(`${failed} uploaded ${failed === 1 ? 'file' : 'files'} could not be deleted. Please try again.`);
    else toast.success(`Removed ${dupeCount} ${dupeCount === 1 ? 'copy' : 'copies'}.`);
  }

  if (!hydrated)
    return (
      <AppShell page tabs>
        {null}
      </AppShell>
    );

  return (
    <AppShell page tabs>
      <div className="[--cv-primary:222_77%_40%] [--cv-primary-ink:222_77%_40%] [--cv-primary-soft:224_100%_96%] dark:[--cv-primary:222_70%_55%] dark:[--cv-primary-ink:220_100%_78%] dark:[--cv-primary-soft:222_40%_26%]">
        {/* Header: a light gradient strip with the title, a one-line promise, counts and a picture. */}
        <header className="relative flex items-center justify-between gap-4 overflow-hidden rounded-3xl border border-border bg-gradient-to-r from-blue-50 via-white to-rose-50 px-6 py-4 shadow-sm dark:from-blue-500/10 dark:via-card dark:to-rose-500/10">
          <div className="min-w-0 space-y-2">
            <h1 className="text-2xl font-bold tracking-tight">My CVs</h1>
            <span className="block text-sm text-muted-foreground">
              Built to pass the <b className="text-foreground">ATS</b> and land on a recruiter&rsquo;s desk.
            </span>
            <span className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
              <span className="rounded-full bg-blue-600 px-2.5 py-0.5 text-white">
                {versions.length} 3D {versions.length === 1 ? 'CV' : 'CVs'}
              </span>
              <span className="rounded-full bg-card px-2.5 py-0.5 ring-1 ring-border">{uploadItems.length} uploaded</span>
              {['#Skills', '#Keywords', '#Impact'].map((t) => (
                <span key={t} className="rounded-full px-1.5 py-0.5 text-muted-foreground">
                  {t}
                </span>
              ))}
            </span>
            {dupeCount > 0 &&
              (confirmCleanup ? (
                <span className="flex items-center gap-1.5 text-xs font-semibold">
                  Delete {dupeCount} {dupeCount === 1 ? 'copy' : 'copies'}?
                  <button
                    type="button"
                    onClick={removeDuplicates}
                    className="rounded-full bg-rose-600 px-2.5 py-1 text-white hover:brightness-110"
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmCleanup(false)}
                    className="rounded-full border border-border px-2.5 py-1 hover:bg-muted"
                  >
                    No
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmCleanup(true)}
                  className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-200 dark:bg-amber-500/15 dark:text-amber-100"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden />
                  Remove {dupeCount} {dupeCount === 1 ? 'copy' : 'copies'}
                </button>
              ))}
          </div>
          <HeroArt />
        </header>

        <Panel id="created" title="3D CVs" count={String(versions.length)} note={versions.length ? 'one for every job' : 'start here'}>
          <div className={GRID}>
            <AddTile href="/3d-cv/home" label="New 3D CV" icon={Plus} />
            {versions.map((v) => (
              <VersionTile key={v.id} version={v} duplicateOf={versions.find((o) => o.id === versionDupes.get(v.id))?.name} />
            ))}
          </div>
        </Panel>

        <Panel
          id="uploaded"
          title="Uploaded"
          count={uploads.status === 'ready' ? `${uploads.items.length}/${uploads.max}` : '…'}
          note="drop your old CV here"
        >
          {uploads.status === 'error' ? (
            <p className="text-xs text-muted-foreground">
              Could not load your files.{' '}
              <button type="button" onClick={loadUploads} className="font-semibold text-[hsl(var(--cv-primary-ink))] hover:underline">
                Try again
              </button>
            </p>
          ) : (
            <div className={GRID}>
              <AddTile href="/3d-cv/upload" label="Upload CV" icon={Upload} />
              {uploadItems.map((u) => (
                <UploadTile
                  key={u.id}
                  upload={u}
                  duplicateOf={uploadItems.find((o) => o.id === uploadDupes.get(u.id))?.name}
                  onDelete={async () => {
                    if (await deleteUpload(u.id)) {
                      toast.success('File deleted.');
                      await loadUploads();
                    }
                  }}
                />
              ))}
            </div>
          )}
        </Panel>
      </div>
    </AppShell>
  );
}

/** A 3D CV: click to open it; hover for PDF, Word, rename and delete. */
function VersionTile({ version, duplicateOf }: { version: CvVersion; duplicateOf?: string }) {
  const { updateVersion, deleteVersion } = useCv3d();
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(version.name);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const general = isGeneralJob(version.job);

  async function share(format: 'pdf' | 'word') {
    setBusy(true);
    try {
      const { doc } = planCv(version);
      const base = safeFileName(doc.name, general ? '3D-CV' : version.job.analysis.title);
      const file = format === 'pdf' ? await cvPdfFile(doc, base) : cvWordFile(doc, base);
      if ((await shareOrDownload(file, version.name)) === 'downloaded')
        toast.success(`${format === 'pdf' ? 'PDF' : 'Word file'} downloaded.`);
    } catch {
      toast.error('Could not create the file. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Tile
      icon={
        <PaperIcon
          label={general ? '3D CV' : 'JOB CV'}
          tone={general ? 'bg-blue-700' : 'bg-teal-600'}
          band={general ? 'bg-gradient-to-r from-blue-700 to-blue-500' : 'bg-gradient-to-r from-teal-600 to-emerald-500'}
          initials={initialsOf(version.profile.basic.fullName)}
        />
      }
      name={
        renaming ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim()) return;
              updateVersion(version.id, { name: name.trim() });
              setRenaming(false);
            }}
          >
            <input
              aria-label="CV name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => setRenaming(false)}
              autoFocus
              maxLength={80}
              className="w-full rounded border border-[hsl(var(--cv-primary))] bg-card px-1 py-0.5 text-center text-xs focus:outline-none"
            />
          </form>
        ) : (
          <span className="inline-flex items-center gap-1">
            {version.name.replace(/ – \d{1,2} \w{3}$/, '')}
            {version.approved && <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-600" aria-label="Approved" />}
          </span>
        )
      }
      meta={shortDate(version.createdAt)}
      badge={duplicateOf && <CopyBadge of={duplicateOf} />}
      confirming={confirmDelete}
      onConfirm={() => {
        deleteVersion(version.id);
        toast.success('CV deleted.');
      }}
      onCancel={() => setConfirmDelete(false)}
      actions={
        <>
          <TileAction label="PDF" disabled={busy} onClick={() => share('pdf')}>
            <PdfMark />
          </TileAction>
          <TileAction label="Word" disabled={busy} onClick={() => share('word')}>
            <WordMark />
          </TileAction>
          <TileAction label="Rename" onClick={() => setRenaming(true)}>
            <Pencil className="h-3.5 w-3.5" aria-hidden />
          </TileAction>
          <TileAction label="Delete" danger onClick={() => setConfirmDelete(true)}>
            <Trash2 className="h-3.5 w-3.5" aria-hidden />
          </TileAction>
        </>
      }
    >
      {/* The whole tile opens the CV, under the actions. */}
      {!renaming && <Link href={`/3d-cv/cv/${version.id}`} className="absolute inset-0 rounded-2xl" aria-label={`Open ${version.name}`} />}
    </Tile>
  );
}

/** An uploaded file: click to download it; hover to share or delete. */
function UploadTile({ upload, duplicateOf, onDelete }: { upload: UploadInfo; duplicateOf?: string; onDelete: () => void }) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const isWord = upload.kind === 'docx';

  async function fetchFile(): Promise<File | null> {
    setBusy(true);
    try {
      const res = await fetch(`/api/3d-cv/uploads/${upload.id}`, { credentials: 'include' });
      if (!res.ok) throw new Error(String(res.status));
      const blob = await res.blob();
      return new File([blob], upload.name, { type: blob.type });
    } catch {
      toast.error('Could not open that file. Please try again.');
      return null;
    } finally {
      setBusy(false);
    }
  }

  const downloadIt = async () => {
    const file = await fetchFile();
    if (file) download(file, file.name);
  };

  return (
    <Tile
      icon={
        <PaperIcon
          label={isWord ? 'DOC' : upload.kind === 'pdf' ? 'PDF' : 'IMG'}
          tone={isWord ? 'bg-sky-600' : 'bg-red-600'}
          band={isWord ? 'bg-gradient-to-r from-sky-600 to-sky-400' : 'bg-gradient-to-r from-red-600 to-rose-400'}
        />
      }
      name={<span title={upload.name}>{upload.name.replace(/\.(pdf|docx|png|jpe?g)$/i, '')}</span>}
      meta={shortDate(upload.uploadedAt)}
      badge={duplicateOf && <CopyBadge of={duplicateOf} />}
      confirming={confirmDelete}
      onConfirm={() => {
        setConfirmDelete(false);
        onDelete();
      }}
      onCancel={() => setConfirmDelete(false)}
      actions={
        <>
          <TileAction
            label={`Download ${isWord ? 'Word file' : upload.kind === 'pdf' ? 'PDF' : 'image'}`}
            disabled={busy}
            onClick={downloadIt}
          >
            {isWord ? <WordMark /> : upload.kind === 'pdf' ? <PdfMark /> : <Download className="h-3.5 w-3.5" aria-hidden />}
          </TileAction>
          <TileAction
            label="Share"
            disabled={busy}
            onClick={async () => {
              const file = await fetchFile();
              if (file && (await shareOrDownload(file, upload.name)) === 'downloaded')
                toast.success('Your browser cannot share files, so it was downloaded.');
            }}
          >
            <Share2 className="h-3.5 w-3.5" aria-hidden />
          </TileAction>
          <TileAction label="Delete" danger onClick={() => setConfirmDelete(true)}>
            <Trash2 className="h-3.5 w-3.5" aria-hidden />
          </TileAction>
        </>
      }
    >
      <button
        type="button"
        onClick={downloadIt}
        disabled={busy}
        className="absolute inset-0 rounded-2xl"
        aria-label={`Download ${upload.name}`}
      />
    </Tile>
  );
}
