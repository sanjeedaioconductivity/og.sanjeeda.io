import { CAREER_STAGES, careerStageLabel, STAGE_ORDER, type CareerStage, type DimensionId } from './dimensions';
import {
  ATTRIBUTES,
  formatMonth,
  RATING_DOTS,
  splitLines,
  splitList,
  type AttributeRating,
  type Entry,
  type ListDimensionId,
} from './entries';
import { isGeneralJob, type JobDescription, type JobTerm } from './jobs';
import { linkUrls, looksLikeAddress } from './links';
import {
  matchJob,
  totalExperienceMonths,
  usableEntries,
  type CvMode,
  type MatchResult,
  type ProfileSnapshot,
  type TermMatch,
} from './matching';

/**
 * Builds the job-specific CV, cover letter and readiness report from a saved
 * version. Everything is derived from the candidate's own entries: wording is
 * tidied, sections are reordered and filtered, but nothing is added that isn't
 * in the profile (concept §9). Each CV line keeps a pointer to its source entry.
 */

export type SectionChoices = Partial<Record<DimensionId, 'show' | 'hide'>>;

export interface CvVersion {
  id: string;
  name: string;
  createdAt: string;
  /** No longer used: CVs are kept until the candidate deletes them. Old versions may still carry a date. */
  expiresAt: string | null;
  job: JobDescription;
  mode: CvMode;
  stage: CareerStage;
  /** The profile as it was when this CV was generated. */
  profile: ProfileSnapshot;
  /** Entry ids the candidate removed from this CV. */
  hidden: string[];
  /**
   * Per-section choice that overrides the default relevance filter: 'show' puts a
   * hidden section back (all its entries), 'hide' leaves an included one out.
   * Optional because versions saved before this field existed don't have it.
   */
  sections?: SectionChoices;
  summaryOverride: string | null;
  coverLetterOverride: string | null;
  /** Concept §15 screen 19: a human must approve before final download. */
  approved: boolean;
  mentorRequested: boolean;
}

/** A new, unsaved version. The strategy screen previews one before it is kept. */
export function makeVersion(args: {
  id: string;
  job: JobDescription;
  mode: CvMode;
  stage: CareerStage;
  profile: ProfileSnapshot;
  sections?: SectionChoices;
  now?: Date;
}): CvVersion {
  const now = args.now ?? new Date();
  return {
    id: args.id,
    name: `${isGeneralJob(args.job) ? 'My 3D CV' : args.job.analysis.title || 'CV'} – ${now.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`,
    createdAt: now.toISOString(),
    expiresAt: null,
    job: args.job,
    mode: args.mode,
    stage: args.stage,
    profile: args.profile,
    hidden: [],
    sections: args.sections ?? {},
    summaryOverride: null,
    coverLetterOverride: null,
    approved: false,
    mentorRequested: false,
  };
}

/**
 * CVs no longer expire (the free-plan limit and Upgrade were removed): every CV the
 * candidate made stays in My CVs until they delete it. Kept as a function so the
 * pages that ask still work.
 */
export function isExpired(_v: CvVersion): boolean {
  void _v;
  return false;
}

/* ---------------------------------------------------------------------------
   Wording
   --------------------------------------------------------------------------- */

/** Weak openers → standard CV verbs. Rephrasing only: the claim stays the same. */
const OPENERS: [RegExp, string][] = [
  [/^helped (with|in)\s+/i, 'Supported '],
  [/^helped\s+/i, 'Supported '],
  [/^worked on\s+/i, 'Contributed to '],
  [/^was responsible for\s+/i, 'Responsible for '],
  [/^i\s+/i, ''],
  [/^did\s+/i, 'Completed '],
];

export function polish(line: string): string {
  let s = line
    .replace(/^[-•*]\s*/, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!s) return s;
  for (const [re, to] of OPENERS) s = s.replace(re, to);
  s = s.charAt(0).toUpperCase() + s.slice(1);
  if (!/[.!?]$/.test(s)) s += '.';
  return s;
}

