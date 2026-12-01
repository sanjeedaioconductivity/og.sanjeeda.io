import type { CvExtraction } from './extractionSchema';

/**
 * Reads a CV with plain rules instead of AI: find the section headings, then
 * pull items out of each section. It runs when no Anthropic key is set, or when
 * AI reading fails, and costs nothing.
 *
 * It returns the same shape as Claude, so the same quote check and candidate
 * confirmation apply. Every quote is a line of the file. The rules are simple on
 * purpose: unusual layouts will be missed or misplaced, two-column PDFs can
 * jumble, and nothing is inferred, so the candidate fills the gaps.
 */

type Section = keyof Omit<CvExtraction, 'basic'> | 'other';

const HEADINGS: Record<Section, string[]> = {
  experience: [
    'experience', 'work experience', 'professional experience', 'relevant experience', 'employment', 'employment history',
    'work history', 'career history', 'internships', 'internship experience',
  ],
  education: ['education', 'academic background', 'academic qualifications', 'academic qualification', 'qualifications', 'academics', 'educational background'],
  skills: [
    'skills', 'key skills', 'core skills', 'technical skills', 'professional skills', 'soft skills', 'skills summary', 'skills and tools',
    'skills & tools', 'tools', 'technologies', 'tools and technologies', 'tools & technologies', 'technical proficiencies', 'core competencies', 'competencies',
  ],
  projects: ['projects', 'key projects', 'personal projects', 'academic projects', 'relevant projects', 'final year project'],
  certifications: ['certifications', 'certification', 'certificates', 'professional certifications', 'licenses and certifications', 'licenses & certifications'],
  trainings: ['trainings', 'training', 'courses', 'workshops', 'training and courses', 'training & courses', 'professional development', 'courses and trainings'],
  knowledge: ['knowledge', 'areas of knowledge', 'areas of expertise', 'expertise', 'coursework', 'relevant coursework', 'major subjects', 'subjects'],
  exposure: ['exposure', 'industry exposure', 'industries', 'sectors'],
  other: [
    'summary', 'professional summary', 'career summary', 'profile', 'about', 'about me', 'objective', 'career objective', 'references', 'languages',
    'hobbies', 'interests', 'awards', 'honors', 'achievements', 'publications', 'contact', 'contact details', 'personal details', 'personal information',
    'declaration', 'volunteering', 'volunteer experience', 'activities', 'extracurricular activities',
  ],
};

const HEADING_LOOKUP = new Map(
  (Object.entries(HEADINGS) as [Section, string[]][]).flatMap(([section, names]) => names.map((name) => [name, section] as const)),
);

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const MONTH_WORD = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?';
const DATE = `(?:${MONTH_WORD}\\s*,?\\s*\\d{4}|\\d{1,2}[/-]\\d{4}|\\d{4})`;
const RANGE = new RegExp(`(${DATE})\\s*(?:-|–|—|to|till|until)\\s*(${DATE}|present|current|now|date|ongoing|till date|to date)`, 'i');
const SINGLE_DATE = new RegExp(`(?:^|\\b)(${MONTH_WORD}\\s*,?\\s*\\d{4}|\\d{1,2}[/-]\\d{4})\\b`, 'i');

const BULLET = /^\s*[•●▪▫◦○■□◆►▶✓✔·*\-–—-]+\s+/;
const SEPARATORS = /\s+[|–—-]\s+|\s+@\s+|\s+at\s+|,\s+|\t/;
const ISSUER_SEPARATORS = /\s+[|–—-]\s+|\s+@\s+|\s+(?:at|from|by)\s+|,\s+|\t/;
const NUMBERED = /^\s*\(?\d{1,2}[.)]\s+/;
const ORG_WORDS =/\b(ltd|limited|llc|inc|pvt|private|corp|corporation|company|co\.|bank|group|solutions|technologies|systems|university|college|institute|agency|hospital|school|foundation)\b/i;
const SCHOOL_WORDS = /\b(university|college|institute|school|academy|board)\b/i;
const DEGREE_WORDS =
  /\b(bachelors?|masters?|doctorate|ph\.?d|mba|bba|bcom|b\.?com|mcom|m\.?com|bs[a-z]{0,2}|b\.?sc|b\.?s|b\.?e|b\.?tech|b\.?a|ms|m\.?sc|m\.?s|m\.?a|mphil|m\.?phil|diploma|intermediate|matric(?:ulation)?|hssc|ssc|f\.?sc|i\.?com|ics|a[- ]levels?|o[- ]levels?)\b/i;
