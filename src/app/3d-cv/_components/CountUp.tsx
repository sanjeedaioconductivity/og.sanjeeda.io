'use client';

import { useEffect, useState } from 'react';

/**
 * A number that counts up from 0 to `target` (like a timer running up) when it first shows and
 * whenever the target changes. Eased, so it slows down as it arrives. Anyone who has asked their
 * system for reduced motion gets the final number straight away.
 */
export function useCountUp(target: number, duration = 1400): number {
  const [value, setValue] = useState(0);

  useEffect(() => {
    const ms = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : duration;
    // A timer rather than animation frames: frames stop in a background tab, and the number
    // would stay at 0 until it was shown. A timer still finishes, so the final number is right.
    const start = performance.now();
    const tick = () => {
      const progress = ms === 0 ? 1 : Math.min(1, (performance.now() - start) / ms);
      setValue(Math.round(target * (1 - Math.pow(1 - progress, 3))));
      if (progress >= 1) window.clearInterval(timer);
    };
    const timer = window.setInterval(tick, 30);
    return () => window.clearInterval(timer);
  }, [target, duration]);

  return value;
}

/** "67%" counting up. */
export function CountUp({ to, className }: { to: number; className?: string }) {
  const value = useCountUp(to);
  return (
    <span className={className} aria-label={`${to}%`}>
      {value}%
    </span>
  );
}