function listJoin(items: string[]): string {
  if (items.length <= 1) return items[0] ?? '';
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

function duration(months: number): string {
  if (months < 12) return `${months} ${months === 1 ? 'month' : 'months'}`;
  const y = Math.floor(months / 12);
  const m = months % 12;
  return m ? `${y} ${y === 1 ? 'year' : 'years'} ${m} ${m === 1 ? 'month' : 'months'}` : `${y} ${y === 1 ? 'year' : 'years'}`;
}

function dateRange(start?: string, end?: string, current?: boolean): string {
  if (!start) return '';
  const to = current ? 'Present' : end ? formatMonth(end) : '';
  return to ? `${formatMonth(start)} – ${to}` : formatMonth(start);
}

/* ---------------------------------------------------------------------------
   CV document
   --------------------------------------------------------------------------- */

export interface CvItem {
  id: string;
  heading: string;
  sub: string;
  /** A short paragraph under the heading, written without a bullet (a project's description). */
  intro?: string;
  /** A link shown on the right of the heading (a project's URL). */
  link?: string;
  /** Plain text on the right of the heading line, e.g. an education's years. */
  subRight?: string;
  /** Plain text on the right of the sub line, e.g. a certificate's issue date. */
  subEnd?: string;
  /** A small plain line under the item, e.g. a credential ID. */
  note?: string;
  /** A rating as filled dots out of 5 (attributes). */
  dots?: number;
  bullets: string[];
  dimension: DimensionId;
  evidence: boolean;
  /** Matched one of the job's terms. */
  matched: boolean;
}

export interface CvSection {
  dimension: DimensionId;
  heading: string;
  items: CvItem[];
  /** Not relevant by default; included because the candidate chose to show it. */
  shownByChoice?: boolean;
  /** How many more lines this section could show (they do not match the job), for a "show them" button. */
  moreCount?: number;
  /** Listed on one line, names only, separated by " | " (knowledge and skills), to keep the CV short. */
  inline?: boolean;
  /** Laid out side by side in columns, each with its rating dots (attributes). */
  grid?: boolean;
}

/** A contact entry that is a web address (LinkedIn, portfolio), shown on its own line. */
export const isWebLink = (s: string) =>
  /^(https?:\/\/|www\.)|(linkedin|github)\.com\//i.test(s) || (!s.includes('@') && looksLikeAddress(s));

/** The contact details split for the header: email, phone and city on one line, links on the next. */
export function contactLines(contact: string[]): { details: string; links: string } {
  return {
    details: contact.filter((c) => !isWebLink(c)).join('  |  '),
    links: contact.filter(isWebLink).join('  |  '),
  };
}

export interface CvDocument {
  name: string;
  title: string;
  contact: string[];
  summary: string;
  sections: CvSection[];
}

const SECTION_HEADING: Record<DimensionId, string> = {
  knowledge: 'Knowledge Areas',
  skills: 'Skills',
  projects: 'Projects',
  education: 'Education',
  certifications: 'Certifications',
  trainings: 'Training',
  attributes: 'Professional Attributes',
  experience: 'Experience',
  exposure: 'Exposure',
};

/** Shown whatever the job: a CV without them reads as hiding something. */
const ALWAYS_SHOWN: DimensionId[] = ['education', 'experience'];
/** Sections written as one line of names: "SQL | Python | React". */
const INLINE_SECTIONS: DimensionId[] = ['knowledge', 'skills'];
const MAX_ITEMS: Partial<Record<DimensionId, number>> = { skills: 10, knowledge: 8, projects: 4 };

/**
 * Takes the first link out of a piece of text: "Integrated platform … analytics. Link:
 * https://www.sanjeeda.io." → the text without it, and "https://www.sanjeeda.io".
 */
export function takeLink(text: string): { text: string; link: string } {
  const match = text.match(/(?:\b(?:link|url|demo|website)\s*[:：]\s*)?((?:https?:\/\/|www\.)[^\s,;)]+)/i);
  if (!match || match.index === undefined) return { text, link: '' };
  // Trailing punctuation off, and "Https://" (capitalised at a sentence start) back to "https://".
  const link = match[1].replace(/[.,;:!?)\]]+$/, '').replace(/^(https?|www)(?=[:.])/i, (m) => m.toLowerCase());
  const rest = `${text.slice(0, match.index)} ${text.slice(match.index + match[0].length)}`
    .replace(/\s+([.,;:])/g, '$1')
    .replace(/\.{2,}/g, '.')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[\s.,;:–—-]+/, '')
    .trim();
  return { text: rest, link };
}

