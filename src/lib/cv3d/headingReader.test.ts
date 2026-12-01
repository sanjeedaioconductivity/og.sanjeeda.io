import { jsPDF } from 'jspdf';
import { describe, expect, it } from 'vitest';
import { missingFields } from '@/app/3d-cv/_lib/entries';
import { CvExtractionSchema } from './extractionSchema';
import { readCvByHeadings, toMonth } from './headingReader';
import { mapExtraction } from './mapExtraction';
import { textOf } from './readCv';

const CV = `Tarb Example
Karachi, Pakistan | linkedin.com/in/tarb-example | github.com/tarbexample

PROFESSIONAL SUMMARY
Developer with five years of experience in banking software.

WORK EXPERIENCE
Senior Software Engineer
Acme Bank Ltd | Jan 2022 - Present
• Built payment APIs used by branch staff
• Led a team of four developers
IT Support Officer, Globex Solutions, 03/2019 – 12/2021
- Ran the help desk

EDUCATION
BS Computer Science, University of Karachi, 2015 - 2019
CGPA: 3.4 / 4.0
Intermediate (Pre-Engineering)
Govt. Science College, 2013 - 2015

Skills:
Technical: SQL, Python, Node.js
Soft Skills: Communication, Teamwork

Projects
Payroll System
• Built a payroll tool for a small company

CERTIFICATIONS
AWS Certified Cloud Practitioner - Amazon, Feb 2024

Training
Effective Communication - Coursera, Oct 2023

References
Available on request`;

describe('readCvByHeadings', () => {
  const read = readCvByHeadings([CV]);

  it('produces the same shape as AI reading', () => {
    expect(CvExtractionSchema.safeParse(read).success).toBe(true);
  });

  it('reads jobs in both common layouts', () => {
    expect(read.experience).toHaveLength(2);
    expect(read.experience[0]).toMatchObject({
      title: 'Senior Software Engineer',
      organization: 'Acme Bank Ltd',
      start: '2022-01',
      end: '',
      current: true,
    });
    expect(read.experience[0].responsibilities).toEqual(['Built payment APIs used by branch staff', 'Led a team of four developers']);
    expect(read.experience[1]).toMatchObject({
      title: 'IT Support Officer',
      organization: 'Globex Solutions',
      start: '2019-03',
      end: '2021-12',
      current: false,
    });
  });

  it('reads education with years and grade', () => {
    expect(read.education[0]).toMatchObject({
      degree: 'BS Computer Science',
      institution: 'University of Karachi',
      startYear: '2015',
      endYear: '2019',
    });
    expect(read.education[0].grade).toContain('3.4');
    expect(read.education[1]).toMatchObject({ institution: 'Govt. Science College', startYear: '2013', endYear: '2015' });
  });

  it('splits skills, uses their labels, and never guesses a level', () => {
    expect(read.skills.map((s) => s.name)).toEqual(['SQL', 'Python', 'Node.js', 'Communication', 'Teamwork']);
    expect(read.skills[0].category).toBe('Technical');
    expect(read.skills[3].category).toBe('Soft / Behavioral');
    expect(read.skills.every((s) => s.level === '')).toBe(true);
  });

  it('reads projects, certifications and trainings', () => {
    expect(read.projects[0]).toMatchObject({ title: 'Payroll System', summary: 'Built a payroll tool for a small company' });
    expect(read.certifications[0]).toMatchObject({ name: 'AWS Certified Cloud Practitioner', issuer: 'Amazon', issued: '2024-02' });
    expect(read.trainings[0]).toMatchObject({ title: 'Effective Communication', provider: 'Coursera', completed: '2023-10' });
  });

  it('finds links, and ignores sections outside the profile', () => {
    expect(read.basic.linkedin).toBe('linkedin.com/in/tarb-example');
    expect(read.basic.portfolio).toBe('github.com/tarbexample');
    expect(JSON.stringify(read)).not.toContain('Available on request');
  });

  it('never adds attributes', () => {
    expect(read).not.toHaveProperty('attributes');
  });

  it('gives quotes that all pass the check against the file', () => {
    const profile = mapExtraction(read, [CV]);
    expect(profile.rejected).toBe(0);
    expect(profile.found).toBeGreaterThan(10);
    expect(Object.values(profile.entries).flat().every((e) => e.origin?.verified && !e.origin.confirmed)).toBe(true);
  });

  it('leaves what a CV does not say for the candidate to add', () => {
    const { entries } = mapExtraction(read, [CV]);
    expect(missingFields('experience', entries.experience[0])).toEqual(['Employment type']);
    expect(missingFields('skills', entries.skills[0])).toEqual(['Proficiency']);
  });

  it('keeps one copy of an item repeated across files', () => {
    expect(readCvByHeadings([CV, CV]).experience).toHaveLength(2);
  });

  it('finds nothing in text with no headings, rather than guessing', () => {
    const empty = mapExtraction(readCvByHeadings(['Dear Sir, please find attached my application.']), ['x']);
    expect(empty.found).toBe(0);
  });

  it('works on a real PDF', async () => {
    const doc = new jsPDF();
    ['WORK EXPERIENCE', 'Software Engineer', 'Acme Ltd | Jan 2022 - Present', '• Built APIs for clients', 'SKILLS', 'SQL, Excel, Python'].forEach((l, i) =>
      doc.text(l, 10, 20 + i * 8),
    );
    const text = await textOf({ kind: 'pdf', bytes: Buffer.from(doc.output('arraybuffer')) });
    const profile = mapExtraction(readCvByHeadings([text!]), [text]);
    expect(profile.entries.experience[0].values).toMatchObject({ title: 'Software Engineer', organization: 'Acme Ltd', current: 'true' });
    expect(profile.entries.skills.map((s) => s.values.name)).toEqual(['SQL', 'Excel', 'Python']);
  }, 20000);
});

