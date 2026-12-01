import { redirect } from 'next/navigation';

/** The strategy page was removed: the Job page now goes straight to the readiness report. Old links land on the Job page. */
export default function StrategyRedirect() {
  redirect('/3d-cv/job');
}
