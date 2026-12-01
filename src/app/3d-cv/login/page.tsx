'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '@/lib/portal/AuthProvider';
import { storePortalToken } from '@/lib/portal/session';
import AppShell from '../_components/AppShell';
import DimensionsArt from '../_components/DimensionsArt';
import DimensionsHeadline from '../_components/DimensionsHeadline';
import GoogleSignupButton from '../_components/GoogleSignupButton';
import { Action, Field, TextInput } from '../_components/ui';
import { useCv3d } from '../_lib/store';

/**
 * 3D CV login. The signup page's "Log in" link lands here instead of the portal's
 * own /auth page, so a returning candidate stays inside the 3D CV flow.
 *
 * It signs in through the same portal account (POST /api/auth). Then:
 *   - this account already has a saved 3D CV profile → dashboard
 *   - otherwise a starter profile is created from the portal name and email and
 *     the candidate continues at "how do you want to start"; the remaining
 *     details (mobile, city, career stage) are collected on the basic profile page.
 *
 * Like the signup page it reads ?email= after mount, not with useSearchParams.
 */
export default function LoginPage() {
  const router = useRouter();
  const { refresh } = useAuth();
  const { createAccount, loadProfile } = useCv3d();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);

  useEffect(() => {
    const prefill = new URLSearchParams(window.location.search).get('email');
    if (prefill) setEmail(prefill);
  }, []);

  /** Session is set: continue into the 3D CV flow. */
  async function enter(user: { name?: string; email?: string }, method: 'email' | 'google') {
    await refresh();
    const mail = (user.email ?? email).trim();
    const saved = await loadProfile();
    if (saved?.account) {
      toast.success('Welcome back.');
      router.push('/3d-cv/home');
      return;
    }
    createAccount({
      fullName: user.name ?? '',
      email: mail,
      mobile: '',
      city: '',
      careerStage: '',
      signupMethod: method,
      wantsMentor: false,
    });
    toast.success('Logged in. Let’s set up your 3D CV.');
    router.push('/3d-cv/start');
  }

  async function onSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setBusy(true);
    try {
      const { data } = await axios.post<{
        token?: string;
        user?: { name?: string; email?: string };
      }>('/api/auth', {
        action: 'login',
        email: email.trim().toLowerCase(),
        password,
      });
      if (data.token) storePortalToken(data.token);
      await enter(data.user ?? {}, 'email');
    } catch (e) {
      const status = axios.isAxiosError(e) ? e.response?.status : undefined;
      setError(
        status === 404
          ? 'No account found with this email. Please sign up first.'
          : status === 401
            ? 'Incorrect password. Please try again.'
            : 'We could not log you in. Please try again.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function onGoogle(accessToken: string) {
    setGoogleBusy(true);
    try {
      const { data } = await axios.post<{
        token?: string;
        email?: string;
        user?: { name?: string; email?: string };
      }>('/api/auth', {
        action: 'google-token',
        accessToken,
      });
      if (!data.token) throw new Error('no token');
      storePortalToken(data.token);
      await enter({ name: data.user?.name, email: data.email ?? data.user?.email }, 'google');
    } catch {
      toast.error('Google sign-in did not complete. Please try again.');
    } finally {
      setGoogleBusy(false);
    }
  }

  return (
    <AppShell page>
      <div className="w-full [--cv-primary:222_77%_40%] [--cv-primary-ink:222_77%_40%] [--cv-primary-soft:224_100%_96%] dark:[--cv-primary:222_70%_55%] dark:[--cv-primary-ink:220_100%_78%] dark:[--cv-primary-soft:222_40%_26%]">
        <div className="grid gap-6 md:grid-cols-[1fr_30rem] md:items-start md:gap-12">
          {/* Left (desktop only): the same chart and headline as the signup page. */}
          <section className="hidden md:block md:pt-2">
            <DimensionsArt className="w-full max-w-xl" />
            <DimensionsHeadline className="mt-4" />
          </section>

          <div className="w-full md:ml-auto">
            <h1 className="text-xl font-bold tracking-tight text-brand-ink dark:text-white">Log in to your 3D CV</h1>

            <div className="mt-3">
              <GoogleSignupButton
                onToken={onGoogle}
                onError={() => toast.error('Google sign-in did not complete. Please try again.')}
                busy={googleBusy}
                label="Log in with Google"
              />
            </div>

            <div className="my-3 flex items-center gap-3 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              Or log in with email
              <span className="h-px flex-1 bg-border" />
            </div>

            <form onSubmit={onSubmit} noValidate className="grid gap-2.5 [&_input]:py-1.5 [&_input]:text-xs [&_label]:text-[11px]">
              <Field id="li-email" label="Email Address" required>
                <TextInput
                  id="li-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </Field>
              <Field id="li-password" label="Password" required>
                <TextInput
                  id="li-password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </Field>

              {error && (
                <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-300">
                  {error}
                </p>
              )}

              <Action look="cta" type="submit" disabled={busy} className="py-2 text-[13px]">
                {busy ? 'Logging in…' : 'Log in'}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Action>
            </form>

            <p className="mt-3 text-center text-xs text-muted-foreground">
              New to 3D CV?{' '}
              <Link href="/3d-cv/signup" className="font-semibold text-brand-blue hover:underline dark:text-brand-blue-bright">
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
