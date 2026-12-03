import { Briefcase, Compass, Cpu, GraduationCap, Handshake, Target, Users } from "lucide-react";

// CC26 page — "Who it's for" + "Why attend" section.
const whoFor = [
  { who: "Students", line: "Choose the right path", icon: GraduationCap, tile: "from-[#1d3fbf] to-[#4f7bff]" },
  { who: "Parents", line: "Guide your child's future", icon: Users, tile: "from-[#e8202a] to-[#ff6b5e]" },
  { who: "Professionals", line: "Stay relevant with AI", icon: Briefcase, tile: "from-[#0b1640] to-[#3a4a8c]" },
];

const whyAttend = [
  { text: "New career paths", note: "See where jobs are heading", icon: Compass },
  { text: "AI across industries", note: "How AI is changing work", icon: Cpu },
  { text: "Meet industry experts", note: "11+ speakers, real talk", icon: Handshake },
  { text: "Career guidance", note: "Clarity for your next move", icon: Target },
];

export default function CC26WhoWhy() {
  return (
        <section className="relative overflow-hidden bg-gradient-to-b from-white to-[#f4f7fc] py-12 sm:py-16">
          {/* soft decoration */}
          <div className="pointer-events-none absolute -left-24 top-10 h-56 w-56 rounded-full bg-[#1d3fbf]/10 blur-3xl" />
          <div className="pointer-events-none absolute -right-24 bottom-0 h-56 w-56 rounded-full bg-[#e8202a]/10 blur-3xl" />
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(#0b1640_1px,transparent_1px)] opacity-[0.04] [background-size:18px_18px]" />

          <div className="relative mx-auto grid max-w-[1200px] gap-10 px-5 sm:px-8 lg:grid-cols-2 lg:gap-12">
            {/* Who it's for */}
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-[#e8202a]/10 px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-[#e8202a]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#e8202a]" />
                Who it&apos;s for
              </span>
              <h2 className="mt-3 text-2xl font-black tracking-[-0.03em] sm:text-3xl">
                Every stage of a <span className="text-[#1d3fbf]">career</span>
              </h2>
              <ul className="mt-6 grid grid-cols-3 gap-3">
                {whoFor.map(({ who, line, icon: Icon, tile }) => (
                  <li
                    key={who}
                    className="group rounded-2xl bg-white p-4 text-center shadow-[0_10px_30px_rgba(11,22,63,0.08)] ring-1 ring-[#0b1640]/5 transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(11,22,63,0.14)]"
                  >
                    <span
                      className={`mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br ${tile} text-white shadow-lg transition duration-300 group-hover:rotate-6 group-hover:scale-110`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <p className="mt-3 text-sm font-black sm:text-base">{who}</p>
                    <p className="mt-0.5 text-[11px] leading-snug text-[#0b1640]/60 sm:text-xs">{line}</p>
                  </li>
                ))}
              </ul>
            </div>

            {/* Why attend */}
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-[#1d3fbf]/10 px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-[#1d3fbf]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#1d3fbf]" />
                Why attend
              </span>
              <h2 className="mt-3 text-2xl font-black tracking-[-0.03em] sm:text-3xl">
                Three days. <span className="text-[#e8202a]">Real direction.</span>
              </h2>
              <ul className="mt-6 grid grid-cols-2 gap-3">
                {whyAttend.map(({ text, note, icon: Icon }, i) => (
                  <li
                    key={text}
                    className="group relative overflow-hidden rounded-2xl bg-white p-4 shadow-[0_10px_30px_rgba(11,22,63,0.08)] ring-1 ring-[#0b1640]/5 transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(11,22,63,0.14)]"
                  >
                    <span className="absolute right-3 top-2 text-3xl font-black text-[#0b1640]/[0.06]">
                      0{i + 1}
                    </span>
                    <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-[#e8202a] to-[#ff6b5e] text-white shadow-md transition duration-300 group-hover:scale-110">
                      <Icon className="h-4 w-4" />
                    </span>
                    <p className="mt-3 text-sm font-black leading-tight">{text}</p>
                    <p className="mt-0.5 text-[11px] leading-snug text-[#0b1640]/60 sm:text-xs">{note}</p>
                    <span className="absolute bottom-0 left-0 h-1 w-0 bg-gradient-to-r from-[#1d3fbf] to-[#e8202a] transition-all duration-300 group-hover:w-full" />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
  );
}
