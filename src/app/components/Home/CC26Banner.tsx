import Image from "next/image";
import {
  Briefcase,
  CalendarDays,
  Coins,
  Cpu,
  GraduationCap,
  Landmark,
  MapPin,
  Microscope,
  Rocket,
} from "lucide-react";

// CC26 — Career Conference 2026 (Bahria University Karachi, 7–9 Dec 2026).
// Registration link is the one encoded in the poster's QR code.
const REGISTER_URL = "https://goi.to/9pmefq6s";
// The conference's social accounts, shown as icons in the partners row.
const socials = [
  { label: "Instagram", href: "https://www.instagram.com/nationalcareerconference/", icon: "instagram", bg: "bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5]" },
  { label: "Facebook", href: "https://www.facebook.com/nationalcareerconference/", icon: "facebook", bg: "bg-[#1877F2]" },
  { label: "LinkedIn", href: "https://www.linkedin.com/company/national-career-conference", icon: "linkedin", bg: "bg-[#0A66C2]" },
] as const;

function SocialIcon({ name, className = "" }: { name: (typeof socials)[number]["icon"]; className?: string }) {
  if (name === "instagram") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
        <rect x="2" y="2" width="20" height="20" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="0.75" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (name === "facebook") {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
        <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H8v3h2.5V21h3z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M6.9 8.8H3.8V20h3.1V8.8zM5.3 3.5a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6zM20.2 13.6c0-3-1.6-4.9-4.2-4.9-1.4 0-2.4.8-2.8 1.5V8.8h-3V20h3.1v-5.6c0-1.5.3-2.9 2.1-2.9s1.8 1.7 1.8 3V20h3.1v-6.4z" />
    </svg>
  );
}