const GRADE = /((?:c?gpa|grade|percentage|marks)\s*[:\-]?\s*[\w.+%/ ]{1,14}|\d{1,3}(?:\.\d+)?\s*%)/i;

const stripBullet = (line: string) => line.replace(BULLET, '').trim();
const isBullet = (line: string) => BULLET.test(line);

/** Keywords for headings not listed word for word, such as "Projects Handled". First match wins. */
const HEADING_KEYWORDS: [RegExp, Section][] = [
  [/\bproject experience\b|\bprojects\b|\bfinal year project\b/, 'projects'],
  [/\bcertifications?\b|\bcertificates?\b|\blicen[sc]es\b/, 'certifications'],
  [/\btrainings?\b|\bcourses\b|\bworkshops\b|\bseminars\b/, 'trainings'],
  [/\beducation\b|\bqualifications?\b|\bacademics\b/, 'education'],
  [/\bexperience\b|\bemployment\b|\binternships\b|\bwork history\b|\bcareer history\b/, 'experience'],
  [/\bskills\b|\bcompetenc(?:y|ies)\b/, 'skills'],
];

/**
 * Without a colon, a keyword only counts at the end or start of the line. This
 * keeps job titles such as "Training Manager" and "Education Officer" as content.
 */
const PLAIN_HEADING = /(?:projects|certifications|certificates|trainings|training|courses|workshops|qualifications|experience|education|employment)$|^(?:projects|certifications|certificates|trainings|courses|qualifications)\b/;

const cleanHeading = (line: string) => {
  const text = line.replace(/^[^\p{L}]+/u, '').replace(/[:：.\s]+$/, '').replace(/\s+/g, ' ').trim();
  return /^(?:\p{L} ){3,}\p{L}$/u.test(text) ? text.replace(/ /g, '') : text; // "S K I L L S"
};

function sectionOf(line: string): Section | null {
  if (line.length > 60 || /\d/.test(line)) return null;
  const text = cleanHeading(line);
  if (!text || text.split(' ').length > 6) return null;
  const lower = text.toLowerCase();

  // Whole line, or one side of a joined heading such as "Certifications/Diploma".
  for (const part of [lower, ...lower.split(/\s*[/&,|]\s*|\s+and\s+/)]) {
    const section = HEADING_LOOKUP.get(part);
    if (section) return section;
  }

  // A bullet only counts as an exact heading ("■ Projects"), and a colon mid-line has content after it.
  if (isBullet(line) || /[:：]/.test(text)) return null;

  const endsWithColon = /[:：]\s*$/.test(line);
  const headingCase = text === text.toUpperCase() || text.split(' ').every((w) => /^[\p{Lu}&/]|^(?:of|and|in|the)$/u.test(w));
  if (!endsWithColon && !headingCase) return null;
  for (const [pattern, section] of HEADING_KEYWORDS) {
    if (pattern.test(lower) && (endsWithColon || PLAIN_HEADING.test(lower))) return section;
  }
  return null;
}

/** "Projects: ERP rollout" and "Languages: English": a heading with content on the same line. */
function inlineHeading(line: string): { section: Section; rest: string } | null {
  if (isBullet(line)) return null;
  const match = line.match(/^([^:：]{3,40})[:：]\s*(\S.*)$/);
  const section = match && sectionOf(`${match[1]}:`);
  return section ? { section, rest: match[2] } : null;
}

/** "Jan 2022", "01/2022" → "2022-01". A year alone gives "", because the form needs a month. */
export function toMonth(value: string): string {
  const year = value.match(/\d{4}/)?.[0];
  if (!year) return '';
  const word = MONTHS.indexOf(value.toLowerCase().match(/[a-z]{3}/)?.[0] ?? '');
  if (word >= 0) return `${year}-${String(word + 1).padStart(2, '0')}`;
  const number = Number(value.match(/^(\d{1,2})[/-]/)?.[1]);
  return number >= 1 && number <= 12 ? `${year}-${String(number).padStart(2, '0')}` : '';
}

const isOngoing = (value: string) => /^(present|current|now|date|ongoing|till date|to date)$/i.test(value.trim());

