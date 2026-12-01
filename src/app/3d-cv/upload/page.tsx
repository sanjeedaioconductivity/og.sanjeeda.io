'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CloudUpload, FileImage, FileText, Link2, Loader2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import AppShell from '../_components/AppShell';
import { Action, SafeNote } from '../_components/ui';
import type { ProfileFromCv } from '@/lib/cv3d/mapExtraction';
import { useCv3d, type UploadItem } from '../_lib/store';

/**
 * Screen 4 — Upload Existing CV.
 *
 * Rules from the concept doc: up to 3 old CVs at a time, duplicates are
 * rejected (the LinkedIn URL import was removed on request), and the candidate sees what they
 * added before extraction runs.
 *
 * Files are sent to /api/3d-cv/extract, which reads them and keeps one copy of each
 * under My CVs (see uploadStore.ts), where the candidate can delete it. The browser
 * remembers only their name and size, so the File objects live in a ref and a
 * reload means adding the file again. Old .doc files are not accepted: nothing here
 * can convert them.
 *
 * Desktop layout: a centred heading, then two columns. Left: the drop zone and
 * the supported formats. Right: what is queued and the call
 * to action. On phones the columns stack.
 */

const MAX_SLOTS = 3;
/** All files together: they travel in one request, and Vercel caps that at about 4.5 MB. */
const MAX_TOTAL_BYTES = 4 * 1024 * 1024;
const ACCEPT = '.pdf,.docx,.jpg,.jpeg,.png';
const ACCEPT_RE = /\.(pdf|docx|jpe?g|png)$/i;

const READ_ERRORS: Record<string, string> = {
  not_signed_in: 'Your session has ended. Please log in again, then add your CV.',
  rate_limited: 'You have read several CVs in the last hour. Please try again later.',
  too_large: 'Your files are too large. Please keep them under 4 MB in total.',
  bad_files: 'Please upload a PDF, Word (.docx), JPG or PNG file.',
  timeout: 'Reading your CV took too long. Please try again.',
  busy: 'Our CV reader is busy. Please try again in a minute.',
  too_long: 'This CV is too long to read in one go. Please try a shorter version.',
  refused: 'We could not read this file. Please try a different copy of your CV.',
  unreadable: 'We could not read this file. It may be damaged or password protected.',
  failed: 'Something went wrong while reading your CV. Please try again.',
};

