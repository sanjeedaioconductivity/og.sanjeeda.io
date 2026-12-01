import jwt from 'jsonwebtoken';
import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CvExtraction } from '@/lib/cv3d/extractionSchema';
import { POST } from './route';

const reader = vi.hoisted(() => ({ read: vi.fn(), text: vi.fn() }));

vi.mock('@/lib/cv3d/readCv', async (original) => ({
  ...(await original<typeof import('@/lib/cv3d/readCv')>()),
  readCvWithClaude: reader.read,
  textOf: reader.text,
}));

// MongoDB stand-in for the read log and cache: counts reads per account and keeps results by key.
const store = vi.hoisted(() => ({ reads: [] as { userInfoId: number; method: string | null }[], cache: new Map<string, unknown>() }));

vi.mock('@/lib/cv3d/readLog', async (original) => {
  const real = await original<typeof import('@/lib/cv3d/readLog')>();
  return {
    ...real,
    readsInLastHour: async (userInfoId: number) => store.reads.filter((r) => r.userInfoId === userInfoId && r.method !== 'cache').length,
    startRead: async (userInfoId: number) => {
      store.reads.push({ userInfoId, method: null });
      return String(store.reads.length - 1);
    },
    finishRead: async (id: string, result: { method?: string | null }) => {
      store.reads[Number(id)].method = result.method ?? 'failed';
    },
    logCachedRead: async (userInfoId: number) => {
      store.reads.push({ userInfoId, method: 'cache' });
    },
    cachedRead: async (userInfoId: number, key: string) => (store.cache.get(`${userInfoId}:${key}`) as Record<string, unknown>) ?? null,
    saveRead: async (userInfoId: number, key: string, body: unknown) => {
      store.cache.set(`${userInfoId}:${key}`, body);
    },
  };
});

// Keeping the files (GridFS) is tested on its own; here it only says "saved".
vi.mock('@/lib/cv3d/uploadStore', () => ({ storeUploads: async (_id: number, files: unknown[]) => files.map(() => 'saved') }));

const PDF = Buffer.from('%PDF-1.7 pretend');
/** A different file each call, so the cache does not answer. */
let fileNo = 0;
const freshPdf = () => Buffer.from(`%PDF-1.7 pretend ${fileNo++}`);
const emptyExtraction: CvExtraction = {
  basic: { title: '', linkedin: '', portfolio: '' },
  knowledge: [],
  skills: [],
  projects: [],
  education: [],
  certifications: [],
  trainings: [],
  experience: [],
  exposure: [],
};

let nextUserId = 1000;

function request({ userId, files = [PDF] }: { userId?: number; files?: Buffer[] } = {}): NextRequest {
  const body = new FormData();
  files.forEach((bytes, i) => body.append('files', new File([new Uint8Array(bytes)], `cv${i}.pdf`)));
  const headers = new Headers();
  if (userId) headers.set('authorization', `Bearer ${jwt.sign({ id: userId }, process.env.JWT_SECRET || 'default_secret')}`);
  return new NextRequest('http://localhost/api/3d-cv/extract', { method: 'POST', body, headers });
}

