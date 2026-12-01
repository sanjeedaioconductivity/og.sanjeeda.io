import { describe, expect, it } from 'vitest';
import type { CvExtraction } from './extractionSchema';
import { checkQuote, mapExtraction, normalizeForMatch } from './mapExtraction';
import { detectKind } from './readCv';

const empty: CvExtraction = {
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

const job = {
  title: 'IT Officer',
  organization: 'Acme Bank',
  type: '',
  location: '',
  start: '2022-03',
  end: 'March 2024',
  current: false,
  responsibilities: ['Ran the help desk', ' '],
  achievements: [],
  tools: ['Jira', 'Zendesk'],
  skills: [],
  quote: 'IT Officer, Acme Bank (2022 - 2024)',
};

const cvText = 'Experience\nIT Officer,   Acme Bank\n(2022 – 2024)\nRan the help desk';

describe('checkQuote', () => {
  it('ignores spacing, punctuation and line breaks', () => {
    expect(checkQuote(job.quote, [cvText])).toBe('verified');
  });

  it('rejects a quote that is not in the CV', () => {
    expect(checkQuote('Chief Technology Officer at Google', [cvText])).toBe('rejected');
  });

  it('rejects a blank or trivial quote, even for a file with no text', () => {
    expect(checkQuote('', [null])).toBe('rejected');
    expect(checkQuote(' - ', [null])).toBe('rejected');
  });

  it('cannot verify a quote against a scan, so does not call it verified', () => {
    expect(checkQuote('Anything at all', [null])).toBe('unverifiable');
  });

  it('accepts a quote found in any one of several files', () => {
    expect(checkQuote(job.quote, [null, cvText])).toBe('verified');
    expect(checkQuote(job.quote, ['Other CV text entirely', cvText])).toBe('verified');
  });

  it('handles non-Latin text', () => {
    expect(normalizeForMatch('جامعہ کراچی')).toBe('جامعہکراچی');
  });
});

describe('mapExtraction', () => {
  it('keeps a traceable item, unconfirmed, in the form field format', () => {
    const { entries, found, rejected } = mapExtraction({ ...empty, experience: [job] }, [cvText]);
    expect({ found, rejected }).toEqual({ found: 1, rejected: 0 });
    const [entry] = entries.experience;
    expect(entry.origin).toEqual({ quote: job.quote, verified: true, confirmed: false });
    expect(entry.evidence).toBeNull();
    expect(entry.values).toEqual({
      title: 'IT Officer',
      organization: 'Acme Bank',
      start: '2022-03',
      responsibilities: 'Ran the help desk',
      tools: 'Jira, Zendesk',
    });
  });

  it('drops a badly formatted date instead of guessing it', () => {
    const { entries } = mapExtraction({ ...empty, experience: [job] }, [cvText]);
    expect(entries.experience[0].values.end).toBeUndefined();
  });

  it('drops an invented item and counts it', () => {
    const invented = { ...job, title: 'CTO', quote: 'CTO at Google, 2010 - 2020' };
    const { entries, found, rejected } = mapExtraction({ ...empty, experience: [invented] }, [cvText]);
    expect(entries.experience).toEqual([]);
    expect({ found, rejected }).toEqual({ found: 0, rejected: 1 });
  });

  it('drops an item with no name', () => {
    const { entries, rejected } = mapExtraction({ ...empty, experience: [{ ...job, title: '  ' }] }, [cvText]);
    expect(entries.experience).toEqual([]);
    expect(rejected).toBe(1);
  });

  it('marks items from a scan as unverified', () => {
    const { entries, unverified } = mapExtraction({ ...empty, experience: [job] }, [null]);
    expect(entries.experience[0].origin?.verified).toBe(false);
    expect(unverified).toBe(1);
  });

  it('marks a current role with no end date', () => {
    const current = { ...job, current: true, end: '' };
    const { entries } = mapExtraction({ ...empty, experience: [current] }, [cvText]);
    expect(entries.experience[0].values.current).toBe('true');
    expect(entries.experience[0].values.end).toBeUndefined();
  });
});

describe('detectKind', () => {
  it('identifies files by content, not name', () => {
    expect(detectKind(Buffer.from('%PDF-1.7 rest'))).toBe('pdf');
    expect(detectKind(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))).toBe('jpeg');
    expect(detectKind(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe('png');
    expect(detectKind(Buffer.from([0x50, 0x4b, 0x03, 0x04]))).toBe('docx');
  });

  it('rejects anything else', () => {
    expect(detectKind(Buffer.from('<script>alert(1)</script>'))).toBeNull();
    expect(detectKind(Buffer.alloc(0))).toBeNull();
  });
});
