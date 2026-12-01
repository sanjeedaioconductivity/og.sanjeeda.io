import Anthropic from '@anthropic-ai/sdk';
import { NextRequest, NextResponse } from 'next/server';
import { resolveAuthedUser } from '@/lib/offerguide/identity';
import { readCvByHeadings } from '@/lib/cv3d/headingReader';
import { mapExtraction } from '@/lib/cv3d/mapExtraction';
import { CvReadError, detectKind, readCvWithClaude, textOf, type CvFile } from '@/lib/cv3d/readCv';
import {
  MAX_READS_PER_HOUR,
  cacheKey,
  cachedRead,
  countsOf,
  finishRead,
  logCachedRead,
  readsInLastHour,
  saveRead,
  startRead,
} from '@/lib/cv3d/readLog';
import { storeUploads } from '@/lib/cv3d/uploadStore';

export const runtime = 'nodejs';
export const maxDuration = 60; // Vercel Hobby's ceiling. Claude's own timeout sits just inside it.

const MAX_FILES = 3;
/** Vercel rejects request bodies over about 4.5 MB, before this code runs. */
const MAX_TOTAL_BYTES = 4 * 1024 * 1024;

const fail = (code: string, status: number) => NextResponse.json({ code }, { status });

/**
 * POST /api/3d-cv/extract: reads 1–3 CVs and returns profile entries to review.
 * Claude does the reading when a key is set. With no key, or if Claude fails, the
 * free heading rules take over for files that have text.
 *
 * Built for many uploads (see readLog.ts):
 *   - the same files read again by the same candidate come from the cache: instant and free
 *   - otherwise each account gets MAX_READS_PER_HOUR reads an hour, counted in MongoDB so the
 *     limit holds across every server copy (each read can cost money, and an account needs no
 *     email check)
 *   - every read is logged with its method, time and item counts, never the CV's content
 *   - the files themselves are kept under My CVs (uploadStore.ts), once per file
 */
export async function POST(req: NextRequest) {
  const userId = resolveAuthedUser(req);
  if (userId === null) return fail('not_signed_in', 401);

  const form = await req.formData().catch(() => null);
  const uploads = (form?.getAll('files') ?? []).filter((f): f is File => f instanceof File);
  if (uploads.length === 0 || uploads.length > MAX_FILES) return fail('bad_files', 400);
  if (uploads.reduce((sum, f) => sum + f.size, 0) > MAX_TOTAL_BYTES) return fail('too_large', 413);

  const files: CvFile[] = [];
  const names: string[] = [];
  for (const upload of uploads) {
    const bytes = Buffer.from(await upload.arrayBuffer());
    const kind = detectKind(bytes);
    if (!kind) return fail('bad_files', 400);
    files.push({ kind, bytes });
    names.push(upload.name);
  }
  // Keep the files under My CVs (once each), and say how that went. Never fails the read.
  const keep = () => storeUploads(userId, files.map((f, i) => ({ name: names[i], kind: f.kind, bytes: f.bytes })));
  const fileInfo = files.map((f) => ({ kind: f.kind, size: f.bytes.length }));

  const aiAvailable = !!process.env.ANTHROPIC_API_KEY;
  const key = cacheKey(
    files.map((f) => f.bytes),
    aiAvailable ? 'ai' : 'headings',
  );
  const cached = await cachedRead(userId, key);
  if (cached) {
    const [, stored] = await Promise.all([logCachedRead(userId, fileInfo, countsOf(cached)), keep()]);
    return NextResponse.json({ ...cached, stored });
  }

  const used = await readsInLastHour(userId).catch(() => 0); // If the count fails, read rather than block.
  if (used >= MAX_READS_PER_HOUR) return fail('rate_limited', 429);

  const started = Date.now();
  const readId = await startRead(userId, fileInfo).catch(() => null);
  const finish = async (outcome: string, method: string | null, body?: Record<string, unknown>) => {
    if (readId) await finishRead(readId, { outcome, method, ms: Date.now() - started, counts: body ? countsOf(body) : null });
  };
  const success = async (body: Record<string, unknown>, method: 'ai' | 'headings') => {
    const [, , stored] = await Promise.all([finish('ok', method, body), saveRead(userId, key, body), keep()]);
    return NextResponse.json({ ...body, stored });
  };
  const failure = async (code: string, status: number) => {
    await finish(code, null);
    return fail(code, status);
  };

  const texts = await Promise.all(files.map(textOf)).catch(() => null);
  if (!texts) return failure('unreadable', 422); // A zip that isn't really a Word file.

  const readable = texts.filter((t): t is string => t !== null);
  const byHeadings = () => success({ ...mapExtraction(readCvByHeadings(readable), texts), method: 'headings' }, 'headings');

  if (!aiAvailable) {
    return readable.length > 0 ? byHeadings() : failure('not_configured', 503);
  }

  try {
    const extraction = await readCvWithClaude(files, texts);
    return success({ ...mapExtraction(extraction, texts), method: 'ai' }, 'ai');
  } catch (error) {
    console.error('3D CV AI reading failed', error instanceof Error ? error.name : 'unknown');
    if (readable.length > 0) return byHeadings();
    // Scans and photos have no text for the heading rules, so these reach the candidate.
    if (error instanceof CvReadError) return failure(error.code, 422);
    if (error instanceof Anthropic.APIConnectionTimeoutError) return failure('timeout', 504);
    if (error instanceof Anthropic.RateLimitError) return failure('busy', 503);
    if (error instanceof Anthropic.BadRequestError) return failure('unreadable', 422);
    return failure('failed', 500);
  }
}
