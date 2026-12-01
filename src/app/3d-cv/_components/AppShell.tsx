'use client';

import { cn } from '@/lib/utils';
import FlowerMenu from './FlowerMenu';
import Ribbon from './Ribbon';

/**
 * Page frame for every 3D CV screen: a centred, phone-width column (the designs
 * are mobile-first; on desktop the same column sits in the middle of the page).
 *
 * `tabs` adds the menus: a Word-style ribbon across the top on tablets and laptops
 * (Ribbon.tsx) and, on phones, one round button, bottom right, that opens the
 * sections (FlowerMenu.tsx).
 */
export default function AppShell({
  children,
  tabs = false,
  wide = false,
  page = false,
  extraWide = false,
}: {
  children: React.ReactNode;
  tabs?: boolean;
  wide?: boolean;
  /** Full content width, for two-column layouts like signup. */
  page?: boolean;
  /** With `page`: a 1280px column instead of 1152px, for the dashboard. */
  extraWide?: boolean;
}) {
  return (
    <>
      {tabs && <Ribbon />}
      <div
        className={cn(
          'mx-auto flex min-h-[calc(100vh-var(--header-h))] w-full flex-col px-4',
          page ? (extraWide ? 'max-w-7xl' : 'max-w-6xl') : wide ? 'max-w-2xl' : 'max-w-xl',
        )}
      >
        <main className={cn('flex-1', tabs ? 'pb-8 pt-3 sm:pt-4' : 'py-8 sm:py-10')}>{children}</main>
        {tabs && <FlowerMenu />}
      </div>
    </>
  );
}
