import { Briefcase, GraduationCap, Users } from "lucide-react";
import CC26Countdown from "./CC26Register";

// CC26 page — countdown + "Who it's for" in one gradient band. Minimal: one row, outline icons, no cards,
// on a soft red → purple → blue blurred gradient (CSS, no image file).
const whoFor = [
  { who: "Students", line: "Choose the right path", icon: GraduationCap },
  { who: "Parents", line: "Guide your child's future", icon: Users },
  { who: "Professionals", line: "Stay relevant with AI", icon: Briefcase },
];

export default function CC26WhoWhy() {
  return (
    <section className="relative overflow-hidden bg-[linear-gradient(35deg,#e8263f_0%,#a04a7a_35%,#5f6fa8_60%,#2f8fc6_82%,#1aa6d8_100%)] text-white">
      {/* soft blur blobs for the out-of-focus look */}
      <div className="pointer-events-none absolute -left-20 bottom-0 h-64 w-64 rounded-full bg-[#ff2d4a]/40 blur-3xl" />
      <div className="pointer-events-none absolute -right-10 -top-16 h-64 w-64 rounded-full bg-[#19b3e6]/40 blur-3xl" />

      <div className="relative mx-auto max-w-[1200px] px-5 pt-7 sm:px-8">
        <CC26Countdown />
      </div>
      <div className="relative mx-auto max-w-[1200px] px-5 sm:px-8">
        <div className="mt-6 h-px bg-white/25" />
      </div>

      <div className="relative mx-auto flex max-w-[1200px] flex-col gap-6 px-5 pb-10 pt-7 sm:px-8 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/80">Who it&apos;s for</p>
          <h2 className="mt-1 text-xl font-black tracking-[-0.02em] sm:text-2xl">Every stage of a career</h2>
        </div>

        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-3 md:flex md:gap-0 md:divide-x md:divide-white/25">
          {whoFor.map(({ who, line, icon: Icon }) => (
            <li key={who} className="flex items-center gap-3 md:px-8 md:first:pl-0 md:last:pr-0">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/40 bg-white/10 backdrop-blur-sm">
                <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
              </span>
              <span>
                <span className="block text-sm font-bold">{who}</span>
                <span className="block text-xs text-white/75">{line}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
