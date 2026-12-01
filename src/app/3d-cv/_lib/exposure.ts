import { monthsBetween, splitLines, type EntriesByDimension, type Entry } from './entries';

/**
 * Exposure suggestions, worked out from what the candidate already has in their
 * profile (experience, projects, skills).
 *
 * Most CVs have no "Exposure" heading, so reading the CV almost never finds any.
 * The evidence is usually there anyway, in the jobs and projects: the industry of
 * an employer, client work, the tools used, leading a team. These suggestions point
 * at that evidence. They are never added on their own: the candidate opens one,
 * checks it, and saves it, like any entry. Each one quotes the line it came from.
 */

export type ExposureType =
  | 'Industry exposure'
  | 'Client exposure'
  | 'Tools and systems exposure'
  | 'Team exposure'
  | 'Cross-functional exposure'
  | 'International exposure'
  | 'Field exposure'
  | 'Regulatory exposure'
  | 'Market exposure'
  | 'Leadership exposure';

export interface ExposureSuggestion {
  /** Stable, for React keys and for hiding one already added. */
  key: string;
  title: string;
  type: ExposureType;
  context: string;
  related: string;
  duration: string;
  /** Short reason shown under the suggestion, e.g. "From your job at …". */
  basis: string;
}

/** Employer name words → sector. First match wins, so specific sectors come first. */
const SECTORS: [RegExp, string][] = [
  [/\b(bank|banking|finance|financial|microfinance|leasing|insurance|takaful|capital|securities)\b/i, 'Banking and finance'],
  [/\b(hospital|clinic|health|healthcare|medical|pharma|pharmaceuticals?|labs?)\b/i, 'Healthcare'],
  [/\b(telecom|telecommunications?|mobile|cellular|jazz|zong|ufone|telenor)\b/i, 'Telecom'],
  [/\b(university|college|school|academy|institute|education|educational)\b/i, 'Education'],
  [/\b(consult|consultancy|consultants?|consulting|advisory)\b/i, 'Consulting'],
  [/\b(software|technologies|tech|digital|systems|solutions)\b/i, 'IT and software'],
  [/\b(foods?|beverages?|fmcg|consumer)\b/i, 'FMCG'],
  [/\b(textiles?|garments?|apparel|mills)\b/i, 'Textiles'],
  [/\b(construction|builders|engineering|cement|steel)\b/i, 'Engineering and construction'],
  [/\b(retail|stores?|mart|e-?commerce)\b/i, 'Retail and e-commerce'],
  [/\b(logistics|shipping|freight|transport|courier)\b/i, 'Logistics'],
  [/\b(energy|power|oil|gas|petroleum|electric)\b/i, 'Energy'],
  [/\b(media|news|advertising|marketing agency|studio)\b/i, 'Media and advertising'],
  [/\b(government|ministry|authority|department|municipal)\b/i, 'Government and public sector'],
];

/** Line patterns that show a kind of exposure, with the type they suggest. */
const LINE_SIGNS: { type: ExposureType; title: (where: string) => string; test: RegExp }[] = [
  { type: 'Leadership exposure', title: (w) => `Leading people at ${w}`, test: /\b(led|lead|leading|managed|supervised|mentored|headed)\b.*\b(team|people|staff|engineers|developers|members|interns?)\b/i },
  { type: 'Cross-functional exposure', title: (w) => `Working across departments at ${w}`, test: /\b(cross-functional|departments?|stakeholders?|with (?:the )?(?:finance|hr|sales|marketing|operations|management) team)\b/i },
  { type: 'Client exposure', title: (w) => `Client-facing work at ${w}`, test: /\b(clients?|customers?)\b/i },
  { type: 'International exposure', title: (w) => `International work at ${w}`, test: /\b(international|overseas|abroad|global|cross-border|foreign)\b/i },
  { type: 'Regulatory exposure', title: (w) => `Compliance and regulation at ${w}`, test: /\b(compliance|regulatory|regulations?|audit|sbp|secp|pta|gdpr|iso \d+)\b/i },
  { type: 'Market exposure', title: (w) => `Market and sales work at ${w}`, test: /\b(market research|sales targets?|campaigns?|market share|competitors?|pricing)\b/i },
  { type: 'Field exposure', title: (w) => `Field work at ${w}`, test: /\b(field visits?|on-?site|site visits?|field work|branches|territory)\b/i },
];

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();
const clip = (s: string, n = 160) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

function durationOf(e: Entry): string {
  const v = e.values;
  const end = v.current === 'true' ? new Date().toISOString().slice(0, 7) : v.end;
  const months = v.start && end ? monthsBetween(v.start, end) : 0;
  if (months <= 0) return '';
  if (months < 12) return `${months} ${months === 1 ? 'month' : 'months'}`;
  const years = Math.floor(months / 12);
  const rest = months % 12;
  return `${years} ${years === 1 ? 'year' : 'years'}${rest ? ` ${rest} ${rest === 1 ? 'month' : 'months'}` : ''}`;
}

export function suggestExposure(entries: EntriesByDimension): ExposureSuggestion[] {
  const out: ExposureSuggestion[] = [];
  const add = (s: Omit<ExposureSuggestion, 'key'>) => {
    const key = norm(`${s.type}|${s.title}`);
    if (!out.some((o) => o.key === key)) out.push({ ...s, key });
  };

  for (const job of entries.experience) {
    const { title = '', organization = '' } = job.values;
    if (!organization) continue;
    const role = title ? `${title} at ${organization}` : organization;
    const duration = durationOf(job);

    const sector = SECTORS.find(([pattern]) => pattern.test(organization))?.[1];
    if (sector) {
      add({
        title: `${sector} sector`,
        type: 'Industry exposure',
        context: `Worked as ${role}.`,
        related: role,
        duration,
        basis: `From your job at ${organization}`,
      });
    }

    // One suggestion per kind for each job, from the first responsibility that shows it.
    const lines = [...splitLines(job.values.responsibilities), ...splitLines(job.values.achievements)];
    for (const sign of LINE_SIGNS) {
      const line = lines.find((l) => sign.test.test(l));
      if (!line) continue;
      add({
        title: sign.title(organization),
        type: sign.type,
        context: clip(line),
        related: role,
        duration,
        basis: `From your job at ${organization}: “${clip(line, 80)}”`,
      });
    }
  }

  for (const project of entries.projects) {
    const { title = '', type = '', role = '', summary = '' } = project.values;
    if (!title) continue;
    if (type === 'Client' || type === 'Freelance') {
      add({
        title: `Client work: ${title}`,
        type: 'Client exposure',
        context: clip(summary || `${type} project${role ? ` as ${role}` : ''}.`),
        related: title,
        duration: '',
        basis: `From your ${type.toLowerCase()} project “${clip(title, 60)}”`,
      });
    }
  }

  // Tools: the tools and software skills, grouped into one suggestion.
  const tools = entries.skills.filter((s) => s.values.category === 'Tools / Software' && s.values.name).map((s) => s.values.name);
  if (tools.length > 0) {
    const shown = tools.slice(0, 4).join(', ');
    add({
      title: `Tools and systems: ${shown}${tools.length > 4 ? ' and more' : ''}`,
      type: 'Tools and systems exposure',
      context: `Hands-on use of ${tools.join(', ')}.`,
      related: '',
      duration: '',
      basis: `From the ${tools.length} tools in your skills`,
    });
  }

  // Hide what the candidate already added, matched by title.
  const have = new Set(entries.exposure.map((e) => norm(e.values.title ?? '')));
  return out.filter((s) => !have.has(norm(s.title)));
}
