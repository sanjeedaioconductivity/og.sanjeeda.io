import jwt from 'jsonwebtoken';
import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { POST } from './route';

const reader = vi.hoisted(() => ({ text: vi.fn() }));

vi.mock('@/lib/cv3d/readCv', async (original) => ({
  ...(await original<typeof import('@/lib/cv3d/readCv')>()),
  textOf: reader.text,
}));

const PDF = Buffer.from('%PDF-1.7 pretend');
const JOB = 'Project Coordinator. Requirements: 2 years of experience, MS Project, stakeholder communication, reporting.';

function request({ signedIn = true, file = PDF }: { signedIn?: boolean; file?: Buffer | null } = {}): NextRequest {
  const body = new FormData();
  if (file) body.append('file', new File([new Uint8Array(file)], 'job.pdf'));
  const headers = new Headers();
  if (signedIn) headers.set('authorization', `Bearer ${jwt.sign({ id: 7 }, process.env.JWT_SECRET || 'default_secret')}`);
  return new NextRequest('http://localhost/api/3d-cv/job-text', { method: 'POST', body, headers });
}

const result = async (req: NextRequest) => {
  const res = await POST(req);
  return [res.status, await res.json()];
};

describe('POST /api/3d-cv/job-text', () => {
  afterEach(() => vi.clearAllMocks());

  it('returns the text of a PDF job description', async () => {
    reader.text.mockResolvedValue(`  ${JOB}  `);
    expect(await result(request())).toEqual([200, { text: JOB }]);
  });

  it('refuses a visitor who is not signed in', async () => {
    expect(await result(request({ signedIn: false }))).toEqual([401, { code: 'not_signed_in' }]);
    expect(reader.text).not.toHaveBeenCalled();
  });

  it('rejects no file, and a file that is not PDF or Word', async () => {
    expect(await result(request({ file: null }))).toEqual([400, { code: 'bad_file' }]);
    expect(await result(request({ file: Buffer.from('plain text') }))).toEqual([400, { code: 'bad_file' }]);
  });

  it('says so when the file has no readable text, such as a scan', async () => {
    reader.text.mockResolvedValue(null);
    expect(await result(request())).toEqual([422, { code: 'no_text' }]);
  });
});