function itemFor(d: ListDimensionId, e: Entry, matched: boolean): CvItem {
  const v = e.values;
  const base = { id: e.id, dimension: d, evidence: !!e.evidence, matched };
  const thisMonth = new Date().toISOString().slice(0, 7);
  switch (d) {
    case 'knowledge':
      // Knowledge and skills are listed by name only, on one line (see CvSection.inline).
      return { ...base, heading: v.area, sub: '', bullets: [] };
    case 'skills':
      return { ...base, heading: v.name, sub: '', bullets: [] };
    case 'projects': {
      // Under the name: the technologies used (tools first, then skills), not the role or type.
      const tech = [...splitList(v.tools), ...splitList(v.skills)].filter(
        (t, i, all) => all.findIndex((x) => x.toLowerCase() === t.toLowerCase()) === i,
      );
      // A link written inside the description ("… Link: https://…") moves to the right of the name.
      const { text: summary, link: found } = takeLink(v.summary ?? '');
      return {
        ...base,
        heading: v.title,
        sub: tech.join(', '),
        intro: polish(summary),
        link: v.link?.trim() || found || undefined,
        bullets: v.outcome ? [polish(v.outcome)] : [],
      };
    }
    case 'education':
      return {
        ...base,
        heading: v.degree,
        // The years go on the right of the degree line; the institute (and grade) below.
        sub: [v.institution, v.grade].filter(Boolean).join(' · '),
        subRight: v.startYear && v.endYear ? `${v.startYear} – ${v.endYear}` : v.endYear || v.startYear || undefined,
        // Majors and final year project as plain lines, without bullets.
        intro: [v.majors ? `Major subjects: ${splitList(v.majors).join(', ')}.` : '', v.fyp ? `Final year project: ${v.fyp}.` : '']
          .filter(Boolean)
          .join(' '),
        bullets: [],
      };
    case 'certifications': {
      const expired = v.expires && v.expires < thisMonth;
      return {
        ...base,
        heading: v.name,
        // The dates on the right of the certificate name (like education years); the issuer below.
        sub: v.issuer ?? '',
        subRight:
          [
            v.issued ? `Issued ${formatMonth(v.issued)}` : '',
            expired ? `Expired ${formatMonth(v.expires)}` : v.expires ? `Valid until ${formatMonth(v.expires)}` : '',
          ]
            .filter(Boolean)
            .join(' · ') || undefined,
        note: v.credentialId ? `Credential ID: ${v.credentialId}` : undefined,
        bullets: [],
      };
    }
    case 'trainings':
      return {
        ...base,
        heading: v.title,
        sub: [v.provider, v.hours ? `${v.hours} hours` : '', v.completed ? formatMonth(v.completed) : ''].filter(Boolean).join(' · '),
        bullets: v.skills ? [`Skills gained: ${splitList(v.skills).join(', ')}.`] : [],
      };
    case 'experience':
      return {
        ...base,
        heading: v.title,
        // Company and city on the left, the dates on the right of the same line.
        sub: [v.organization, v.location].filter(Boolean).join(' · '),
        subEnd: dateRange(v.start, v.end, v.current === 'true') || undefined,
        bullets: [...splitLines(v.responsibilities), ...splitLines(v.achievements)].map(polish),
      };
    case 'exposure':
      return {
        ...base,
        // The kind of exposure ("Industry exposure") is the heading, what it was sits under it,
        // and the duration is on the right. The context sentences stay in the profile only.
        heading: v.type || v.title,
        sub: v.type ? v.title : '',
        subRight: v.duration || undefined,
        bullets: [],
      };
  }
}

export interface CvPlan {
  version: CvVersion;
  match: MatchResult;
  doc: CvDocument;
  /** Dimensions left out of the CV and why. */
  hiddenSections: { dimension: DimensionId; reason: string; canShow: boolean; count: number }[];
}

