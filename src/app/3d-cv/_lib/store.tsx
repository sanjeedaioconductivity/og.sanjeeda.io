'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { useAuth } from '@/lib/portal/AuthProvider';
import type { CareerStage, DimensionId } from './dimensions';
import { completionPercent } from './dimensions';
import {
  EMPTY_ATTRIBUTES,
  EMPTY_ENTRIES,
  scoreOf,
  type AttributeName,
  type Attributes,
  type AttributeValue,
  type EntriesByDimension,
  type Entry,
  type ListDimensionId,
  newId,
} from './entries';
import type { ProfileFromCv } from '@/lib/cv3d/mapExtraction';
import { clearSampleAttributes, mergeBasicField, mergeEntries } from './mergeProfile';
import { isSampleEntry, SAMPLE_BASIC_PROFILE, sampleExtracted, sampleExtras } from './sample';
import { makeVersion, type CvVersion, type SectionChoices } from './cv';
import { GENERAL_JOB, isGeneralJob, type JobDescription } from './jobs';
import type { CvMode, ProfileSnapshot } from './matching';

/**
 * The candidate's profile on screen. The database is the main copy
 * (/api/3d-cv/profile, one profile per portal account): this loads it on login,
 * saves shortly after each change, and clears it on logout or a change of account.
 * Nothing is kept in browser storage, so a shared computer can't show one
 * candidate's data to the next. Scores are always calculated, never saved.
 */

export type StartMethod = 'upload' | 'manual' | 'mentor' | 'skip';

export interface Account {
  fullName: string;
  email: string;
  mobile: string;
  city: string;
  careerStage: CareerStage | '';
  signupMethod: 'email' | 'google' | 'linkedin' | 'otp';
  wantsMentor: boolean;
  /** Ticked at signup. The server records the time and the wording version. */
  consent?: boolean;
}

export interface UploadItem {
  id: string;
  kind: 'file' | 'linkedin';
  name: string;
  /** Bytes for files; 0 for a LinkedIn URL. */
  size: number;
}

export interface BasicProfile {
  fullName: string;
  title: string;
  email: string;
  mobile: string;
  city: string;
  linkedin: string;
  portfolio: string;
  careerStage: CareerStage | '';
  jobFamilies: string[];
  preferredLocation: string;
  confirmed: boolean;
}

export interface Cv3dState {
  account: Account | null;
  startMethod: StartMethod | null;
  uploads: UploadItem[];
  extracted: boolean;
  /** What the last CV reading produced; null until a CV has actually been read. */
  lastRead: Pick<ProfileFromCv, 'found' | 'rejected' | 'unverified' | 'method'> | null;
  basic: BasicProfile;
  entries: EntriesByDimension;
  attributes: Attributes;
  mentorRequested: boolean;
  /** The job description being tailored for, before a CV is generated from it. */
  currentJob: JobDescription | null;
  versions: CvVersion[];
}

/** Profiles used to live here. Read once for a matching account, then removed. */
const LEGACY_STORAGE_KEY = 'sanjeeda.3dcv.v2';

const SAVE_DELAY_MS = 600;
const SAVE_RETRY_MS = 5_000;
/** Browsers cap a keepalive request at 64 KB. */
const KEEPALIVE_LIMIT = 60_000;

const PUBLIC_PATHS = ['/3d-cv', '/3d-cv/signup', '/3d-cv/login'];

interface ProfileResponse {
  userId: number;
  email: string;
  revision: number;
  state: Partial<Cv3dState> | null;
}

const EMPTY_BASIC: BasicProfile = {
  fullName: '',
  title: '',
  email: '',
  mobile: '',
  city: '',
  linkedin: '',
  portfolio: '',
  careerStage: '',
  jobFamilies: [],
  preferredLocation: '',
  confirmed: false,
};

const INITIAL: Cv3dState = {
  account: null,
  startMethod: null,
  uploads: [],
  extracted: false,
  lastRead: null,
  basic: EMPTY_BASIC,
  entries: EMPTY_ENTRIES,
  attributes: EMPTY_ATTRIBUTES,
  mentorRequested: false,
  currentJob: null,
  versions: [],
};

/** Everything saved to the account. Uploads are left out: their files only exist on this page. */
function serialize(state: Cv3dState): string {
  const { uploads, ...saved } = state;
  void uploads;
  return JSON.stringify(saved);
}

