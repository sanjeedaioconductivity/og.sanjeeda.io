import type { Metadata } from "next";
import Image from "next/image";
import {
  Briefcase,
  CalendarDays,
  Compass,
  Cpu,
  GraduationCap,
  Handshake,
  Lightbulb,
  MapPin,
  MessagesSquare,
  Mic,
  Target,
  Ticket,
  Users,
} from "lucide-react";
import CC26Banner from "../components/Home/CC26Banner";

// CC26 — Career Conference 2026 (Bahria University Karachi, 7–9 Dec 2026).
// Content is taken from the conference's Instagram (@nationalcareerconference).
const REGISTER_URL = "https://forms.gle/WasCXTsQT5cJApkB9";

export const metadata: Metadata = {
  title: "CC26 · Career Conference 2026 — Human-AI Futures | Sanjeeda",
  description:
    "AImagine Career Conference 2026, 7–9 December at Bahria University Karachi. AI insights, career guidance and industry speakers for students, parents and professionals.",
};

const programme = [
  {
    title: "AImagine",
    description: "AI ideas turned into real-world impact.",
    icon: Cpu,
  },
  {
    title: "Career Intelligence × BUAA",
    description: "Programmes, pathways and careers, in TED-style talks from industry leaders.",
    icon: Mic,
  },
  {
    title: "Hard Talk on Careers",
    description: "Honest conversations about talent and the future of work.",
    icon: MessagesSquare,
  },
  {
    title: "Ideas Exhibition",
    description: "Solutions, prototypes and viable ideas, including AI-focused student projects.",
    icon: Lightbulb,
  },
];

const whoFor = [
  { who: "Students", line: "Choose the right path", icon: GraduationCap },
  { who: "Parents", line: "Guide your child's future", icon: Users },
  { who: "Professionals", line: "Stay relevant with AI", icon: Briefcase },
];

const whyAttend = [
  { text: "New career paths", icon: Compass },
  { text: "AI across industries", icon: Cpu },
  { text: "Meet industry experts", icon: Handshake },
  { text: "Career guidance", icon: Target },
];

type Speaker = {
  name: string;
  field: string;
  org: string;
  topic: string;
  /** Path of the announcement post on @nationalcareerconference, if known. */
  post?: string;
  /** false = no photo yet, show initials. */
  photo?: false;
};

const speakers: Speaker[] = [
  {
    name: "Zeenat Anjum",
    field: "Human-AI Future",
    org: "CEO Digiwrite · Founder HumRide",
    topic: "How will humans and AI create, work, and grow together?",
  },
  {
    name: "Muhammad Majid Khan",
    field: "Human-AI Future",
    org: "Forward-deployed AI engineering · NielsenIQ",
    topic: "How will humans and AI create, work, and grow together?",
  },
  {
    name: "Mirza Faraz Beg",
    field: "Data and AI",
    org: "OMEX",
    topic: "Discover how data and AI are shaping the careers of tomorrow.",
  },
  {
    name: "Muhammad Arshi Wasique",
    field: "Cybersecurity and Responsible AI",
    org: "TransVare",
    topic: "As AI grows smarter, how do we keep it safe, ethical, and trustworthy?",
  },
  {
    name: "Talha Mashkoor",
    field: "The Cost of AI",
    org: "Founder & CEO, MetaMashq",
    topic: "AI is powerful, but what does it really cost? The true price of building and using it.",
  },
  {
    name: "Anees Ahmed",
    field: "AI and Robotic Process Automation",
    org: "AI Doctoral Candidate · Formerly at HBL",
    topic: "How are AI and automation transforming the way work gets done?",
  },
  {
    name: "Raheel Iqbal",
    field: "Security Governance and Risk",
    org: "Risk Associates",
    topic: "How do organizations protect data, manage risk, and stay secure in the age of AI?",
    post: "p/DgZSTdtCiBz/",
  },
  {
    name: "Sarmad Pretu",
    field: "Banking and Risk",
    org: "EXIM Bank of Pakistan",
    topic: "How is AI changing banking, and how are institutions managing risk in this new era?",
    post: "p/DgZz_qRlTIT/",
  },
  {
    name: "Shehzad Dhedhi",
    field: "Sustainability Reporting with AI",
    org: "ESGHexa · CFO Club",
    topic: "How is AI changing sustainability reporting, and what does it mean for finance professionals?",
    post: "p/DgZ9cKElbwD/",
  },
  {
    name: "Waqqas Asghar",
    field: "Auditing and Accounting",
    org: "RH CPAs",
    topic: "How is AI changing auditing and accounting, and what skills will the next generation of professionals need?",
    post: "p/DgaQFbEGUZl/",
  },
  {
    name: "Zunaib Khanzada",
    field: "Media and Journalism",
    org: "Broadcast Host and Journalist",
    topic: "How is AI changing the way news is made and shared, and what does it mean for the future of journalism?",
    post: "p/Dgad0HrCaQB/",
  },
  {
    name: "Masood Khan",
    field: "Operations and Growth",
    org: "Head of Operations · DVAGO",
    topic: "How smart operations, technology, and strong teams drive growth in a fast-changing business world.",
    post: "p/DgczEpxlxLm/",
  },
  {
    name: "Zarfishan Nausheen",
    field: "Digital Marketing and AI",
    org: "Blinc Communications",
    topic: "How is AI transforming digital marketing, and what does it mean for the next generation of marketers?",
    post: "p/DgczFiio0Y8/",
  },
  {
    name: "Abdul Basit Dandiya",
    field: "Marketplace and BNPL",
    org: "VP, Marketplace & BNPL · AlfaMall",
    topic: "How are e-commerce, marketplaces, and buy-now-pay-later shaping the future of digital business?",
    post: "p/DgczHImo0H4/",
  },
  {
    name: "Abrar ul Hasan",
    field: "AI and the Future of the Arts",
    org: "MorangoAI",
    topic: "How is AI changing the way art is created, shared, and valued?",
    post: "p/DgckRNlo_8y/",
  },
  {
    name: "Haseeb Zubair",
    field: "Vendor Experience",
    org: "Manager, Vendor Experience · Foodpanda",
    topic: "How technology and customer-first thinking are shaping vendor experience in a fast-moving digital world.",
    post: "p/DgczCv5oXvn/",
  },
];

