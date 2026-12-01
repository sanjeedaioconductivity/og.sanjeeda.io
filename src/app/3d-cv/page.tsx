import Link from 'next/link';
import {
  ArrowRight,
  Award,
  BadgeCheck,
  BookOpen,
  Briefcase,
  CloudUpload,
  FolderKanban,
  Globe,
  GraduationCap,
  Lock,
  Presentation,
  ScanText,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import DimensionsArt from './_components/DimensionsArt';
import DimensionsHeadline from './_components/DimensionsHeadline';
/**
 * Screen 1 — Welcome / Landing, as three full-height screens:
 *
 *   1  The promise     buttons, "3D CV" heading and sub-heading on the left, the 3D chart on the right
 *   2  Nine dimensions icon tiles with the "9 DIMENSIONS ⇄ 1 VERIFIED PROFILE" headline
 *   3  Why + start     four benefits, then the closing call to action
 *
 * Icon-first and light on words, on the same plain surface and column as the
 * OfferGuide landing. Both calls to action lead to signup; "Upload" carries
 * ?then=upload so signup continues straight to the upload step.
 */

const BLUE = '#2563eb';
const CORAL = '#E83444';
const TEAL = '#0d9488';

// Icon tiles for the nine dimensions on phones, where the chart's labels would be
// too small to read. Same icons and axis colours as the chart.
const DIMENSIONS: { icon: LucideIcon; label: string; color: string }[] = [
  { icon: BookOpen, label: 'Knowledge', color: BLUE },
  { icon: Wrench, label: 'Skills', color: BLUE },
  { icon: Sparkles, label: 'Attributes', color: BLUE },
  { icon: GraduationCap, label: 'Education', color: CORAL },
  { icon: Award, label: 'Certificates', color: CORAL },
  { icon: Presentation, label: 'Training', color: CORAL },
  { icon: FolderKanban, label: 'Projects', color: TEAL },
  { icon: Briefcase, label: 'Experience', color: TEAL },
  { icon: Globe, label: 'Exposure', color: TEAL },
];

const WHY: { icon: LucideIcon; label: string }[] = [
  { icon: BadgeCheck, label: 'Evidence-backed' },
  { icon: ScanText, label: 'ATS-ready' },
  { icon: ShieldCheck, label: 'Nothing invented' },
  { icon: UserCheck, label: 'You approve' },
];

/** One screen: at least the window's height below the site header, content centred. */
const SCREEN = 'flex min-h-[calc(100svh-var(--header-h)-2.25rem)] flex-col justify-center py-10';

const BUTTON =
  'inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <h2 className="text-center text-sm font-semibold uppercase tracking-wide text-muted-foreground">{children}</h2>;
}

/** An icon in a tinted rounded square. `color` tints it; default is the Sanjeeda blue. */
function IconTile({ icon: Icon, color, size = 'md' }: { icon: LucideIcon; color?: string; size?: 'md' | 'lg' }) {
  const box = size === 'lg' ? 'h-14 w-14 rounded-2xl' : 'h-11 w-11 rounded-xl';
  const glyph = size === 'lg' ? 'h-7 w-7' : 'h-5 w-5';
  return color ? (
    <span className={`flex items-center justify-center ${box}`} style={{ backgroundColor: `${color}1a`, color }}>
      <Icon className={glyph} aria-hidden="true" />
    </span>
  ) : (
    <span className={`flex items-center justify-center bg-brand-blue-soft text-brand-blue dark:bg-white/10 dark:text-brand-blue-bright ${box}`}>
      <Icon className={glyph} aria-hidden="true" />
    </span>
  );
}

export default function WelcomePage() {
  return (
    // `isolate` keeps the -z-10 glow above the module surface's own background.
    <div className="relative isolate w-full overflow-hidden">
      {/* Decorative glow, dark mode only — same as the OfferGuide landing. */}
      <div className="pointer-events-none absolute inset-0 -z-10 hidden dark:block" aria-hidden="true">
        <div className="absolute -left-16 -top-16 h-96 w-96 rounded-full bg-blue-500/40 blur-3xl" />
        <div className="absolute -right-16 top-40 h-96 w-96 rounded-full bg-red-500/35 blur-3xl" />
      </div>

      <main className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        {/* Screen 1 — on the left: the two ways in, the "3D CV" heading and, under it, the
            "9 DIMENSIONS ⇅ 1 VERIFIED PROFILE" sub-heading; on the right: the 3D chart.
            The chart is hidden on phones (its labels would be too small to read), which
            leaves the text column alone. */}
        <section className={`${SCREEN} !justify-start !py-20`} aria-label="Overview">
          <div className="grid items-center gap-8 md:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] md:gap-6">
            <div className="flex flex-col items-center text-center md:items-start md:text-left md:col-span-2">
              <div className="flex flex-wrap items-center justify-center gap-3 md:justify-start">
                <Link
                  href="/3d-cv/signup"
                  className="inline-flex items-center justify-center gap-1.5 rounded-full bg-red-600 px-5 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  Create My 3D CV Profile
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href="/3d-cv/signup?then=upload"
                  className="inline-flex items-center justify-center gap-1.5 rounded-full bg-blue-800 px-5 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  <CloudUpload className="h-3.5 w-3.5" aria-hidden="true" />
                  Upload Existing CV
                </Link>
              </div>
            </div>

            <div className="flex flex-col items-center text-center md:items-start md:text-left md:self-start">
              <h1 className="text-5xl font-extrabold tracking-tight text-blue-800 dark:text-brand-blue-bright">3D CV</h1>
              <DimensionsHeadline stacked className="mt-3 items-center md:items-start" />
              <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
                Create your 3D career profile once and generate ATS-ready CVs and cover letters for different jobs.
              </p>
            </div>

            <DimensionsArt legendRight className="hidden w-full max-w-[37rem] md:-mt-16 md:ml-auto md:block" />
          </div>
        </section>


      </main>
    </div>
  );
}
