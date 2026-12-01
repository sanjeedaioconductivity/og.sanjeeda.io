'use client';

import { Lightbulb, Plus } from 'lucide-react';
import { Widget } from './DimensionFrame';
import { suggestExposure } from '../../_lib/exposure';
import { useCv3d } from '../../_lib/store';

/**
 * "Suggested from your profile" on the Exposure page: exposure the candidate's jobs,
 * projects and tools already show (see _lib/exposure.ts). Clicking one opens the
 * add form filled in from that evidence; nothing is added until they save it.
 */
export default function ExposureSuggestions({ onPick }: { onPick: (values: Record<string, string>) => void }) {
  const { state } = useCv3d();
  const suggestions = suggestExposure(state.entries);
  if (suggestions.length === 0) return null;

  return (
    <Widget
      className="mb-4"
      title={
        <span className="inline-flex items-center gap-1.5">
          <Lightbulb className="h-4 w-4 text-amber-500" aria-hidden />
          Suggested from your profile ({suggestions.length})
        </span>
      }
    >
      <p className="-mt-1 mb-3 text-xs text-muted-foreground">
        Your jobs, projects and tools already show this exposure. Click one to check it and add it.
      </p>
      <ul className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
        {suggestions.map((s) => (
          <li key={s.key}>
            <button
              type="button"
              onClick={() => onPick({ title: s.title, type: s.type, context: s.context, related: s.related, duration: s.duration })}
              className="group flex h-full w-full items-start gap-2.5 rounded-xl border border-dashed border-[hsl(var(--cv-primary)/0.45)] bg-[hsl(var(--cv-primary-soft)/0.4)] p-2.5 text-left transition hover:border-solid hover:border-[hsl(var(--cv-primary))] hover:bg-[hsl(var(--cv-primary-soft))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--cv-primary))]"
            >
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-card text-[hsl(var(--cv-primary-ink))] shadow-sm">
                <Plus className="h-3.5 w-3.5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold" title={s.title}>
                  {s.title}
                </span>
                <span className="block text-[11px] font-medium text-[hsl(var(--cv-primary-ink))]">{s.type}</span>
                <span className="mt-0.5 line-clamp-2 block text-[11px] text-muted-foreground" title={s.basis}>
                  {s.basis}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Widget>
  );
}
