'use client';

import { useState } from 'react';
import {
  AlertCircle,
  Briefcase,
  Building2,
  CalendarDays,
  Check,
  ChevronDown,
  Clock,
  FileText,
  GraduationCap,
  Link2,
  MapPin,
  Paperclip,
  Pencil,
  Tag,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { DIMENSION_LOOK } from './DimensionFrame';
import { useCv3d } from '../../_lib/store';
import { SKILL_LEVELS, formatMonth, missingFields, monthsBetween, splitLines, type Entry, type ListDimensionId } from '../../_lib/entries';

/**
 * One saved entry as a card, in a consistent profile-style layout:
 *   - the dimension's icon tile (same icon and colour as the page header)
 *   - the title, with the organisation or issuer under it
 *   - key facts as small labelled items with icons (dates, grade, type …)
 *   - a footer with where it came from and its status as a clear pill:
 *     Confirmed, Needs details (with an Add details button) or Confirm
 * Clicking the card opens it in the editor, in place.
 */

/** The card outline: everything for one entry sits inside it. */
const SHELL =
  'group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm transition hover:-translate-y-px hover:border-[hsl(var(--cv-primary)/0.6)] hover:shadow-md focus-within:border-[hsl(var(--cv-primary))]';

/** The clickable part of the card that opens the editor. */
const CARD =
  'w-full flex-1 p-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[hsl(var(--cv-primary))]';

/** The compact one-row entry used by the simple dimensions (skills, knowledge, education, certifications, trainings): no box around it, just a tint on hover. */
const SHELL_ROW =
  'group flex items-center gap-2.5 rounded-lg px-2 py-1.5 transition hover:bg-[hsl(var(--cv-primary-soft))] focus-within:bg-[hsl(var(--cv-primary-soft))]';

const PILL = 'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold';

type Fact = { icon: LucideIcon; text?: string | false; warn?: boolean };

function range(start?: string, end?: string, current?: boolean) {
  if (!start) return '';
  const to = current ? 'Present' : end ? formatMonth(end) : '';
  return to ? `${formatMonth(start)} – ${to}` : formatMonth(start);
}

type CardProps = { dimension: ListDimensionId; entry: Entry; onEdit: () => void };

/**
 * One row: the dimension icon, the title with its details on one small line under it
 * (and an optional figure like the skill meter beside the title), and the status on the
 * right. Where it came from is a tooltip on the small file icon, not a line of its own.
 */
function CompactCard({
  dimension,
  entry,
  onEdit,
  title,
  details,
  warn,
  aside,
}: CardProps & { title?: string; details: (string | false | undefined)[]; warn?: boolean; aside?: React.ReactNode }) {
  const origin = entry.origin;
  const unchecked = origin && !origin.verified && !origin.confirmed;
  const line = details.filter(Boolean).join(' · ');
  return (
    <div className={SHELL_ROW}>
      <button
        type="button"
        onClick={onEdit}
        className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--cv-primary))]"
      >
        <span className="min-w-0 flex-1">
          <span className="flex items-center justify-between gap-2">
            <span className="truncate text-sm font-semibold leading-tight" title={title}>
              {title || 'Untitled'}
            </span>
            {aside}
          </span>
          {line && (
            <span
              className={cn(
                'block truncate text-[11px] leading-tight',
                warn ? 'font-semibold text-amber-700 dark:text-amber-300' : 'text-muted-foreground',
              )}
              title={line}
            >
              {line}
            </span>
          )}
        </span>
      </button>
      <span className="flex shrink-0 items-center gap-1.5">
        {unchecked && (
          <span title={`From your CV: “${origin.quote}” (please check it)`}>
            <AlertCircle className="h-3.5 w-3.5 text-amber-600" aria-hidden />
          </span>
        )}
        {entry.evidence && (
          <span className="text-sky-700 dark:text-sky-300" title={`Evidence: ${entry.evidence.name}`}>
            {entry.evidence.kind === 'link' ? (
              <Link2 className="h-3.5 w-3.5" aria-hidden />
            ) : (
              <Paperclip className="h-3.5 w-3.5" aria-hidden />
            )}
          </span>
        )}
        <StatusPill dimension={dimension} entry={entry} onEdit={onEdit} />
      </span>
    </div>
  );
}

const COMPACT: ListDimensionId[] = ['skills', 'knowledge', 'education', 'certifications', 'trainings'];

export default function EntryCard(props: CardProps) {
  if (COMPACT.includes(props.dimension)) return <CompactEntry {...props} />;
  return (
    <div className={SHELL}>
      <EntryBody {...props} />
      <CardFooter {...props} />
    </div>
  );
}

