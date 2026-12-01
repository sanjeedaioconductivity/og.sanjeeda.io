'use client';

import { cn } from '@/lib/utils';
import DimensionFrame, { Widget } from './DimensionFrame';
import { ATTRIBUTE_RATINGS, ATTRIBUTES, RATING_DOTS } from '../../_lib/entries';
import { useCv3d } from '../../_lib/store';

/**
 * Screen 14 — Attribute Fitness. One rating per attribute (Low / Medium / High,
 * the spec's scale) chosen with small rounded buttons. New ratings are recorded as
 * self-reflection; a source set earlier is kept. All attributes sit in one list, one compact row each. The dots are a
 * picture of the rating, not a second input.
 */
export default function AttributesDimension() {
  const { state, setAttribute } = useCv3d();

  return (
    <DimensionFrame
      dimension="attributes"
      heading="Attribute Fitness"
      subtitle="Tell us about your work style, strengths and professional attributes."
    >
      <Widget className="max-w-xl">
        {/* One list, one row per attribute: name, dots and rating. */}
        <ul className="divide-y divide-border">
          {ATTRIBUTES.map((name) => {
            const value = state.attributes[name];
            const dots = value.rating ? RATING_DOTS[value.rating] : 0;
            const id = `attr-${name.replace(/\W+/g, '-').toLowerCase()}`;
            return (
              <li
                key={name}
                className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-3 px-3 py-1 transition hover:bg-muted/40"
              >
                <span id={id} className="truncate text-xs font-semibold">
                  {name}
                </span>

                <span className="flex gap-0.5" aria-hidden>
                  {[1, 2, 3, 4, 5].map((d) => (
                    <span key={d} className={cn('h-1 w-1 rounded-full', d <= dots ? 'bg-emerald-500' : 'bg-muted-foreground/25')} />
                  ))}
                </span>

                <div role="radiogroup" aria-labelledby={id} className="flex gap-0.5">
                  {ATTRIBUTE_RATINGS.map((r) => {
                    const on = value.rating === r;
                    return (
                      <button
                        key={r}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => setAttribute(name, { rating: on ? '' : r, source: value.source || 'Self-reflection' })}
                        className={cn(
                          'w-12 rounded-full py-px text-[10px] font-semibold transition',
                          on ? 'bg-[hsl(var(--cv-primary))] text-white shadow-sm' : 'bg-muted text-foreground hover:brightness-95',
                        )}
                      >
                        {r}
                      </button>
                    );
                  })}
                </div>
              </li>
            );
          })}
        </ul>
      </Widget>
    </DimensionFrame>
  );
}