function splitIntoSections(lines: string[]): Record<Section, string[]> {
  const sections = Object.fromEntries((Object.keys(HEADINGS) as Section[]).map((s) => [s, []])) as unknown as Record<Section, string[]>;
  let current: Section = 'other';
  for (const line of lines) {
    const heading = sectionOf(line);
    if (heading) {
      current = heading;
      continue;
    }
    const inline = inlineHeading(line);
    if (!inline || inline.section === 'other') {
      // "Languages: English" is a one-line section: skip it and stay where we are.
      if (!inline) sections[current].push(line);
      continue;
    }
    // "Tools: Jira" inside a job or project describes that job, so it stays there.
    const insideRole = current === 'experience' || current === 'projects';
    if (inline.section === 'skills' && insideRole) {
      sections[current].push(line);
      continue;
    }
    current = inline.section;
    // Skills keep the whole line, because the label sets their category.
    sections[current].push(current === 'skills' ? line : inline.rest);
  }
  return sections;
}

/** Splits "Technical: SQL, Excel | Python" into its items, keeping the line as the quote. */
function listItems(lines: string[]): { name: string; label: string; quote: string }[] {
  const items: { name: string; label: string; quote: string }[] = [];
  for (const line of lines) {
    const clean = stripBullet(line);
    const colon = clean.indexOf(':');
    const label = colon > 0 && colon < 30 ? clean.slice(0, colon) : '';
    const body = label ? clean.slice(colon + 1) : clean;
    for (const part of body.split(/[,;|•·\t]/)) {
      const name = part.trim().replace(/\.$/, '');
      if (name.length >= 2 && name.length <= 40 && name.split(/\s+/).length <= 4) items.push({ name, label, quote: line });
    }
  }
  return items;
}

function skillCategory(label: string): string {
  if (/soft|behaviou?ral|interpersonal/i.test(label)) return 'Soft / Behavioral';
  if (/tool|software|platform/i.test(label)) return 'Tools / Software';
  if (/technical|programming|language|framework|database/i.test(label)) return 'Technical';
  if (/functional/i.test(label)) return 'Functional';
  return '';
}

function readExperience(lines: string[]): CvExtraction['experience'] {
  const starts = lines.flatMap((line, i) => (!isBullet(line) && RANGE.test(line) ? [i] : []));

  return starts.map((at, n) => {
    const line = lines[at];
    const range = line.match(RANGE)!;
    const rest = line.replace(RANGE, ' ').replace(/[()|,–—-]+\s*$/, '').replace(/^\s*[()|,–—-]+/, '').trim();
    const previous = at > 0 && !isBullet(lines[at - 1]) && !starts.includes(at - 1) ? lines[at - 1] : '';

    // Trim brackets and dashes left where the dates were cut out: "Sunrise Foods Limited (" → "Sunrise Foods Limited".
    const parts = [...(previous && rest.length < 60 ? [previous] : []), ...rest.split(SEPARATORS)]
      .map((p) => p.replace(/^[\s()[\]|,–—-]+|[\s()[\]|,–—-]+$/g, ''))
      .filter(Boolean);

    const nextStart = starts[n + 1] ?? lines.length;
    // The line just above the next date line is usually that job's title.
    const end = nextStart < lines.length && !isBullet(lines[nextStart - 1]) ? nextStart - 1 : nextStart;

    // "Full Stack Developer        Jan 2025 – Present" then "Conductivity Consultancy Pvt. Ltd":
    // when the date line has no employer, a plain line right under it is the employer,
    // if it looks like one or the date line held only the title.
    let organization = parts.find((p) => ORG_WORDS.test(p)) ?? parts[1] ?? '';
    let bodyStart = at + 1;
    const below = bodyStart < end ? lines[bodyStart] : '';
    // A short line, not a sentence: a responsibility written without a bullet stays a responsibility.
    const words = below.split(/\s+/).length;
    const notSentence = !!below && !/[.!?]$/.test(below) && words <= 8 && !isBullet(below) && !RANGE.test(below);
    const nameLike = below.length <= 50 && words <= 6;
    if (!organization && notSentence && (ORG_WORDS.test(below) || (parts.length <= 1 && nameLike))) {
      organization = below.trim();
      bodyStart += 1;
    }
    const title = parts.find((p) => p !== organization) ?? '';
    const body = lines.slice(bodyStart, Math.max(end, bodyStart)).map(stripBullet).filter(Boolean);
    const current = isOngoing(range[2]);

    return {
      title,
      organization,
      type: '',
      location: '',
      start: toMonth(range[1]),
      end: current ? '' : toMonth(range[2]),
      current,
      responsibilities: body,
      achievements: [],
      tools: [],
      skills: [],
      quote: line,
    };
  });
}

