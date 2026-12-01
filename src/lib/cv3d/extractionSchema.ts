import { z } from 'zod';
import {
  EMPLOYMENT_TYPES,
  EXPOSURE_TYPES,
  KNOWLEDGE_LEVELS,
  KNOWLEDGE_SOURCES,
  LAST_USED,
  PROJECT_TYPES,
  SKILL_CATEGORIES,
  SKILL_LEVELS,
  SKILL_SOURCES,
} from '@/app/3d-cv/_lib/entries';

/**
 * What Claude returns for a CV: the eight list dimensions of a 3D profile, using
 * the field names the entry forms already use, plus a few contact details.
 * Attribute Fitness is left out on purpose: a CV can't say how reliable someone
 * is, so those ratings stay with the candidate.
 *
 * Every field is required and "" means "not in the CV". Nullable fields would be
 * union types, and structured outputs cap how many of those a schema may hold.
 */

/** One of the form's options, or "" when the CV doesn't say. */
const choice = (options: readonly string[], description: string) =>
  z.enum(['', ...options]).describe(description);

const text = (description: string) => z.string().describe(description);
const list = (description: string) => z.array(z.string()).describe(description);
const month = (description: string) => z.string().describe(`${description} as YYYY-MM, or "" if no month and year are given.`);
const year = (description: string) => z.string().describe(`${description} as YYYY, or "" if not given.`);

const quote = z
  .string()
  .describe('The exact line from the CV this item comes from, copied word for word. Never paraphrase or combine separate lines.');

export const CvExtractionSchema = z.object({
  basic: z.object({
    title: text('Current or headline job title, exactly as written.'),
    linkedin: text('LinkedIn profile link.'),
    portfolio: text('Portfolio, personal website or GitHub link.'),
  }),
  knowledge: z.array(
    z.object({
      area: text('A subject or field of knowledge the CV names, such as a degree subject or a listed area of expertise.'),
      level: choice(KNOWLEDGE_LEVELS, 'Only if the CV states a level. Otherwise "".'),
      source: choice(KNOWLEDGE_SOURCES, 'Where it was gained, only if the CV shows this.'),
      quote,
    }),
  ),
  skills: z.array(
    z.object({
      name: text('The skill, tool or software as named in the CV.'),
      category: choice(SKILL_CATEGORIES, 'The category that fits this skill.'),
      level: choice(SKILL_LEVELS, 'Only if the CV states a proficiency. Otherwise "". Never infer it from years or job titles.'),
      source: choice(SKILL_SOURCES, 'Where it was used, only if the CV shows this.'),
      lastUsed: choice(LAST_USED, 'Only if the CV makes this clear.'),
      related: text('The project or job it was used in, if the CV connects them.'),
      quote,
    }),
  ),
  projects: z.array(
    z.object({
      title: text('Project name.'),
      link: text('The project link or URL, exactly as written in the CV, if it gives one.'),
      type: choice(PROJECT_TYPES, 'Only if the CV makes this clear.'),
      role: text("The candidate's role on the project, if stated."),
      summary: text("What the project was, using the CV's own words."),
      skills: list('Skills the CV says were used.'),
      knowledge: list('Knowledge areas the CV says were used.'),
      tools: list('Tools the CV says were used.'),
      outcome: text('The stated result. Only what the CV says.'),
      start: month('Start date'),
      end: month('End date'),
      quote,
    }),
  ),
  education: z.array(
    z.object({
      degree: text('Degree or program.'),
      institution: text('School, college or university.'),
      startYear: year('Start year'),
      endYear: year('End or expected year'),
      grade: text('Grade, CGPA or percentage, if stated.'),
      majors: list('Major subjects, if stated.'),
      fyp: text('Final year project, if stated.'),
      quote,
    }),
  ),
  certifications: z.array(
    z.object({
      name: text('Certification name.'),
      issuer: text('Issuing body, if stated.'),
      issued: month('Issue date'),
      expires: month('Expiry date'),
      credentialId: text('Credential ID, if stated.'),
      credentialUrl: text('Credential link, if stated.'),
      quote,
    }),
  ),
  trainings: z.array(
    z.object({
      title: text('Training or course title. Certificates with a formal issuer belong in certifications instead.'),
      provider: text('Who ran it, if stated.'),
      hours: text('Duration in hours as digits, only if stated in hours.'),
      completed: month('Completion date'),
      areas: list('Areas covered, if stated.'),
      skills: list('Skills gained, if stated.'),
      quote,
    }),
  ),
  experience: z.array(
    z.object({
      title: text('Job title.'),
      organization: text('Employer or client.'),
      type: choice(EMPLOYMENT_TYPES, 'Only if the CV states it. Otherwise "".'),
      location: text('Location, if stated.'),
      start: month('Start date'),
      end: month('End date. "" for a current role.'),
      current: z.boolean().describe('True only if the CV says this role is current, such as "Present".'),
      responsibilities: list("One item per responsibility, in the CV's own words."),
      achievements: list('Achievements the CV states, with only the numbers it gives.'),
      tools: list('Tools the CV says were used.'),
      skills: list('Skills the CV says were applied.'),
      quote,
    }),
  ),
  exposure: z.array(
    z.object({
      title: text('An industry, client type, system or context the CV shows the candidate worked in.'),
      type: choice(EXPOSURE_TYPES, 'The type that fits.'),
      context: text("Where and how, using the CV's own words."),
      duration: text('How long, if stated.'),
      related: text('The related role or project.'),
      learned: text('What was learned, only if the CV says.'),
      quote,
    }),
  ),
});

export type CvExtraction = z.infer<typeof CvExtractionSchema>;
