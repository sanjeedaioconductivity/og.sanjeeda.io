import type { Metadata } from "next";
import Image from "next/image";
import {
  Cpu,
  Lightbulb,
  MessagesSquare,
  Mic,
} from "lucide-react";
import CC26Banner from "../components/Home/CC26Banner";
import CC26WhoWhy from "./CC26WhoWhy";
import CC26Ideas from "./CC26Ideas";
import { CC26StickyRegister } from "./CC26Register";

// CC26 — Career Conference 2026 (Bahria University Karachi, 7–9 Dec 2026).
// Content is taken from the conference's Instagram (@nationalcareerconference).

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
  {
    name: "Fahad Hasan Khan",
    field: "Leadership and Business Growth",
    org: "Managing Director and CEO · Armstrong ZE",
    topic: "Hear from a business leader on what it takes to lead, grow, and build a successful career.",
    post: "p/DgfdRooOBhL/",
  },
  {
    name: "Farrukh Hassan",
    field: "Philosophy, AI and Education",
    org: "The Self Learners",
    topic: "How philosophy, AI, and education come together to shape the way students think, learn, and grow.",
    post: "p/DgfdS90uDYF/",
  },
  {
    name: "Dr. Sana Haseeb (Pharm D)",
    field: "Operations and Healthcare",
    org: "Senior Branch Operations Manager · DVAGO",
    topic: "How operations, healthcare, and management come together, and what career paths this opens for students.",
    post: "p/DgfdUmbO1o6/",
  },
  {
    name: "Samia Asad",
    field: "Human Resources and AI",
    org: "Smollan",
    topic: "How AI is changing human resources, and what it means for the future of hiring, people, and workplace careers.",
    post: "p/DgfadwZuBNu/",
  },
  {
    name: "Dr. Nisar Ahmed",
    field: "Product Management",
    org: "Product Manager · Barrett Hodgson Pakistan",
    topic: "What a career in product management looks like and the skills students need to grow in this role.",
    post: "p/DgfaY8guCCQ/",
  },
  {
    name: "Maleeha Masood",
    field: "Careers in Cybersecurity",
    org: "Kudos Consultants",
    topic: "The career paths in cybersecurity and the skills students need to build a future in this fast-growing field.",
    post: "p/DgfaVGVubTg/",
  },
  {
    name: "Abid Hussain Awan",
    field: "Leasing and Corporate Finance",
    org: "OLP Financial Services",
    topic: "How leasing and corporate finance work, and what career opportunities this field offers students.",
    post: "p/DgfaLpuOVl3/",
  },
  {
    name: "Yasir Saeed Kirmani",
    field: "Careers in Sustainability",
    org: "The Org. Studio",
    topic: "How sustainability is creating new career paths and what skills students need to be part of this growing field.",
    post: "p/Dge-vsSOVp8/",
  },
  {
    name: "Syed Haris",
    field: "Nuclear Engineering Careers",
    org: "KANUPP (PAEC)",
    topic: "The career paths in nuclear engineering and what it takes to build a future in this specialized field.",
    post: "p/DgfF-U8O7iI/",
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

export default function CC26Page() {
  return (
    <main className="bg-[#f4f7fc] text-[#0b1640]">
      {/* Hero */}

 
      {/* The conference card that used to sit on the homepage */}
      <CC26Banner />
    
 

      {/* Who it's for + why attend */}
      <CC26WhoWhy />

      {/* Ideas Exhibition — student prototypes */}
      <CC26Ideas />

      {/* Speakers */}
      <section className="mx-auto max-w-[1200px] px-5 pb-12 pt-8 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-[#e8202a]/10 px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-[#e8202a]">
              <Mic size={13} />
              Speaker lineup
            </span>
            <h2 className="mt-3 text-3xl font-black tracking-[-0.03em] text-[#0b1640] sm:text-4xl">
              Speakers <span className="text-[#1d3fbf]">2026</span>
            </h2>
            <p className="mt-1.5 text-sm text-[#0b1640]/70 sm:text-base">
              Industry leaders on how AI is reshaping their field. More are announced on Instagram.
            </p>
          </div>
          <span className="rounded-full bg-[#1d3fbf]/10 px-3 py-1 text-xs font-bold text-[#1d3fbf]">
            {speakers.length} speakers
          </span>
        </div>

        {/* Portrait cards: photo on top, name, role and field below. Full question shows on hover. */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {speakers.map((s) => {
            const photo = photoOf(s);
            return (
              <article
                key={s.name}
                title={s.topic}
                className="group flex flex-col overflow-hidden rounded-2xl border border-[#0b1640]/10 bg-white transition hover:-translate-y-0.5 hover:border-[#e8202a]/40 hover:shadow-md"
              >
                <div className="relative aspect-square w-full overflow-hidden bg-[#0b1640]">
                  {photo ? (
                    <Image
                      src={photo}
                      alt={s.name}
                      fill
                      sizes="(min-width:1024px) 16vw, (min-width:768px) 25vw, (min-width:640px) 33vw, 50vw"
                      className="object-cover object-center transition duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <span className="grid h-full w-full place-items-center bg-[#0b1640] text-2xl font-black text-white">
                      {initials(s.name)}
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-3">
                  <h3 className="text-sm font-black leading-5 text-[#0b1640]">{s.name}</h3>
                  <p className="mt-0.5 line-clamp-2 text-xs leading-4 text-[#0b1640]/60">{s.org}</p>
                  <p className="mt-auto pt-2 text-[11px] font-semibold leading-4 text-[#e8202a]">{s.field}</p>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Phone-only register bar */}
      <CC26StickyRegister />
    </main>
  );
}
