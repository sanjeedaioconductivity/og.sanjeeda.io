'use client';

import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { cn } from '@/lib/utils';
import LinksEditor from './LinksEditor';
import { Action, Field, TextInput } from './ui';
import { CITY_SUGGESTIONS } from '../_lib/sample';
import { useCv3d, type BasicProfile } from '../_lib/store';

/**
 * The "Confirm your basic profile" card: identity, contact details, links and preferred job
 * location. It is used twice: as the Basic profile page, and as the drop-down under "Hi <name>"
 * in the ribbon, so the details can be edited from any page. `onSaved` says what happens after a
 * successful save (the page goes to Home; the drop-down just closes).
 *
 * Concept §6 lists what must NOT be collected here (national ID, date of birth,
 * gender, marital status, religion, father's name). Do not add those fields.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
type Form = Omit<BasicProfile, 'confirmed'>;
type Errors = Partial<Record<keyof Form, string>>;

export default function BasicProfileCard({
  initial,
  onSaved,
  idPrefix = 'bp',
  submitLabel = 'Save and Continue',
  className,
}: {
  initial: BasicProfile;
  onSaved: () => void;
  /** Keeps the field ids unique when the card is on the page at the same time as the drop-down. */
  idPrefix?: string;
  submitLabel?: string;
  className?: string;
}) {
  const { saveBasic } = useCv3d();
  const [form, setForm] = useState<Form>(() => {
    const { confirmed, ...start } = initial;
    void confirmed;
    return start;
  });
  const [errors, setErrors] = useState<Errors>({});
  const flushLinks = useRef<(() => string) | null>(null);
  const id = (k: string) => `${idPrefix}-${k}`;

  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  function validate(): Errors {
    const e: Errors = {};
    if (!form.fullName.trim()) e.fullName = 'Please enter your full name.';
    if (!EMAIL_RE.test(form.email.trim())) e.email = 'Please enter a valid email address.';
    const digits = form.mobile.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) e.mobile = 'Please enter a valid mobile number.';
    if (!form.city.trim()) e.city = 'Please enter your city or location.';
    return e;
  }

  function onSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    const first = Object.keys(e)[0];
    if (first) {
      document.getElementById(id(first))?.focus();
      return;
    }
    saveBasic({
      ...form,
      fullName: form.fullName.trim(),
      title: form.title.trim(),
      email: form.email.trim(),
      mobile: form.mobile.trim(),
      city: form.city.trim(),
      linkedin: form.linkedin.trim(),
      portfolio: (flushLinks.current ? flushLinks.current() : form.portfolio).trim(),
      preferredLocation: form.preferredLocation.trim(),
    });
    toast.success('Basic profile saved.');
    onSaved();
  }

  const err = (k: keyof Form) => (errors[k] ? { 'aria-invalid': true, 'aria-describedby': `${id(k)}-error` } : {});

  return (
    <div
      className={cn(
        // Sanjeeda blue for focus rings and chips, as on the landing, signup and login pages.
        '[--cv-primary:222_77%_40%] [--cv-primary-ink:222_77%_40%] [--cv-primary-soft:224_100%_96%]',
        'dark:[--cv-primary:222_70%_55%] dark:[--cv-primary-ink:220_100%_78%] dark:[--cv-primary-soft:222_40%_26%]',
        'cv3d-wallpaper w-full rounded-2xl border border-border bg-card p-5 shadow-sm',
        className,
      )}
    >
      <h1 className="text-xl font-bold tracking-tight text-brand-ink dark:text-white">Confirm your basic profile</h1>
      <p className="mt-1 text-xs text-muted-foreground">
        This information will appear on your CV and help us personalize your job-specific applications.
      </p>

      <form
        onSubmit={onSubmit}
        noValidate
        className="mt-3 grid gap-2.5 sm:grid-cols-2 [&_input:not([type=checkbox])]:py-1.5 [&_input:not([type=checkbox])]:text-xs [&_label]:text-[11px] [&_select]:py-1.5 [&_select]:text-xs"
      >
        <Field id={id('fullName')} label="Full Name" required error={errors.fullName}>
          <TextInput
            id={id('fullName')}
            autoComplete="name"
            value={form.fullName}
            onChange={(e) => set('fullName', e.target.value)}
            {...err('fullName')}
          />
        </Field>

        <Field id={id('email')} label="Email Address" required error={errors.email}>
          <TextInput
            id={id('email')}
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={(e) => set('email', e.target.value)}
            {...err('email')}
          />
        </Field>
        <Field id={id('mobile')} label="Mobile Number" required error={errors.mobile}>
          <TextInput
            id={id('mobile')}
            type="tel"
            autoComplete="tel"
            value={form.mobile}
            onChange={(e) => set('mobile', e.target.value)}
            {...err('mobile')}
          />
        </Field>
        <Field id={id('city')} label="City / Location" required error={errors.city}>
          <TextInput
            id={id('city')}
            list={id('city-list')}
            value={form.city}
            onChange={(e) => set('city', e.target.value)}
            {...err('city')}
          />
        </Field>
        <Field id={id('linkedin')} label="LinkedIn Profile" optional>
          <TextInput
            id={id('linkedin')}
            placeholder="linkedin.com/in/your-name"
            value={form.linkedin}
            onChange={(e) => set('linkedin', e.target.value)}
          />
        </Field>
        <Field id={id('preferredLocation')} label="Preferred Job Location" optional>
          <TextInput
            id={id('preferredLocation')}
            list={id('city-list')}
            value={form.preferredLocation}
            onChange={(e) => set('preferredLocation', e.target.value)}
          />
        </Field>
        <div className="sm:col-span-2">
          <Field id={id('portfolio')} label="Links: GitHub, websites, portfolios" optional>
            <LinksEditor id={id('portfolio')} value={form.portfolio} onChange={(v) => set('portfolio', v)} flushRef={flushLinks} />
          </Field>
        </div>
        <datalist id={id('city-list')}>
          {CITY_SUGGESTIONS.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>

        <Action look="cta" type="submit" className="py-2 text-[13px] sm:col-span-2">
          {submitLabel}
        </Action>
      </form>
    </div>
  );
}
