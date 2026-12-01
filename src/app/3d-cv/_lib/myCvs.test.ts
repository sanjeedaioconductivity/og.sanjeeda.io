import { describe, expect, it } from 'vitest';
import type { CvVersion } from './cv';
import { duplicateUploads, duplicateVersions } from './myCvs';

const version = (id: string, createdAt: string, text: string, mode = 'standard'): CvVersion =>
  ({ id, createdAt, mode, job: { text } }) as unknown as CvVersion;

describe('duplicateVersions', () => {
  it('flags older CVs made for the same job and mode, keeping the newest', () => {
    const dupes = duplicateVersions([
      version('a', '2026-11-01', 'Project Coordinator at Acme'),
      version('b', '2026-11-03', 'Project  coordinator at ACME '),
      version('c', '2026-11-02', 'Data Analyst at Beta'),
    ]);
    expect([...dupes]).toEqual([['a', 'b']]);
  });

  it('does not flag the same job in a different mode', () => {
    expect(duplicateVersions([version('a', '2026-11-01', 'Job', 'standard'), version('b', '2026-11-02', 'Job', 'verified')]).size).toBe(0);
  });
});

describe('duplicateUploads', () => {
  const upload = (id: string, uploadedAt: string, name: string, size: number, sha256: string) => ({ id, uploadedAt, name, size, sha256 });

  it('flags the same name and size, keeping the newest', () => {
    const dupes = duplicateUploads([upload('a', '2026-11-01', 'My CV.pdf', 1000, 'x'), upload('b', '2026-11-05', 'my cv.pdf', 1000, 'y')]);
    expect([...dupes]).toEqual([['a', 'b']]);
  });

  it('keeps different CVs', () => {
    expect(duplicateUploads([upload('a', '2026-11-01', 'CV.pdf', 1000, 'x'), upload('b', '2026-11-05', 'CV.pdf', 2000, 'y')]).size).toBe(0);
  });
});
