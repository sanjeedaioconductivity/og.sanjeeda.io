import { describe, expect, it } from 'vitest';
import { dimensionNote, EMPTY_ATTRIBUTES, missingFields, scoreOf, type ListDimensionId } from '@/app/3d-cv/_lib/entries';
import { readCvByHeadings } from './headingReader';
import { mapExtraction } from './mapExtraction';

/**
 * A full CV in a plain Pakistani-style layout, checked field by field: what each
 * dimension stores, and what the candidate is still asked for.
 */
const CV = `Ayesha Khan
Lahore, Pakistan | ayesha@example.com | linkedin.com/in/ayesha-khan

Career Objective
Seeking a senior project role in a growing organization.

Professional Experience:
Project Manager
Example Telecom (Pvt) Ltd | March 2021 - Present
• Led delivery of a billing system for 2 million customers
• Managed a team of 12 engineers
Business Analyst, Sample Bank Limited, Jun 2017 – Feb 2021
• Gathered requirements from branch teams

Education:
MBA (Finance), Lahore School of Economics, 2014 - 2016
CGPA: 3.6 / 4.0
BS Computer Science, University of the Punjab, 2010 - 2014

Key Skills:
Project Planning, Risk Management, MS Project
Soft Skills: Leadership, Negotiation

Major Projects:
Billing System Migration - Moved 2 million customers to a new platform
Branch Automation Rollout - Automated reporting across 40 branches

Certifications/Diploma:
Project Management Professional (PMP) from Pakistan Institute of Management (PIM)
ITIL Foundation - AXELOS, Mar 2020

Trainings & Workshops:
Leadership Essentials - Dale Carnegie, Nov 2019

Industries:
Banking, Telecom

Languages: English, Urdu

References:
Available on request`;

const { entries, found, rejected } = mapExtraction(readCvByHeadings([CV]), [CV]);
const values = (dimension: ListDimensionId) => entries[dimension].map((e) => e.values);

describe('values stored in each dimension', () => {
  it('traces every item to the file', () => {
    expect(rejected).toBe(0);
    expect(found).toBeGreaterThan(15);
  });

  it('Experience', () => {
    expect(values('experience')).toEqual([
      {
        title: 'Project Manager',
        organization: 'Example Telecom (Pvt) Ltd',
        start: '2021-03',
        current: 'true',
        responsibilities: 'Led delivery of a billing system for 2 million customers\nManaged a team of 12 engineers',
      },
      {
        title: 'Business Analyst',
        organization: 'Sample Bank Limited',
        start: '2017-06',
        end: '2021-02',
        responsibilities: 'Gathered requirements from branch teams',
      },
    ]);
  });

  it('Education', () => {
    expect(values('education')).toEqual([
      expect.objectContaining({ degree: 'MBA (Finance)', institution: 'Lahore School of Economics', startYear: '2014', endYear: '2016' }),
      { degree: 'BS Computer Science', institution: 'University of the Punjab', startYear: '2010', endYear: '2014' },
    ]);
    expect(values('education')[0].grade).toContain('3.6');
  });

  it('Skills', () => {
    expect(values('skills')).toEqual([
      { name: 'Project Planning' },
      { name: 'Risk Management' },
      { name: 'MS Project' },
      { name: 'Leadership', category: 'Soft / Behavioral' },
      { name: 'Negotiation', category: 'Soft / Behavioral' },
    ]);
  });

  it('Projects', () => {
    expect(values('projects')).toEqual([
      { title: 'Billing System Migration', summary: 'Moved 2 million customers to a new platform' },
      { title: 'Branch Automation Rollout', summary: 'Automated reporting across 40 branches' },
    ]);
  });

  it('Certifications', () => {
    expect(values('certifications')).toEqual([
      { name: 'Project Management Professional (PMP)', issuer: 'Pakistan Institute of Management (PIM)' },
      { name: 'ITIL Foundation', issuer: 'AXELOS', issued: '2020-03' },
    ]);
  });

  it('Trainings', () => {
    expect(values('trainings')).toEqual([{ title: 'Leadership Essentials', provider: 'Dale Carnegie', completed: '2019-11' }]);
  });

  it('Exposure', () => {
    expect(values('exposure')).toEqual([{ title: 'Banking' }, { title: 'Telecom' }]);
  });

  it('leaves out sections that are not profile data', () => {
    const everything = JSON.stringify(entries);
    for (const text of ['Available on request', 'Seeking a senior', 'Urdu']) expect(everything).not.toContain(text);
  });
});

describe('what the candidate sees for this CV', () => {
  it('shows Needs Review, never Missing, for dimensions the CV covers', () => {
    const scores = scoreOf(entries, EMPTY_ATTRIBUTES);
    for (const id of ['experience', 'education', 'skills', 'projects', 'certifications', 'trainings', 'exposure'] as const) {
      expect(scores[id]).toBeGreaterThan(0);
    }
    expect(scores.knowledge).toBe(0);
    expect(scores.attributes).toBe(0);
  });

  it('says exactly what is left to do', () => {
    expect(missingFields('certifications', entries.certifications[0])).toEqual(['Issue date']);
    expect(missingFields('projects', entries.projects[0])).toEqual(['Project type', 'Your role']);
    expect(missingFields('education', entries.education[0])).toEqual([]);
    expect(dimensionNote('education', entries.education)).toBe('2 found: 2 to confirm');
  });
});