function readEducation(lines: string[]): CvExtraction['education'] {
  const starts = lines.flatMap((line, i) => (DEGREE_WORDS.test(line) ? [i] : []));

  return starts.map((at, n) => {
    const line = stripBullet(lines[at]);
    const block = lines.slice(at, starts[n + 1] ?? lines.length).map(stripBullet);
    const joined = block.join(' ');
    const years: string[] = joined.match(/\b(?:19|20)\d{2}\b/g) ?? [];
    const parts = line.replace(RANGE, ' ').split(SEPARATORS).map((p) => p.trim()).filter((p) => p && !/^[()\d\s–-]+$/.test(p));
    const institution = parts.find((p) => SCHOOL_WORDS.test(p)) ?? block.slice(1).find((p) => SCHOOL_WORDS.test(p)) ?? '';

    return {
      degree: parts.find((p) => DEGREE_WORDS.test(p)) ?? line,
      institution: institution.replace(RANGE, '').replace(/[,|–-]\s*$/, '').trim(),
      startYear: years.length > 1 ? years[0] : '',
      endYear: years.length > 1 ? years[1] : (years[0] ?? ''),
      grade: joined.match(GRADE)?.[1]?.trim() ?? '',
      majors: [],
      fyp: '',
      quote: lines[at],
    };
  });
}

/** Certificates and courses: one per line, "Name - Provider, Month Year". */
function readNamedLines(lines: string[]): { name: string; by: string; date: string; quote: string }[] {
  return lines
    .filter((line) => stripBullet(line).length >= 3)
    .map((line) => {
      const clean = stripBullet(line);
      const date = clean.match(SINGLE_DATE)?.[1] ?? '';
      const undated = clean.replace(date, ' ').replace(/\(\s*\)/g, ' ').replace(/\s+/g, ' ').replace(/[,|–—-]\s*$/, '').trim();
      const parts = undated.split(ISSUER_SEPARATORS).map((p) => p.trim()).filter(Boolean);
      return { name: parts[0] ?? '', by: parts.slice(1).join(', '), date: date ? toMonth(date) : '', quote: line };
    })
    .filter((item) => item.name);
}

/** "Tech: …", "Technologies: …", "Tech stack: …", "Tools used: …", "Built with: …". */
const TECH_LINE = /^(?:tech(?:nolog(?:y|ies))?(?:\s+stack)?|stack|tools(?:\s+used)?|built\s+with)\s*[:：]\s*(.+)$/i;
const URL = String.raw`((?:https?:\/\/|www\.)\S+|(?:github\.com|gitlab\.com|[\w-]+\.vercel\.app|[\w-]+\.netlify\.app)\/?\S*)`;
/** A whole line that is just a link, with an optional label. */
const LINK_ONLY = new RegExp(String.raw`^(?:(?:link|url|demo|live(?:\s+demo)?|website|github|repo)\s*[:：]?\s*)?${URL}$`, 'i');
/** A link at the end of a project's name line. */
const TRAILING_LINK = new RegExp(String.raw`\s+(?:(?:link|url|demo|live(?:\s+demo)?|website|github|repo)\s*[:：]\s*)?${URL}\s*$`, 'i');
const cleanLink = (url: string) => url.replace(/[.,;)\]]+$/, '');

