'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronDown, ChevronUp, ClipboardCheck, CloudUpload, Eye, FolderUp, Home, Wrench, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import BasicProfileCard from './BasicProfileCard';
import { useCv3d } from '../_lib/store';

/**
 * The 3D CV menu as a ribbon, like Microsoft Word: a row of tabs (Home, Tools, My CV,
 * Analytics, Profile) and, under the chosen tab, its buttons in labelled groups split
 * by thin lines. The tab for the page you are on opens by itself; clicking another tab
 * only swaps the buttons, it does not leave the page. The ˄ button folds the ribbon
 * down to just the tabs.
 */

type Button = {
  label: string;
  icon: LucideIcon;
  /** A page to open, or `open-cv` to open (or make) the general 3D CV. */
  href: string;
  /** Icon colour, for the coloured dimension buttons. */
  tile?: string;
};
type Group = { label: string; buttons: Button[]; small?: boolean };
/** `menu` makes the tab a dropdown: a small list of links under the tab. `go` makes the tab a link: clicking it opens that page (or the 3D CV, for `open-cv`) instead of swapping the buttons. */
type Tab = { id: string; label: string; icon: LucideIcon; match: string[]; groups: Group[]; go?: string; menu?: Button[] };

const OPEN_CV = 'open-cv';

const TABS: Tab[] = [
  {
    id: 'home',
    label: 'Home',
    icon: Home,
    match: ['/3d-cv/home'],
    groups: [],
    go: '/3d-cv/home',
  },
  // Upload is a dropdown tab in the header row: upload a new CV, or see the ones already uploaded.
  {
    id: 'upload',
    label: 'Upload',
    icon: CloudUpload,
    match: ['/3d-cv/upload', '/3d-cv/downloads'],
    groups: [],
    menu: [
      { label: 'Upload CV', icon: CloudUpload, href: '/3d-cv/upload' },
      { label: 'Uploaded', icon: FolderUp, href: '/3d-cv/downloads#uploaded' },
    ],
  },
  // Open and Review are tabs of their own: they go straight to the 3D CV and to the review page.
  { id: 'open', label: 'Open', icon: Eye, match: ['/3d-cv/cv/'], groups: [], go: OPEN_CV },
  { id: 'review', label: 'Review', icon: ClipboardCheck, match: ['/3d-cv/review'], groups: [], go: '/3d-cv/review' },
  {
    id: 'tools',
    label: 'Tools',
    icon: Wrench,
    match: ['/3d-cv/job', '/3d-cv/readiness'],
    groups: [],
    go: '/3d-cv/job',
  },
];

const tabFor = (path: string) => TABS.find((t) => t.match.some((m) => path.startsWith(m)))?.id ?? 'home';

