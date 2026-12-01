'use client';

import LinksEditor from './LinksEditor';
import type { ProfileSnapshot } from '../_lib/matching';

/**
 * The CV's header as small fields, shown in place of the name and contact lines while the
 * candidate is editing the CV: name, email, phone, city, LinkedIn, and the extra links
 * (GitHub, websites, portfolios). Changes are made to this CV's copy of the profile, so
 * they do not touch the main profile or the candidate's other CVs.
 */

type Basic = ProfileSnapshot['basic'];

const INPUT =
  'w-full rounded border border-neutral-300 bg-white px-2 py-1 text-xs text-neutral-900 focus:border-[hsl(var(--cv-primary))] focus:outline-none';

function Labelled({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="text-left">
      <label htmlFor={id} className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wide text-neutral-500">
        {label}
      </label>
      {children}
    </div>
  );
}

export default function CvHeaderEditor({
  basic,
  onChange,
  flushLinks,
}: {
  basic: Basic;
  onChange: (patch: Partial<Basic>) => void;
  flushLinks: React.MutableRefObject<(() => string) | null>;
}) {
  return (
    <div className="space-y-2">
      <input
        aria-label="Full name"
        value={basic.fullName}
        onChange={(e) => onChange({ fullName: e.target.value })}
        placeholder="Your name"
        className="w-full rounded border border-dashed border-neutral-300 bg-white px-2 py-1 text-center text-2xl font-bold text-neutral-900 focus:border-[hsl(var(--cv-primary))] focus:outline-none"
      />
      <div className="grid gap-2 sm:grid-cols-3">
        <Labelled id="cvh-email" label="Email">
          <input id="cvh-email" type="email" value={basic.email} onChange={(e) => onChange({ email: e.target.value })} className={INPUT} />
        </Labelled>
        <Labelled id="cvh-mobile" label="Phone">
          <input id="cvh-mobile" type="tel" value={basic.mobile} onChange={(e) => onChange({ mobile: e.target.value })} className={INPUT} />
        </Labelled>
        <Labelled id="cvh-city" label="City">
          <input id="cvh-city" value={basic.city} onChange={(e) => onChange({ city: e.target.value })} className={INPUT} />
        </Labelled>
      </div>
      <Labelled id="cvh-linkedin" label="LinkedIn">
        <input
          id="cvh-linkedin"
          value={basic.linkedin}
          onChange={(e) => onChange({ linkedin: e.target.value })}
          placeholder="linkedin.com/in/your-name"
          className={INPUT}
        />
      </Labelled>
      <Labelled id="cvh-links" label="Other links (GitHub, websites, portfolios)">
        <LinksEditor id="cvh-links" value={basic.portfolio} onChange={(v) => onChange({ portfolio: v })} flushRef={flushLinks} />
      </Labelled>
      <p className="text-left text-[10px] text-neutral-500">
        These changes apply to this CV only. Your profile and other CVs stay as they are.
      </p>
    </div>
  );
}
