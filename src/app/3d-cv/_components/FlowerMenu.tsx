'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CloudUpload,
  FileText,
  LayoutDashboard,
  MoreHorizontal,
  Plus,
  RotateCcw,
  Target,
  Trash2,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useCv3d } from '../_lib/store';

/**
 * The 3D CV section menu: one round + button in the bottom-right corner. Clicking
 * it fans the sections out around it in a quarter circle (straight up to
 * straight left), and the + turns into an X to close. "More" swaps the petals for
 * its own actions, with "Back" as the first petal. Replaces the old tab bars on
 * every signed-in 3D CV page.
 *
 * Escape, the X or a click on the dimmed page closes it. Petals fly out from the
 * button unless the visitor prefers reduced motion.
 */

type Petal = {
  label: string;
  icon: LucideIcon;
  /** Tailwind colour classes for the petal. */
  tone: string;
  href?: string;
  /** Path prefixes that make this petal the current section. */
  match?: string[];
  /** What a petal without a link does. */
  action?: Action;
};

type Action = 'more' | 'back' | 'clear';

const RADIUS = 150; // px from the centre of the + button to the centre of each petal
/**
 * Petals sit on a quarter circle: the first just about straight above the button, the
 * last just about straight to its left (a little short of both, so labels stay on screen).
 */
const START_ANGLE = 268;
const SPAN = 86;

const SECTIONS: Petal[] = [
  {
    label: 'Home',
    href: '/3d-cv/home',
    icon: LayoutDashboard,
    tone: 'bg-blue-600 text-white',
    match: ['/3d-cv/home'],
  },
  {
    label: 'Profile',
    href: '/3d-cv/basic-profile',
    icon: UserRound,
    tone: 'bg-teal-600 text-white',
    match: ['/3d-cv/basic-profile', '/3d-cv/profile'],
  },
  {
    label: 'CVs',
    href: '/3d-cv/downloads',
    icon: FileText,
    tone: 'bg-red-600 text-white',
    match: ['/3d-cv/cv/', '/3d-cv/downloads'],
  },
  {
    label: 'CV Strategy',
    href: '/3d-cv/job',
    icon: Target,
    tone: 'bg-violet-600 text-white',
    match: ['/3d-cv/job', '/3d-cv/readiness'],
  },
  {
    label: 'More',
    icon: MoreHorizontal,
    tone: 'bg-slate-700 text-white',
    action: 'more',
  },
];

const MORE: Petal[] = [
  {
    label: 'Back',
    icon: ArrowLeft,
    tone: 'bg-slate-700 text-white',
    action: 'back',
  },
  {
    label: 'Upload CV',
    href: '/3d-cv/upload',
    icon: CloudUpload,
    tone: 'bg-blue-600 text-white',
  },
  {
    label: 'Start method',
    href: '/3d-cv/start',
    icon: RotateCcw,
    tone: 'bg-teal-600 text-white',
  },
  {
    label: 'Clear my data',
    icon: Trash2,
    tone: 'bg-rose-600 text-white',
    action: 'clear',
  },
];

export default function FlowerMenu() {
  const [open, setOpen] = useState(false);
  const [ring, setRing] = useState<'sections' | 'more'>('sections');
  /** Set just after opening, so the petals can transition out from the button. */
  const [bloom, setBloom] = useState(false);
  const pathname = usePathname() ?? '';
  const router = useRouter();
  const { reset } = useCv3d();
  const launcherRef = useRef<HTMLButtonElement>(null);

  const close = () => {
    setOpen(false);
    setBloom(false);
    setRing('sections');
    launcherRef.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    // A short timer, not requestAnimationFrame: animation frames pause in a hidden tab,
    // which would leave the petals stacked on the button.
    const timer = window.setTimeout(() => setBloom(true), 20);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    document.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // Navigating away (a petal, or the browser back button) closes the menu. Done while
  // rendering, the way React recommends for state that follows a changing value.
  const [shownFor, setShownFor] = useState(pathname);
  if (shownFor !== pathname) {
    setShownFor(pathname);
    setOpen(false);
    setBloom(false);
    setRing('sections');
  }

  const run = (action: Action) => {
    if (action === 'more') return setRing('more');
    if (action === 'back') return setRing('sections');
    // Clearing deletes the saved profile from the candidate's account, so it asks first.
    if (!window.confirm('Clear your whole 3D CV profile? Everything you added or confirmed will be deleted. This cannot be undone.'))
      return;
    reset();
    close();
    router.push('/3d-cv');
  };

  const petals = ring === 'sections' ? SECTIONS : MORE;
  const step = SPAN / (petals.length - 1);

  return (
    <>
      {open && (
        <button
          type="button"
          tabIndex={-1}
          aria-hidden
          onClick={close}
          className={cn(
            'fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[2px] transition-opacity duration-200',
            bloom ? 'opacity-100' : 'opacity-0',
          )}
        />
      )}

      {open && (
        // Anchored on the centre of the + button (bottom-6 right-6, 48px wide).
        <div role="dialog" aria-modal="true" aria-label="3D CV menu" className="fixed bottom-[48px] right-[48px] z-[55] h-0 w-0">
          {petals.map((petal, i) => {
            const angle = (START_ANGLE - step * i) * (Math.PI / 180);
            const x = Math.cos(angle) * RADIUS;
            const y = Math.sin(angle) * RADIUS;
            const current = petal.match?.some((m) => pathname.startsWith(m));
            const body = (
              <>
                <span
                  className={cn(
                    'flex h-10 w-10 items-center justify-center rounded-full shadow-md ring-2 transition group-hover:scale-110 group-focus-visible:scale-110',
                    petal.tone,
                    current ? 'ring-amber-300' : 'ring-white/80 dark:ring-white/20',
                  )}
                >
                  <petal.icon className="h-4 w-4" aria-hidden />
                </span>
                <span className="mt-1 whitespace-nowrap rounded-full bg-white px-1.5 py-px text-[10px] font-semibold text-slate-800 shadow">
                  {petal.label}
                </span>
              </>
            );
            const style = {
              transform: bloom ? `translate(calc(${x}px - 50%), calc(${y}px - 1.25rem))` : 'translate(-50%, -1.25rem) scale(0.3)',
              opacity: bloom ? 1 : 0,
              transitionDelay: bloom ? `${i * 35}ms` : '0ms',
            };
            const cls =
              'group absolute left-0 top-0 flex flex-col items-center transition-all duration-300 ease-out motion-reduce:transition-none focus-visible:outline-none';
            return petal.href ? (
              <Link
                key={petal.label}
                href={petal.href}
                onClick={close}
                aria-current={current ? 'page' : undefined}
                className={cls}
                style={style}
              >
                {body}
              </Link>
            ) : (
              <button key={petal.label} type="button" onClick={() => petal.action && run(petal.action)} className={cls} style={style}>
                {body}
              </button>
            );
          })}
        </div>
      )}

      <button
        ref={launcherRef}
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={open ? 'Close 3D CV menu' : 'Open 3D CV menu'}
        className="fixed bottom-6 right-6 z-[60] flex h-12 w-12 sm:hidden items-center justify-center rounded-full bg-blue-700 text-white shadow-lg ring-[3px] ring-white/70 transition hover:scale-105 focus-visible:outline-none focus-visible:ring-blue-300 dark:ring-white/10"
      >
        <Plus className={cn('h-6 w-6 transition-transform duration-300 motion-reduce:transition-none', open && 'rotate-45')} aria-hidden />
      </button>
    </>
  );
}
