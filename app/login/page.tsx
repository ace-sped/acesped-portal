'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import LoadErrorModal from '@/app/components/LoadErrorModal';
import {
  getFriendlyErrorMessage,
  isNetworkErrorMessage,
  isTechnicalErrorMessage,
} from '@/lib/friendly-error';
import { resolveDashboardRouteForRole } from '@/lib/dashboard-route';

const REMEMBER_KEY = 'acesped-staff-login-email';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [errorModal, setErrorModal] = useState<{ title: string; message: string } | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(REMEMBER_KEY);
      if (saved) {
        setEmail(saved);
        setRememberMe(true);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setErrorModal(null);
    setLoading(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      let data: {
        success?: boolean;
        message?: string;
        dashboardRoute?: string;
        user?: { role?: string; dashboardRoute?: string };
      } = {};
      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (!response.ok) {
        const raw = data.message || 'Login failed';
        const isServiceIssue =
          response.status >= 500 ||
          isTechnicalErrorMessage(raw) ||
          isNetworkErrorMessage(raw);

        if (isServiceIssue) {
          setErrorModal({
            title: 'Unable to Sign In',
            message: getFriendlyErrorMessage(
              raw,
              "We couldn't connect to the server right now. Please check your connection and try again."
            ),
          });
        } else {
          setError(raw || 'Invalid email or password.');
        }
        return;
      }

      try {
        if (rememberMe) {
          localStorage.setItem(REMEMBER_KEY, email.trim());
        } else {
          localStorage.removeItem(REMEMBER_KEY);
        }
      } catch {
        // ignore storage errors
      }

      const redirectRoute =
        data.dashboardRoute ||
        data.user?.dashboardRoute ||
        resolveDashboardRouteForRole(data.user?.role) ||
        '/';
      router.push(redirectRoute);
    } catch (err: unknown) {
      setErrorModal({
        title: 'Unable to Sign In',
        message: getFriendlyErrorMessage(
          err,
          "We couldn't connect to the server right now. Please check your connection and try again."
        ),
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100svh] overflow-x-hidden bg-[#f4f6f5] lg:h-screen lg:overflow-hidden">
      <LoadErrorModal
        open={Boolean(errorModal)}
        title={errorModal?.title || 'Unable to Sign In'}
        message={errorModal?.message}
        onClose={() => setErrorModal(null)}
        onRetry={() => {
          setErrorModal(null);
          const form = document.getElementById('staff-login-form') as HTMLFormElement | null;
          form?.requestSubmit();
        }}
        retryLabel="Try Again"
        retrying={loading}
        secondaryLabel="Close"
        onSecondary={() => setErrorModal(null)}
      />

      <div className="flex min-h-[100svh] w-full overflow-x-hidden bg-[#f4f6f5] lg:h-screen lg:overflow-hidden">
        {/* Left brand panel */}
        <aside className="relative hidden h-screen w-[48%] flex-col justify-between overflow-hidden px-10 py-10 text-white lg:flex xl:px-14">
          <Image
            src="/images/staff-login-bg.png"
            alt=""
            fill
            priority
            sizes="48vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-[#012a08]/92 via-[rgb(3,158,29)]/78 to-[#013d0c]/88" />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-[0.12]"
            style={{
              backgroundImage:
                'linear-gradient(rgba(255,255,255,0.45) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.45) 1px, transparent 1px)',
              backgroundSize: '48px 48px',
            }}
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -top-24 -left-16 h-72 w-72 animate-pulse rounded-full bg-white/15 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute right-0 bottom-10 h-64 w-64 animate-pulse rounded-full bg-emerald-200/20 blur-3xl [animation-delay:1.2s]"
          />

          <div className="animate-swing pointer-events-none absolute top-10 right-10 z-20" aria-hidden>
            <div className="flex w-10 flex-col items-center">
              <svg width="20" height="52" viewBox="0 0 20 52" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="10" cy="5" r="4" stroke="white" strokeWidth="2" />
                <path d="M10 9V52" stroke="white" strokeWidth="2" strokeLinecap="round" />
              </svg>
              <span className="relative -mt-1 h-10 w-10 overflow-hidden rounded-full bg-white ring-2 ring-white/90 shadow-md">
                <Image src="/images/ace-logo.png" alt="" fill sizes="40px" className="object-contain" />
              </span>
            </div>
          </div>
          <div className="animate-swing-delayed pointer-events-none absolute bottom-28 left-10 z-20" aria-hidden>
            <div className="flex w-10 flex-col items-center">
              <svg width="20" height="52" viewBox="0 0 20 52" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="10" cy="5" r="4" stroke="white" strokeWidth="2" />
                <path d="M10 9V52" stroke="white" strokeWidth="2" strokeLinecap="round" />
              </svg>
              <span className="relative -mt-1 h-10 w-10 overflow-hidden rounded-full bg-white ring-2 ring-white/90 shadow-md">
                <Image src="/images/ace-logo.png" alt="" fill sizes="40px" className="object-contain" />
              </span>
            </div>
          </div>

          <div className="relative z-10">
            <Link href="/" className="group inline-flex items-center gap-3">
              <span className="relative h-12 w-12 overflow-hidden rounded-full shadow-lg ring-2 ring-white/35">
                <Image
                  src="/images/ace-logo.png"
                  alt="ACE-SPED"
                  fill
                  sizes="48px"
                  className="object-contain bg-white"
                />
              </span>
              <span>
                <span className="block text-sm font-semibold tracking-wide transition-colors group-hover:text-white/90">
                  ACE-SPED UNN
                </span>
                <span className="block text-xs text-white/70">Staff Portal</span>
              </span>
            </Link>
          </div>

          <div className="relative z-10 max-w-md">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-white/70">
              Secure access
            </p>
            <h2 className="mt-3 text-3xl font-bold leading-tight tracking-tight xl:text-4xl">
              Manage centre operations with confidence
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-white/80 xl:text-base">
              Sign in to access administration tools, academic records, and institutional services.
            </p>
          </div>

          <div className="relative z-10 flex items-center gap-6 text-xs text-white/65">
            <span>Administration</span>
            <span className="h-1 w-1 rounded-full bg-white/40" />
            <span>Academics</span>
            <span className="h-1 w-1 rounded-full bg-white/40" />
            <span>ICT</span>
          </div>
        </aside>

        {/* Right form panel */}
        <main className="relative flex min-h-[100svh] flex-1 items-center justify-center overflow-y-auto px-4 py-6 sm:px-8 lg:h-screen lg:overflow-hidden lg:py-0">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(3,158,29,0.07),transparent_45%)]"
          />
          {/* Mobile atmosphere only */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-gradient-to-b from-[rgb(3,158,29)]/12 via-[rgb(3,158,29)]/4 to-transparent lg:hidden"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -top-16 right-[-20%] h-48 w-48 rounded-full bg-[rgb(3,158,29)]/10 blur-3xl lg:hidden"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute top-32 left-[-15%] h-40 w-40 rounded-full bg-emerald-200/30 blur-3xl lg:hidden"
          />

          <div className="relative z-10 w-full max-w-[420px]">
            {/* Mobile brand header */}
            <div className="mb-5 lg:hidden">
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#012a08] via-[rgb(3,158,29)] to-[#013d0c] px-5 pb-6 pt-5 text-white shadow-lg shadow-[rgb(3,158,29)]/25">
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0 opacity-[0.14]"
                  style={{
                    backgroundImage:
                      'linear-gradient(rgba(255,255,255,0.45) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.45) 1px, transparent 1px)',
                    backgroundSize: '28px 28px',
                  }}
                />
                <div className="relative z-10 flex flex-col items-center text-center">
                  <Link href="/" className="inline-flex flex-col items-center gap-2.5">
                    <span className="relative h-16 w-16 overflow-hidden rounded-full bg-white shadow-md ring-4 ring-white/30">
                      <Image
                        src="/images/ace-logo.png"
                        alt="ACE-SPED"
                        fill
                        sizes="64px"
                        className="object-contain"
                      />
                    </span>
                    <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/80">
                      Staff Portal
                    </span>
                  </Link>
                  <h1 className="mt-3 text-2xl font-bold tracking-tight">Welcome back</h1>
                  <p className="mt-1.5 max-w-[18rem] text-sm leading-relaxed text-white/75">
                    Sign in to access administration tools and institutional services.
                  </p>
                </div>
              </div>
            </div>

            <div className="mb-7 hidden lg:block">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[rgb(3,158,29)]">
                Staff Portal
              </p>
              <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#142034]">Welcome back</h1>
              <p className="mt-1.5 text-sm text-black/55">
                Enter your credentials to continue to the dashboard.
              </p>
            </div>

            <div className="max-lg:rounded-2xl max-lg:border max-lg:border-black/[0.06] max-lg:bg-white max-lg:px-5 max-lg:py-6 max-lg:shadow-[0_12px_40px_-12px_rgba(20,32,52,0.18)]">
              <form id="staff-login-form" onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5">
                    <p className="text-sm text-red-700">{error}</p>
                  </div>
                )}

                <label className="block">
                  <span className="text-sm font-medium text-[#142034]">Staff email or ID</span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="staff@acesped.edu.ng"
                    required
                    autoComplete="username"
                    className="mt-1.5 w-full border border-black/12 bg-white px-3.5 py-2.5 text-[#142034] outline-none transition focus:border-[rgb(3,158,29)] focus:ring-2 focus:ring-[rgb(3,158,29)]/15 max-lg:min-h-12 max-lg:rounded-xl max-lg:text-base lg:rounded-none"
                  />
                </label>

                <label className="block">
                  <span className="text-sm font-medium text-[#142034]">Password</span>
                  <div className="relative mt-1.5">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      required
                      autoComplete="current-password"
                      className="w-full border border-black/12 bg-white px-3.5 py-2.5 pr-16 text-[#142034] outline-none transition focus:border-[rgb(3,158,29)] focus:ring-2 focus:ring-[rgb(3,158,29)]/15 max-lg:min-h-12 max-lg:rounded-xl max-lg:text-base lg:rounded-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute top-1/2 right-3 -translate-y-1/2 text-xs font-medium text-black/50 transition-colors hover:text-[rgb(3,158,29)] max-lg:min-h-11 max-lg:min-w-11 max-lg:rounded-lg"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </label>

                <div className="flex items-center justify-between gap-3 text-sm">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-black/65">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 accent-[rgb(3,158,29)]"
                    />
                    Remember me
                  </label>
                  <a
                    href="#"
                    onClick={(e) => e.preventDefault()}
                    className="shrink-0 font-medium text-[rgb(3,158,29)] underline-offset-4 hover:underline"
                  >
                    Forgot password?
                  </a>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex h-11 w-full items-center justify-center gap-2 bg-[rgb(3,158,29)] text-sm font-semibold text-white shadow-md shadow-[rgb(3,158,29)]/20 transition hover:bg-[rgb(2,140,25)] disabled:cursor-not-allowed disabled:opacity-70 max-lg:h-12 max-lg:rounded-xl"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    'Sign in to dashboard'
                  )}
                </button>
              </form>

              <div className="mt-6 flex items-center justify-between gap-3 text-xs text-black/45 max-lg:pt-1">
                <Link href="/" className="transition-colors hover:text-[rgb(3,158,29)]">
                  Back to home
                </Link>
                <Link href="/students/login" className="transition-colors hover:text-[rgb(3,158,29)]">
                  Student login
                </Link>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
