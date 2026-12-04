import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Mail, MapPin, Phone } from "lucide-react";

// Dark navy footer with the brand gradient as a top line and soft glows, so it reads as
// its own surface even below gradient sections.
// White logo and white text only; columns collapse to a single stack on phones.

const explore = [
  { label: "National Career Conference", href: "/nationalcareerconference" },
  { label: "Offer Guide", href: "/offerguide" },
  { label: "Blogs", href: "/Blogs/" },
];

const services = [
  { label: "Khudi Assessment", href: "/khudiassessment" },
  { label: "Offer Calculator", href: "/offer-letter" },
  { label: "3D CVs", href: "/3d-cv" },
  { label: "Professional Growth Program", href: "/pgp-access" },
];

const contact = [
  { icon: MapPin, label: "B-65, Block 2, Gulshan-e-Iqbal, Karachi, Pakistan", href: undefined },
  { icon: Phone, label: "+92 21 34832777", href: "tel:+922134832777" },
  { icon: Mail, label: "info@conductivity.com.pk", href: "mailto:info@conductivity.com.pk" },
];

function LinkColumn({ title, links }: { title: string; links: { label: string; href: string }[] }) {
  return (
    <div>
      <h3 className="text-[11px] font-black uppercase tracking-[0.18em] text-white/60">{title}</h3>
      <ul className="mt-3 space-y-2">
        {links.map(({ label, href }) => (
          <li key={href}>
            <Link
              href={href}
              className="group inline-flex items-center gap-1 text-sm font-semibold text-white/90 transition hover:text-white"
            >
              <span className="underline-offset-4 group-hover:underline">{label}</span>
              <ArrowUpRight size={13} className="opacity-0 transition group-hover:opacity-100" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function ModernFooter() {
  return (
    <footer className="relative overflow-hidden bg-[#0b1640] text-white">
      {/* Brand gradient line on top, so the footer separates from gradient sections above it. */}
      <div className="h-1.5 w-full bg-[linear-gradient(90deg,#e8263f_0%,#a04a7a_35%,#5f6fa8_60%,#2f8fc6_82%,#1aa6d8_100%)]" />
      {/* Soft brand-colour glows for depth. */}
      <div aria-hidden className="pointer-events-none absolute -left-24 top-0 h-72 w-72 rounded-full bg-[#e8263f]/20 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-32 right-0 h-80 w-80 rounded-full bg-[#1aa6d8]/20 blur-3xl" />

      <div className="relative mx-auto max-w-[1400px] px-5 pb-5 pt-10 sm:px-8 lg:px-12">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1.3fr]">
          {/* Brand */}
          <div>
            <Link href="/" className="inline-block" aria-label="Sanjeeda home">
              <Image src="/sanjeeda-logo-dark.png" alt="Sanjeeda" width={466} height={95} className="h-9 w-auto" />
            </Link>
            <p className="mt-3 max-w-xs text-sm leading-6 text-white/80">
              Career development for people serious about progress.
            </p>
            <a
              href="https://conductivity.com.pk"
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold text-white/85 ring-1 ring-white/25 backdrop-blur transition hover:bg-white hover:text-[#0b1640]"
            >
              Powered by <span className="font-black">Conductivity</span>
              <ArrowUpRight size={12} />
            </a>
          </div>

          <LinkColumn title="Explore" links={explore} />
          <LinkColumn title="Services" links={services} />

          {/* Contact */}
          <div>
            <h3 className="text-[11px] font-black uppercase tracking-[0.18em] text-white/60">Get in touch</h3>
            <ul className="mt-3 space-y-2.5 text-sm leading-5 text-white/90">
              {contact.map(({ icon: Icon, label, href }) => {
                const row = (
                  <>
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/15 ring-1 ring-white/25">
                      <Icon size={13} />
                    </span>
                    <span>{label}</span>
                  </>
                );
                return (
                  <li key={label}>
                    {href ? (
                      <a href={href} className="flex items-center gap-2.5 transition hover:text-white hover:underline underline-offset-4">
                        {row}
                      </a>
                    ) : (
                      <span className="flex items-center gap-2.5">{row}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-1 border-t border-white/20 pt-4 text-white/70 sm:flex-row sm:items-center sm:justify-between">
          {/* text-xs sits on each <p>: a global `p` rule would otherwise override an inherited size. */}
          <p className="text-xs">© {new Date().getFullYear()} Sanjeeda.io. All rights reserved.</p>
          <p className="text-xs">Made in Karachi, Pakistan</p>
        </div>
      </div>
    </footer>
  );
}
