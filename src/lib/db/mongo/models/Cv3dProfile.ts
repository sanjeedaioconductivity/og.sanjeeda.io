import mongoose, { type Connection } from 'mongoose';
import dbConnect from '@/utils/dbConnect';

/**
 * 3D CV — one document per candidate, keyed to their portal account
 * (`userInfoId` = `sanjeedausers` primary key). Collection: `cv3d_profiles`.
 *
 * WHICH DATABASE: the Atlas cluster is shared by local development and the live
 * site, and the default `sanjeeda` database is live data. Local account ids also
 * differ from live ones, so local id 6 is a different person from live id 6.
 * Writing to `sanjeeda` from a laptop could overwrite a real candidate, so:
 *   live site (VERCEL_ENV=production)  → sanjeeda
 *   Vercel previews                    → sanjeeda_preview
 *   everything else, including local   → sanjeeda_dev
 * CV3D_MONGO_DB overrides this, for tests.
 *
 * Scores are never stored: they are calculated from the entries. Uploaded CV
 * files are not stored either.
 */

export function cv3dDatabaseName(): string {
  if (process.env.CV3D_MONGO_DB) return process.env.CV3D_MONGO_DB;
  if (process.env.VERCEL_ENV === 'production') return 'sanjeeda';
  if (process.env.VERCEL_ENV === 'preview') return 'sanjeeda_preview';
  return 'sanjeeda_dev';
}

const { Schema } = mongoose;

const Cv3dProfileSchema = new Schema(
  {
    userInfoId: { type: Number, required: true, unique: true },
    /** For finding a candidate when browsing the collection. The id is what matters. */
    email: { type: String, index: true },
    /** Goes up on every save, so a stale tab or device can't overwrite newer work. */
    revision: { type: Number, required: true, default: 1 },

    account: { type: Schema.Types.Mixed, default: null }, // Signup details: mobile, city, career stage, mentor choice
    basic: { type: Schema.Types.Mixed, default: {} },
    entries: { type: Schema.Types.Mixed, default: {} }, // { knowledge: [...], skills: [...], … } each item with values, evidence, origin
    attributes: { type: Schema.Types.Mixed, default: {} },
    startMethod: { type: String, default: null },
    extracted: { type: Boolean, default: false },
    lastRead: { type: Schema.Types.Mixed, default: null },
    mentorRequested: { type: Boolean, default: false },
    currentJob: { type: Schema.Types.Mixed, default: null },
    versions: { type: [Schema.Types.Mixed], default: [] }, // Generated CVs, with their job and profile snapshot

    /** Set once by the server, never by the browser, as the record of consent. */
    consentAt: { type: Date, default: null },
    consentVersion: { type: String, default: null },
  },
  { timestamps: true, collection: 'cv3d_profiles', minimize: false },
);

export type Cv3dProfileDoc = mongoose.InferSchemaType<typeof Cv3dProfileSchema>;

/** The 3D CV database for this environment, on the shared connection. */
export async function cv3dProfiles() {
  await dbConnect();
  const connection: Connection = mongoose.connection.useDb(cv3dDatabaseName(), { useCache: true });
  return (connection.models.Cv3dProfile as mongoose.Model<Cv3dProfileDoc>) ?? connection.model('Cv3dProfile', Cv3dProfileSchema);
}