describe('headings written in different ways', () => {
  const read = (text: string) => readCvByHeadings([text]);

  it('reads a joined heading and keeps the full certification name', () => {
    const cv = 'Certifications/Diploma:\nProject Management Professional (PMP) from Pakistan Institute of Management (PIM)';
    expect(read(cv).certifications).toEqual([
      expect.objectContaining({ name: 'Project Management Professional (PMP)', issuer: 'Pakistan Institute of Management (PIM)' }),
    ]);
  });

  it.each([
    'PROJECTS', 'Projects:', 'Key Projects', 'Major Projects', 'Projects Handled', 'Projects Completed', 'Academic & Personal Projects',
    'PROJECT EXPERIENCE', 'Project Experience:', 'Relevant Projects', 'Notable Projects:', '■ Projects', 'P R O J E C T S',
  ])('finds projects under "%s"', (heading) => {
    const { projects } = read(`${heading}\nERP Rollout\n• Moved finance to a new system`);
    expect(projects.map((p) => p.title)).toEqual(['ERP Rollout']);
  });

  it.each([
    ['Certificates', 'certifications'],
    ['Professional Certifications & Licenses', 'certifications'],
    ['TRAINING & DEVELOPMENT', 'trainings'],
    ['Courses and Workshops:', 'trainings'],
    ['Academic Qualifications', 'education'],
    ['Education & Credentials', 'education'],
    ['Career Experience', 'experience'],
    ['Skills & Abilities:', 'skills'],
  ] as const)('files "%s" under %s', (heading, dimension) => {
    const line = dimension === 'education' ? 'BS Physics, University of Lahore, 2010 - 2014' : dimension === 'experience' ? 'Analyst, Acme Ltd, Jan 2020 - Mar 2021' : 'Item One';
    expect(read(`${heading}\n${line}`)[dimension]).toHaveLength(1);
  });

  it('does not mistake job titles for headings', () => {
    const cv = 'WORK EXPERIENCE\nTraining Manager\nAcme Ltd | Jan 2020 - Mar 2021\n• Ran courses\nEducation Officer\nGlobex Ltd | Apr 2021 - Present';
    const { experience, trainings, education } = read(cv);
    expect(experience.map((e) => e.title)).toEqual(['Training Manager', 'Education Officer']);
    expect(trainings).toEqual([]);
    expect(education).toEqual([]);
  });

  it('does not treat a project manager job as a projects section', () => {
    expect(read('EXPERIENCE\nProject Manager\nAcme Ltd | Jan 2020 - Present').projects).toEqual([]);
  });

  it('reads a heading with content on the same line', () => {
    expect(read('Projects: ERP Rollout').projects.map((p) => p.title)).toEqual(['ERP Rollout']);
    expect(read('Certifications: PMP').certifications.map((c) => c.name)).toEqual(['PMP']);
  });

  it('keeps tools inside a job, and skips one-line extras', () => {
    const cv = 'EXPERIENCE\nDeveloper\nAcme Ltd | Jan 2020 - Present\nTools: Jira\nLanguages: English\n• Built APIs';
    const [job] = read(cv).experience;
    expect(job.responsibilities).toContain('Tools: Jira');
    expect(job.responsibilities).toContain('Built APIs');
    expect(read(cv).skills).toEqual([]);
  });

  it('takes one project per bullet when there are no titles', () => {
    const { projects } = read('Projects\n• ERP Rollout: moved finance to a new system\n• CRM Upgrade\n1. Data Migration');
    expect(projects.map((p) => p.title)).toEqual(['ERP Rollout', 'CRM Upgrade', 'Data Migration']);
    expect(projects[0].summary).toBe('moved finance to a new system');
  });

  it('every item in a mixed layout still traces to the file', () => {
    const cv = 'Key Projects:\n1. ERP Rollout\nCertifications/Diploma:\nPMP from PIM, Feb 2024\nProfessional Experience\nManager, Acme Ltd, Jan 2020 - Present';
    const profile = mapExtraction(read(cv), [cv]);
    expect(profile.rejected).toBe(0);
    expect(profile.entries.certifications[0].values).toMatchObject({ name: 'PMP', issuer: 'PIM', issued: '2024-02' });
  });
});

