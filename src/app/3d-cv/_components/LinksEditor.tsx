'use client';

import { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SelectInput, TextInput } from './ui';
import { LINK_TYPES, MAX_LINKS, formatLinks, guessLinkType, looksLikeAddress, parseLinks, type LinkType } from '../_lib/links';

/**
 * Add links one at a time: pick what kind it is (GitHub, Website, Portfolio …), type the
 * address, press Add or Enter. Each added link shows as a small chip with a × to remove it.
 * The value is the profile's "portfolio" text (see _lib/links.ts).
 *
 * flushRef lets the form add a link that was typed but not yet added when it is saved.
 */
export default function LinksEditor({
  id,
  value,
  onChange,
  flushRef,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  flushRef?: React.MutableRefObject<(() => string) | null>;
}) {
  const links = parseLinks(value);
  const [type, setType] = useState<LinkType>('GitHub');
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const full = links.length >= MAX_LINKS;

  const next = (): string | null => {
    const u = url.trim();
    if (!u) return value;
    if (!looksLikeAddress(u)) {
      setError('Please enter a web address, like github.com/your-name.');
      return null;
    }
    if (links.some((l) => l.url.toLowerCase() === u.toLowerCase())) {
      setError('That link is already added.');
      return null;
    }
    return formatLinks([...links, { type, url: u }]);
  };

  const add = () => {
    const v = next();
    if (v === null || !url.trim()) return;
    onChange(v);
    setUrl('');
    setError('');
  };

  // The form calls this when it saves, so a link that was typed but not added is not lost.
  useEffect(() => {
    if (!flushRef) return;
    flushRef.current = () => {
      const u = url.trim();
      if (!u || !looksLikeAddress(u) || links.length >= MAX_LINKS || links.some((l) => l.url.toLowerCase() === u.toLowerCase()))
        return value;
      return formatLinks([...links, { type, url: u }]);
    };
    return () => {
      flushRef.current = null;
    };
  });

  return (
    <div className="space-y-2">
      {links.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {links.map((l, i) => (
            <li key={`${l.url}-${i}`}>
              <span className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-[hsl(var(--cv-primary-soft))] py-1 pl-1 pr-1.5 text-xs text-[hsl(var(--cv-primary-ink))]">
                <span className="rounded-full bg-[hsl(var(--cv-primary))] px-2 py-px text-[10px] font-bold text-white">{l.type}</span>
                <span className="max-w-[14rem] truncate font-medium" title={l.url}>
                  {l.url}
                </span>
                <button
                  type="button"
                  onClick={() => onChange(formatLinks(links.filter((_, j) => j !== i)))}
                  aria-label={`Remove ${l.type} link ${l.url}`}
                  className="rounded-full p-0.5 hover:bg-[hsl(var(--cv-primary)/0.15)]"
                >
                  <X className="h-3 w-3" aria-hidden />
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}

      {!full ? (
        <div className="flex items-center gap-1.5">
          <SelectInput
            aria-label="Type of link"
            value={type}
            onChange={(e) => setType(e.target.value as LinkType)}
            className="w-28 shrink-0"
          >
            {LINK_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </SelectInput>
          <TextInput
            id={id}
            placeholder={type === 'GitHub' ? 'github.com/your-name' : 'your-site.com'}
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              setError('');
              // Typing a GitHub or Behance address picks that type. Any other address leaves the choice alone.
              const guess = guessLinkType(e.target.value);
              if (guess !== 'Website' && guess !== type) setType(guess);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                add();
              }
            }}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-error` : undefined}
          />
          <button
            type="button"
            onClick={add}
            disabled={!url.trim()}
            className={cn(
              'inline-flex shrink-0 items-center gap-1 rounded-full bg-[hsl(var(--cv-primary))] px-3 py-1.5 text-xs font-semibold text-white transition hover:brightness-110',
              'disabled:cursor-not-allowed disabled:opacity-40',
            )}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden />
            Add
          </button>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">You can add up to {MAX_LINKS} links. Remove one to add another.</p>
      )}

      {error && (
        <p id={`${id}-error`} className="text-xs font-medium text-rose-600 dark:text-rose-300">
          {error}
        </p>
      )}
    </div>
  );
}
