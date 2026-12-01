import Image from "next/image";
import {
  Briefcase,
  CalendarDays,
  Coins,
  Cpu,
  GraduationCap,
  Landmark,
  MapPin,
  MessagesSquare,
  Mic,
  Microscope,
  Rocket,
} from "lucide-react";

// CC26 — Career Conference 2026 (Bahria University Karachi, 7–9 Dec 2026).
// Registration link is the one encoded in the poster's QR code.
const REGISTER_URL = "https://goi.to/9pmefq6s";

const tracks = [
  {
    title: "AImagine",
    description: "AI ideas → real-world impact. Solutions → prototypes → viable ideas.",
    icon: Cpu,
  },
  {
    title: "Career Intelligence",
    description: "TED-style talks. Practical insights from industry leaders.",
    icon: Mic,
  },
  {
    title: "Hard Talk on Careers",
    description: "Real conversations about talent and the future of work.",
    icon: MessagesSquare,
  },
];

const audiences = [
  { label: "Students", icon: GraduationCap },
  { label: "Researchers", icon: Microscope },
  { label: "Founders & Startups", icon: Rocket },
  { label: "Corporate Professionals", icon: Briefcase },
  { label: "Investors", icon: Coins },
  { label: "Government", icon: Landmark },
  { label: "AI & Tech Professionals", icon: Cpu },
];

const partnerGroups = [
  {
    label: "In collaboration with",
    logos: [
      { src: "/events/cc26-logo-bahria.png", alt: "Bahria University", w: 222, h: 228, cls: "h-11" },
      { src: "/events/cc26-logo-buaa.png", alt: "Bahria University Alumni Association", w: 292, h: 222, cls: "h-11" },
      { src: "/events/cc26-logo-conductivity.png", alt: "Conductivity", w: 542, h: 78, cls: "h-5" },
    ],
  },
  {
    label: "Creative Partner",
    logos: [
      { src: "/events/cc26-logo-creative-partner.png", alt: "Creative partner", w: 240, h: 240, cls: "h-11" },
    ],
  },
  {
    label: "Main Sponsor",
    logos: [
      { src: "/events/cc26-logo-rh-cpas.png", alt: "RH CPAs PLLC", w: 382, h: 184, cls: "h-10" },
    ],
  },
];

