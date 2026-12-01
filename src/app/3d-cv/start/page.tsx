'use client';

import { useRouter } from 'next/navigation';
import { ArrowRight, CloudUpload, PencilLine, UsersRound } from 'lucide-react';
import toast from 'react-hot-toast';
import AppShell from '../_components/AppShell';
import { SafeNote } from '../_components/ui';
import { useCv3d, type StartMethod } from '../_lib/store';

/** Screen 3 — Start Method: upload a CV, build manually, ask a mentor, or skip. */

const OPTIONS: {
  id: StartMethod;
  title: string;
  body: string;
  icon: typeof CloudUpload;
  tile: string;
  recommended?: boolean;
}[] = [
  {
    id: 'upload',
    title: 'Upload Existing CV',
    body: 'Upload your current CV and we will organize it into your 9 profile dimensions.',
    icon: CloudUpload,
    tile: 'bg-[hsl(var(--cv-primary-soft))] text-[hsl(var(--cv-primary-ink))]',
    recommended: true,
  },
  {
    id: 'manual',
    title: 'Build Profile Manually',
    body: 'Enter your knowledge, skills, projects, education, certifications, trainings, attributes, experience and exposure yourself.',
    icon: PencilLine,
    tile: 'bg-orange-50 text-orange-600 dark:bg-orange-500/15 dark:text-orange-300',
  },
  {
    id: 'mentor',
    title: 'Get Mentor Help',
    body: 'Request Sanjeeda mentor support to structure and strengthen your profile.',
    icon: UsersRound,
    tile: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300',
  },
  {
    id: 'skip',
    title: 'Skip for now and go to dashboard',
    body: 'You can complete your profile later from your dashboard.',
    icon: ArrowRight,
    tile: 'bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300',
  },
];

const NEXT: Record<StartMethod, string> = {
  upload: '/3d-cv/upload',
  manual: '/3d-cv/basic-profile',
  mentor: '/3d-cv/basic-profile',
  skip: '/3d-cv/home',
};

export default function StartPage() {
  const router = useRouter();
  const { chooseStart } = useCv3d();

  function pick(method: StartMethod) {
    chooseStart(method);
    if (method === 'mentor') {
      toast.success('Mentor support requested. Meanwhile, confirm your basic details.');
    }
    router.push(NEXT[method]);
  }

  return (
    <AppShell page tabs>
      {/* Desktop layout: a centred heading, then the four ways to start side by side as upright cards. */}
      <div className="[--cv-primary:222_77%_40%] [--cv-primary-ink:222_77%_40%] [--cv-primary-soft:224_100%_96%] dark:[--cv-primary:222_70%_55%] dark:[--cv-primary-ink:220_100%_78%] dark:[--cv-primary-soft:222_40%_26%]">
        <header className="mx-auto max-w-2xl text-center">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">How would you like to start?</h1>
          <p className="mt-2 text-sm text-muted-foreground sm:text-base">Upload your existing CV or build your 3D profile step by step.</p>
        </header>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {OPTIONS.map(({ id, title, body, icon: Icon, tile, recommended }) => (
            <button
              key={id}
              type="button"
              onClick={() => pick(id)}
              className={`group relative flex h-full flex-col items-start gap-3 rounded-3xl border bg-card p-5 text-left shadow-sm transition hover:-translate-y-1 hover:border-[hsl(var(--cv-primary))] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--cv-primary))] ${
                recommended ? 'border-[hsl(var(--cv-primary)/0.5)]' : 'border-border'
              }`}
            >
              {recommended && (
                <span className="absolute right-4 top-4 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                  Recommended
                </span>
              )}
              <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${tile}`}>
                <Icon className="h-6 w-6" aria-hidden />
              </span>
              <span className="text-base font-semibold leading-snug">{title}</span>
              <span className="text-sm text-muted-foreground">{body}</span>
              <span className="mt-auto inline-flex items-center gap-1 pt-1 text-xs font-semibold text-[hsl(var(--cv-primary-ink))]">
                Choose
                <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" aria-hidden />
              </span>
            </button>
          ))}
        </div>

        <div className="mx-auto mt-8 max-w-xl">
          <SafeNote>Your profile is safe and you can come back anytime to complete it.</SafeNote>
        </div>
      </div>
    </AppShell>
  );
}
