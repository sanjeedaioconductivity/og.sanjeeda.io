import { describe, expect, it } from 'vitest';
import { EMPTY_ATTRIBUTES, EMPTY_ENTRIES, type Entry } from './entries';
import { clearSampleAttributes, mergeBasicField, mergeEntries } from './mergeProfile';
import { hasSampleData, SAMPLE_BASIC_PROFILE, sampleExtracted } from './sample';

const job = (title: string, organization: string, confirmed?: boolean): Entry => ({
  id: `${title}-${organization}`,
  evidence: null,
  values: { title, organization },
  origin: confirmed === undefined ? undefined : { quote: title, verified: true, confirmed },
});

const withJobs = (experience: Entry[]) => ({ ...EMPTY_ENTRIES, experience });

describe('mergeEntries', () => {
  it('keeps what the candidate typed or confirmed', () => {
    const merged = mergeEntries(withJobs([job('Typed', 'A'), job('Confirmed', 'B', true)]), EMPTY_ENTRIES);
    expect(merged.experience.map((e) => e.values.title)).toEqual(['Typed', 'Confirmed']);
  });

  it('replaces unconfirmed items from an earlier upload', () => {
    const merged = mergeEntries(withJobs([job('Old upload', 'A', false)]), withJobs([job('New upload', 'B', false)]));
    expect(merged.experience.map((e) => e.values.title)).toEqual(['New upload']);
  });

  it('does not add an item the candidate already has', () => {
    const merged = mergeEntries(withJobs([job('Dev', 'Acme')]), withJobs([job('dev', 'ACME', false)]));
    expect(merged.experience).toHaveLength(1);
    expect(merged.experience[0].origin).toBeUndefined();
  });

  it('keeps the same job title at two employers', () => {
    const merged = mergeEntries(withJobs([job('Dev', 'Acme')]), withJobs([job('Dev', 'Globex', false)]));
    expect(merged.experience).toHaveLength(2);
  });

  it('removes sample data, including data saved before sample entries were labelled', () => {
    const sample = sampleExtracted();
    expect(hasSampleData(sample.entries)).toBe(true);
    const merged = mergeEntries(sample.entries, withJobs([job('Real', 'Job', false)]));
    expect(hasSampleData(merged)).toBe(false);
    expect(merged.experience.map((e) => e.values.title)).toEqual(['Real']);
  });
});

describe('sample attributes', () => {
  it('are cleared, while real ratings stay', () => {
    expect(clearSampleAttributes(sampleExtracted().attributes, EMPTY_ATTRIBUTES)).toEqual(EMPTY_ATTRIBUTES);
    const real = { ...EMPTY_ATTRIBUTES, Teamwork: { rating: 'High' as const, source: 'Self-reflection' } };
    expect(clearSampleAttributes(real, EMPTY_ATTRIBUTES)).toEqual(real);
  });
});

describe('mergeBasicField', () => {
  it('keeps a value the candidate gave', () => {
    expect(mergeBasicField('title', 'Data Analyst', 'From CV')).toBe('Data Analyst');
  });

  it('fills a blank, and replaces a sample value', () => {
    expect(mergeBasicField('title', '', 'From CV')).toBe('From CV');
    expect(mergeBasicField('title', SAMPLE_BASIC_PROFILE.title, 'From CV')).toBe('From CV');
  });
});