export default function CC26Banner() {
  return (
    <section
      id="cc26"
      aria-labelledby="cc26-heading"
      className="relative bg-[#f4f7fc] pt-8 pb-8 sm:pt-10 sm:pb-20"
    >
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <div className="relative overflow-hidden rounded-[22px] bg-white shadow-[0_18px_50px_rgba(11,22,63,0.10)] ring-1 ring-[#0b1640]/5">
          {/* Red/blue accent bar */}
          <div className="h-1.5 bg-gradient-to-r from-[#1d3fbf] via-white to-[#e8202a]" />

          {/* Dotted face artwork from the poster */}
          <div className="pointer-events-none absolute bottom-0 right-0 top-1.5 hidden w-[150px] md:block lg:w-[180px]">
            <Image
              src="/events/cc26-face.png"
              alt=""
              fill
              sizes="180px"
              className="object-cover object-[left_30%]"
            />
          </div>

          <div className="relative p-5 sm:p-7 md:pr-[170px] lg:pr-[200px]">
            {/* Title + register */}
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="text-xl font-black tracking-[-0.04em] text-[#0b1640]">
                    CC<span className="text-[#e8202a]">26</span>
                  </span>
                  <span className="h-5 w-px bg-[#0b1640]/30" />
                  <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0b1640]/70">
                    Career Conference 2026
                  </span>
                </div>

                <h2
                  id="cc26-heading"
                  className="mt-1.5 text-2xl font-black italic tracking-[-0.04em] text-[#0b1640] sm:text-4xl"
                >
                  Human-AI Futures
                </h2>

                <p className="mt-1.5 flex flex-wrap items-center gap-x-2 text-xs font-semibold text-[#0b1640]/80 sm:text-sm">
                  {["Careers", "AI", "Enterprise", "Opportunity"].map((word, i) => (
                    <span key={word} className="flex items-center gap-2">
                      {i > 0 && <span className="h-1.5 w-1.5 rounded-full bg-[#e8202a]" />}
                      {word}
                    </span>
                  ))}
                </p>

              </div>

              <div className="flex shrink-0 items-center gap-4">
                <a
                  href={REGISTER_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Scan to register for CC26"
                  className="flex items-center gap-2.5"
                >
                  <Image
                    src="/events/cc26-qr.png"
                    alt="QR code to register for CC26"
                    width={64}
                    height={64}
                    className="rounded border-2 border-[#0b1640] p-0.5"
                  />
                  <span className="text-sm font-black italic uppercase leading-tight text-[#0b1640]">
                    Register
                    <br />
                    Now
                  </span>
                </a>
              </div>
            </div>

            <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-8">
            {/* Shaping tomorrow */}
            <div>
              <h3 className="text-sm font-black italic text-[#0b1640] sm:text-base">
                What&apos;s Shaping Tomorrow?
              </h3>
              <ul className="mt-2 max-w-[600px] space-y-1.5">
                {tracks.map(({ title, description, icon: Icon }) => (
                  <li
                    key={title}
                    className="flex items-center gap-2 rounded-lg border-l-2 border-[#e8202a] bg-[#eef2f9] px-2.5 py-1.5"
                  >
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-white text-[#e8202a]">
                      <Icon size={13} />
                    </span>
                    <p className="text-[10px] leading-snug text-[#0b1640]/75 sm:text-[11px]">
                      <span className="mr-1 text-xs font-black text-[#0b1640]">{title}</span>
                      {description}
                    </p>
                  </li>
                ))}
              </ul>
            </div>

            {/* Who it's for — poster style: icon over label, red dividers */}
            <div>
              <h3 className="text-center text-sm font-black italic text-[#0b1640] sm:text-base">
                The Future Brings Us Together
              </h3>
              <div className="mt-2.5 space-y-2.5">
                {[audiences.slice(0, 4), audiences.slice(4)].map((row, r) => (
                  <ul key={r} className="flex flex-wrap items-stretch justify-center gap-y-2.5">
                    {row.map(({ label, icon: Icon }, i) => (
                      <li key={label} className="flex items-stretch">
                        {i > 0 && <span aria-hidden className="mx-2 w-px bg-[#e8202a] sm:mx-3" />}
                        <div className="flex w-[72px] flex-col items-center text-center sm:w-[88px]">
                          <Icon className="h-5 w-5 text-[#0b1640]" strokeWidth={1.7} />
                          <span className="mt-1 text-[10px] font-medium leading-tight text-[#0b1640] sm:text-[11px]">
                            {label}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                ))}
              </div>
            </div>
            </div>

            {/* Date + venue */}
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm font-bold text-[#0b1640]">
              <span className="flex items-center gap-1.5">
                <CalendarDays size={16} className="text-[#e8202a]" />
                7–9 December 2026
              </span>
              <span className="flex items-center gap-1.5">
                <MapPin size={16} className="text-[#e8202a]" />
                Bahria University Karachi
              </span>
            </div>
          </div>

          {/* Partners — transparent logos */}
          <div className="relative flex flex-wrap items-end justify-center gap-x-8 gap-y-4 border-t border-[#0b1640]/10 px-5 py-4 md:pr-[170px] lg:justify-start lg:pr-[200px] sm:px-7">
            {partnerGroups.map((group) => (
              <div key={group.label} className="flex flex-col items-center gap-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#0b1640]/60">
                  {group.label}
                </span>
                <div className="flex items-center gap-4">
                  {group.logos.map((logo) => (
                    <Image
                      key={logo.src}
                      src={logo.src}
                      alt={logo.alt}
                      width={logo.w}
                      height={logo.h}
                      className={`${logo.cls} w-auto`}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
