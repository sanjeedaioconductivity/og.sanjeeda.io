import jwt from 'jsonwebtoken';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GET, PUT } from './route';

const store = vi.hoisted(() => ({ load: vi.fn(), save: vi.fn() }));

vi.mock('@/lib/cv3d/profileStore', async (original) => ({
  ...(await original<typeof import('@/lib/cv3d/profileStore')>()),
  loadProfile: store.load,
  saveProfile: store.save,
}));
vi.mock('@/lib/db/prisma', () => ({
  prisma: { userInfo: { findUnique: vi.fn().mockResolvedValue({ email: 'a@example.com' }) } },
}));

const empty = { knowledge: [], skills: [], projects: [], education: [], certifications: [], trainings: [], experience: [], exposure: [] };
const state = {
  account: null,
  startMethod: null,
  extracted: false,
  lastRead: null,
  basic: {},
  entries: empty,
  attributes: {},
  mentorRequested: false,
  currentJob: null,
  versions: [],
};

function request(method: string, { userId, body }: { userId?: number; body?: string } = {}) {
  const headers = new Headers();
  if (userId) headers.set('authorization', `Bearer ${jwt.sign({ id: userId }, process.env.JWT_SECRET || 'default_secret')}`);
  return new NextRequest('http://localhost/api/3d-cv/profile', { method, headers, body });
}

const put = (userId: number | undefined, value: unknown) => PUT(request('PUT', { userId, body: JSON.stringify(value) }));

describe('/api/3d-cv/profile', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    store.load.mockResolvedValue({ revision: 3, state });
    store.save.mockResolvedValue({ ok: true, revision: 4 });
  });

  it('refuses a visitor who is not logged in', async () => {
    expect((await GET(request('GET'))).status).toBe(401);
    expect((await put(undefined, { baseRevision: 0, state })).status).toBe(401);
    expect(store.load).not.toHaveBeenCalled();
    expect(store.save).not.toHaveBeenCalled();
  });

  it('loads only the account in the session, and is never cached', async () => {
    const res = await GET(request('GET', { userId: 7 }));
    expect(store.load).toHaveBeenCalledWith(7);
    expect(await res.json()).toMatchObject({ userId: 7, email: 'a@example.com', revision: 3 });
    expect(res.headers.get('cache-control')).toContain('no-store');
  });

  it('saves to the session account, whatever the body claims', async () => {
    const res = await put(7, { baseRevision: 3, userId: 99, userInfoId: 99, state });
    expect(res.status).toBe(200);
    expect(store.save).toHaveBeenCalledWith(7, 3, expect.anything(), 'a@example.com');
  });

  it('reports a stale save as a conflict', async () => {
    store.save.mockResolvedValue({ ok: false, conflict: true });
    expect((await put(7, { baseRevision: 1, state })).status).toBe(409);
  });

  it('rejects a malformed profile', async () => {
    expect((await put(7, { baseRevision: 3, state: { ...state, entries: { skills: 'nope' } } })).status).toBe(400);
    expect((await PUT(request('PUT', { userId: 7, body: 'not json' }))).status).toBe(400);
    expect(store.save).not.toHaveBeenCalled();
  });

  it('rejects an oversized save', async () => {
    const big = { ...state, basic: { note: 'x'.repeat(2 * 1024 * 1024 + 1) } };
    expect((await put(7, { baseRevision: 3, state: big })).status).toBe(413);
  });

  it('leaks no detail when the database fails', async () => {
    store.save.mockRejectedValue(new Error('secret connection string'));
    const res = await put(7, { baseRevision: 3, state });
    expect(res.status).toBe(500);
    expect(await res.text()).not.toContain('secret');
  });
});