const FORMATS = [
  { label: 'PDF', cls: 'text-red-600 dark:text-red-300' },
  { label: 'DOCX', cls: 'text-sky-600 dark:text-sky-300' },
  { label: 'JPG/PNG', cls: 'text-sky-600 dark:text-sky-300' },
  { label: 'LinkedIn PDF', cls: 'text-foreground' },
];

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default function UploadPage() {
  const router = useRouter();
  const { state, setUploads, runExtraction, applyCvProfile, hydrated } = useCv3d();
  const filesRef = useRef(new Map<string, File>());
  const uploads = state.uploads;
  const [dragging, setDragging] = useState(false);
  const [extracting, setExtracting] = useState(false);
  // Image previews live only in memory for this visit; object URLs can't be persisted.
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const inputRef = useRef<HTMLInputElement>(null);

  const thumbsRef = useRef(thumbs);
  useEffect(() => {
    thumbsRef.current = thumbs;
  }, [thumbs]);
  useEffect(() => () => Object.values(thumbsRef.current).forEach((u) => URL.revokeObjectURL(u)), []);

  const slotsLeft = MAX_SLOTS - uploads.length;

  function addFiles(list: FileList | null) {
    if (!list) return;
    const next = [...uploads];
    const newThumbs: Record<string, string> = {};
    let totalBytes = uploads.reduce((sum, u) => sum + u.size, 0);
    for (const file of Array.from(list)) {
      if (next.length >= MAX_SLOTS) {
        toast.error(`You can upload up to ${MAX_SLOTS} CVs at a time.`);
        break;
      }
      if (!ACCEPT_RE.test(file.name)) {
        toast.error(`${file.name}: please upload a PDF, Word (.docx) or image file.`);
        continue;
      }
      if (totalBytes + file.size > MAX_TOTAL_BYTES) {
        toast.error(`${file.name} is too large. Your files must be under 4 MB in total.`);
        continue;
      }
      if (next.some((u) => u.kind === 'file' && u.name === file.name && u.size === file.size)) {
        toast.error(`${file.name} is already added.`);
        continue;
      }
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      next.push({ id, kind: 'file', name: file.name, size: file.size });
      filesRef.current.set(id, file);
      totalBytes += file.size;
      if (/\.(jpe?g|png)$/i.test(file.name)) newThumbs[id] = URL.createObjectURL(file);
    }
    setUploads(next);
    if (Object.keys(newThumbs).length) setThumbs((t) => ({ ...t, ...newThumbs }));
  }

  function remove(item: UploadItem) {
    setUploads(uploads.filter((u) => u.id !== item.id));
    filesRef.current.delete(item.id);
    if (thumbs[item.id]) {
      URL.revokeObjectURL(thumbs[item.id]);
      setThumbs((t) => Object.fromEntries(Object.entries(t).filter(([id]) => id !== item.id)));
    }
  }

  async function extract() {
    const ready = uploads.filter((u) => filesRef.current.has(u.id));
    if (ready.length < uploads.length) {
      setUploads(ready);
      toast.error('Please add your CV again. Files are not kept once you leave this page.');
      return;
    }

    setExtracting(true);
    try {
      const body = new FormData();
      ready.forEach((u) => body.append('files', filesRef.current.get(u.id)!));
      const res = await fetch('/api/3d-cv/extract', { method: 'POST', body });

      if (res.ok) {
        applyCvProfile((await res.json()) as ProfileFromCv);
        router.push('/3d-cv/review');
        return;
      }
      const { code } = (await res.json().catch(() => ({ code: res.status === 413 ? 'too_large' : 'failed' }))) as { code: string };
      if (code === 'not_configured') {
        runExtraction();
        router.push('/3d-cv/review');
        return;
      }
      toast.error(READ_ERRORS[code] ?? READ_ERRORS.failed);
    } catch {
      toast.error(READ_ERRORS.failed);
    } finally {
      setExtracting(false);
    }
  }

  return (
    <AppShell page tabs>
      <div className="[--cv-primary:222_77%_40%] [--cv-primary-ink:222_77%_40%] [--cv-primary-soft:224_100%_96%] dark:[--cv-primary:222_70%_55%] dark:[--cv-primary-ink:220_100%_78%] dark:[--cv-primary-soft:222_40%_26%]">
        <header className="mx-auto max-w-2xl text-center">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Upload your existing CV</h1>
          <p className="mt-2 text-sm text-muted-foreground sm:text-base">
            We will read your CV and organize your information into your 3D profile. You can review and edit everything before using it.
          </p>
        </header>

        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_26rem] lg:items-start">
          <div className="min-w-0">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                addFiles(e.dataTransfer.files);
              }}
              className={`flex min-h-[18rem] flex-col items-center justify-center rounded-3xl border-2 border-dashed px-4 py-10 text-center transition ${
                dragging ? 'border-[hsl(var(--cv-primary))] bg-[hsl(var(--cv-primary-soft))]' : 'border-[hsl(var(--cv-primary)/0.45)] bg-card'
              }`}
            >
              <CloudUpload className="h-12 w-12 text-[hsl(var(--cv-primary-ink))]" aria-hidden />
              <p className="mt-3 text-base font-medium">Drag and drop your CV here</p>
              <p className="my-2 text-xs text-muted-foreground">or</p>
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={slotsLeft <= 0}
                className="rounded-full bg-[hsl(var(--cv-primary))] px-8 py-2.5 text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Browse Files
              </button>
              <input
                ref={inputRef}
                type="file"
                accept={ACCEPT}
                multiple
                className="sr-only"
                onChange={(e) => {
                  addFiles(e.target.files);
                  e.target.value = '';
                }}
              />
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
              <span className="text-xs font-semibold text-muted-foreground">Supported formats</span>
              <ul className="flex flex-wrap items-center gap-2">
                {FORMATS.map((f) => (
                  <li
                    key={f.label}
                    className={`inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium ${f.cls}`}
                  >
                    {f.label === 'JPG/PNG' ? <FileImage className="h-3.5 w-3.5" aria-hidden /> : <FileText className="h-3.5 w-3.5" aria-hidden />}
                    {f.label}
                  </li>
                ))}
              </ul>
            </div>

            <p className="mt-3 text-center text-xs text-muted-foreground" aria-live="polite">
              {hydrated &&
                (slotsLeft > 0
                  ? `You can upload up to ${MAX_SLOTS} CVs. ${slotsLeft === MAX_SLOTS ? 'All' : slotsLeft} ${slotsLeft === 1 ? 'slot' : 'slots'} available.`
                  : `All ${MAX_SLOTS} slots are used. Remove one to add another.`)}
            </p>
          </div>

          <div className="min-w-0 space-y-4">
            {uploads.length > 0 && (
              <section>
                <h2 className="mb-2 text-sm font-semibold">Ready to extract ({uploads.length})</h2>
                <ul className="space-y-2">
                  {uploads.map((u) => (
                    <li key={u.id} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-2.5">
                      {thumbs[u.id] ? (
                        // eslint-disable-next-line @next/next/no-img-element -- local object URL preview
                        <img src={thumbs[u.id]} alt="" className="h-9 w-9 rounded-md object-cover" />
                      ) : (
                        <span className="flex h-9 w-9 items-center justify-center rounded-md bg-muted text-muted-foreground">
                          {u.kind === 'linkedin' ? <Link2 className="h-4 w-4" aria-hidden /> : <FileText className="h-4 w-4" aria-hidden />}
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{u.name}</p>
                        <p className="text-xs text-muted-foreground">{u.kind === 'linkedin' ? 'LinkedIn profile' : formatSize(u.size)}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => remove(u)}
                        aria-label={`Remove ${u.name}`}
                        className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                      >
                        <X className="h-4 w-4" aria-hidden />
                      </button>
                    </li>
                  ))}
                </ul>
                {uploads.length > 1 && <p className="mt-2 text-xs text-muted-foreground">We will merge these into one profile.</p>}
              </section>
            )}

            <Action look="cta" onClick={extract} disabled={uploads.length === 0 || extracting} className="rounded-full py-2.5 text-sm">
              {extracting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  Organizing into 9 dimensions…
                </>
              ) : (
                'Build My 3D Profile from CV'
              )}
            </Action>

            <SafeNote>
              To read your CV, we may send it securely to Anthropic, our AI provider. We keep a copy of your file in My CVs so you can download or share it; you can delete it there at any time. You check and confirm everything we find before it is used in any CV.
            </SafeNote>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