// Speaker photos live in public/events/speakers/, named after the speaker
// (e.g. zeenat-anjum.jpg). Set `photo: false` on a speaker with no photo yet
// and the card shows their initials instead.
const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const photoOf = (sp: Speaker) => (sp.photo === false ? null : `/events/speakers/${slug(sp.name)}.jpg`);

const initials = (name: string) =>
  name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

function RegisterButton({ className = "" }: { className?: string }) {
  return (
    <a
      href={REGISTER_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center gap-2 rounded-full bg-[#e8202a] px-6 py-3 text-sm font-black uppercase tracking-[0.08em] text-white shadow-[0_10px_30px_rgba(232,32,42,0.35)] transition hover:bg-[#c9161f] ${className}`}
    >
      <Ticket size={18} />
      Book your pass
    </a>
  );
}

export default function CC26Page() {
  return (
    <main className="bg-[#f4f7fc] text-[#0b1640]">
      {/* Hero */}

 
      {/* The conference card that used to sit on the homepage */}
      <CC26Banner />
    
 

      {/* Who it's for + why attend */}
      <section className="relative bg-white py-10 sm:py-12">
        <div className="relative mx-auto grid max-w-[1200px] gap-10 px-5 sm:px-8 lg:grid-cols-2 lg:gap-14">
          <div>
            <p className="text-[11px] font-black uppercase tracking-[0.2em] text-[#e8202a]">Who it&apos;s for</p>
            <h2 className="mt-1 text-2xl font-black tracking-[-0.03em]">Every stage of a career</h2>
            <ul className="mt-5 grid grid-cols-3 gap-3">
              {whoFor.map(({ who, line, icon: Icon }) => (
                <li key={who} className="text-center">
                  <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#eef2f9] text-[#1d3fbf] ring-1 ring-[#0b1640]/10">
                    <Icon className="h-5 w-5" />
                  </span>
                  <p className="mt-2 text-sm font-black">{who}</p>
                  <p className="text-[11px] leading-snug text-[#0b1640]/65 sm:text-xs">{line}</p>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-[11px] font-black uppercase tracking-[0.2em] text-[#e8202a]">Why attend</p>
            <h2 className="mt-1 text-2xl font-black tracking-[-0.03em]">Three days. Real direction.</h2>
            <ul className="mt-5 grid grid-cols-2 gap-2.5">
              {whyAttend.map(({ text, icon: Icon }) => (
                <li
                  key={text}
                  className="flex items-center gap-2.5 rounded-xl border border-[#0b1640]/10 bg-[#f4f7fc] px-3 py-2.5 text-sm font-semibold"
                >
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#e8202a] text-white">
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  {text}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Speakers */}
      <section className="mx-auto max-w-[1200px] px-5 py-14 sm:px-8">
        <h2 className="text-3xl font-black tracking-[-0.03em] sm:text-4xl">Speakers 2026</h2>
        <p className="mt-2 text-[#0b1640]/75">{speakers.length} speakers so far. More are announced on Instagram as the conference gets closer.</p>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
          {speakers.map((s) => {
            const photo = photoOf(s);
            return (
            <article
              key={s.name}
              className="flex flex-col items-center rounded-[18px] bg-white p-4 text-center shadow-[0_12px_35px_rgba(11,22,63,0.08)] sm:p-5"
            >
              {photo ? (
                <Image
                  src={photo}
                  alt={s.name}
                  width={280}
                  height={280}
                  className="aspect-square w-full max-w-[140px] rounded-full object-cover ring-4 ring-[#e8202a]/30"
                />
              ) : (
                <span className="grid aspect-square w-full max-w-[140px] place-items-center rounded-full bg-[#0b1640] text-3xl font-black text-white">
                  {initials(s.name)}
                </span>
              )}
              <h3 className="mt-3 text-sm font-black leading-tight sm:text-base">{s.name}</h3>
              <p className="mt-0.5 text-[11px] font-semibold leading-snug text-[#0b1640]/60 sm:text-xs">{s.org}</p>
              <p className="mt-2.5 text-[10px] font-black uppercase leading-snug tracking-[0.1em] text-[#e8202a] sm:text-[11px]">{s.field}</p>
              <p className="mt-1 text-[11px] leading-snug text-[#0b1640]/75 sm:text-xs">{s.topic}</p>
            </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}
