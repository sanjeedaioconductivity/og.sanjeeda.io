import { describe, expect, it } from 'vitest';
import { contactLines, isExpired, makeVersion, planCv, takeLink } from './cv';
import { EMPTY_ATTRIBUTES, EMPTY_ENTRIES, type Entry } from './entries';
import { GENERAL_JOB, analyzeJob } from './jobs';
import type { ProfileSnapshot } from './matching';

const entry = (values: Record<string, string>): Entry => ({ id: Math.random().toString(36), values, evidence: null });

const profile: ProfileSnapshot = {
  basic: {
    fullName: 'Ayesha Khan',
    title: 'Web Developer',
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
    skills: [entry({ name: 'React', category: 'Technical', level: 'Advanced' }), entry({ name: 'Excel', category: 'Tools / Software', level: 'Good' })],
    projects: [entry({ title: 'Shop website', type: 'Freelance', summary: 'Built an online shop.' })],
    certifications: [entry({ name: 'PMP', issuer: 'PIM' })],
  },
  attributes: EMPTY_ATTRIBUTES,
};

const now = new Date('2026-11-11T10:00:00Z');

describe('general 3D CV (no job description)', () => {
  const version = makeVersion({ id: 'g', job: GENERAL_JOB, mode: 'standard', stage: 'junior', profile, now });
  const plan = planCv(version);

  it('shows every section that has entries, with nothing hidden as "not relevant"', () => {
    const headings = plan.doc.sections.map((s) => s.dimension);
    expect(headings).toEqual(expect.arrayContaining(['skills', 'projects', 'certifications']));
    expect(plan.hiddenSections.some((h) => h.reason === 'Not relevant to this job')).toBe(false);
  });

  it('is named My 3D CV, never expires, and its summary uses the candidate’s own skills', () => {
    expect(version.name).toBe('My 3D CV – 11 Nov');
    expect(version.expiresAt).toBeNull();
    expect(isExpired(version)).toBe(false);
    expect(plan.doc.summary).toContain('Skilled in React and Excel.');
    expect(plan.doc.summary).toContain('Holds 1 certification.');
    expect(plan.doc.summary).not.toContain('Seeking');
  });

  it('lists skills by name only, on one line', () => {
    const skills = plan.doc.sections.find((s) => s.dimension === 'skills')!;
    expect(skills.inline).toBe(true);
    expect(skills.items.map((i) => [i.heading, i.sub])).toEqual([
      ['React', ''],
      ['Excel', ''],
    ]);
    expect(plan.doc.sections.find((s) => s.dimension === 'projects')?.inline).toBe(false);
  });

  it('a CV for a job still filters by that job', () => {
    const job = { id: 'j', source: 'paste' as const, text: 'Data Entry Officer\nRequirements: Excel', analysis: analyzeJob('Data Entry Officer\nRequirements: Excel') };
    const jobPlan = planCv(makeVersion({ id: 'j', job, mode: 'standard', stage: 'junior', profile, now }));
    expect(jobPlan.hiddenSections.some((h) => h.reason === 'Not relevant to this job')).toBe(true);
  });
});

describe('takeLink', () => {
  it('moves a link out of a project description', () => {
    expect(takeLink('Integrated platform with analytics. Link: https://www.sanjeeda.io.')).toEqual({
      text: 'Integrated platform with analytics.',
      link: 'https://www.sanjeeda.io',
    });
    expect(takeLink('Https://www.sanjeeda.io/pgp-access Multi-role platform for candidates.')).toEqual({
      text: 'Multi-role platform for candidates.',
      link: 'https://www.sanjeeda.io/pgp-access',
    });
    expect(takeLink('Career matches and trait analysis. https://www.sanjeeda.io/khudiassessment.')).toEqual({
      text: 'Career matches and trait analysis.',
      link: 'https://www.sanjeeda.io/khudiassessment',
    });
    expect(takeLink('No link here.')).toEqual({ text: 'No link here.', link: '' });
  });
});