function fromServer(saved: Partial<Cv3dState>): Cv3dState {
  return {
    ...INITIAL,
    ...saved,
    basic: { ...EMPTY_BASIC, ...saved.basic },
    entries: { ...EMPTY_ENTRIES, ...saved.entries },
    attributes: { ...EMPTY_ATTRIBUTES, ...saved.attributes },
    versions: saved.versions ?? [],
    currentJob: saved.currentJob ?? null,
  };
}

/**
 * A profile from before accounts held this data. It is moved to the account only
 * when its email matches, so a shared browser can't hand one candidate's profile
 * to the next. Sample data is left behind.
 */
function adoptLegacyProfile(email: string): Cv3dState | null {
  try {
    const raw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw || !email) return null;
    const legacy = JSON.parse(raw) as Partial<Cv3dState>;
    if (legacy.account?.email?.trim().toLowerCase() !== email.trim().toLowerCase()) return null;

    const state = fromServer({ ...legacy, uploads: [] });
    const entries = Object.fromEntries(
      (Object.keys(state.entries) as ListDimensionId[]).map((d) => [d, state.entries[d].filter((e) => !isSampleEntry(d, e))]),
    ) as EntriesByDimension;
    return { ...state, entries, attributes: clearSampleAttributes(state.attributes, EMPTY_ATTRIBUTES) };
  } catch {
    return null; // Unreadable or blocked storage: start fresh.
  }
}

/** The profile as a CV version stores it. */
export function snapshotOf(state: Cv3dState): ProfileSnapshot {
  const { confirmed, ...basic } = state.basic;
  void confirmed;
  // A generated CV only ever holds what the candidate has confirmed.
  const entries = Object.fromEntries(
    Object.entries(state.entries).map(([dimension, list]) => [dimension, list.filter((e) => !e.origin || e.origin.confirmed)]),
  ) as EntriesByDimension;
  return { basic, entries, attributes: state.attributes };
}

export function stageOf(state: Cv3dState): CareerStage {
  return state.basic.careerStage || state.account?.careerStage || 'junior';
}

/** Fields the candidate typed at signup win over anything "extracted" from a CV. */
function basicFromAccount(account: Account | null, base: BasicProfile): BasicProfile {
  if (!account) return base;
  return {
    ...base,
    fullName: account.fullName || base.fullName,
    email: account.email || base.email,
    mobile: account.mobile || base.mobile,
    city: account.city || base.city,
    careerStage: account.careerStage || base.careerStage,
  };
}

interface Cv3dContextValue {
  state: Cv3dState;
  hydrated: boolean;
  /** Fetches this account's saved profile now, for login. Null when it has none. Throws if the load fails. */
  loadProfile: () => Promise<Cv3dState | null>;
  scores: Record<DimensionId, number>;
  completion: number;
  saveEntry: (dimension: ListDimensionId, entry: Entry) => void;
  removeEntry: (dimension: ListDimensionId, id: string) => void;
  addSampleEntries: (dimension: ListDimensionId) => void;
  setAttribute: (name: AttributeName, patch: Partial<AttributeValue>) => void;
  createAccount: (account: Account) => void;
  chooseStart: (method: StartMethod) => void;
  setUploads: (uploads: UploadItem[]) => void;
  runExtraction: () => void;
  /** Adds what was read from a CV, unconfirmed, to the profile. */
  applyCvProfile: (profile: ProfileFromCv) => void;
  /** The candidate accepts an item read from their CV. */
  confirmEntry: (dimension: ListDimensionId, id: string) => void;
  /** Demo only: fills the profile with the built-in sample data. */
  loadSampleData: () => void;
  saveBasic: (basic: Omit<BasicProfile, 'confirmed'>) => void;
  requestMentor: () => void;
  setJob: (job: JobDescription | null) => void;
  /** Snapshots the profile into a new CV version for the current job. Returns its id. */
  createVersion: (mode: CvMode, sections?: SectionChoices, jobOverride?: JobDescription) => string;
  /** The general 3D CV (no job) for the profile as it is now. Reuses the newest one if nothing changed. */
  openGeneralCv: () => string;
  /** A fresh 3D CV for a job, from the profile as it is now: the improved CV after following the suggestions. */
  remakeForJob: (from: CvVersion) => string;
  updateVersion: (id: string, patch: Partial<CvVersion>) => void;
  /**
   * Pulls the profile's current entries and attributes into this CV, so a skill (or anything else)
   * added to the profile since the CV was made shows up. The CV's own header (name, contact, links)
   * and its choices (removed lines, summary) are kept. Call it after loadProfile() when the profile
   * may have been changed in another browser tab.
   */
  refreshVersion: (id: string) => void;
  deleteVersion: (id: string) => void;
  reset: () => void;
}

