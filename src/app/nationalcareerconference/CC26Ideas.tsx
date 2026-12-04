import Image from "next/image";
import { Lightbulb, Play } from "lucide-react";

// CC26 page — Ideas Exhibition: students showing their prototypes at the
// National Career Conference. Photos and details are from the conference's
// Instagram reels (@nationalcareerconference). Add a project name or detail
// below as soon as it's known; leave `project` empty to show "Student prototype".
type Participant = { name: string; detail: string; project?: string; photo: string; reel: string };

const participants: Participant[] = [
  { name: "Muhammad Kabir", detail: "Student innovator", photo: "/events/ideas/kabear.jpg", reel: "https://www.instagram.com/reel/DgK07G5I8-L/" },
  { name: "Shabih Haider", detail: "Student innovator", project: "Companion for elder care", photo: "/events/ideas/shabih-haider.jpg", reel: "https://www.instagram.com/reel/DgM_BcugEYT/" },
  { name: "Muhammad Salman Haider", detail: "Student innovator", project: "Negehban", photo: "/events/ideas/negehban-presenter.jpg", reel: "https://www.instagram.com/reel/DgKFKmOgSp-/" },
  { name: "Umme Kulsoom", detail: "Computer Engineering, 5th semester", photo: "/events/ideas/umme-kulsoom.jpg", reel: "https://www.instagram.com/reel/DgH1sFiIdK6/" },
  { name: "Muhammad Tayseer", detail: "BCE 5th semester, Bahria University", photo: "/events/ideas/muhammad-tayseer.jpg", reel: "https://www.instagram.com/reel/DgJw0LgA_gU/" },
];

export default function CC26Ideas() {
  return (
    <section className="mx-auto max-w-[1200px] px-5 py-14 sm:px-8">
      <span className="inline-flex items-center gap-2 rounded-full bg-[#e8202a]/10 px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-[#e8202a]">
        <Lightbulb size={13} />
        Ideas Exhibition
      </span>
      <h2 className="mt-3 text-3xl font-black tracking-[-0.03em] text-[#0b1640] sm:text-4xl">
        Student prototypes, <span className="text-[#1d3fbf]">live at CC26</span>
      </h2>
      <p className="mt-2 max-w-2xl text-[#0b1640]/70">
        What starts as a project brief eventually becomes a real idea. Meet the students showing their
        solutions and prototypes at the National Career Conference.
      </p>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
        {participants.map((p) => (
          <a
            key={p.photo}
            href={p.reel}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Watch ${p.name}'s reel on Instagram`}
            className="group block overflow-hidden rounded-2xl bg-white shadow-[0_12px_35px_rgba(11,22,63,0.08)] ring-1 ring-[#0b1640]/5 transition hover:-translate-y-1 hover:shadow-[0_18px_45px_rgba(11,22,63,0.14)]"
          >
            <div className="relative aspect-square overflow-hidden">
              <Image
                src={p.photo}
                alt={p.name}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 230px"
                className="object-cover transition duration-500 group-hover:scale-105"
              />
              <span className="absolute inset-0 grid place-items-center bg-[#0b1640]/0 transition group-hover:bg-[#0b1640]/30">
                <span className="grid h-11 w-11 scale-90 place-items-center rounded-full bg-white/90 text-[#e8202a] opacity-0 shadow-lg transition group-hover:scale-100 group-hover:opacity-100">
                  <Play size={18} className="ml-0.5" fill="currentColor" />
                </span>
              </span>
            </div>
            <div className="p-3 sm:p-4">
              <h3 className="text-sm font-black text-[#0b1640] sm:text-base">{p.name}</h3>
              {p.project && (
                <p className="mt-0.5 text-[11px] font-bold text-[#1d3fbf] sm:text-xs">{p.project}</p>
              )}
              <p className="mt-0.5 text-[11px] leading-snug text-[#0b1640]/60 sm:text-xs">{p.detail}</p>
              <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-[#e8202a]">
                <Play size={11} fill="currentColor" /> Watch reel
              </p>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}
