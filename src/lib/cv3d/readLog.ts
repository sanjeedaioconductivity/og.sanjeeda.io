import { createHash } from 'crypto';
import { cv3dReadCache, cv3dReads } from '@/lib/db/mongo/models/Cv3dRead';

/**
 * Upload limit, read log and result cache for CV reading. See Cv3dRead.ts for
 * what is stored and for how long. None of it stores CV text or files.
 */

/**
 * Bump this whenever the CV reader changes how it reads (heading rules, mapping,
 * the AI prompt), so cached results from the old reader are not served.
 */
export const READER_VERSION = '2026-11-12';

export const MAX_READS_PER_HOUR = 10;
const HOUR_MS = 60 * 60 * 1000;

/** One key per exact set of files, reader version and method. */
export function cacheKey(files: Buffer[], method: 'ai' | 'headings'): string {
  const hash = createHash('sha256');
  hash.update(`${READER_VERSION}|${method}|`);
  // Order-independent: the same CVs picked in a different order are the same read.
  for (const digest of files.map((b) => createHash('sha256').update(b).digest('hex')).sort()) hash.update(digest);
  return hash.digest('hex');
}

/** Reads started in the last hour, failed ones included: each one may have cost money. */
export async function readsInLastHour(userInfoId: number): Promise<number> {
  const reads = await cv3dReads();
  return reads.countDocuments({ userInfoId, at: { $gt: new Date(Date.now() - HOUR_MS) }, method: { $ne: 'cache' } });
}

export async function startRead(userInfoId: number, files: { kind: string; size: number }[]): Promise<string> {
  const reads = await cv3dReads();
  const doc = await reads.create({ userInfoId, files });
  return String(doc._id);
}

/** Records how a read ended. Never throws: a logging problem must not fail the upload. */
export async function finishRead(id: string, result: { outcome: string; method?: string | null; ms: number; counts?: unknown }) {
  try {
    const reads = await cv3dReads();
    await reads.updateOne({ _id: id }, { $set: { outcome: result.outcome, method: result.method ?? null, ms: result.ms, counts: result.counts ?? null } });
  } catch (error) {
    console.error('3D CV read log failed', error instanceof Error ? error.name : 'unknown');
  }
}

/** Logs a read served from the cache. Never throws. */
export async function logCachedRead(userInfoId: number, files: { kind: string; size: number }[], counts: unknown) {
  try {
    const reads = await cv3dReads();
    await reads.create({ userInfoId, files, outcome: 'ok', method: 'cache', ms: 0, counts });
  } catch (error) {
    console.error('3D CV read log failed', error instanceof Error ? error.name : 'unknown');
  }
}

export async function cachedRead(userInfoId: number, key: string): Promise<Record<string, unknown> | null> {
  try {
    const cache = await cv3dReadCache();
    const hit = await cache.findOne({ userInfoId, key }).lean();
    return (hit?.body as Record<string, unknown>) ?? null;
  } catch {
    return null; // A cache problem only means reading the file again.
  }
}

export async function saveRead(userInfoId: number, key: string, body: Record<string, unknown>) {
  try {
    const cache = await cv3dReadCache();
    await cache.updateOne({ userInfoId, key }, { $set: { body, at: new Date() } }, { upsert: true });
  } catch (error) {
    console.error('3D CV read cache failed', error instanceof Error ? error.name : 'unknown');
  }
}

/** Item counts per dimension from a mapped read: what the log keeps instead of content. */
export function countsOf(body: Record<string, unknown>): Record<string, number> {
  const counts: Record<string, number> = {};
  const entries = body.entries as Record<string, unknown[]> | undefined;
  for (const [dimension, items] of Object.entries(entries ?? {})) if (Array.isArray(items)) counts[dimension] = items.length;
  for (const key of ['rejected', 'unverified'] as const) if (typeof body[key] === 'number') counts[key] = body[key] as number;
  return counts;
}
