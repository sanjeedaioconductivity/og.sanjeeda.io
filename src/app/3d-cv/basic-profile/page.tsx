'use client';

import { useRouter } from 'next/navigation';
import AppShell from '../_components/AppShell';
import BasicProfileCard from '../_components/BasicProfileCard';
import DimensionsHeadline from '../_components/DimensionsHeadline';
import { useCv3d } from '../_lib/store';

/**
 * Screen 6 — Basic Profile Details. Confirms identity, contact details and
 * preferred job location. (Career stage and target job families are not asked here.)
 * The same form also opens as a drop-down under "Hi <name>" in the ribbon.
 */
export default function BasicProfilePage() {
  const router = useRouter();
  const { state, hydrated } = useCv3d();
  if (!hydrated) return <AppShell tabs>{null}</AppShell>;

  return (
    <AppShell page tabs>
      {/* The headline on the left (desktop only), the compact two-column form on the right. */}
      <div className="grid w-full gap-6 md:grid-cols-[1fr_30rem] md:items-start md:gap-12">
        <section className="hidden md:block md:pt-2">
          <DimensionsHeadline className="mb-2" />
        </section>
        {/* Mounted only once saved state is loaded, so its initial values are right. */}
        <BasicProfileCard initial={state.basic} onSaved={() => router.push('/3d-cv/home')} className="md:ml-auto" />
      </div>
    </AppShell>
  );
}