const tracks = [
  {
    title: "AImagine",
    description: "AI ideas into real-world impact.",
    logo: "/events/cc26-aimagine-clear.png",
  },
  {
    title: "Career Intelligence",
    description: "TED-style talks from industry leaders.",
    logo: "/events/cc26-career-intelligence-clear.png",
  },
  {
    title: "Hard Talk on Careers",
    description: "Real talk on talent and the future of work.",
    logo: "/events/cc26-hard-talk-clear.png",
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

type PartnerLogo = { src: string; alt: string; w: number; h: number; cls: string; px: number; href?: string };

const partnerGroups: { label: string; logos: PartnerLogo[] }[] = [
  {
    label: "In collaboration with",
    logos: [
      { src: "/events/cc26-collab-bahria.png", alt: "Bahria University", w: 437, h: 488, cls: "h-16 sm:h-20", px: 100, href: "https://bahria.edu.pk/Home/Campus?campus=karachi" },
      { src: "/events/cc26-collab-buaa.png", alt: "Bahria University Alumni Association", w: 323, h: 319, cls: "h-16 sm:h-20", px: 120, href: "https://www.bahria.edu.pk/alumni" },
      { src: "/events/cc26-collab-conductivity.png", alt: "Conductivity", w: 421, h: 58, cls: "h-7 sm:h-9", px: 50, href: "https://conductivity.com.pk" },
    ],
  },
  {
    label: "Creative Partner",
    logos: [
      { src: "/events/cc26-logo-saniya-imtiaz.png", alt: "Saniya Imtiaz", w: 486, h: 486, cls: "h-24 sm:h-28", px: 100, href: "https://www.saniyaimtiaz.com/" },
    ],
  },
  {
    label: "Main Sponsor",
    logos: [
      { src: "/events/cc26-logo-icap.png", alt: "ICAP — The Institute of Chartered Accountants of Pakistan", w: 600, h: 292, cls: "h-20 sm:h-24", px: 84, href: "https://icap.org.pk/" },
    ],
  },
  {
    label: "Co-Sponsor",
    logos: [
      { src: "/events/cc26-logo-rh-cpas.png", alt: "RH CPAs PLLC", w: 382, h: 184, cls: "h-16 sm:h-20", px: 68, href: "https://www.rh-accounting.com/" },
    ],
  },
];

export default function CC26Banner() {
  return (
    <section
      id="cc26"
      aria-labelledby="cc26-heading"
      className="relative bg-white"
    >
      <div className="w-full">
        <div className="relative overflow-hidden bg-white">
          {/* Dotted face artwork from the poster */}
          <div className="pointer-events-none absolute bottom-0 right-0 top-0 hidden w-[200px] md:block lg:w-[260px]">
            <Image
              src="/events/cc26-face.png"
              alt=""
              fill
              sizes="260px"
              className="object-cover object-[left_30%]"
            />
          </div>

          <div className="relative px-5 py-6 sm:px-10 sm:py-7 md:pr-[220px] lg:px-16 lg:pr-[290px]">
            {/* Compact header: logo | title | date + venue */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
              <Image
                src="/events/ncc-logo-clear.png"
                alt="National Conference on Careers"
                width={1000}
                height={477}
                priority
                className="h-20 w-auto shrink-0 self-start sm:h-28 sm:self-center"
              />
              <span className="hidden h-20 w-px bg-[#0b1640]/15 sm:block" />
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#0b1640]/60">
                  <span className="text-sm font-black normal-case tracking-[-0.03em] text-[#0b1640]">
                    CC<span className="text-[#e8202a]">26</span>
                  </span>
                  Career Conference 2026
                </p>
                <h1
                  id="cc26-heading"
                  className="text-xl font-black italic leading-tight tracking-[-0.03em] text-[#0b1640] sm:text-3xl"
                >
                  Human-AI <span className="text-[#e8202a]">Futures</span>
                </h1>
                <p className="mt-0.5 text-xs font-bold tracking-[0.04em] text-[#0b1640]/70 sm:text-sm">
                  AI <span className="text-[#e8202a]">•</span> Careers <span className="text-[#e8202a]">•</span> Future Tech
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#e8202a]/10 px-2.5 py-1 text-[11px] font-bold text-[#e8202a]">
                    <CalendarDays size={12} />
                    7–9 Dec 2026
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#1d3fbf]/10 px-2.5 py-1 text-[11px] font-bold text-[#1d3fbf]">
                    <MapPin size={12} />
                    Bahria University Karachi
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-8">
            {/* Shaping tomorrow */}
            <div>
              <h3 className="text-sm font-black italic text-[#0b1640] sm:text-base">
                What&apos;s Shaping Tomorrow?
              </h3>
              <ul className="mt-3 grid max-w-[600px] grid-cols-3 gap-2 sm:gap-3">
                {tracks.map(({ title, description, logo }) => (
                  <li
                    key={title}
                    className="flex flex-col items-center rounded-xl border-t-2 border-[#e8202a] bg-white p-2 text-center shadow-[0_8px_24px_rgba(11,22,63,0.08)] ring-1 ring-[#0b1640]/5 sm:p-3"
                  >
                    <Image
                      src={logo}
                      alt={title}
                      width={260}
                      height={215}
                      className="h-16 w-auto object-contain sm:h-20"
                    />
                    <p className="mt-1.5 text-[10px] leading-snug text-[#0b1640]/70 sm:text-[11px]">{description}</p>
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

          </div>

          {/* Partners + socials — full-width band of matching cards */}
          <div className="relative z-10 border-t border-[#0b1640]/10 bg-white px-5 py-6 sm:px-10 lg:px-16">
            <div className="flex flex-wrap items-start gap-x-8 gap-y-5 md:flex-nowrap md:justify-between md:gap-x-6">
              {partnerGroups.map((group) => (
                <div
                  key={group.label}
                  className="flex shrink-0 flex-col"
                >
                  <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#e8202a]">
                    {group.label}
                  </span>
                  <div
                    className={`mt-3 flex flex-1 flex-wrap justify-start gap-4 sm:flex-nowrap ${
                      group.logos.length > 1 ? "items-end" : "items-center"
                    }`}
                  >
                    {group.logos.map((logo) => {
                      const img = (
                        <Image
                          src={logo.src}
                          alt={logo.alt}
                          width={logo.w}
                          height={logo.h}
                          unoptimized
                          // Full size from 1600px wide; scales down with the window so the
                          // whole partner row stays on one line on smaller screens.
                          style={{ height: `clamp(${Math.round(logo.px * 0.6)}px, ${(logo.px / 16).toFixed(2)}vw, ${logo.px}px)`, width: "auto", maxWidth: "none" }}
                        />
                      );
                      return logo.href ? (
                        <a
                          key={logo.src}
                          href={logo.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="transition hover:opacity-75"
                        >
                          {img}
                        </a>
                      ) : (
                        <span key={logo.src}>{img}</span>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