describe('education in the CV', () => {
  it('puts the years on the right of the institute, with no bullets', () => {
    const withEdu: ProfileSnapshot = {
      ...profile,
      entries: {
        ...profile.entries,
        education: [entry({ degree: 'BS Computer Science', institution: 'SSUET', startYear: '2019', endYear: '2024', grade: 'CGPA 2.89', fyp: 'Image captioning' })],
      },
    };
    const plan = planCv(makeVersion({ id: 'e', job: GENERAL_JOB, mode: 'standard', stage: 'junior', profile: withEdu, now }));
    const [item] = plan.doc.sections.find((s) => s.dimension === 'education')!.items;
    expect([item.heading, item.sub, item.subRight, item.intro, item.bullets]).toEqual([
      'BS Computer Science',
      'SSUET · CGPA 2.89',
      '2019 – 2024',
      'Final year project: Image captioning.',
      [],
    ]);
  });
});

describe('certifications in the CV', () => {
  it('puts the issue date on the right of the certificate name, and the credential ID as a small note', () => {
    const withCert: ProfileSnapshot = {
      ...profile,
      entries: { ...profile.entries, certifications: [entry({ name: 'PMP', issuer: 'PIM', issued: '2026-01', credentialId: 'DPM-K-25-69-16' })] },
    };
    const plan = planCv(makeVersion({ id: 'c', job: GENERAL_JOB, mode: 'standard', stage: 'junior', profile: withCert, now }));
    const [item] = plan.doc.sections.find((s) => s.dimension === 'certifications')!.items;
    expect([item.sub, item.subRight, item.note, item.bullets]).toEqual(['PIM', 'Issued Jan 2026', 'Credential ID: DPM-K-25-69-16', []]);
  });
});

describe('experience in the CV', () => {
  it('puts the dates on the right of the company line', () => {
    const withJob: ProfileSnapshot = {
      ...profile,
      entries: {
        ...profile.entries,
        experience: [entry({ title: 'Full Stack Developer', organization: 'Conductivity Consultancy Pvt. Ltd', location: 'Karachi', start: '2025-01', current: 'true', type: 'Full-time' })],
      },
    };
    const plan = planCv(makeVersion({ id: 'x', job: GENERAL_JOB, mode: 'standard', stage: 'junior', profile: withJob, now }));
    const [item] = plan.doc.sections.find((s) => s.dimension === 'experience')!.items;
    expect([item.sub, item.subEnd]).toEqual(['Conductivity Consultancy Pvt. Ltd · Karachi', 'Jan 2025 – Present']);
  });
});

describe('exposure in the CV', () => {
  it('uses the exposure type as the heading, with no context bullets', () => {
    const withExposure: ProfileSnapshot = {
      ...profile,
      entries: {
        ...profile.entries,
        exposure: [entry({ title: 'Consulting sector', type: 'Industry exposure', context: 'Worked as Full Stack Developer at Conductivity Consultancy Pvt. Ltd.', duration: '1 year 11 months' })],
      },
    };
    const plan = planCv(makeVersion({ id: 'x', job: GENERAL_JOB, mode: 'standard', stage: 'junior', profile: withExposure, now }));
    const [item] = plan.doc.sections.find((s) => s.dimension === 'exposure')!.items;
    expect([item.heading, item.sub, item.subRight, item.bullets]).toEqual(['Industry exposure', 'Consulting sector', '1 year 11 months', []]);
  });
});

describe('contactLines', () => {
  it('puts links on their own line', () => {
    expect(
      contactLines(['tarb@example.com', '+923001234567', 'Karachi, Pakistan', 'https://www.linkedin.com/in/someone', 'github.com/someone']),
    ).toEqual({
      details: 'tarb@example.com  |  +923001234567  |  Karachi, Pakistan',
      links: 'https://www.linkedin.com/in/someone  |  github.com/someone',
    });
  });
});

describe('attributes in the CV', () => {
  it('lists every rated attribute in a grid with rating dots, strongest first', () => {
    const rated: ProfileSnapshot = {
      ...profile,
      attributes: {
        ...EMPTY_ATTRIBUTES,
        Reliability: { rating: 'Low', source: 'Test or assessment' },
        'Problem Solving': { rating: 'High', source: 'Self-reflection' },
        Teamwork: { rating: 'Medium', source: 'Self-reflection' },
      },
    };
    const plan = planCv(makeVersion({ id: 'a', job: GENERAL_JOB, mode: 'standard', stage: 'junior', profile: rated, now }));
    const section = plan.doc.sections.find((s) => s.dimension === 'attributes')!;
    expect(section.grid).toBe(true);
    expect(section.items.map((i) => [i.heading, i.dots])).toEqual([
      ['Problem Solving', 5],
      ['Teamwork', 3],
      ['Reliability', 2],
    ]);
  });
});
