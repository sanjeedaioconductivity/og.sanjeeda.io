import { newId, type Entry, type EntriesByDimension, type ListDimensionId } from '@/app/3d-cv/_lib/entries';
import type { CvExtraction } from './extractionSchema';

/**
 * Turns Claude's answer into profile entries, keeping only what can be traced
 * back to the CV. This is the check that stops a made-up item reaching a
 * candidate: every item carries a quote, and the quote must exist in the file.
 *
 * A scanned PDF or a photo has no text layer to compare against. Those items are
 * kept but marked unverified, and the review screen says so.
 */

export interface ProfileFromCv {
  basic: { title: string; linkedin: string; portfolio: string };
  entries: EntriesByDimension;
  found: number;
  /** Items dropped because their quote is not in the CV, or they have no name. */
  rejected: number;
  /** Items kept without a quote check, because the file has no readable text. */
  unverified: number;
  /** Set by the route: AI reading, or the free heading rules. */
  method?: 'ai' | 'headings';
}

/** Spacing, punctuation and PDF line breaks must not make a real quote fail. */
export function normalizeForMatch(value: string): string {
  return value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
}

const MIN_QUOTE_LENGTH = 3;

/** `sourceTexts` holds one value per uploaded file: its text, or null when it has none. */
export function checkQuote(quote: string, sourceTexts: (string | null)[]): 'verified' | 'unverifiable' | 'rejected' {
  const needle = normalizeForMatch(quote);
  if (needle.length < MIN_QUOTE_LENGTH) return 'rejected';
  if (sourceTexts.some((t) => t !== null && normalizeForMatch(t).includes(needle))) return 'verified';
  return sourceTexts.some((t) => t === null) ? 'unverifiable' : 'rejected';
}

const asMonth = (v: string) => (/^\d{4}-(0[1-9]|1[0-2])$/.test(v.trim()) ? v.trim() : '');
const asYear = (v: string) => (/^\d{4}$/.test(v.trim()) ? v.trim() : '');
const asHours = (v: string) => (/^\d+(\.\d+)?$/.test(v.trim()) ? v.trim() : '');
const commas = (items: string[]) => items.map((s) => s.trim()).filter(Boolean).join(', ');
const lines = (items: string[]) => items.map((s) => s.trim()).filter(Boolean).join('\n');

type Item<D extends ListDimensionId> = CvExtraction[D][number];

/** Each dimension's item as the string values its entry form uses. */
const TO_VALUES: { [D in ListDimensionId]: (item: Item<D>) => Record<string, string> } = {
  knowledge: ({ area, level, source }) => ({ area, level, source }),
  skills: ({ name, category, level, source, lastUsed, related }) => ({ name, category, level, source, lastUsed, related }),
  projects: (p) => ({
    title: p.title,
    link: p.link ?? '',
    type: p.type,
    role: p.role,
    summary: p.summary,
    skills: commas(p.skills),
    knowledge: commas(p.knowledge),
    tools: commas(p.tools),
    outcome: p.outcome,
    start: asMonth(p.start),
    end: asMonth(p.end),
  }),
  education: (e) => ({
    degree: e.degree,
    institution: e.institution,
    startYear: asYear(e.startYear),
    endYear: asYear(e.endYear),
    grade: e.grade,
    majors: commas(e.majors),
    fyp: e.fyp,
  }),
  certifications: (c) => ({
    name: c.name,
    issuer: c.issuer,
    issued: asMonth(c.issued),
    expires: asMonth(c.expires),
    credentialId: c.credentialId,
    credentialUrl: c.credentialUrl,
  }),
  trainings: (t) => ({
    title: t.title,
    provider: t.provider,
    hours: asHours(t.hours),
    completed: asMonth(t.completed),
    areas: commas(t.areas),
    skills: commas(t.skills),
  }),
  experience: (e) => ({
    title: e.title,
    organization: e.organization,
    type: e.type,
    location: e.location,
    start: asMonth(e.start),
    end: e.current ? '' : asMonth(e.end),
    current: e.current ? 'true' : '',
    responsibilities: lines(e.responsibilities),
    achievements: lines(e.achievements),
    tools: commas(e.tools),
    skills: commas(e.skills),
  }),
  exposure: ({ title, type, context, duration, related, learned }) => ({ title, type, context, duration, related, learned }),
};

/** The field that names the item. Without it there is nothing to show. */
const NAME_FIELD: Record<ListDimensionId, string> = {
  knowledge: 'area',
  skills: 'name',
  projects: 'title',
  education: 'degree',
  certifications: 'name',
  trainings: 'title',
  experience: 'title',
  exposure: 'title',
};

const DIMENSIONS = Object.keys(NAME_FIELD) as ListDimensionId[];

function withoutBlanks(values: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(values)
      .map(([k, v]) => [k, v.trim()])
      .filter(([, v]) => v),
  );
}

export function mapExtraction(extraction: CvExtraction, sourceTexts: (string | null)[]): ProfileFromCv {
  const entries = {} as EntriesByDimension;
  let found = 0;
  let rejected = 0;
  let unverified = 0;

  for (const dimension of DIMENSIONS) {
    const toValues = TO_VALUES[dimension] as (item: Item<ListDimensionId>) => Record<string, string>;
    const kept: Entry[] = [];

    for (const item of extraction[dimension] as Item<ListDimensionId>[]) {
      const values = withoutBlanks(toValues(item));
      const check = checkQuote(item.quote, sourceTexts);
      if (check === 'rejected' || !values[NAME_FIELD[dimension]]) {
        rejected += 1;
        continue;
      }
      if (check === 'unverifiable') unverified += 1;
      found += 1;
      kept.push({
        id: newId(),
        values,
        evidence: null,
        origin: { quote: item.quote.trim(), verified: check === 'verified', confirmed: false },
      });
    }
    entries[dimension] = kept;
  }

  const { title, linkedin, portfolio } = extraction.basic;
  return { basic: { title: title.trim(), linkedin: linkedin.trim(), portfolio: portfolio.trim() }, entries, found, rejected, unverified };
}