export default function Ribbon() {
  const pathname = usePathname() ?? '';
  const router = useRouter();
  const { state, openGeneralCv } = useCv3d();
  const firstName = state.basic.fullName.trim().split(/\s+/)[0] ?? '';
  // The picked tab holds only while you stay on the page you picked it on.
  const [picked, setPicked] = useState<{ path: string; tab: string } | null>(null);
  const [folded, setFolded] = useState(false);
  const [menuOpen, setMenuOpen] = useState<string | null>(null);
  const tabsRef = useRef<HTMLDivElement>(null);

  // A dropdown closes when you click anywhere else, press Escape, or pick an item.
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!tabsRef.current?.contains(e.target as Node)) setMenuOpen(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(null);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);
  const active = picked?.path === pathname ? picked.tab : tabFor(pathname);
  const tab = TABS.find((t) => t.id === active)!;

  // Section links (with #) are never marked: two of them share a page.
  const isCurrent = (href: string) => href !== OPEN_CV && !href.includes('#') && pathname === href;

  return (
    <nav aria-label="3D CV menu" className="hidden border-b border-border bg-card shadow-sm sm:block">
      <div className="mx-auto max-w-7xl px-4">
        {/* Tabs */}
        <div ref={tabsRef} role="tablist" className="flex items-end gap-0.5 pt-1">
          {TABS.map((t) => (
            <div key={t.id} className="relative">
              <button
                type="button"
                role="tab"
                aria-selected={t.id === active}
                aria-haspopup={t.menu ? 'menu' : undefined}
                aria-expanded={t.menu ? menuOpen === t.id : undefined}
                onClick={() => {
                  if (t.menu) {
                    setMenuOpen((open) => (open === t.id ? null : t.id));
                    return;
                  }
                  setMenuOpen(null);
                  if (t.go) {
                    router.push(t.go === OPEN_CV ? `/3d-cv/cv/${openGeneralCv()}` : t.go);
                    return;
                  }
                  setPicked({ path: pathname, tab: t.id });
                  setFolded(false);
                }}
                className={cn(
                  'relative flex items-center gap-1.5 rounded-t-lg px-3 py-1 text-xs font-semibold transition',
                  t.id === active
                    ? 'text-blue-700 after:bg-blue-700 dark:text-blue-300 dark:after:bg-blue-300'
                    : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                )}
              >
                <t.icon className="h-3.5 w-3.5" aria-hidden />
                {t.label}
                {t.menu && <ChevronDown className={cn('-mr-0.5 h-3 w-3 transition', menuOpen === t.id && 'rotate-180')} aria-hidden />}
              </button>
              {t.menu && menuOpen === t.id && (
                <ul
                  role="menu"
                  className="absolute left-0 top-full z-50 mt-0.5 min-w-[9rem] rounded-lg border border-border bg-card p-1 shadow-lg"
                >
                  {t.menu.map((b) => (
                    <li key={b.label} role="none">
                      <Link
                        href={b.href}
                        role="menuitem"
                        onClick={() => setMenuOpen(null)}
                        className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-xs font-medium hover:bg-muted hover:text-blue-700 dark:hover:text-blue-300"
                      >
                        <b.icon className="h-3.5 w-3.5 text-blue-700 dark:text-blue-300" aria-hidden />
                        {b.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
          {/* "Hi <name>": opens the basic profile form right under it, so it can be edited from any page. */}
          <span className="relative ml-auto flex items-center gap-1 pb-1">
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={menuOpen === 'profile'}
              onClick={() => setMenuOpen((open) => (open === 'profile' ? null : 'profile'))}
              className="flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold text-foreground hover:bg-muted"
            >
              {firstName ? `Hi ${firstName}` : 'Hi'}
              <ChevronDown className={cn('h-3.5 w-3.5 transition', menuOpen === 'profile' && 'rotate-180')} aria-hidden />
            </button>
            {/* Fold the buttons away: only a tab that has a row of buttons (Tools) needs this. */}
            {tab.groups.length > 0 && (
              <button
                type="button"
                onClick={() => setFolded((f) => !f)}
                aria-label={folded ? 'Show the ribbon' : 'Hide the ribbon'}
                aria-expanded={!folded}
                className="rounded-full p-1 hover:bg-muted"
              >
                <ChevronUp className={cn('h-3.5 w-3.5 transition', folded && 'rotate-180')} aria-hidden />
              </button>
            )}
            {menuOpen === 'profile' && (
              <div
                role="dialog"
                aria-label="Edit your basic profile"
                className="absolute right-0 top-full z-50 mt-1 max-h-[80vh] w-[30rem] max-w-[92vw] overflow-y-auto rounded-2xl shadow-2xl"
              >
                <BasicProfileCard initial={state.basic} idPrefix="hp" submitLabel="Save" onSaved={() => setMenuOpen(null)} />
              </div>
            )}
          </span>
        </div>

        {/* The chosen tab's buttons, in groups. */}
        {!folded && tab.groups.length > 0 && (
          <div role="tabpanel" aria-label={tab.label} className="flex overflow-x-auto border-t border-border py-1">
            {tab.groups.map((g) => (
              <div key={g.label} className="flex shrink-0 flex-col gap-0.5 border-r border-border px-2.5 last:border-r-0 first:pl-0">
                <div className="flex flex-1 items-center gap-1">
                  {g.buttons.map((b) => {
                    // Roomy buttons with a small icon beside the label.
                    const className = cn(
                      'flex min-w-[6.5rem] items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1 text-[11px] font-medium leading-tight transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500',
                      isCurrent(b.href) ? 'font-semibold text-blue-700 dark:text-blue-300' : 'hover:text-blue-700 dark:hover:text-blue-300',
                    );
                    const icon = b.tile ? (
                      <span className={cn('flex h-4 w-4 items-center justify-center rounded text-white', b.tile)}>
                        <b.icon className="h-2.5 w-2.5" aria-hidden />
                      </span>
                    ) : (
                      <b.icon className="h-4 w-4 text-blue-700 dark:text-blue-300" strokeWidth={1.8} aria-hidden />
                    );
                    return b.href === OPEN_CV ? (
                      <button key={b.label} type="button" className={className} onClick={() => router.push(`/3d-cv/cv/${openGeneralCv()}`)}>
                        {icon}
                        {b.label}
                      </button>
                    ) : (
                      <Link key={b.label} href={b.href} className={className} aria-current={isCurrent(b.href) ? 'page' : undefined}>
                        {icon}
                        {b.label}
                      </Link>
                    );
                  })}
                </div>{' '}
              </div>
            ))}
          </div>
        )}
      </div>
    </nav>
  );
}
