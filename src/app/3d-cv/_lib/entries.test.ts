import { describe, expect, it } from 'vitest';
import { statusFromScore } from './dimensions';
import { dimensionNote, EMPTY_ATTRIBUTES, EMPTY_ENTRIES, isEntryDone, missingFields, scoreOf, type Entry } from './entries';

const education = (origin?: Entry['origin'], values: Record<string, string> = {}): Entry => ({
  id: Math.random().toString(36),
  evidence: null,
  origin,
  values: { degree: 'BS CS', institution: 'KU', startYear: '2020', endYear: '2024', ...values },
});

const fromCv = (confirmed: boolean) => ({ quote: 'BS CS, KU', verified: true, confirmed });

const statusFor = (entries: Entry[]) => statusFromScore(scoreOf({ ...EMPTY_ENTRIES, education: entries }, EMPTY_ATTRIBUTES).education);

describe('dimension status', () => {
  it('is Missing when there is nothing', () => {
    expect(statusFor([])).toBe('missing');
  });

  it('is Needs Review for a CV item not yet confirmed, even when complete', () => {
    expect(statusFor([education(fromCv(false))])).toBe('review');
  });

  it('is Good once a complete CV item is confirmed', () => {
    expect(statusFor([education(fromCv(true))])).toBe('good');
  });

  it('is Good for one complete entry the candidate typed', () => {
    expect(statusFor([education()])).toBe('good');
  });

  it('is Needs Review if a single entry out of many is unfinished', () => {
    const done = Array.from({ length: 9 }, () => education(fromCv(true)));
    expect(statusFor([...done, education(fromCv(false))])).toBe('review');
  });

  it('is never Good for a confirmed entry that lacks a required field', () => {
    expect(statusFor([education(fromCv(true), { endYear: '' })])).toBe('review');
  });
});

describe('missingFields', () => {
  it('names blank required fields', () => {
    expect(missingFields('education', education(undefined, { institution: '', endYear: '' }))).toEqual([
      'Institution',
      'End year (or expected)',
    ]);
  });

  it('ignores a field hidden by another answer', () => {
    const job: Entry = {
      id: 'j',
      evidence: null,
      values: { title: 'Dev', organization: 'Acme', type: 'Full-time', start: '2022-01', current: 'true', responsibilities: 'Code' },
    };
    expect(missingFields('experience', job)).toEqual([]);
  });

  it('accepts an expert claim with no proof (the form no longer asks for evidence)', () => {
    const skill: Entry = { id: 's', evidence: null, values: { name: 'SQL', category: 'Technical', level: 'Expert' } };
    expect(missingFields('skills', skill)).toEqual([]);
    expect(isEntryDone('skills', skill)).toBe(true);
  });
});

describe('dimensionNote', () => {
  it('counts what is left to do', () => {
    const entries = [education(fromCv(false)), education(fromCv(false), { endYear: '' }), education(fromCv(true))];
    expect(dimensionNote('education', entries)).toBe('3 found: 1 needs details, 1 to confirm');
  });

  it('says when everything is confirmed', () => {
    expect(dimensionNote('education', [education(fromCv(true))])).toBe('1 confirmed');
  });
});

describe('attributes', () => {
  it('stay unrated, and so Missing, until the candidate rates them', () => {
    expect(statusFromScore(scoreOf(EMPTY_ENTRIES, EMPTY_ATTRIBUTES).attributes)).toBe('missing');
  });
});