export function planCv(version: CvVersion): CvPlan {
  const { profile, job, mode, stage } = version;
  const match = matchJob(job.analysis, profile, mode);
  const entries = usableEntries(profile.entries, mode);
  const hidden = new Set(version.hidden);
  // A general 3D CV has no job to filter by, so every section shows everything it has.
  const general = isGeneralJob(job);

  const sections: CvSection[] = [];
  const hiddenSections: CvPlan['hiddenSections'] = [];

  const asked = new Set(match.matched.filter((x) => x.term.kind === 'attribute').map((m) => m.term.term));

  for (const d of STAGE_ORDER[stage]) {
    const choice = version.sections?.[d];
    // Everything this section COULD show, relevant first; the default picks a subset.
    let available: CvItem[];
    let byDefault: CvItem[];
    if (d === 'attributes') {
      // Every rated attribute, strongest first, with its rating: the candidate rates these
      // themselves, so the CV shows all of them rather than only evidence-backed ones.
      const RANK: Record<string, number> = { High: 0, Medium: 1, Low: 2 };
      available = ATTRIBUTES.filter((name) => profile.attributes[name]?.rating && !hidden.has(name))
        .map((name) => ({
          id: name,
          dimension: 'attributes' as const,
          heading: name,
          dots: RATING_DOTS[profile.attributes[name].rating as AttributeRating],
          sub: '',
          bullets: [],
          evidence: false,
          matched: asked.has(name),
        }))
        .sort((a, b) => RANK[profile.attributes[a.id].rating] - RANK[profile.attributes[b.id].rating]);
      byDefault = available;
    } else {
      const all = entries[d].filter((e) => !hidden.has(e.id));
      const relevant = all.filter((e) => match.relevant.has(e.id));
      available = [...relevant, ...all.filter((e) => !match.relevant.has(e.id))].map((e) => itemFor(d, e, match.relevant.has(e.id)));
      byDefault = general || ALWAYS_SHOWN.includes(d) ? available : available.filter((i) => i.matched);
    }
    const cap = (list: CvItem[]) => list.slice(0, MAX_ITEMS[d] ?? 99);
    const items = choice === 'hide' ? [] : cap(choice === 'show' ? available : byDefault);

    if (items.length) {
      sections.push({
        dimension: d,
        heading: SECTION_HEADING[d],
        items,
        shownByChoice: choice === 'show' && byDefault.length === 0,
        moreCount: choice === 'show' ? 0 : Math.max(0, available.length - items.length),
        inline: INLINE_SECTIONS.includes(d),
        grid: d === 'attributes',
      });
    } else {
      const total = d === 'attributes' ? ATTRIBUTES.filter((n) => profile.attributes[n]?.rating).length : profile.entries[d].length;
      hiddenSections.push({
        dimension: d,
        canShow: available.length > 0,
        count: available.length,
        reason:
          choice === 'hide'
            ? 'Hidden by you'
            : total === 0
              ? 'Nothing added yet'
              : mode === 'verified' && d !== 'attributes' && entries[d].length === 0
                ? 'No evidence-backed entries (Verified mode)'
                : d === 'attributes' && available.length === 0
                  ? 'Nothing rated yet'
                  : 'Not relevant to this job',
      });
    }
  }

  const doc: CvDocument = {
    name: profile.basic.fullName,
    title: profile.basic.title || careerStageLabel(stage),
    // Every extra link (GitHub, websites, portfolios) is its own entry, so they all go on the links line.
    contact: [
      profile.basic.email,
      profile.basic.mobile,
      profile.basic.city,
      profile.basic.linkedin,
      ...linkUrls(profile.basic.portfolio),
    ].filter(Boolean),
    summary: version.summaryOverride ?? buildSummary(version, match),
    sections,
  };
  return { version, match, doc, hiddenSections };
}

function bestEducation(entries: Entry[]): Entry | undefined {
  return [...entries].sort((a, b) => Number(b.values.endYear ?? 0) - Number(a.values.endYear ?? 0))[0];
}

/** Facts-only professional summary. Every phrase maps to a profile field. */
export function buildSummary(version: CvVersion, match: MatchResult): string {
  const { profile, job, mode, stage } = version;
  const entries = usableEntries(profile.entries, mode);
  const title = profile.basic.title || careerStageLabel(stage);
  const edu = bestEducation(entries.education);
  const months = totalExperienceMonths(entries.experience);
  const latest = [...entries.experience].sort((a, b) => (b.values.start ?? '').localeCompare(a.values.start ?? ''))[0];

  // A general 3D CV has no job terms to match, so its strengths are the candidate's own top skills.
  const general = isGeneralJob(job);
  const strengths = general
    ? entries.skills
        .map((s) => s.values.name)
        .filter(Boolean)
        .slice(0, 3)
    : [...match.matched]
        .filter((m) => m.term.kind !== 'attribute')
        .sort((a, b) => Number(b.proven) - Number(a.proven) || Number(b.term.required) - Number(a.term.required))
        .slice(0, 3)
        .map((m) => m.term.term);
  const certs = general ? entries.certifications.length : entries.certifications.filter((c) => match.relevant.has(c.id)).length;

  const parts: string[] = [];
  let first = title;
  if (edu) first += ` with a ${edu.values.degree} from ${edu.values.institution}`;
  if (months > 0 && latest) first += `${edu ? ' and' : ' with'} ${duration(months)} of experience, most recently as ${latest.values.title}`;
  parts.push(`${first}.`);
  if (strengths.length) parts.push(`Skilled in ${listJoin(strengths)}.`);
  if (certs) parts.push(`Holds ${certs} ${general ? '' : 'relevant '}${certs === 1 ? 'certification' : 'certifications'}.`);
  if (job.analysis.title) parts.push(`Seeking the ${job.analysis.title} role${job.analysis.company ? ` at ${job.analysis.company}` : ''}.`);
  return parts.join(' ');
}