describe('POST /api/3d-cv/extract', () => {
  beforeEach(() => {
    vi.stubEnv('ANTHROPIC_API_KEY', 'test-key');
    reader.text.mockResolvedValue('Software Engineer, Acme Ltd');
    reader.read.mockResolvedValue(emptyExtraction);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  const codeOf = async (req: NextRequest) => {
    const res = await POST(req);
    return [res.status, (await res.json()).code];
  };

  it('refuses a visitor who is not logged in, without spending anything', async () => {
    expect(await codeOf(request())).toEqual([401, 'not_signed_in']);
    expect(reader.read).not.toHaveBeenCalled();
  });

  it('uses the free heading rules when no API key is set', async () => {
    vi.stubEnv('ANTHROPIC_API_KEY', '');
    reader.text.mockResolvedValue('SKILLS\nSQL, Excel');
    const res = await POST(request({ userId: nextUserId++ }));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.method).toBe('headings');
    expect(body.entries.skills.map((s: { values: { name: string } }) => s.values.name)).toEqual(['SQL', 'Excel']);
    expect(reader.read).not.toHaveBeenCalled();
  });

  it('says so when there is no key and the file is a scan', async () => {
    vi.stubEnv('ANTHROPIC_API_KEY', '');
    reader.text.mockResolvedValue(null);
    expect(await codeOf(request({ userId: nextUserId++ }))).toEqual([503, 'not_configured']);
  });

  it('falls back to the heading rules when AI reading fails', async () => {
    reader.text.mockResolvedValue('SKILLS\nSQL, Excel');
    reader.read.mockRejectedValue(new Error('network down'));
    const res = await POST(request({ userId: nextUserId++ }));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.method).toBe('headings');
    expect(body.found).toBe(2);
  });

  it('reports a damaged Word file', async () => {
    reader.text.mockRejectedValue(new Error('not a docx'));
    expect(await codeOf(request({ userId: nextUserId++ }))).toEqual([422, 'unreadable']);
  });

  it('rejects a file that is not really a CV format, whatever its name', async () => {
    expect(await codeOf(request({ userId: nextUserId++, files: [Buffer.from('<html>not a pdf</html>')] }))).toEqual([400, 'bad_files']);
    expect(reader.read).not.toHaveBeenCalled();
  });

  it('rejects no files, and more than three', async () => {
    expect(await codeOf(request({ userId: nextUserId++, files: [] }))).toEqual([400, 'bad_files']);
    expect(await codeOf(request({ userId: nextUserId++, files: [PDF, PDF, PDF, PDF] }))).toEqual([400, 'bad_files']);
  });

  it('rejects uploads over the size limit', async () => {
    const big = Buffer.concat([PDF, Buffer.alloc(4 * 1024 * 1024)]);
    expect(await codeOf(request({ userId: nextUserId++, files: [big] }))).toEqual([413, 'too_large']);
  });

  it('returns only items that trace back to the CV', async () => {
    const job = {
      title: 'Software Engineer', organization: 'Acme Ltd', type: '', location: '', start: '', end: '',
      current: false, responsibilities: [], achievements: [], tools: [], skills: [],
    } as const;
    reader.read.mockResolvedValue({
      ...emptyExtraction,
      experience: [
        { ...job, responsibilities: [], achievements: [], tools: [], skills: [], quote: 'Software Engineer, Acme Ltd' },
        { ...job, responsibilities: [], achievements: [], tools: [], skills: [], title: 'CEO', quote: 'CEO of Google' },
      ],
    });

    const res = await POST(request({ userId: nextUserId++ }));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.method).toBe('ai');
    expect(body.found).toBe(1);
    expect(body.rejected).toBe(1);
    expect(body.entries.experience[0].values.title).toBe('Software Engineer');
    expect(body.entries.experience[0].origin.confirmed).toBe(false);
  });

  it('stops one account after ten reads in an hour', async () => {
    const userId = nextUserId++;
    for (let i = 0; i < 10; i += 1) expect((await POST(request({ userId, files: [freshPdf()] }))).status).toBe(200);
    expect(await codeOf(request({ userId, files: [freshPdf()] }))).toEqual([429, 'rate_limited']);
  });

  it('answers the same CV again from the cache, without reading or counting it', async () => {
    const userId = nextUserId++;
    const cv = freshPdf();
    const first = await (await POST(request({ userId, files: [cv] }))).json();
    expect(reader.read).toHaveBeenCalledTimes(1);

    const again = await POST(request({ userId, files: [cv] }));
    expect(again.status).toBe(200);
    expect(await again.json()).toEqual(first);
    expect(reader.read).toHaveBeenCalledTimes(1);
    expect(store.reads.filter((r) => r.userInfoId === userId).map((r) => r.method)).toEqual(['ai', 'cache']);
  });

  it('still serves a cached CV after the hourly limit is reached', async () => {
    const userId = nextUserId++;
    const cv = freshPdf();
    await POST(request({ userId, files: [cv] }));
    for (let i = 0; i < 9; i += 1) await POST(request({ userId, files: [freshPdf()] }));
    expect((await POST(request({ userId, files: [freshPdf()] }))).status).toBe(429);
    expect((await POST(request({ userId, files: [cv] }))).status).toBe(200);
  });

  it("does not share one account's cached read with another account", async () => {
    const cv = freshPdf();
    await POST(request({ userId: nextUserId++, files: [cv] }));
    await POST(request({ userId: nextUserId++, files: [cv] }));
    expect(reader.read).toHaveBeenCalledTimes(2);
  });

  it('logs a failed read with its error code', async () => {
    const userId = nextUserId++;
    reader.text.mockResolvedValue(null);
    reader.read.mockRejectedValue(new Error('x'));
    await POST(request({ userId, files: [freshPdf()] }));
    expect(store.reads.filter((r) => r.userInfoId === userId).map((r) => r.method)).toEqual(['failed']);
  });

  it('gives a plain error and leaks no detail when a scan cannot be read', async () => {
    reader.text.mockResolvedValue(null);
    reader.read.mockRejectedValue(new Error('secret upstream detail'));
    const res = await POST(request({ userId: nextUserId++ }));
    expect(res.status).toBe(500);
    expect(await res.text()).not.toContain('secret');
  });
});
