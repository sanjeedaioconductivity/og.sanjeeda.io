import { Fragment } from 'react';
import { ArrowDownUp, ArrowLeftRight } from 'lucide-react';

/**
 * "9 DIMENSIONS ⇄ 1 VERIFIED PROFILE": red numerals extruded in blue (the same depth
 * trick as the 3D chart), with a pair of opposite arrows between the two halves.
 *
 * Two layouts:
 *   default   one row, big numerals; wraps to two rows if its container is too narrow
 *   stacked   two lines with the arrows (⇅) between, smaller numerals, for use as a
 *             sub-heading under a title
 *
 * Shared by the signup and landing pages. --ex is the extrusion colour, lightened for
 * dark mode. Each half is a <p>, not a heading, so it never competes with the page's
 * own <h1>.
 */
const ITEMS = [
  { n: '9', label: 'Dimensions' },
  { n: '1', label: 'Verified Profile' },
];

export default function DimensionsHeadline({
  className = '',
  stacked = false,
}: {
  className?: string;
  stacked?: boolean;
}) {
  const layout = stacked ? 'flex-col gap-1' : 'flex-wrap items-center gap-x-4 gap-y-2';
  const numeral = stacked
    ? 'text-4xl [text-shadow:1px_1px_0_var(--ex),2px_2px_0_var(--ex),3px_3px_0_var(--ex),4px_4px_0_var(--ex)]'
    : 'text-5xl [text-shadow:1px_1px_0_var(--ex),2px_2px_0_var(--ex),3px_3px_0_var(--ex),4px_4px_0_var(--ex),5px_5px_0_var(--ex)]';
  const Arrows = stacked ? ArrowDownUp : ArrowLeftRight;

  return (
    <div className={`flex [--ex:#1746b5] dark:[--ex:#4f86f7] ${layout} ${className}`}>
      {ITEMS.map(({ n, label }, i) => (
        <Fragment key={n}>
          {i > 0 && (
            <Arrows
              className={`shrink-0 text-brand-blue dark:text-brand-blue-bright ${stacked ? 'ml-1.5 h-5 w-5' : 'h-6 w-6'}`}
              strokeWidth={2.75}
              aria-hidden
            />
          )}
          <p className="flex items-center gap-2.5">
            <span className={`w-[0.62em] text-center font-black leading-none text-red-600 dark:text-brand-accent-bright ${numeral}`}>{n}</span>
            <span className="text-sm font-extrabold uppercase tracking-[0.14em] text-brand-ink lg:text-base dark:text-white">{label}</span>
          </p>
        </Fragment>
      ))}
    </div>
  );
}
