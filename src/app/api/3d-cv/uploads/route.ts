import { NextRequest, NextResponse } from 'next/server';
import { resolveAuthedUser } from '@/lib/offerguide/identity';
import { MAX_STORED_UPLOADS, deleteAllUploads, listUploads } from '@/lib/cv3d/uploadStore';

export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };

/** GET /api/3d-cv/uploads: the signed-in candidate's uploaded CV files (details only, not the files). */
export async function GET(req: NextRequest) {
  const userId = resolveAuthedUser(req);
  if (userId === null) return NextResponse.json({ code: 'not_signed_in' }, { status: 401 });
  try {
    return NextResponse.json({ uploads: await listUploads(userId), max: MAX_STORED_UPLOADS }, { headers: NO_STORE });
  } catch (error) {
    console.error('3D CV uploads list failed', error instanceof Error ? error.name : 'unknown');
    return NextResponse.json({ code: 'failed' }, { status: 500 });
  }
}

/** DELETE /api/3d-cv/uploads: deletes all of them ("Clear my data"). */
export async function DELETE(req: NextRequest) {
  const userId = resolveAuthedUser(req);
  if (userId === null) return NextResponse.json({ code: 'not_signed_in' }, { status: 401 });
  try {
    return NextResponse.json({ deleted: await deleteAllUploads(userId) }, { headers: NO_STORE });
  } catch (error) {
    console.error('3D CV uploads delete failed', error instanceof Error ? error.name : 'unknown');
    return NextResponse.json({ code: 'failed' }, { status: 500 });
  }
}
