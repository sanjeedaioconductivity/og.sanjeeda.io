import { NextRequest, NextResponse } from 'next/server';
import { resolveAuthedUser } from '@/lib/offerguide/identity';
import { detectKind, textOf } from '@/lib/cv3d/readCv';

export const runtime = 'nodejs';

/** A job description is a page or two; this is generous and well under Vercel's body limit. */
const MAX_BYTES = 4 * 1024 * 1024;
/** Enough text to be a real job description rather than a scan with a stray line. */
const MIN_CHARS = 80;

const fail = (code: string, status: number) => NextResponse.json({ code }, { status });

/**
 * POST /api/3d-cv/job-text: returns the text of one job description file (PDF or
 * Word), using the same reader as CV upload. No AI and no cost, so no hourly limit,
 * but only for signed-in candidates. Nothing is stored.
 */
export async function POST(req: NextRequest) {
  if (resolveAuthedUser(req) === null) return fail('not_signed_in', 401);

  const form = await req.formData().catch(() => null);
  const upload = form?.get('file');
  if (!(upload instanceof File)) return fail('bad_file', 400);
  if (upload.size > MAX_BYTES) return fail('too_large', 413);

  const bytes = Buffer.from(await upload.arrayBuffer());
  const kind = detectKind(bytes);
  if (kind !== 'pdf' && kind !== 'docx') return fail('bad_file', 400);

  const text = await textOf({ kind, bytes }).catch(() => null);
  if (!text || text.trim().length < MIN_CHARS) return fail('no_text', 422); // A scan, or a damaged file.

  return NextResponse.json({ text: text.trim() }, { headers: { 'Cache-Control': 'no-store' } });
}
