import { describe, expect, it } from 'vitest';
import { makeVersion, planCv } from './cv';
import { EMPTY_ATTRIBUTES, EMPTY_ENTRIES, type Entry } from './entries';
import { analyzeJob } from './jobs';
import type { ProfileSnapshot } from './matching';

const entry = (values: Record<string, string>): Entry => ({ id: Math.random().toString(36), values, evidence: null });

const profile: ProfileSnapshot = {
  basic: {
    fullName: 'Ayesha Khan',
    title: '',
    email: 'ayesha@example.com',
    mobile: '',
    city: 'Karachi',
    linkedin: '',
    portfolio: '',
    careerStage: 'junior',
    jobFamilies: [],
    preferredLocation: '',
  },
  entries: {
    ...EMPTY_ENTRIES,
    skills: [
      entry({ name: 'React', category: 'Technical', level: 'Advanced' }),
      entry({ name: 'Excel', category: 'Tools / Software', level: 'Good' }),
      entry({ name: 'Photoshop', category: 'Tools / Software', level: 'Good' }),
    ],
  },
  attributes: EMPTY_ATTRIBUTES,
};

const now = new Date('2026-11-11T10:00:00Z');
const job = (text: string) => ({ id: 'j', source: 'paste' as const, text, analysis: analyzeJob(text, []) });

describe('a CV made for a job keeps the rest of the profile one click away', () => {
  it('leaves out skills the job never mentions, and says how many', () => {
    const j = job('Office Assistant. Requirements: strong Excel experience and good communication.');
    const plan = planCv(makeVersion({ id: 'a', job: j, mode: 'standard', stage: 'junior', profile, now }));
    const skills = plan.doc.sections.find((s) => s.dimension === 'skills')!;
    expect(skills.items.map((i) => i.heading)).toEqual(['Excel']);
    expect(skills.moreCount).toBe(2);
  });

  it('shows all of them when the candidate chooses to, and then nothing is left over', () => {
    const j = job('Office Assistant. Requirements: strong Excel experience and good communication.');
    const plan = planCv(makeVersion({ id: 'b', job: j, mode: 'standard', stage: 'junior', profile, sections: { skills: 'show' }, now }));
    const skills = plan.doc.sections.find((s) => s.dimension === 'skills')!;
    expect(skills.items.map((i) => i.heading).sort()).toEqual(['Excel', 'Photoshop', 'React']);
    expect(skills.moreCount).toBe(0);
  });

  it('reports a whole section that was left out, with how many it holds', () => {
    const j = job('Welder. Requirements: arc welding and metal fabrication experience.');
    const plan = planCv(makeVersion({ id: 'c', job: j, mode: 'standard', stage: 'junior', profile, now }));
    const hidden = plan.hiddenSections.find((h) => h.dimension === 'skills');
    expect(hidden).toMatchObject({ canShow: true, count: 3, reason: 'Not relevant to this job' });
    const shown = planCv(makeVersion({ id: 'd', job: j, mode: 'standard', stage: 'junior', profile, sections: { skills: 'show' }, now }));
    expect(shown.doc.sections.some((s) => s.dimension === 'skills')).toBe(true);
  });
});
