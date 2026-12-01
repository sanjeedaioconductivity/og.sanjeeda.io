import mongoose, { type Connection } from 'mongoose';
import dbConnect from '@/utils/dbConnect';
import { cv3dDatabaseName } from './Cv3dProfile';

/**
 * 3D CV reading records, in the same database as the profiles (see Cv3dProfile.ts
 * for which database that is).
 *
 * `cv3d_reads` — one document per CV read: who, when, which method, how long,
 *   how many items came out, and why it failed. Never the CV's text or the items
 *   themselves. It drives the hourly upload limit (shared by every server copy,
 *   unlike a counter in memory) and shows how well reading works across all users.
 *   Kept 90 days.
 *
 * `cv3d_read_cache` — the result of a read, per candidate and per exact set of
 *   files (a SHA-256 of their bytes), so uploading the same CV again is instant and
 *   costs nothing. The key also holds the reader version and method, so a fix to the
 *   reader or adding an AI key reads the file afresh. Kept 7 days. It holds the same
 *   items the candidate's profile already has; the files themselves are never stored.
 */

const { Schema } = mongoose;

const ReadSchema = new Schema(
  {
    userInfoId: { type: Number, required: true },
    at: { type: Date, required: true, default: () => new Date() },
    /** 'started' until the read finishes, then 'ok' or the error code. */
    outcome: { type: String, required: true, default: 'started' },
    method: { type: String, default: null }, // 'ai' | 'headings' | 'cache'
    ms: { type: Number, default: null },
    files: { type: [{ kind: String, size: Number, _id: false }], default: [] },
    /** Items found per dimension, and how many were dropped or unverified. */
    counts: { type: Schema.Types.Mixed, default: null },
  },
  { collection: 'cv3d_reads', minimize: false, versionKey: false },
);
ReadSchema.index({ userInfoId: 1, at: -1 });
ReadSchema.index({ at: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });

const CacheSchema = new Schema(
  {
    userInfoId: { type: Number, required: true },
    key: { type: String, required: true },
    at: { type: Date, required: true, default: () => new Date() },
    body: { type: Schema.Types.Mixed, required: true },
  },
  { collection: 'cv3d_read_cache', minimize: false, versionKey: false },
);
CacheSchema.index({ userInfoId: 1, key: 1 }, { unique: true });
CacheSchema.index({ at: 1 }, { expireAfterSeconds: 7 * 24 * 60 * 60 });

export type Cv3dReadDoc = mongoose.InferSchemaType<typeof ReadSchema>;
export type Cv3dReadCacheDoc = mongoose.InferSchemaType<typeof CacheSchema>;

async function db(): Promise<Connection> {
  await dbConnect();
  return mongoose.connection.useDb(cv3dDatabaseName(), { useCache: true });
}

export async function cv3dReads() {
  const c = await db();
  return (c.models.Cv3dRead as mongoose.Model<Cv3dReadDoc>) ?? c.model('Cv3dRead', ReadSchema);
}

export async function cv3dReadCache() {
  const c = await db();
  return (c.models.Cv3dReadCache as mongoose.Model<Cv3dReadCacheDoc>) ?? c.model('Cv3dReadCache', CacheSchema);
}
