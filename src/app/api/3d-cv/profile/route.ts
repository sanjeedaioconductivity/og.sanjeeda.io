import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db/prisma';
import { loadProfile, MAX_BODY_BYTES, profileStateSchema, saveProfile } from '@/lib/cv3d/profileStore';
import { resolveAuthedUser } from '@/lib/offerguide/identity';

export const runtime = 'nodejs';

const fail = (code: string, status: number) => NextResponse.json({ code }, { status, headers: NO_STORE });

/** One candidate's data, so nothing may cache it for the next visitor. */
const NO_STORE = { 'Cache-Control': 'private, no-store' };

const saveSchema = z.object({ baseRevision: z.number().int().min(0), state: profileStateSchema });

/** GET /api/3d-cv/profile: the logged-in candidate's own saved profile. */
export async function GET(req: NextRequest) {
  const userId = resolveAuthedUser(req);
  if (userId === null) return fail('not_signed_in', 401);

  try {
    const [{ revision, state }, user] = await Promise.all([
      loadProfile(userId),
      prisma.userInfo.findUnique({ where: { userInfoId: userId }, select: { email: true } }),
    ]);
    return NextResponse.json({ userId, email: user?.email ?? '', revision, state }, { headers: NO_STORE });
  } catch (error) {
    console.error('3D CV profile load failed', error instanceof Error ? error.name : 'unknown');
    return fail('failed', 500);
  }
}

/** PUT /api/3d-cv/profile: replaces the candidate's profile if nothing newer was saved. */
export async function PUT(req: NextRequest) {
  const userId = resolveAuthedUser(req);
  if (userId === null) return fail('not_signed_in', 401);

  const text = await req.text();
  if (text.length > MAX_BODY_BYTES) return fail('too_large', 413);

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return fail('bad_request', 400);
  }
  const parsed = saveSchema.safeParse(body);
  if (!parsed.success) return fail('bad_request', 400);

  try {
    const user = await prisma.userInfo.findUnique({ where: { userInfoId: userId }, select: { email: true } });
    const result = await saveProfile(userId, parsed.data.baseRevision, parsed.data.state, user?.email ?? '');
    if (!result.ok) return fail('conflict', 409);
    return NextResponse.json({ revision: result.revision }, { headers: NO_STORE });
  } catch (error) {
    console.error('3D CV profile save failed', error instanceof Error ? error.name : 'unknown');
    return fail('failed', 500);
  }
}