function readProjects(lines: string[]): CvExtraction['projects'] {
  const projects: CvExtraction['projects'] = [];
  // A section of only bullets lists one project per bullet, with no separate titles.
  const everyLineIsProject = lines.every((line) => isBullet(line) || NUMBERED.test(line));

  for (const line of lines) {
    const clean = stripBullet(line).replace(NUMBERED, '');
    if (!clean) continue;
    const last = projects.at(-1);

    // "Tech: Next.js, React, MongoDB" lists the tools of the project above.
    const tech = clean.match(TECH_LINE);
    if (tech && last) {
      last.tools.push(...tech[1].split(/[,;|•·]/).map((t) => t.trim().replace(/\.$/, '')).filter(Boolean));
      continue;
    }
    // A line that is only a link ("Link: https://…", "github.com/me/app") belongs to the project above.
    const linkOnly = clean.match(LINK_ONLY);
    if (linkOnly && last) {
      if (!last.link) last.link = cleanLink(linkOnly[1]);
      continue;
    }

    // A name line that ends in a link starts a project however long it is.
    const trailing = clean.match(TRAILING_LINK);
    if (last && !everyLineIsProject && !trailing && (isBullet(line) || clean.length > 80)) {
      last.summary = last.summary ? `${last.summary} ${clean}` : clean;
      continue;
    }

    // "Khudi — Personality Assessment Platform   Link: https://…": the link sits after the name.
    const link = trailing ? cleanLink(trailing[1]) : '';
    const named = trailing ? clean.slice(0, trailing.index).trim() : clean;

    const range = named.match(RANGE);
    const heading = named.replace(RANGE, '').replace(/[()|,–—-]+\s*$/, '').trim();
    // "Name: what it did" splits into title and summary. A short tagline after a dash
    // ("Khudi — Personality Assessment Platform") is part of the name, not a summary.
    const parts = heading.match(/^(.{3,70}?)(?::|\s[–—-]\s)\s*(.+)$/);
    // A tagline is short and in Title Case; "Automated reporting across 40 branches" is a description.
    const words = parts ? parts[2].split(/\s+/) : [];
    const tagline =
      !!parts && !heading.includes(':') && words.length <= 6 && words.every((w) => w.length < 3 || /^[\p{Lu}\d(&]/u.test(w));
    const split = tagline ? null : parts;
    projects.push({
      link,
      title: split ? split[1].trim() : heading,
      type: '',
      role: '',
      summary: split ? split[2].trim() : '',
      skills: [],
      knowledge: [],
      tools: [],
      outcome: '',
      start: range ? toMonth(range[1]) : '',
      end: range && !isOngoing(range[2]) ? toMonth(range[2]) : '',
      quote: line,
    });
  }
  return projects;
}

function findLink(lines: string[], pattern: RegExp): string {
  for (const line of lines) {
    const match = line.match(pattern);
    if (match) return match[0].replace(/[.,)]+$/, '');
  }
  return '';
}

function readOne(text: string): CvExtraction {
  // Divider lines ("_____", "-----", "=====") carry no text: drop them, or the line under
  // a divider can't see the real line above it (a job title read as "_____").
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+$/, ''))
    .filter((l) => /[\p{L}\p{N}]/u.test(l));
  const sections = splitIntoSections(lines);

  return {
    basic: {
      title: '',
      linkedin: findLink(lines, /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[\w%-]+/i),
      portfolio: findLink(lines, /(?:https?:\/\/)?(?:www\.)?github\.com\/[\w-]+/i),
    },
    knowledge: listItems(sections.knowledge).map(({ name, quote }) => ({ area: name, level: '', source: '', quote })),
    skills: listItems(sections.skills).map(({ name, label, quote }) => ({
      name,
      category: skillCategory(label),
      level: '',
      source: '',
      lastUsed: '',
      related: '',
      quote,
    })),
    projects: readProjects(sections.projects),
    education: readEducation(sections.education),
    certifications: readNamedLines(sections.certifications).map(({ name, by, date, quote }) => ({
      name,
      issuer: by,
      issued: date,
      expires: '',
      credentialId: '',
      credentialUrl: '',
      quote,
    })),
    trainings: readNamedLines(sections.trainings).map(({ name, by, date, quote }) => ({
      title: name,
      provider: by,
      hours: '',
      completed: date,
      areas: [],
      skills: [],
      quote,
    })),
    experience: readExperience(sections.experience),
    exposure: listItems(sections.exposure).map(({ name, quote }) => ({ title: name, type: '', context: '', duration: '', related: '', learned: '', quote })),
  };
}

const LIST_KEYS = ['knowledge', 'skills', 'projects', 'education', 'certifications', 'trainings', 'experience', 'exposure'] as const;

/** Reads each file and joins the results, keeping one copy of a repeated item. */
export function readCvByHeadings(texts: string[]): CvExtraction {
  const results = texts.map(readOne);
  const pick = (key: 'linkedin' | 'portfolio') => results.find((r) => r.basic[key])?.basic[key] ?? '';
  const joined = { basic: { title: '', linkedin: pick('linkedin'), portfolio: pick('portfolio') } } as CvExtraction;

  for (const key of LIST_KEYS) {
    const seen = new Set<string>();
    const unique = results
      .flatMap((r) => r[key] as { quote: string }[])
      .filter((item) => {
        const id = JSON.stringify({ ...item, quote: '' }).toLowerCase();
        if (seen.has(id)) return false;
        seen.add(id);
        return true;
      });
    (joined[key] as unknown[]) = unique;
  }
  return joined;
}
