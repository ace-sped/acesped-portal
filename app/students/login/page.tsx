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

const REMEMBER_KEY = 'acesped-student-login-username';

export default function StudentLoginPage() {
  const router = useRouter();
  const [matricNumber, setMatricNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [errorModal, setErrorModal] = useState<{ title: string; message: string } | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(REMEMBER_KEY);
      if (saved) {
        setMatricNumber(saved.toLowerCase());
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
      const response = await fetch('/api/students/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          matricNumber: matricNumber.trim(),
          password: password.trim(),
        }),
      });

      let data: { success?: boolean; message?: string; error?: string } = {};
      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (!response.ok) {
        const raw = [data.message, data.error].filter(Boolean).join(': ') || 'Login failed';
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
          setError(data.message || 'Invalid username or password.');
        }
        return;
      }

      try {
        if (rememberMe) {
          localStorage.setItem(REMEMBER_KEY, matricNumber.trim());
        } else {
          localStorage.removeItem(REMEMBER_KEY);
        }
      } catch {
        // ignore storage errors
      }

      router.push('/students');
      router.refresh();
    } catch (err: unknown) {
      console.error('Login error:', err);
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
    <div className="flex min-h-[100svh] overflow-x-hidden bg-[var(--auth-background,#f7f8f6)] xl:h-screen xl:overflow-hidden">
      <LoadErrorModal
        open={Boolean(errorModal)}
        title={errorModal?.title || 'Unable to Sign In'}
        message={errorModal?.message}
        onClose={() => setErrorModal(null)}
        onRetry={() => {
          setErrorModal(null);
          const form = document.getElementById('student-login-form') as HTMLFormElement | null;
          form?.requestSubmit();
        }}
        retryLabel="Try Again"
        retrying={loading}
        secondaryLabel="Close"
        onSecondary={() => setErrorModal(null)}
      />

      <main className="flex min-h-[100svh] flex-1 items-center justify-center overflow-y-auto px-4 py-6 sm:px-8 xl:h-screen xl:overflow-hidden">
        <div className="w-full max-w-[480px] overflow-y-auto rounded-lg border border-black/10 bg-white px-4 py-5 shadow-sm sm:px-8 sm:py-7 xl:max-h-[calc(100vh-2rem)]">
          <div className="text-center">
            <Link href="/" className="inline-flex justify-center">
              <Image
                src="/images/ace-logo.png"
                alt="ACE-SPED logo"
                width={64}
                height={64}
                className="rounded-full object-contain ring-4 ring-[rgb(3,158,29)]/15 bg-white"
              />
            </Link>
            <h1 className="mt-4 text-lg font-bold leading-snug text-[#142034] sm:text-xl">
              Africa Centre of Excellence for Sustainable Power and Energy Development
            </h1>
            <p className="mt-1.5 text-sm text-black/60">Login to gain access</p>
          </div>

          <form id="student-login-form" onSubmit={handleSubmit} className="mt-6 space-y-4 text-left">
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5">
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}

            <label className="block">
              <span className="text-sm font-medium text-[#142034]">Username</span>
              <input
                type="text"
                value={matricNumber}
                onChange={(e) => setMatricNumber(e.target.value.toLowerCase())}
                placeholder="Enter username"
                required
                autoComplete="username"
                className="mt-1.5 w-full border border-black/15 bg-white px-3.5 py-2.5 lowercase text-[#142034] outline-none transition focus:border-[rgb(3,158,29)]"
              />
            </label>

            <label className="block">
              <span className="text-sm font-medium text-[#142034]">Password</span>
              <div className="relative mt-1.5">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  required
                  autoComplete="current-password"
                  className="w-full border border-black/15 bg-white px-3.5 py-2.5 pr-16 text-[#142034] outline-none transition focus:border-[rgb(3,158,29)]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-xs font-medium text-black/55 hover:text-[rgb(3,158,29)]"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </label>

            <div className="flex items-center justify-between text-sm">
              <label className="inline-flex items-center gap-2 text-black/70">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="accent-[rgb(3,158,29)]"
                />
                Remember me
              </label>
              <Link
                href="/students/forgot-password"
                className="font-medium text-[rgb(3,158,29)] hover:underline"
              >
                Forgot Password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 bg-[rgb(3,158,29)] py-2.5 text-sm font-semibold text-white transition hover:bg-[rgb(2,140,25)] disabled:opacity-70"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                'Sign in'
              )}
            </button>
          </form>

          <div className="mt-5 border-t border-black/[.08] pt-4">
            <button
              type="button"
              onClick={() => setShowInstructions((prev) => !prev)}
              className="flex w-full items-center justify-between text-left text-sm font-medium text-[#142034]"
            >
              <span>Registration instructions</span>
              <span className="text-black/40">{showInstructions ? '−' : '+'}</span>
            </button>
            {showInstructions && (
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-black/65">
                <li>Complete your ACE-SPED application and await admission confirmation.</li>
                <li>
                  After acceptance, you will receive your registration number and temporary password
                  by email.
                </li>
                <li>Use your registration/matriculation number as your username to sign in.</li>
                <li>
                  Change your temporary password after first login from the student portal settings.
                </li>
                <li>
                  Need help? Contact the ACE-SPED ICT unit or return to the{' '}
                  <Link href="/" className="font-medium text-[rgb(3,158,29)] hover:underline">
                    homepage
                  </Link>
                  .
                </li>
              </ul>
            )}
          </div>

          <p className="mt-5 text-center text-xs text-black/45">
            <Link href="/" className="hover:text-[rgb(3,158,29)]">
              Back to home
            </Link>
            <span className="mx-2">·</span>
            <Link href="/login" className="hover:text-[rgb(3,158,29)]">
              Staff login
            </Link>
          </p>
        </div>
      </main>

      <aside
        className="relative hidden h-screen w-[46%] items-center justify-center overflow-hidden xl:flex"
        style={{
          backgroundImage:
            'radial-gradient(circle at 18% 22%, rgba(255, 255, 255, 0.16), rgba(0, 0, 0, 0) 28%), radial-gradient(circle at 82% 78%, rgba(0, 0, 0, 0.18), rgba(0, 0, 0, 0) 32%), linear-gradient(160deg, rgb(1, 61, 12), rgb(3, 158, 29) 48%, rgb(2, 168, 34))',
        }}
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.14]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.4) 1px, transparent 1px)',
            backgroundSize: '56px 56px',
          }}
        />

        <div className="relative z-10 flex h-full w-full max-w-[640px] flex-col items-center justify-center px-10 py-8">
          <div className="animate-swing pointer-events-none absolute top-10 left-8 z-20" aria-hidden>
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
          <div className="animate-swing-delayed pointer-events-none absolute right-10 bottom-28 z-20" aria-hidden>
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

          <div className="relative max-h-[58vh] w-full flex-1 overflow-hidden rounded-xl bg-black/10 shadow-2xl shadow-black/25 ring-1 ring-white/20">
            <Image
              src="/images/student-login-bg.jpg"
              alt="ACE-SPED student"
              fill
              priority
              sizes="40vw"
              className="object-cover object-[72%_center]"
            />
          </div>

          <div className="mt-6 shrink-0 text-center text-white">
            <h2 className="text-lg font-semibold tracking-wide">
              Excellence is the Reward of Hard Work
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-white/85">
              Success isn&apos;t built on dreams alone—it&apos;s earned through dedication and hard
              work.
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
