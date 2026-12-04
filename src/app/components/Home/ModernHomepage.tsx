import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Megaphone,
  Mic,
  Compass,
  Layers3,
  TrendingUp,
} from "lucide-react";
import ModernServices from "./ModernServices";

const journey = [
  {
    number: "01",
    title: "Understand yourself",
    description:
      "Take the Khudi Assessment to see your personality, DISC style and intelligences, and the careers that fit you best.",
    icon: Compass,
  },
  {
    number: "02",
    title: "Build your advantage",
    description:
      "Build a 3D CV across nine career dimensions, tailored to each job and checked for readiness before you apply.",
    icon: Layers3,
  },
  {
    number: "03",
    title: "Choose with confidence",
    description:
      "Use Offer Guide to compare every offer side by side and see which one fits your priorities best.",
    icon: TrendingUp,
  },
];

export default function ModernHomepage() {
  return (
    <main className="overflow-hidden text-brand-ink dark:text-white">
   
      <ModernServices/>


      <section
        id="career-pathway"
        className="relative 
        dark:bg-[#ffffffdd] 
        playful:bg-brand-paper  
      playful-dark:bg-gradient-to-r from-[#9a97a9] via-[#b36e87] to-[#aa9aaa]
        pb-3 sm:pb-24"
      >
          <Link
              href="/nationalcareerconference"
              className="group relative block overflow-hidden bg-[linear-gradient(35deg,#e8263f_0%,#a04a7a_35%,#5f6fa8_60%,#2f8fc6_82%,#1aa6d8_100%)] text-white"
            >
              {/* Faint microphones scattered in the background */}
              <div aria-hidden className="pointer-events-none absolute inset-0 text-white">
                <Mic className="absolute left-[46%] top-3 h-10 w-10 rotate-12 opacity-15" strokeWidth={1.5} />
                <Mic className="absolute bottom-3 left-[38%] h-7 w-7 -rotate-12 opacity-10" strokeWidth={1.5} />
                <Mic className="absolute right-6 top-4 h-8 w-8 -rotate-6 opacity-15 lg:right-[200px]" strokeWidth={1.5} />
                <Mic className="absolute bottom-4 right-[30%] hidden h-12 w-12 rotate-[20deg] opacity-10 sm:block" strokeWidth={1.5} />
              </div>

              {/* Faint partner logos as a background overlay */}
              <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 flex items-center gap-6 pr-6 opacity-20 mix-blend-luminosity sm:gap-10 sm:pr-10 lg:right-[260px]">
                <Image src="/events/cc26-aimagine-clear.png" alt="" width={487} height={574} unoptimized className="h-28 w-auto -rotate-6 sm:h-40" />
                <Image src="/events/cc26-collab-buaa.png" alt="" width={323} height={319} unoptimized className="h-24 w-auto rotate-6 sm:h-36" />
              </div>

              <div className="relative mx-auto max-w-[1200px] px-5 py-10 sm:py-12 lg:flex lg:items-center lg:justify-between">
                <div className="relative max-w-2xl">
                  {/* Announcement speech bubble */}
                  <span className="relative mb-5 inline-flex items-center">
                    {/* burst lines */}
                    <span aria-hidden className="absolute -left-3 -top-2 h-3 w-0.5 -rotate-45 rounded bg-[#ffd21f]" />
                    <span aria-hidden className="absolute -left-4 top-2 h-0.5 w-3 rounded bg-white/80" />
                    <span aria-hidden className="absolute -right-1 -top-3 h-3 w-0.5 rotate-45 rounded bg-[#ffd21f]" />
                    <span aria-hidden className="absolute -right-4 -top-1 h-0.5 w-3 -rotate-12 rounded bg-[#ffd21f]" />
                    <span aria-hidden className="absolute -right-3 top-3 h-0.5 w-2.5 rotate-12 rounded bg-white/80" />

                    <span className="relative inline-flex items-center gap-2 rounded-xl border-2 border-[#0b1640] bg-[#ffd21f] px-4 py-1.5 text-sm font-black uppercase tracking-[0.06em] text-[#0b1640] shadow-[4px_4px_0_#0b1640] sm:text-base">
                      Announcement
                      <Megaphone size={18} className="-mr-1 -rotate-12" strokeWidth={2.5} />
                      {/* bubble tail */}
                      <span aria-hidden className="absolute -bottom-[9px] left-6 h-4 w-4 rotate-45 border-b-2 border-r-2 border-[#0b1640] bg-[#ffd21f]" />
                    </span>
                  </span>
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-white">
                    CC26 · 7–9 Dec 2026 · Bahria University Karachi
                  </p>
                  <h3 className="mt-3 text-2xl font-black tracking-[-0.03em] sm:text-2xl lg:text-3xl">
                    National Conference on Careers 2026
                  </h3>
                </div>
                <span className="relative mt-5 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-black text-brand-accent transition group-hover:gap-3 lg:mt-0">
                  Explore the conference
                  <ArrowRight size={16} />
                </span>
              </div>
            </Link>

        <div className="mx-auto max-w-[1200px] px-5 lg:py-4 ">
 


          <div className="relative mt-14 grid gap-5 md:grid-cols-3 lg:mt-18 ">
            <div className="absolute  left-[16%] right-[16%] top-10 hidden border-t border-dashed border-brand-blue/25 md:block" />
            {journey.map(({ number, title, description }) => (
              <article
                key={number}
                className="relative overflow-hidden rounded-[20px]
                 dark:bg-[#0f73bfdd] 
                 playful-dark:bg-brand-accent
                bg-brand-sky playful:bg-pinkShades-600 p-6 shadow-[0_18px_55px_rgba(11,22,63,0.07)] dark:border-white/10 sm:p-8"
              >
                <div className="pointer-events-none absolute inset-0 opacity-100">
                  <div className="absolute -right-5 -bottom-5 h-16 w-16 rounded-full bg-brand-paper" />
                </div>

                <h3 className="relative z-10 text-2xl font-black text-[#e1edef] tracking-[-0.025em] sm:text-2xl">
                  {title}
                </h3>
                <p className="relative z-10 mt-2 text-sm text-[#e1edef] dark:text-white/60">
                  {description}
                </p>
              </article>
            ))}
          </div>


        </div>
      </section>

      <section className="relative 
      playful-dark:bg-brand-ink 
      playful:bg-muted-foreground
      overflow-hidden bg-[#f5f8ff] py-20 text-[#0b1640] transition-colors sm:py-24 lg:py-14 
      dark:bg-[#1c87b5] dark:text-white">
        {/* Red + white blurred circle decorations */}
        
      <div className="pointer-events-none absolute inset-0 opacity-70 ">
        <div className="absolute -left-28 top-10 h-72 w-72 rounded-full bg-[#e8202a]/10 playful:bg-[#e7d0d4] blur-3xl" />
        <div className="absolute -right-44 bottom-5 h-80 w-80 rounded-full bg-[#1d3fbf]/10 blur-3xl" />
      </div>

        <div className="relative mx-auto grid max-w-[1500px] items-center gap-10 px-10 sm:px-5 lg:grid-cols-[3fr_5fr] lg:gap-10 lg:px-8">
          
          <div>
            <h2 className="-mt-10 text-4xl font-black tracking-[-0.04em] text-[#0b1640] sm:text-5xl dark:text-white
             playful:text-white">
              Offer Guide
            </h2>
        

            <ul className="mt-7 space-y-2 font-bold">
              {[
                "Tell us about your career stage",
                "what you do now ?", 
                "what you're looking for ?",
                "Add the offer details",
                "Set your priorities what matters most to you",
                "Your priorities change how the offer is scored",
                "Get decision guidance A fit score across seven categories",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2 text-sm font-sans
                  text-[#0b1640]/80 playful:text-white sm:text-lg dark:text-white/85">
                  <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-accent text-white">
                    <Check size={14} strokeWidth={3} />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
           
          </div>

          <div className="relative">
            <div className="absolute -inset-4 rounded-[36px] bg-gradient-to-br from-brand-blue/15 to-brand-accent/10 blur-2xl" />
            <div className="relative overflow-hidden rounded-[30px] bg-white p-2 shadow-xl ring-1 ring-[#0b1640]/5 dark:border-white/15 dark:bg-black/20">
              <video
                src="/offerguide-explainer.mp4"
                poster="/offerguide-explainer-poster.jpg"
                controls
                preload="metadata"
                playsInline
                className="aspect-video w-full rounded-[23px] bg-white"
              >
                Your browser does not support the video tag.
              </video>
            </div>
          </div>
        </div>
      </section>
      
    </main>
  );
}