/* ---------------------------------------------------------------------------
   Cover letter
   --------------------------------------------------------------------------- */

const SOURCE_NOUN: Partial<Record<DimensionId, string>> = {
  experience: 'role',
  projects: 'project',
  trainings: 'training',
  certifications: 'certification',
  exposure: 'experience',
};

/** "Website for College Event project", but not "Lab Support Project project". */
function withNoun(label: string, dimension: DimensionId): string {
  const noun = SOURCE_NOUN[dimension];
  if (!noun) return label;
  const l = label.toLowerCase();
  return l.includes(noun) || (noun === 'certification' && l.includes('certificate')) ? label : `${label} ${noun}`;
}

const ROLE_WORD =
  /\b(manager|engineer|developer|designer|analyst|officer|assistant|executive|specialist|consultant|coordinator|administrator|accountant|teacher|lecturer|nurse|technician|intern|trainee|graduate|student|professional|associate|lead|director|supervisor|representative|agent|writer|editor|architect|scientist|researcher|programmer|tester|marketer|recruiter|clerk|operator|member|freelancer|entrepreneur|fresher|beginner|expert|veteran|candidate)s?\b/i;

/**
 * The sentence that introduces the candidate. A Professional Title can be a role ("Marketing Manager"),
 * a stage ("Fresh graduate") or just a field of study ("Computer Science"), so it only follows "I am a"
 * when it reads as a person; otherwise it is "a background in ...".
 */
export function introSentence(title: string, edu: { degree?: string; institution?: string } | undefined): string {
  const t = title.trim();
  const degree = edu?.degree?.trim();
  const school = edu?.institution?.trim();
  const holds = degree ? `a ${degree}${school ? ` from ${school}` : ''}` : '';
  if (!t) return holds ? `I hold ${holds}.` : '';
  if (ROLE_WORD.test(t)) {
    const isStage = CAREER_STAGES.some((s) => s.label === t);
    const word = isStage ? t.toLowerCase() : /^[A-Z][a-z]+(\s[a-z]+)*$/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t;
    const article = /^[aeiou]/i.test(word) ? 'an' : 'a';
    return `I am ${article} ${word}${holds ? ` with ${holds}` : ''}.`;
  }
  return `I have a background in ${t}${holds ? ` and hold ${holds}` : ''}.`;
}

export function buildCoverLetter(plan: CvPlan): string {
  const { version, match, doc } = plan;
  const { job, profile } = version;
  const role = job.analysis.title || 'advertised';
  const company = job.analysis.company;
  const edu = bestEducation(usableEntries(profile.entries, version.mode).education);

  const evidenced = match.matched
    .filter((m) => m.term.kind !== 'attribute')
    .map((m) => ({ m, src: m.sources.find((s) => SOURCE_NOUN[s.dimension]) }))
    .filter((x): x is { m: TermMatch; src: NonNullable<typeof x.src> } => !!x.src)
    .slice(0, 3);

  const lines: string[] = ['Dear Hiring Manager,', ''];
  lines.push(
    `I am writing to apply for the ${role} position${company ? ` at ${company}` : ''}. ${introSentence(doc.title, edu?.values)}`.trim(),
  );
  lines.push('');
  if (evidenced.length) {
    // One sentence per source: "In my X project, I applied A and B."
    const bySource = new Map<string, { where: string; terms: string[] }>();
    for (const { m, src } of evidenced) {
      const key = `${src.dimension}:${src.entryId}`;
      const group = bySource.get(key) ?? { where: withNoun(src.label, src.dimension), terms: [] };
      group.terms.push(m.term.term);
      bySource.set(key, group);
    }
    lines.push(
      `My background matches several of the role's requirements. ${[...bySource.values()]
        .map((g) => `In my ${g.where}, I applied ${listJoin(g.terms)}.`)
        .join(' ')}`,
    );
    lines.push('');
  }
  const attrs = match.matched
    .filter((m) => m.term.kind === 'attribute')
    .slice(0, 2)
    .map((m) => m.term.term.toLowerCase());
  if (attrs.length) {
    lines.push(`I would also bring ${listJoin(attrs)} to your team.`);
    lines.push('');
  }
  const growth = match.gaps
    .filter((g) => g.required && g.kind !== 'attribute')
    .slice(0, 2)
    .map((g) => g.term);
  if (growth.length) {
    lines.push(`I am actively strengthening my ${listJoin(growth)} skills and would welcome the chance to keep growing in this role.`);
    lines.push('');
  }
  lines.push('Thank you for considering my application. I would welcome the opportunity to discuss how I can contribute.');
  lines.push('', 'Sincerely,', doc.name, [profile.basic.email, profile.basic.mobile].filter(Boolean).join(' · '));
  return lines.join('\n');
}