describe('toMonth', () => {
  it('converts the common date styles', () => {
    expect(toMonth('Jan 2022')).toBe('2022-01');
    expect(toMonth('September, 2021')).toBe('2021-09');
    expect(toMonth('03/2019')).toBe('2019-03');
  });

  it('leaves a year alone blank instead of inventing a month', () => {
    expect(toMonth('2022')).toBe('');
  });
});

describe('experience laid out as title and dates on one line, employer underneath', () => {
  // The layout of a real CV that was read wrongly: a divider line above the job, the
  // title and dates on one line, and the employer on the next line.
  const CV = `Experience
____________________________________________________________________________________________________
Full Stack Developer                                                                Jan 2025 – Present
Conductivity Consultancy Pvt. Ltd
• Built the company website's enquiry system.
• Set up automatic emails with Resend.`;

  it('reads the title, employer and responsibilities, ignoring the divider', () => {
    const [job] = readCvByHeadings([CV]).experience;
    expect(job.title).toBe('Full Stack Developer');
    expect(job.organization).toBe('Conductivity Consultancy Pvt. Ltd');
    expect(job.start).toBe('2025-01');
    expect(job.current).toBe(true);
    expect(job.responsibilities).toEqual(["Built the company website's enquiry system.", 'Set up automatic emails with Resend.']);
  });

  it('keeps an unbulleted sentence as a responsibility, not an employer', () => {
    const [job] = readCvByHeadings([`Experience\nSoftware Engineer   Jan 2020 - Dec 2022\nBuilt the billing system for the whole company.`]).experience;
    expect(job.organization).toBe('');
    expect(job.responsibilities).toEqual(['Built the billing system for the whole company.']);
  });
});
