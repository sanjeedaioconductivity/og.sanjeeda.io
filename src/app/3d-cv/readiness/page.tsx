'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import AppShell from '../_components/AppShell';
import StrategySteps from '../_components/StrategySteps';
import { Action, PageHeading } from '../_components/ui';
import { isGeneralJob } from '../_lib/jobs';
import { useCv3d } from '../_lib/store';

/**
 * Readiness, inside CV Strategy: opens the report for the newest CV made for a job.
 * With no such CV yet, the candidate starts by adding a job.
 */
export default function ReadinessIndex() {
  const router = useRouter();
  const { state, hydrated } = useCv3d();
  const latest = state.versions.find((v) => !isGeneralJob(v.job));
  const target = latest ? `/3d-cv/readiness/${latest.id}` : null;

  useEffect(() => {
    if (hydrated && target) router.replace(target);
  }, [hydrated, target, router]);

  if (!hydrated || target) return <AppShell tabs>{null}</AppShell>;
  return (
    <AppShell tabs>
      <StrategySteps current={2} hrefs={{ 1: '/3d-cv/job' }} />
      <PageHeading
        title="No readiness yet"
        subtitle="Add a job description and we will show how ready you are for it, what to improve, and turn it into a 3D CV for that job."
      />
      <Action look="primary" href="/3d-cv/job">
        Add a Job Description
      </Action>
    </AppShell>
  );
}