/**
 * The shared body: icon tile, title, subtitle, facts and an optional note.
 * Hover any truncated text to read all of it.
 */
function Body({
  dimension,
  title,
  subtitle,
  facts = [],
  note,
  aside,
}: {
  dimension: ListDimensionId;
  title?: string;
  subtitle?: string;
  facts?: Fact[];
  note?: string;
  /** Something small on the right of the title row (e.g. the Experience fold button). */
  aside?: React.ReactNode;
}) {
  const { icon: Icon, tile } = DIMENSION_LOOK[dimension];
  const shown = facts.filter((f) => f.text);
  return (
    <span className="flex items-start gap-3">
      <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white shadow-sm', tile)}>
        <Icon className="h-4 w-4" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-start justify-between gap-2">
          <span className="truncate text-sm font-semibold leading-snug" title={title}>
            {title || 'Untitled'}
          </span>
          {aside}
        </span>
        {subtitle && (
          <span className="block truncate text-xs text-muted-foreground" title={subtitle}>
            {subtitle}
          </span>
        )}
        {shown.length > 0 && (
          <span className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1">
            {shown.map(({ icon: FactIcon, text, warn }, i) => (
              <span
                key={i}
                className={cn(
                  'inline-flex min-w-0 items-center gap-1 text-[11px]',
                  warn ? 'font-semibold text-amber-700 dark:text-amber-300' : 'text-muted-foreground',
                )}
              >
                <FactIcon className="h-3 w-3 shrink-0" aria-hidden />
                <span className="truncate">{text}</span>
              </span>
            ))}
          </span>
        )}
        {note && (
          <span className="mt-1.5 line-clamp-2 block text-[11px] leading-snug text-foreground/80" title={note}>
            {note}
          </span>
        )}
      </span>
    </span>
  );
}

/**
 * Where the entry came from and where it stands. An item read from a CV shows
 * "From your CV" (hover for the line it came from); anything else shows
 * "Added by you". Evidence, when the entry has some, shows as a small tag.
 */