const Cv3dContext = createContext<Cv3dContextValue | null>(null);

export function Cv3dProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<Cv3dState>(INITIAL);
  const [hydrated, setHydrated] = useState(false);
  /** Bumped to make the save effect look again after a load or a failed save. */
  const [syncTick, setSyncTick] = useState(0);
  const { resolved, authenticated, userInfoId } = useAuth();
  const router = useRouter();
  const pathname = usePathname() ?? '';

  /**
   * What this browser last agreed with the server. `userId` stays null until a load
   * succeeds, and nothing is saved while it is null: a failed load must never let
   * an empty screen overwrite a real profile.
   */
  const sync = useRef<{ userId: number | null; revision: number; saved: string }>({ userId: null, revision: 0, saved: '' });
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  }, [state]);

  const loadProfile = useCallback(async (): Promise<Cv3dState | null> => {
    const res = await fetch('/api/3d-cv/profile', { cache: 'no-store' });
    if (!res.ok) throw new Error(`profile ${res.status}`);
    const data = (await res.json()) as ProfileResponse;

    const previousUser = sync.current.userId;
    const saved = data.state ? fromServer(data.state) : adoptLegacyProfile(data.email);
    try {
      window.localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch {
      // Blocked storage has nothing in it to remove.
    }

    sync.current = { userId: data.userId, revision: data.revision, saved: serialize(saved ?? INITIAL) };
    if (saved) setState(saved);
    // A new account's first load keeps what signup just entered, unless it's someone else's.
    else if (previousUser !== null && previousUser !== data.userId) setState(INITIAL);
    setHydrated(true);
    setSyncTick((t) => t + 1);
    return saved;
  }, []);

  // Follow the session: load on login, and clear everything on logout or a change of account.
  useEffect(() => {
    if (!resolved) return;
    let stale = false;

    /* eslint-disable react-hooks/set-state-in-effect -- the session lives outside React */
    if (!authenticated || userInfoId === null) {
      if (sync.current.userId !== null) {
        sync.current = { userId: null, revision: 0, saved: '' };
        setState(INITIAL);
      }
      setHydrated(true);
      return;
    }
    if (sync.current.userId === userInfoId) return;
    /* eslint-enable react-hooks/set-state-in-effect */

    loadProfile().catch(() => {
      if (stale) return;
      setHydrated(true);
      toast.error('We could not load your profile. Please refresh before making changes.');
    });
    return () => {
      stale = true;
    };
  }, [resolved, authenticated, userInfoId, loadProfile]);

  const push = useCallback(
    (body: string) => {
      saveQueue.current = saveQueue.current.then(async () => {
        if (body === sync.current.saved) return;
        const owner = sync.current.userId;
        try {
          const res = await fetch('/api/3d-cv/profile', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ baseRevision: sync.current.revision, state: JSON.parse(body) }),
          });
          if (sync.current.userId !== owner) return; // The account changed while this was saving.

          if (res.ok) {
            const { revision } = (await res.json()) as { revision: number };
            sync.current = { ...sync.current, revision, saved: body };
          } else if (res.status === 409) {
            await loadProfile();
            toast('Your profile was updated somewhere else, so we loaded the latest version.', { icon: 'ℹ️' });
          } else if (res.status === 401) {
            toast.error('Your session has ended. Please log in again to save your changes.');
          } else {
            toast.error('We could not save your latest change. We will try again.');
            window.setTimeout(() => setSyncTick((t) => t + 1), SAVE_RETRY_MS);
          }
        } catch {
          window.setTimeout(() => setSyncTick((t) => t + 1), SAVE_RETRY_MS);
        }
      });
    },
    [loadProfile],
  );

  // Save shortly after each change.
  useEffect(() => {
    if (!hydrated || sync.current.userId === null || sync.current.userId !== userInfoId) return;
    const body = serialize(state);
    if (body === sync.current.saved) return;
    const timer = window.setTimeout(() => push(body), SAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [state, hydrated, userInfoId, syncTick, push]);

  // Closing the tab inside the save delay shouldn't lose the last change.
  useEffect(() => {
    const flush = () => {
      if (sync.current.userId === null) return;
      const body = serialize(latest.current);
      if (body === sync.current.saved || body.length > KEEPALIVE_LIMIT) return;
      void fetch('/api/3d-cv/profile', {
        method: 'PUT',
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ baseRevision: sync.current.revision, state: JSON.parse(body) }),
      });
    };
    window.addEventListener('pagehide', flush);
    return () => window.removeEventListener('pagehide', flush);
  }, []);

  // A profile belongs to an account, so everything but the public pages needs a login.
  useEffect(() => {
    if (resolved && !authenticated && !PUBLIC_PATHS.includes(pathname)) router.replace('/3d-cv/login');
  }, [resolved, authenticated, pathname, router]);

  const createAccount = useCallback((account: Account) => {
    setState((s) => ({
      ...s,
      account,
      basic: basicFromAccount(account, s.basic),
    }));
  }, []);

  const chooseStart = useCallback((method: StartMethod) => {
    setState((s) => ({
      ...s,
      startMethod: method,
      mentorRequested: s.mentorRequested || method === 'mentor',
    }));
  }, []);

  const setUploads = useCallback((uploads: UploadItem[]) => {
    setState((s) => ({ ...s, uploads }));
  }, []);

  /**
   * For when a file can't be read at all, such as a scan with no API key set. It invents nothing:
   * it marks the upload step done and leaves the profile as it is, and the review page says so.
   */
  const runExtraction = useCallback(() => {
    setState((s) => ({
      ...s,
      extracted: true,
      lastRead: null,
      basic: basicFromAccount(s.account, s.basic),
    }));
  }, []);

  const applyCvProfile = useCallback((profile: ProfileFromCv) => {
    setState((s) => ({
      ...s,
      extracted: true,
      lastRead: { found: profile.found, rejected: profile.rejected, unverified: profile.unverified, method: profile.method },
      entries: mergeEntries(s.entries, profile.entries),
      attributes: clearSampleAttributes(s.attributes, EMPTY_ATTRIBUTES),
      basic: basicFromAccount(s.account, {
        ...s.basic,
        title: mergeBasicField('title', s.basic.title, profile.basic.title),
        linkedin: mergeBasicField('linkedin', s.basic.linkedin, profile.basic.linkedin),
        portfolio: mergeBasicField('portfolio', s.basic.portfolio, profile.basic.portfolio),
      }),
    }));
  }, []);

  const confirmEntry = useCallback((dimension: ListDimensionId, id: string) => {
    setState((s) => ({
      ...s,
      entries: {
        ...s.entries,
        [dimension]: s.entries[dimension].map((e) => (e.id === id && e.origin ? { ...e, origin: { ...e.origin, confirmed: true } } : e)),
      },
    }));
  }, []);

  const loadSampleData = useCallback(() => {
    const sample = sampleExtracted();
    setState((s) => ({
      ...s,
      extracted: true,
      entries: sample.entries,
      attributes: sample.attributes,
      basic: basicFromAccount(s.account, {
        ...SAMPLE_BASIC_PROFILE,
        jobFamilies: [...SAMPLE_BASIC_PROFILE.jobFamilies],
        confirmed: false,
      }),
    }));
  }, []);

  const saveBasic = useCallback((basic: Omit<BasicProfile, 'confirmed'>) => {
    setState((s) => ({ ...s, basic: { ...basic, confirmed: true } }));
  }, []);

  /** Insert, or replace the entry with the same id. */
  const saveEntry = useCallback((dimension: ListDimensionId, entry: Entry) => {
    setState((s) => {
      const list = s.entries[dimension];
      const existing = list.find((e) => e.id === entry.id);
      // Editing and saving a CV item is the candidate standing behind it.
      const saved = existing?.origin ? { ...entry, origin: { ...existing.origin, confirmed: true } } : entry;
      const next = existing ? list.map((e) => (e.id === entry.id ? saved : e)) : [...list, entry];
      return { ...s, entries: { ...s.entries, [dimension]: next } };
    });
  }, []);

  const removeEntry = useCallback((dimension: ListDimensionId, id: string) => {
    setState((s) => ({
      ...s,
      entries: { ...s.entries, [dimension]: s.entries[dimension].filter((e) => e.id !== id) },
    }));
  }, []);

  const addSampleEntries = useCallback((dimension: ListDimensionId) => {
    setState((s) => ({
      ...s,
      entries: { ...s.entries, [dimension]: [...s.entries[dimension], ...sampleExtras(dimension)] },
    }));
  }, []);

  const setAttribute = useCallback((name: AttributeName, patch: Partial<AttributeValue>) => {
    setState((s) => ({
      ...s,
      attributes: { ...s.attributes, [name]: { ...s.attributes[name], ...patch } },
    }));
  }, []);

  const setJob = useCallback((job: JobDescription | null) => {
    setState((s) => ({ ...s, currentJob: job }));
  }, []);

  const createVersion = useCallback(
    (mode: CvMode, sections: SectionChoices = {}, jobOverride?: JobDescription): string => {
      const job = jobOverride ?? state.currentJob;
      if (!job) throw new Error('createVersion needs a job description');
      const version = makeVersion({ id: newId(), job, mode, sections, stage: stageOf(state), profile: snapshotOf(state) });
      setState((s) => ({ ...s, versions: [version, ...s.versions] }));
      return version.id;
    },
    [state],
  );

  const openGeneralCv = useCallback((): string => {
    const profile = snapshotOf(state);
    // Repeated clicks with an unchanged profile open the same CV instead of making duplicates.
    const latest = state.versions.find((v) => isGeneralJob(v.job));
    if (latest && JSON.stringify(latest.profile) === JSON.stringify(profile)) return latest.id;
    const version = makeVersion({ id: newId(), job: GENERAL_JOB, mode: 'standard', stage: stageOf(state), profile });
    setState((s) => ({ ...s, versions: [version, ...s.versions] }));
    return version.id;
  }, [state]);

  const remakeForJob = useCallback(
    (from: CvVersion): string => {
      const profile = snapshotOf(state);
      const latest = state.versions.find((v) => v.job.id === from.job.id && v.mode === from.mode);
      if (latest && JSON.stringify(latest.profile) === JSON.stringify(profile)) return latest.id;
      const version = makeVersion({ id: newId(), job: from.job, mode: from.mode, sections: from.sections, stage: stageOf(state), profile });
      setState((s) => ({ ...s, versions: [version, ...s.versions] }));
      return version.id;
    },
    [state],
  );

  const updateVersion = useCallback((id: string, patch: Partial<CvVersion>) => {
    setState((s) => ({ ...s, versions: s.versions.map((v) => (v.id === id ? { ...v, ...patch } : v)) }));
  }, []);

  const refreshVersion = useCallback((id: string) => {
    setState((s) => {
      let changed = false;
      const versions = s.versions.map((v) => {
        if (v.id !== id) return v;
        const profile = { ...snapshotOf(s), basic: v.profile.basic };
        const stage = stageOf(s);
        // Nothing new in the profile: leave the CV (and its approval) exactly as it is.
        if (stage === v.stage && JSON.stringify(profile) === JSON.stringify(v.profile)) return v;
        changed = true;
        return { ...v, stage, profile, approved: false };
      });
      return changed ? { ...s, versions } : s;
    });
  }, []);

  const deleteVersion = useCallback((id: string) => {
    setState((s) => ({ ...s, versions: s.versions.filter((v) => v.id !== id) }));
  }, []);

  const requestMentor = useCallback(() => {
    setState((s) => ({ ...s, mentorRequested: true }));
  }, []);

  const reset = useCallback(() => {
    setState(INITIAL);
    // "Clear my data" also deletes the CV files kept under My CVs.
    void fetch('/api/3d-cv/uploads', { method: 'DELETE', credentials: 'include' }).catch(() => undefined);
  }, []);

  const scores = useMemo(() => scoreOf(state.entries, state.attributes), [state.entries, state.attributes]);

  const value = useMemo<Cv3dContextValue>(
    () => ({
      state,
      hydrated,
      loadProfile,
      scores,
      completion: completionPercent(scores),
      saveEntry,
      removeEntry,
      addSampleEntries,
      setAttribute,
      setJob,
      createVersion,
      openGeneralCv,
      remakeForJob,
      updateVersion,
      refreshVersion,
      deleteVersion,
      createAccount,
      chooseStart,
      setUploads,
      runExtraction,
      applyCvProfile,
      confirmEntry,
      loadSampleData,
      saveBasic,
      requestMentor,
      reset,
    }),
    [
      state,
      hydrated,
      loadProfile,
      scores,
      saveEntry,
      removeEntry,
      addSampleEntries,
      setAttribute,
      setJob,
      createVersion,
      openGeneralCv,
      remakeForJob,
      updateVersion,
      refreshVersion,
      deleteVersion,
      createAccount,
      chooseStart,
      setUploads,
      runExtraction,
      applyCvProfile,
      confirmEntry,
      loadSampleData,
      saveBasic,
      requestMentor,
      reset,
    ],
  );

  return <Cv3dContext.Provider value={value}>{children}</Cv3dContext.Provider>;
}

export function useCv3d(): Cv3dContextValue {
  const ctx = useContext(Cv3dContext);
  if (!ctx) throw new Error('useCv3d must be used inside the /3d-cv layout');
  return ctx;
}
