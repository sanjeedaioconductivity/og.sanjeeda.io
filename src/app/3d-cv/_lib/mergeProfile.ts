import type { ProfileFromCv } from '@/lib/cv3d/mapExtraction';
import { SPECS, type Attributes, type EntriesByDimension, type Entry, type ListDimensionId } from './entries';
import { isSampleAttributes, isSampleEntry, SAMPLE_BASIC_PROFILE } from './sample';

/**
 * Adds what was read from a CV to the current profile. Anything the candidate
 * typed or confirmed stays. Unconfirmed items from an earlier upload are
 * replaced, and sample data goes, so real and made-up items never sit together.
 */

/** The fields that make two entries the same item. */
const SAME_ITEM_FIELDS: Partial<Record<ListDimensionId, string[]>> = {
  experience: ['title', 'organization'],
  education: ['degree', 'institution'],
};

function itemKey(dimension: ListDimensionId, entry: Entry): string {
  const fields = SAME_ITEM_FIELDS[dimension] ?? [SPECS[dimension].fields[0].key];
  return fields.map((f) => entry.values[f]?.trim().toLowerCase() ?? '').join('|');
}

export function mergeEntries(current: EntriesByDimension, incoming: EntriesByDimension): EntriesByDimension {
  const merged = { ...current };
  for (const dimension of Object.keys(SPECS) as ListDimensionId[]) {
    const kept = current[dimension].filter((e) => !isSampleEntry(dimension, e) && (!e.origin || e.origin.confirmed));
    const known = new Set(kept.map((e) => itemKey(dimension, e)));
    merged[dimension] = [...kept, ...incoming[dimension].filter((e) => !known.has(itemKey(dimension, e)))];
  }
  return merged;
}

/** Sample ratings go too: a real CV must not arrive with made-up attributes. */
export function clearSampleAttributes(attributes: Attributes, empty: Attributes): Attributes {
  return isSampleAttributes(attributes) ? empty : attributes;
}

/** A detail the candidate already gave wins; a sample value counts as blank. */
export function mergeBasicField(key: 'title' | 'linkedin' | 'portfolio', current: string, fromCv: ProfileFromCv['basic'][typeof key]): string {
  return current && current !== SAMPLE_BASIC_PROFILE[key] ? current : fromCv;
}
