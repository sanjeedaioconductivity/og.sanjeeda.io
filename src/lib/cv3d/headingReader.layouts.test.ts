import { describe, expect, it } from 'vitest';
import { readCvByHeadings } from './headingReader';

/**
 * Common CV layouts that many candidates will upload, each checked for the
 * experience and education it should produce. Each layout is written the way
 * PDF and Word text comes out: dividers, tabs and extra spaces included.
 */

const jobs = (cv: string) => readCvByHeadings([cv]).experience.map((j) => [j.title, j.organization, j.start, j.current]);

describe('experience layouts', () => {
  it('two jobs separated by divider lines', () => {
    const cv = `WORK EXPERIENCE
================
Software Engineer                    Mar 2022 – Present
Acme Technologies Pvt Ltd
• Built APIs
----------------
Junior Developer                     Jan 2020 – Feb 2022
Beta Solutions
• Fixed bugs`;
    expect(jobs(cv)).toEqual([
      ['Software Engineer', 'Acme Technologies Pvt Ltd', '2022-03', true],
      ['Junior Developer', 'Beta Solutions', '2020-01', false],
    ]);
  });

  it('title | company | dates on one line', () => {
    const cv = `Experience
Project Manager | Example Telecom (Pvt) Ltd | March 2021 - Present
• Led delivery`;
    expect(jobs(cv)).toEqual([['Project Manager', 'Example Telecom (Pvt) Ltd', '2021-03', true]]);
  });

  it('company on the line above, title and dates below', () => {
    const cv = `Professional Experience
Example Bank Ltd
Relationship Officer, Jun 2019 - Dec 2021
• Managed 120 accounts`;
    expect(jobs(cv)).toEqual([['Relationship Officer', 'Example Bank Ltd', '2019-06', false]]);
  });

  it('tab-separated table row from a Word file', () => {
    const cv = `Employment History
Data Analyst\tNorth Group\t01/2021 - 12/2023
• Built dashboards`;
    expect(jobs(cv)).toEqual([['Data Analyst', 'North Group', '2021-01', false]]);
  });

  it('title at company with dates', () => {
    const cv = `Experience
Marketing Executive at Sunrise Foods Limited (Feb 2023 - Present)
• Ran campaigns`;
    expect(jobs(cv)).toEqual([['Marketing Executive', 'Sunrise Foods Limited', '2023-02', true]]);
  });
});

describe('education layouts', () => {
  const schools = (cv: string) => readCvByHeadings([cv]).education.map((e) => [e.degree, e.institution, e.startYear, e.endYear]);

  it('degree and university on separate lines under a divider', () => {
    const cv = `EDUCATION
__________________________
BS Computer Science                     2015 – 2019
University of Karachi`;
    expect(schools(cv)).toEqual([['BS Computer Science', 'University of Karachi', '2015', '2019']]);
  });
});

describe('project layouts', () => {
  it('reads the link after the name, and the Tech line as tools', () => {
    const cv = `Projects:
____________________________________________________________________
Khudi — Personality Assessment Platform                    Link: https://www.sanjeeda.io/khudiassessment
Multi-format personality and skills assessment using Likert scales, forced-choice, and situational judgment tests (SJT) to generate career matches.
Tech: Next.js, React, TypeScript, MongoDB
Offer Guide — Offer Evaluation Platform  Link: https://www.sanjeeda.io/offerguide
Intelligent system comparing job offers with market-percentile salary scoring & 7-category weighted evaluation
Tech: Next.js, React, TypeScript, Prisma, MySQL, MongoDB`;
    const projects = readCvByHeadings([cv]).projects.map((p) => [p.title, p.link, p.tools.join(', ')]);
    expect(projects).toEqual([
      ['Khudi — Personality Assessment Platform', 'https://www.sanjeeda.io/khudiassessment', 'Next.js, React, TypeScript, MongoDB'],
      ['Offer Guide — Offer Evaluation Platform', 'https://www.sanjeeda.io/offerguide', 'Next.js, React, TypeScript, Prisma, MySQL, MongoDB'],
    ]);
  });

  it('reads a link on its own line under the project', () => {
    const cv = `Projects
Weather App
github.com/someone/weather-app
• Shows a 5-day forecast`;
    const [p] = readCvByHeadings([cv]).projects;
    expect([p.title, p.link]).toEqual(['Weather App', 'github.com/someone/weather-app']);
  });
});
