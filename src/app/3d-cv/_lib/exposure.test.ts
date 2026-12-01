import { describe, expect, it } from 'vitest';
import type { EntriesByDimension, Entry } from './entries';
import { suggestExposure } from './exposure';

const entry = (values: Record<string, string>): Entry => ({ id: Math.random().toString(36), values, evidence: null });

const empty = (): EntriesByDimension => ({
  knowledge: [],
  skills: [],
  projects: [],
  education: [],
  certifications: [],
  trainings: [],
  experience: [],
  exposure: [],
});

describe('suggestExposure', () => {
  it('suggests nothing for an empty profile', () => {
    expect(suggestExposure(empty())).toEqual([]);
  });

  it('suggests the industry from the employer, with the job as context', () => {
    const p = empty();
    p.experience.push(entry({ title: 'Relationship Officer', organization: 'Example Bank Ltd', start: '2020-01', end: '2022-07' }));
    const [s] = suggestExposure(p);
    expect(s).toMatchObject({
      title: 'Banking and finance sector',
      type: 'Industry exposure',
      context: 'Worked as Relationship Officer at Example Bank Ltd.',
      related: 'Relationship Officer at Example Bank Ltd',
      duration: '2 years 7 months', // Jan 2020 – Jul 2022 inclusive, as the Experience card counts it
    });
  });

  it('suggests from what a job involved, quoting the line it came from', () => {
    const p = empty();
    p.experience.push(
      entry({
        title: 'Team Lead',
        organization: 'Acme Software House',
        responsibilities: 'Led a team of 6 developers\nPresented progress to clients every week\nWrote documentation',
      }),
    );
    const types = suggestExposure(p).map((s) => [s.type, s.context]);
    expect(types).toContainEqual(['Leadership exposure', 'Led a team of 6 developers']);
    expect(types).toContainEqual(['Client exposure', 'Presented progress to clients every week']);
    expect(types.find(([t]) => t === 'Industry exposure')).toBeTruthy(); // "Software"
  });

  it('suggests client exposure from client and freelance projects only', () => {
    const p = empty();
    p.projects.push(entry({ title: 'Shop website', type: 'Freelance', summary: 'Built an online shop for a bakery.' }));
    p.projects.push(entry({ title: 'Final year project', type: 'Academic' }));
    expect(suggestExposure(p).map((s) => s.title)).toEqual(['Client work: Shop website']);
  });

  it('groups tools and software skills into one suggestion', () => {
    const p = empty();
    for (const name of ['Jira', 'Postman', 'Vercel', 'MS Project', 'GitHub']) p.skills.push(entry({ name, category: 'Tools / Software' }));
    p.skills.push(entry({ name: 'Python', category: 'Technical' }));
    const [s] = suggestExposure(p);
    expect(s.title).toBe('Tools and systems: Jira, Postman, Vercel, MS Project and more');
    expect(s.context).toBe('Hands-on use of Jira, Postman, Vercel, MS Project, GitHub.');
  });

  it('hides a suggestion the candidate already added', () => {
    const p = empty();
    p.experience.push(entry({ organization: 'City Hospital' }));
    expect(suggestExposure(p)).toHaveLength(1);
    p.exposure.push(entry({ title: 'Healthcare sector' }));
    expect(suggestExposure(p)).toHaveLength(0);
  });

  it('does not guess an industry from a name with no sector words', () => {
    const p = empty();
    p.experience.push(entry({ title: 'Assistant', organization: 'Khan & Sons' }));
    expect(suggestExposure(p)).toEqual([]);
  });
});