/* ---------------------------------------------------------------------------
   Readiness report (concept §15 screen 20) — developmental, never harsh.
   --------------------------------------------------------------------------- */

export interface ReadinessReport {
  readiness: number | null;
  strengths: TermMatch[];
  knowledgeToDevelop: JobTerm[];
  skillGaps: JobTerm[];
  evidenceMissing: TermMatch[];
  developmentNotes: string[];
  interviewPoints: string[];
  trainingTopics: string[];
  mentorRecommended: boolean;
}

export function buildReadiness(plan: CvPlan): ReadinessReport {
  const { match } = plan;
  const strengths = [...match.matched].sort(
    (a, b) => Number(b.proven) - Number(a.proven) || Number(b.term.required) - Number(a.term.required),
  );
  const knowledgeToDevelop = match.gaps.filter((g) => g.kind === 'knowledge');
  const skillGaps = match.gaps.filter((g) => g.kind === 'skill' || g.kind === 'tool');
  const attributeGaps = match.gaps.filter((g) => g.kind === 'attribute');
  // Attributes are only rated, there is nothing to attach proof to, so a match shown only by an attribute is not asked for proof.
  const evidenceMissing = match.matched.filter((m) => !m.proven && m.sources.some((s) => s.dimension !== 'attributes'));

  const developmentNotes = [
    ...[...knowledgeToDevelop, ...skillGaps]
      .sort((a, b) => Number(b.required) - Number(a.required))
      .slice(0, 4)
      .map(
        (g) =>
          `${g.term} appears to be ${g.required ? 'an important' : 'a useful'} development area for this role. Strengthening it will improve your readiness.`,
      ),
    ...attributeGaps
      .slice(0, 2)
      .map((g) => `The role values ${g.term.toLowerCase()}. Rate it in Attribute Fitness and add an example that shows it.`),
  ];

  const { experience, education } = match;
  if (!education.met && education.asked) {
    developmentNotes.push(
      `The role asks for: ${education.asked}. Highlight related coursework and certifications to show equivalent preparation.`,
    );
  }

  // Point at something the candidate actually did (a role, project, training…),
  // not at the skill entry that merely names the same thing.
  const STORY_DIMS: DimensionId[] = ['experience', 'projects', 'trainings', 'certifications', 'exposure'];
  const stories = strengths
    .map((m) => ({ m, src: m.sources.find((s) => STORY_DIMS.includes(s.dimension)) }))
    .filter((x) => x.src)
    .slice(0, 4);
  const interviewPoints = [
    ...stories.map(({ m, src }) => {
      return `Be ready to give an example of ${m.term.term} from your ${withNoun(src!.label, src!.dimension)}: what you did and what changed.`;
    }),
    ...match.gaps
      .filter((g) => g.required && g.kind !== 'attribute')
      .slice(0, 2)
      .map((g) => `They may ask about ${g.term}, which is not in your profile yet. Be ready to say how you are learning it.`),
  ];
  if (experience.years && !experience.met) {
    interviewPoints.push(
      `The role asks for ${experience.years}+ years of experience and your profile shows ${duration(experience.months) || 'none yet'}. Prepare to show how your projects and training cover the difference.`,
    );
  }

  const trainingTopics = [...knowledgeToDevelop, ...skillGaps]
    .sort((a, b) => Number(b.required) - Number(a.required))
    .slice(0, 5)
    .map((g) => g.term);

  const requiredGaps = match.gaps.filter((g) => g.required).length;
  return {
    readiness: match.readiness,
    strengths,
    knowledgeToDevelop,
    skillGaps,
    evidenceMissing,
    developmentNotes,
    interviewPoints,
    trainingTopics,
    mentorRecommended: (match.readiness ?? 0) < 70 || requiredGaps >= 2,
  };
}

export function safeFileName(...parts: string[]): string {
  return parts
    .filter(Boolean)
    .join('-')
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}