/** Where the entry stands: Confirmed, Needs details (with an Add details button) or Confirm. */
function StatusPill({ dimension, entry, onEdit }: CardProps) {
  const { confirmEntry } = useCv3d();
  const origin = entry.origin;
  const missing = missingFields(dimension, entry);

  let status: React.ReactNode;
  if (missing.length > 0) {
    status = (
      <>
        <span
          className={cn(PILL, 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200')}
          title={`Still needed: ${missing.join(', ')}`}
        >
          <AlertCircle className="h-3 w-3" aria-hidden />
          Needs {missing.join(', ').toLowerCase()}
        </span>
        <button
          type="button"
          onClick={onEdit}
          className={cn(
            PILL,
            'border border-[hsl(var(--cv-primary)/0.5)] bg-card text-[hsl(var(--cv-primary-ink))] hover:bg-[hsl(var(--cv-primary-soft))]',
          )}
        >
          <Pencil className="h-3 w-3" aria-hidden />
          Add details
        </button>
      </>
    );
  } else if (origin && !origin.confirmed) {
    status = (
      <button
        type="button"
        onClick={() => confirmEntry(dimension, entry.id)}
        className={cn(PILL, 'bg-[hsl(var(--cv-primary))] text-white hover:brightness-110')}
      >
        <Check className="h-3 w-3" aria-hidden />
        Confirm
      </button>
    );
  } else {
    status = (
      <span className={cn(PILL, 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300')}>
        <Check className="h-3 w-3" aria-hidden />
        {origin ? 'Confirmed' : 'Complete'}
      </span>
    );
  }

  return <>{status}</>;
}

function CardFooter({ dimension, entry, onEdit }: CardProps) {
  const origin = entry.origin;
  const unchecked = origin && !origin.verified && !origin.confirmed;

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-border/70 px-3 py-1.5">
      <span
        className="inline-flex items-center gap-1 text-[10px] text-muted-foreground"
        title={origin ? `From your CV: “${origin.quote}”` : undefined}
      >
        <FileText className="h-3 w-3" aria-hidden />
        {origin ? 'From your CV' : 'Added by you'}
      </span>
      {unchecked && (
        <span
          className="text-[10px] text-amber-700 dark:text-amber-300"
          title="We could not check this against your file, so please read it carefully."
        >
          · please check
        </span>
      )}
      {entry.evidence && (
        <span className={cn(PILL, 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300')} title={entry.evidence.name}>
          {entry.evidence.kind === 'link' ? <Link2 className="h-3 w-3" aria-hidden /> : <Paperclip className="h-3 w-3" aria-hidden />}
          Evidence
        </span>
      )}
      <span className="ml-auto flex items-center gap-1.5">
        <StatusPill dimension={dimension} entry={entry} onEdit={onEdit} />
      </span>
    </div>
  );
}

function EntryBody({ dimension, entry, onEdit }: CardProps) {
  const v = entry.values;

  switch (dimension) {
    case 'knowledge':
      return (
        <button type="button" onClick={onEdit} className={CARD}>
          <Body
            dimension={dimension}
            title={v.area}
            facts={[
              { icon: GraduationCap, text: v.level || 'No level yet', warn: !v.level },
              { icon: Tag, text: v.source },
            ]}
          />
        </button>
      );

    case 'skills': {
      // Proficiency as a five-step meter (Basic … Expert), so levels compare at a glance.
      const step = SKILL_LEVELS.indexOf(v.level as (typeof SKILL_LEVELS)[number]) + 1;
      return (
        <button type="button" onClick={onEdit} className={CARD}>
          <Body
            dimension={dimension}
            title={v.name}
            subtitle={v.category || undefined}
            facts={[
              { icon: Tag, text: v.source && `Proof: ${v.source}` },
              { icon: Clock, text: v.lastUsed },
              { icon: Briefcase, text: v.related },
            ]}
            aside={
              step > 0 ? (
                <span
                  className="inline-flex shrink-0 items-center gap-1.5 text-[10px] font-semibold text-muted-foreground"
                  title={`Proficiency: ${v.level}`}
                >
                  {v.level}
                  <span className="flex gap-0.5" aria-hidden>
                    {SKILL_LEVELS.map((_, i) => (
                      <span
                        key={i}
                        className={cn('h-1.5 w-2.5 rounded-full', i < step ? 'bg-[hsl(var(--cv-primary))]' : 'bg-muted-foreground/25')}
                      />
                    ))}
                  </span>
                </span>
              ) : undefined
            }
          />
        </button>
      );
    }

    case 'projects':
      return (
        <button type="button" onClick={onEdit} className={CARD}>
          <Body
            dimension={dimension}
            title={v.title}
            subtitle={v.role}
            facts={[
              { icon: Tag, text: v.type },
              { icon: CalendarDays, text: v.start && range(v.start, v.end) },
              { icon: Link2, text: v.link?.replace(/^https?:\/\/(www\.)?/i, '') },
            ]}
            note={v.summary}
          />
        </button>
      );

    case 'education':
      return (
        <button type="button" onClick={onEdit} className={CARD}>
          <Body
            dimension={dimension}
            title={v.degree}
            subtitle={v.institution}
            facts={[
              { icon: CalendarDays, text: v.startYear && `${v.startYear} – ${v.endYear || '…'}` },
              { icon: GraduationCap, text: v.grade && `Grade ${v.grade}` },
            ]}
          />
        </button>
      );

    case 'certifications': {
      const thisMonth = new Date().toISOString().slice(0, 7);
      const expired = !!v.expires && v.expires < thisMonth;
      // A blank date on an unconfirmed CV item means "not stated", not "never expires".
      const showExpiry = v.expires || !entry.origin || entry.origin.confirmed;
      const expiry = !showExpiry ? '' : !v.expires ? 'No expiry' : `${expired ? 'Expired' : 'Expires'} ${formatMonth(v.expires)}`;
      return (
        <button type="button" onClick={onEdit} className={CARD}>
          <Body
            dimension={dimension}
            title={v.name}
            subtitle={v.issuer}
            facts={[
              { icon: CalendarDays, text: v.issued && `Issued ${formatMonth(v.issued)}` },
              { icon: Clock, text: expiry, warn: expired },
            ]}
          />
        </button>
      );
    }

    case 'trainings':
      return (
        <button type="button" onClick={onEdit} className={CARD}>
          <Body
            dimension={dimension}
            title={v.title}
            subtitle={v.provider}
            facts={[
              { icon: Clock, text: v.hours && `${v.hours} hours` },
              { icon: CalendarDays, text: v.completed && `Completed ${formatMonth(v.completed)}` },
            ]}
          />
        </button>
      );

    case 'experience':
      return <ExperienceCard entry={entry} onEdit={onEdit} />;

    case 'exposure':
      return (
        <button type="button" onClick={onEdit} className={CARD}>
          <Body
            dimension={dimension}
            title={v.title}
            subtitle={v.related}
            facts={[
              { icon: Tag, text: v.type },
              { icon: Clock, text: v.duration },
            ]}
            note={v.context}
          />
        </button>
      );
  }
}

function ExperienceCard({ entry, onEdit }: { entry: Entry; onEdit: () => void }) {
  const [open, setOpen] = useState(false);
  const v = entry.values;
  const current = v.current === 'true';
  const end = current ? new Date().toISOString().slice(0, 7) : v.end;
  const months = v.start && end ? monthsBetween(v.start, end) : 0;
  const bullets = splitLines(v.responsibilities);
  const achievements = splitLines(v.achievements);
  const when = [range(v.start, v.end, current), months > 0 ? `${months} ${months === 1 ? 'month' : 'months'}` : '']
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="flex-1 p-3">
      <button type="button" onClick={onEdit} className="w-full text-left focus-visible:outline-none">
        <Body
          dimension="experience"
          title={v.title}
          subtitle={v.organization}
          facts={[
            { icon: CalendarDays, text: when },
            { icon: UserRound, text: v.type },
            { icon: MapPin, text: v.location },
            { icon: Building2, text: current && 'Current role' },
          ]}
        />
      </button>
      {(bullets.length > 0 || achievements.length > 0) && (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="ml-12 mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[hsl(var(--cv-primary-ink))] hover:underline"
        >
          <ChevronDown className={cn('h-3 w-3 transition-transform', !open && '-rotate-90')} aria-hidden />
          {open ? 'Hide details' : 'Show details'}
        </button>
      )}
      {open && (
        <div className="ml-12 mt-1 space-y-1 text-[11px]">
          {bullets.length > 0 && (
            <ul className="space-y-0.5">
              {bullets.map((b, i) => (
                <li key={i} className="flex gap-1.5">
                  <span aria-hidden>•</span>
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          )}
          {achievements.length > 0 && (
            <>
              <p className="font-semibold">Achievements</p>
              <ul className="space-y-0.5">
                {achievements.map((b, i) => (
                  <li key={i} className="flex gap-1.5">
                    <span aria-hidden>•</span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}

/** The compact card's content for each simple dimension. */
function CompactEntry(props: CardProps) {
  const { dimension, entry } = props;
  const v = entry.values;

  switch (dimension) {
    case 'skills': {
      // Proficiency as a five-step meter (Basic … Expert), so levels compare at a glance.
      const step = SKILL_LEVELS.indexOf(v.level as (typeof SKILL_LEVELS)[number]) + 1;
      return (
        <CompactCard
          {...props}
          title={v.name}
          details={[v.category, v.source && `Proof: ${v.source}`, v.lastUsed, v.related]}
          aside={
            step > 0 ? (
              <span
                className="inline-flex shrink-0 items-center gap-1.5 text-[10px] font-semibold text-muted-foreground"
                title={`Proficiency: ${v.level}`}
              >
                {v.level}
                <span className="flex gap-0.5" aria-hidden>
                  {SKILL_LEVELS.map((_, i) => (
                    <span
                      key={i}
                      className={cn('h-1.5 w-2.5 rounded-full', i < step ? 'bg-[hsl(var(--cv-primary))]' : 'bg-muted-foreground/25')}
                    />
                  ))}
                </span>
              </span>
            ) : undefined
          }
        />
      );
    }
    case 'knowledge':
      return <CompactCard {...props} title={v.area} details={[v.level || 'No level yet', v.source]} warn={!v.level} />;
    case 'education':
      return (
        <CompactCard
          {...props}
          title={v.degree}
          details={[v.institution, v.startYear && `${v.startYear} – ${v.endYear || '…'}`, v.grade && `Grade ${v.grade}`]}
        />
      );
    case 'certifications': {
      const thisMonth = new Date().toISOString().slice(0, 7);
      const expired = !!v.expires && v.expires < thisMonth;
      // A blank date on an unconfirmed CV item means "not stated", not "never expires".
      const showExpiry = v.expires || !entry.origin || entry.origin.confirmed;
      const expiry = !showExpiry ? '' : !v.expires ? 'No expiry' : `${expired ? 'Expired' : 'Expires'} ${formatMonth(v.expires)}`;
      return (
        <CompactCard {...props} title={v.name} details={[v.issuer, v.issued && `Issued ${formatMonth(v.issued)}`, expiry]} warn={expired} />
      );
    }
    default:
      // trainings
      return (
        <CompactCard
          {...props}
          title={v.title}
          details={[v.provider, v.hours && `${v.hours} hours`, v.completed && `Completed ${formatMonth(v.completed)}`]}
        />
      );
  }
}
