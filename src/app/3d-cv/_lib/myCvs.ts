import type { CvVersion } from './cv';

/**
 * Duplicate checks for My CVs.
 *
 * Generated CVs: two versions for the same job description in the same mode are the
 * same CV made twice. The newest is kept as the original; older ones are duplicates.
 *
 * Uploaded CVs: the server never keeps the same file twice, but two files with the
 * same name and size are almost certainly one CV uploaded twice under different
 * bytes (e.g. saved again), so they are flagged too. The newest is kept.
 */

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();

/** Duplicate version id → the id of the version it duplicates. */
export function duplicateVersions(versions: CvVersion[]): Map<string, string> {
  const newestFirst = [...versions].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const firstByKey = new Map<string, string>();
  const dupes = new Map<string, string>();
  for (const v of newestFirst) {
    const key = `${v.mode}|${norm(v.job.text)}`;
    const original = firstByKey.get(key);
    if (original) dupes.set(v.id, original);
    else firstByKey.set(key, v.id);
  }
  return dupes;
}

export interface UploadInfo {
  id: string;
  name: string;
  kind?: string;
  size: number;
  uploadedAt: string;
  sha256: string;
}

/** Duplicate upload id → the id of the upload it duplicates. */
export function duplicateUploads(uploads: UploadInfo[]): Map<string, string> {
  const newestFirst = [...uploads].sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
  const firstByKey = new Map<string, string>();
  const dupes = new Map<string, string>();
  for (const u of newestFirst) {
    for (const key of [`hash|${u.sha256}`, `name|${norm(u.name)}|${u.size}`]) {
      const original = firstByKey.get(key);
      if (original && !dupes.has(u.id)) dupes.set(u.id, original);
    }
    if (!dupes.has(u.id)) {
      firstByKey.set(`hash|${u.sha256}`, u.id);
      firstByKey.set(`name|${norm(u.name)}|${u.size}`, u.id);
    }
  }
  return dupes;
}
