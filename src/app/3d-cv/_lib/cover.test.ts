import { describe, expect, it } from 'vitest';
import { introSentence } from './cv';

const edu = { degree: 'Master of Science', institution: 'NUST' };

describe('the cover letter introduction reads well for any Professional Title', () => {
  it('does not call a field of study a person', () => {
    expect(introSentence('Computer Science', edu)).toBe('I have a background in Computer Science and hold a Master of Science from NUST.');
  });
  it('uses "I am a" for a role and picks a or an', () => {
    expect(introSentence('Marketing Manager', edu)).toBe('I am a Marketing Manager with a Master of Science from NUST.');
    expect(introSentence('Electrical Engineer', undefined)).toBe('I am an Electrical Engineer.');
  });
  it('reads a career stage naturally', () => {
    expect(introSentence('Fresh graduate', edu)).toBe('I am a fresh graduate with a Master of Science from NUST.');
  });
  it('reads the default stage labels naturally', () => {
    expect(introSentence('Junior / Fresh Candidate', undefined)).toBe('I am a junior / fresh candidate.');
    expect(introSentence('Mid-Career Professional', undefined)).toBe('I am a mid-career professional.');
  });
  it('copes with a missing title or degree', () => {
    expect(introSentence('', edu)).toBe('I hold a Master of Science from NUST.');
    expect(introSentence('', undefined)).toBe('');
  });
});
