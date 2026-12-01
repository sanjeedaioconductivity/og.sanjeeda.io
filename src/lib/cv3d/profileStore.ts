import { z } from 'zod';
import { cv3dProfiles } from '@/lib/db/mongo/models/Cv3dProfile';

/**
 * Saves a candidate's 3D CV profile against their portal account, as one
 * MongoDB document (see models/Cv3dProfile.ts for which database). The database
 * is the main copy; the browser only holds what is on screen.
 *
 * A save replaces the whole profile, guarded by `revision`: a tab or device
 * holding an older copy gets a conflict instead of overwriting newer work. Every
 * query is scoped by the user id from the session, never by the request body.
 */

/** Bump when the consent wording on the signup page changes. */
export const CONSENT_VERSION = '2026-11';

const DIMENSIONS = ['knowledge', 'skills', 'projects', 'education', 'certifications', 'trainings', 'experience', 'exposure'] as const;

const MAX_ENTRIES_PER_DIMENSION = 200;
const MAX_VERSIONS = 50;
export const MAX_BODY_BYTES = 2 * 1024 * 1024;

const entrySchema = z.object({
  id: z.string().min(1).max(64),
  values: z.record(z.string(), z.string().max(10_000)),
  evidence: z.object({ name: z.string().max(500), size: z.number(), kind: z.enum(['file', 'link']) }).nullable(),
  origin: z.object({ quote: z.string().max(5_000), verified: z.boolean(), confirmed: z.boolean() }).optional(),
});

const entriesSchema = z.array(entrySchema).max(MAX_ENTRIES_PER_DIMENSION);

export const profileStateSchema = z.object({
  account: z.looseObject({}).nullable(),
  startMethod: z.enum(['upload', 'manual', 'mentor', 'skip']).nullable(),
  extracted: z.boolean(),
  lastRead: z.looseObject({}).nullable(),
  basic: z.looseObject({}),
  entries: z.object(Object.fromEntries(DIMENSIONS.map((d) => [d, entriesSchema])) as Record<(typeof DIMENSIONS)[number], typeof entriesSchema>),
  attributes: z.record(z.string(), z.looseObject({})),
  mentorRequested: z.boolean(),
  currentJob: z.looseObject({}).nullable(),
  versions: z.array(z.looseObject({ id: z.string().min(1).max(64), expiresAt: z.string().nullable().optional() })).max(MAX_VERSIONS),
});

export type ProfileState = z.infer<typeof profileStateSchema>;

const STATE_FIELDS = [
  'account', 'startMethod', 'extracted', 'lastRead', 'basic', 'entries', 'attributes', 'mentorRequested', 'currentJob', 'versions',
] as const;

export interface LoadedProfile {
  revision: number;
  state: ProfileState | null;
}

/** The saved profile, or `state: null` when this account hasn't got one yet. */
export async function loadProfile(userInfoId: number): Promise<LoadedProfile> {
  const Profiles = await cv3dProfiles();
  const doc = await Profiles.findOne({ userInfoId }).lean();
  if (!doc) return { revision: 0, state: null };

  const state = Object.fromEntries(STATE_FIELDS.map((key) => [key, doc[key] ?? null])) as Record<string, unknown>;
  return {
    revision: doc.revision,
    state: {
      ...state,
      entries: { ...Object.fromEntries(DIMENSIONS.map((d) => [d, []])), ...(doc.entries as object) },
      basic: doc.basic ?? {},
      attributes: doc.attributes ?? {},
      versions: doc.versions ?? [],
      extracted: doc.extracted ?? false,
      mentorRequested: doc.mentorRequested ?? false,
    } as unknown as ProfileState,
  };
}

/** The browser only says consent was ticked. The time and wording version are ours. */
const hasConsented = (state: ProfileState) => state.account?.consent === true;

export type SaveResult = { ok: true; revision: number } | { ok: false; conflict: true };

export async function saveProfile(userInfoId: number, baseRevision: number, state: ProfileState, email = ''): Promise<SaveResult> {
  const Profiles = await cv3dProfiles();
  const fields = Object.fromEntries(STATE_FIELDS.map((key) => [key, state[key]]));

  if (baseRevision === 0) {
    try {
      await Profiles.create({
        ...fields,
        userInfoId,
        email,
        revision: 1,
        ...(hasConsented(state) && { consentAt: new Date(), consentVersion: CONSENT_VERSION }),
      });
      return { ok: true, revision: 1 };
    } catch (error) {
      // Two first saves at once: the second loses the race for the unique userInfoId.
      if ((error as { code?: number }).code === 11000) return { ok: false, conflict: true };
      throw error;
    }
  }

  const updated = await Profiles.findOneAndUpdate(
    { userInfoId, revision: baseRevision },
    { $set: { ...fields, email }, $inc: { revision: 1 } },
    { new: true, projection: { revision: 1 } },
  ).lean();
  if (!updated) return { ok: false, conflict: true };

  // Consent is recorded once and survives a profile reset, as the audit record.
  if (hasConsented(state)) {
    await Profiles.updateOne({ userInfoId, consentAt: null }, { $set: { consentAt: new Date(), consentVersion: CONSENT_VERSION } });
  }
  return { ok: true, revision: updated.revision };
}
