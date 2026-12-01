import { NextRequest, NextResponse } from 'next/server';
import { resolveAuthedUser } from '@/lib/offerguide/identity';
import { CONTENT_TYPES, deleteUpload, openUpload } from '@/lib/cv3d/uploadStore';

export const runtime = 'nodejs';

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/3d-cv/uploads/:id: the file itself, only for its owner. */
export async function GET(req: NextRequest, { params }: Ctx) {
  const userId = resolveAuthedUser(req);
  if (userId === null) return NextResponse.json({ code: 'not_signed_in' }, { status: 401 });
  const { id } = await params;
  try {
    const found = await openUpload(userId, id);
    if (!found) return NextResponse.json({ code: 'not_found' }, { status: 404 });
    const { upload, bytes } = found;
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        'Content-Type': CONTENT_TYPES[upload.kind],
        'Content-Length': String(bytes.length),
        'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(upload.name)}`,
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    console.error('3D CV upload download failed', error instanceof Error ? error.name : 'unknown');
    return NextResponse.json({ code: 'failed' }, { status: 500 });
  }
}

/** DELETE /api/3d-cv/uploads/:id: deletes one of the candidate's files. */
export async function DELETE(req: NextRequest, { params }: Ctx) {
  const userId = resolveAuthedUser(req);
  if (userId === null) return NextResponse.json({ code: 'not_signed_in' }, { status: 401 });
  const { id } = await params;
  try {
    const deleted = await deleteUpload(userId, id);
    return deleted ? NextResponse.json({ deleted: true }) : NextResponse.json({ code: 'not_found' }, { status: 404 });
  } catch (error) {
    console.error('3D CV upload delete failed', error instanceof Error ? error.name : 'unknown');
    return NextResponse.json({ code: 'failed' }, { status: 500 });
  }
}
