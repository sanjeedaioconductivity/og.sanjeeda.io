"use client";

import { useEffect, useState } from "react";
import { ArrowRight, CalendarDays, Ticket } from "lucide-react";

// Registration link from the conference's latest Instagram speaker posts.
export const REGISTER_URL = "https://forms.gle/PnYauFQ9QzhXwQGS7";

// Karachi time (UTC+5). Start assumed 9:00 AM on day 1; ends at midnight after day 3.
const START = new Date("2026-12-07T09:00:00+05:00").getTime();
const END = new Date("2026-12-10T00:00:00+05:00").getTime();

type Phase = "before" | "live" | "after";

function useNow() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

function phaseOf(now: number): Phase {
  if (now < START) return "before";
  if (now < END) return "live";
  return "after";
}

function split(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(s / 86400),
    hours: Math.floor((s % 86400) / 3600),
    mins: Math.floor((s % 3600) / 60),
    secs: s % 60,
  };
}

function RegisterButton({ className = "" }: { className?: string }) {
  return (
    <a
      href={REGISTER_URL}
      target="_blank"
      rel="noreferrer"
      className={`group inline-flex items-center justify-center gap-2 rounded-full bg-[#e8202a] px-5 py-2.5 text-sm font-black text-white shadow-[0_8px_20px_rgba(232,32,42,0.35)] transition hover:bg-[#c8141e] ${className}`}
    >
      <Ticket size={16} />
      Register now
      <ArrowRight size={15} className="transition group-hover:translate-x-0.5" />
    </a>
  );
}

/** Countdown (no button). Sits inside the gradient "Who it's for" band. */
export default function CC26Countdown() {
  const now = useNow();
  const phase = now === null ? "before" : phaseOf(now);
  const t = split(now === null ? 0 : START - now);
  const day = now === null ? 1 : Math.min(3, Math.floor((now - START) / 86400000) + 1);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      {phase === "before" && (
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/80">Starts in</p>
          <div className="flex gap-2" aria-live="polite">
            {[
              ["Days", t.days],
              ["Hrs", t.hours],
              ["Min", t.mins],
              ["Sec", t.secs],
            ].map(([label, value]) => (
              <div
                key={label}
                className="w-14 rounded-xl border border-white/30 bg-white/15 px-2 py-1.5 text-center backdrop-blur-sm"
              >
                <p className="text-xl font-black tabular-nums leading-6">
                  {now === null ? "--" : String(value).padStart(2, "0")}
                </p>
                <p className="text-[10px] font-bold uppercase tracking-wider text-white/75">{label}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {phase === "live" && (
        <p className="flex items-center gap-2 text-base font-black">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-white" />
          </span>
          Happening now · Day {day} of 3
        </p>
      )}

      {phase === "after" && <p className="text-base font-black">Thank you for joining CC26. See you next year!</p>}

      <p className="flex items-center gap-1.5 text-xs font-semibold text-white/85 sm:text-sm">
        <CalendarDays size={15} /> 7–9 Dec 2026 · Bahria University Karachi
      </p>
    </div>
  );
}

/** Closing call to action, placed after the speakers. */
export function CC26RegisterCTA() {
  const now = useNow();
  if (now !== null && phaseOf(now) === "after") return null;
  return (
    <section className="mx-auto max-w-[1200px] px-5 pb-14 sm:px-8">
      <div className="flex flex-col items-center gap-4 rounded-2xl bg-[linear-gradient(35deg,#e8263f_0%,#a04a7a_35%,#5f6fa8_60%,#2f8fc6_82%,#1aa6d8_100%)] px-6 py-8 text-center text-white sm:flex-row sm:justify-between sm:text-left">
        <div>
          <h2 className="text-2xl font-black tracking-[-0.03em] sm:text-3xl">Save your seat at CC26</h2>
          <p className="mt-1 text-sm text-white/85">Three days of talks, student prototypes and career guidance.</p>
        </div>
        <a
          href={REGISTER_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-black text-[#0b1640] shadow-lg transition hover:bg-[#0b1640] hover:text-white"
        >
          <Ticket size={16} />
          Register now
          <ArrowRight size={15} />
        </a>
      </div>
    </section>
  );
}

/** Phone-only bar pinned to the bottom of the screen once the visitor scrolls past the banner. */
export function CC26StickyRegister() {
  const now = useNow();
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () =>
      setShow(window.scrollY > 500 && window.scrollY + window.innerHeight < document.body.scrollHeight - 320);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  if (now !== null && phaseOf(now) === "after") return null;

  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-40 border-t border-[#0b1640]/10 bg-white/95 px-4 py-2.5 backdrop-blur transition-transform duration-300 sm:hidden ${
        show ? "translate-y-0" : "translate-y-full"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-black text-[#0b1640]">CC26 · 7–9 Dec</p>
          <p className="truncate text-[11px] text-[#0b1640]/60">Bahria University Karachi</p>
        </div>
        <RegisterButton className="shrink-0 px-4 py-2" />
      </div>
    </div>
  );
}
