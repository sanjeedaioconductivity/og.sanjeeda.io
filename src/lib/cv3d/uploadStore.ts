import { createHash } from 'crypto';
import { Readable } from 'stream';
import mongoose from 'mongoose';
import { GridFSBucket, ObjectId } from 'mongodb';
import dbConnect from '@/utils/dbConnect';
import { cv3dDatabaseName } from '@/lib/db/mongo/models/Cv3dProfile';
import type { CvKind } from './readCv';

/**
 * The CV files a candidate uploaded, kept so they can find, download, share and
 * delete them under My CVs.
 *
 * Stored in a GridFS bucket `cv3d_uploads`, in the 3D CV database for this
 * environment (see Cv3dProfile.ts), one file per upload, tagged with the owner's
 * account id and a SHA-256 of the bytes. The same file uploaded again is not stored
 * twice. Only the owner can list, open or delete their files, and "Clear my data"
 * deletes them all.
 */

const BUCKET = 'cv3d_uploads';
/** Enough for several CV versions; beyond this the candidate deletes old ones first. */
export const MAX_STORED_UPLOADS = 10;

export const CONTENT_TYPES: Record<CvKind, string> = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  png: 'image/png',
  jpeg: 'image/jpeg',
};

export interface StoredUpload {
  id: string;
  name: string;
  kind: CvKind;
  size: number;
  uploadedAt: string;
  sha256: string;
}

type FileDoc = {
  _id: ObjectId;
  filename: string;
  length: number;
  uploadDate: Date;
  metadata?: { userInfoId?: number; sha256?: string; kind?: CvKind };
};

async function bucket(): Promise<GridFSBucket> {
  await dbConnect();
  const db = mongoose.connection.useDb(cv3dDatabaseName(), { useCache: true }).db;
  if (!db) throw new Error('Database not connected.');
  return new GridFSBucket(db, { bucketName: BUCKET });
}

const toUpload = (f: FileDoc): StoredUpload => ({
  id: String(f._id),
  name: f.filename,
  kind: f.metadata?.kind ?? 'pdf',
  size: f.length,
  uploadedAt: f.uploadDate.toISOString(),
  sha256: f.metadata?.sha256 ?? '',
});

/** A safe display name: no folders, no control characters, a sensible length. */
export function cleanFileName(name: string, kind: CvKind): string {
  const base = (name.split(/[\\/]/).pop() ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 120);
  return base || `cv.${kind === 'jpeg' ? 'jpg' : kind}`;
}

export async function listUploads(userInfoId: number): Promise<StoredUpload[]> {
  const b = await bucket();
  const files = (await b.find({ 'metadata.userInfoId': userInfoId }).sort({ uploadDate: -1 }).toArray()) as unknown as FileDoc[];
  return files.map(toUpload);
}

export type StoreResult = 'saved' | 'already_saved' | 'storage_full';

/** Keeps each uploaded file once per candidate. Never throws: a storage problem must not fail the CV read. */
export async function storeUploads(userInfoId: number, files: { name: string; kind: CvKind; bytes: Buffer }[]): Promise<StoreResult[]> {
  try {
    const b = await bucket();
    const results: StoreResult[] = [];
    for (const file of files) {
      const sha256 = createHash('sha256').update(file.bytes).digest('hex');
      const existing = await b.find({ 'metadata.userInfoId': userInfoId, 'metadata.sha256': sha256 }).limit(1).toArray();
      if (existing.length > 0) {
        results.push('already_saved');
        continue;
      }
      const count = (await b.find({ 'metadata.userInfoId': userInfoId }).toArray()).length;
      if (count >= MAX_STORED_UPLOADS) {
        results.push('storage_full');
        continue;
      }
      await new Promise<void>((resolve, reject) => {
        const upload = b.openUploadStream(cleanFileName(file.name, file.kind), {
          metadata: { userInfoId, sha256, kind: file.kind, contentType: CONTENT_TYPES[file.kind] },
        });
        Readable.from(file.bytes).pipe(upload).on('finish', () => resolve()).on('error', reject);
      });
      results.push('saved');
    }
    return results;
  } catch (error) {
    console.error('3D CV upload storage failed', error instanceof Error ? error.name : 'unknown');
    return files.map(() => 'storage_full' as const);
  }
}

/** The file, if it exists and belongs to this candidate. */
export async function openUpload(userInfoId: number, id: string): Promise<{ upload: StoredUpload; bytes: Buffer } | null> {
  if (!ObjectId.isValid(id)) return null;
  const b = await bucket();
  const [file] = (await b.find({ _id: new ObjectId(id), 'metadata.userInfoId': userInfoId }).toArray()) as unknown as FileDoc[];
  if (!file) return null;
  const chunks: Buffer[] = [];
  for await (const chunk of b.openDownloadStream(file._id)) chunks.push(chunk as Buffer);
  return { upload: toUpload(file), bytes: Buffer.concat(chunks) };
}

/** Deletes one of this candidate's files. False when there was nothing of theirs to delete. */
export async function deleteUpload(userInfoId: number, id: string): Promise<boolean> {
  if (!ObjectId.isValid(id)) return false;
  const b = await bucket();
  const [file] = await b.find({ _id: new ObjectId(id), 'metadata.userInfoId': userInfoId }).toArray();
  if (!file) return false;
  await b.delete(file._id);
  return true;
}

/** "Clear my data": deletes every file this candidate uploaded. */
export async function deleteAllUploads(userInfoId: number): Promise<number> {
  const b = await bucket();
  const files = await b.find({ 'metadata.userInfoId': userInfoId }).toArray();
  for (const f of files) await b.delete(f._id);
  return files.length;
}
