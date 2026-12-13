'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRightLeft,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  GraduationCap,
  RefreshCw,
  Wallet,
} from 'lucide-react';
import PageLoader from '@/app/components/shared/PageLoader';
import DeputyCenterLeaderLayout from '../../components/DeputyCenterLeaderLayout';
import {
  ACADEMIC_SESSION_OPTIONS,
  SEMESTER_OPTIONS,
  isValidAcademicSession,
} from '@/lib/academic-session-constants';

type SessionResponse = {
  success: boolean;
  message?: string;
  academicSession?: string;
  semester?: string;
  displayText?: string;
  updatedAt?: {
    session: string | null;
    semester: string | null;
  };
};

function formatWhen(iso: string | null | undefined) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return '—';
  }
}

export default function DeputyManageSessionPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const [savedSession, setSavedSession] = useState('2025/2026');
  const [savedSemester, setSavedSemester] = useState('First');
  const [academicSession, setAcademicSession] = useState('2025/2026');
  const [semester, setSemester] = useState('First');
  const [useCustomSession, setUseCustomSession] = useState(false);
  const [customSession, setCustomSession] = useState('');
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  const sessionOptions = useMemo(() => [...ACADEMIC_SESSION_OPTIONS], []);
  const semesterOptions = useMemo(() => [...SEMESTER_OPTIONS], []);
  const effectiveSession = useCustomSession ? customSession.trim() : academicSession;
  const hasChanges =
    effectiveSession !== savedSession.trim() || semester !== savedSemester;

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 5000);
  };

  const loadSettings = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch('/api/deputy-center-leader/academic-session');
      const data = (await res.json()) as SessionResponse;

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to load session settings');
      }

      const session = data.academicSession || '2025/2026';
      const term = data.semester || 'First';
      setSavedSession(session);
      setSavedSemester(term);
      setAcademicSession(session);
      setSemester(term);

      const known = sessionOptions.includes(session as (typeof sessionOptions)[number]);
      setUseCustomSession(!known);
      setCustomSession(known ? '' : session);
      setLastUpdated(data.updatedAt?.session || data.updatedAt?.semester || null);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Failed to load settings');
    } finally {
      setLoading(false);
    }
  }, [sessionOptions]);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const handleSave = async () => {
    if (!isValidAcademicSession(effectiveSession)) {
      showMessage('error', 'Enter a valid session like 2025/2026');
      return;
    }
    if (!semesterOptions.includes(semester as (typeof semesterOptions)[number])) {
      showMessage('error', 'Select First or Second semester');
      return;
    }

    try {
      setSaving(true);
      const res = await fetch('/api/deputy-center-leader/academic-session', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ academicSession: effectiveSession, semester }),
      });
      const data = (await res.json()) as SessionResponse;
      if (!res.ok || !data.success) {
        showMessage('error', data.message || 'Failed to update session');
        return;
      }
      showMessage('success', data.message || 'Active session saved');
      await loadSettings();
    } catch {
      showMessage('error', 'An error occurred while saving');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DeputyCenterLeaderLayout>
      <div className="mx-auto max-w-[1600px] space-y-6">
        <div className="overflow-hidden rounded-3xl bg-linear-to-br from-green-900 via-emerald-800 to-teal-800 px-6 py-8 text-white shadow-lg sm:px-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-100">
                Academics
              </p>
              <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Manage Session</h1>
              <p className="mt-2 text-sm text-emerald-50/90">
                Set the active academic session and semester used across the student portal —
                dashboard, course registration, and fees.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadSettings()}
              disabled={loading}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-white/10 px-5 text-sm font-semibold text-white ring-1 ring-white/20 hover:bg-white/15 disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {error ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {error}
          </div>
        ) : null}

        {message ? (
          <div
            className={`flex items-center rounded-xl px-4 py-3 text-sm ${
              message.type === 'success'
                ? 'bg-emerald-50 text-emerald-800'
                : 'bg-rose-50 text-rose-800'
            }`}
          >
            {message.type === 'success' ? (
              <CheckCircle2 className="mr-2 h-5 w-5 shrink-0" />
            ) : (
              <AlertCircle className="mr-2 h-5 w-5 shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
        ) : null}

        {loading ? (
          <div className="flex min-h-[40vh] items-center justify-center rounded-2xl border border-[#e5f3ea] bg-white">
            <PageLoader label="Loading session…" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <div className="rounded-2xl border border-[#e5f3ea] bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Currently live
                </p>
                <p className="mt-3 text-3xl font-bold text-gray-900">{savedSession}</p>
                <p className="mt-1 text-lg font-semibold text-emerald-700">
                  {savedSemester} Semester
                </p>
                <p className="mt-4 text-xs text-gray-400">Last updated {formatWhen(lastUpdated)}</p>
              </div>
              <div className="rounded-2xl border border-[#e5f3ea] bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04)] lg:col-span-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Preview before save
                </p>
                <p className="mt-3 text-3xl font-bold text-emerald-800">
                  {effectiveSession || '—'} · {semester} Semester
                </p>
                {hasChanges ? (
                  <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
                    <AlertCircle className="h-3.5 w-3.5" />
                    Unsaved changes
                  </p>
                ) : (
                  <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Matches saved settings
                  </p>
                )}
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-[#e5f3ea] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
              <div className="border-b border-[#eef6f1] px-6 py-5">
                <h2 className="text-lg font-bold text-gray-900">Active academic session</h2>
                <p className="mt-1 text-sm text-gray-500">
                  Choose a listed year or enter a custom YYYY/YYYY session.
                </p>
              </div>

              <div className="space-y-8 p-6">
                <div>
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <label className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                      <CalendarDays className="h-4 w-4 text-emerald-700" />
                      Academic session
                    </label>
                    <label className="inline-flex items-center gap-2 text-sm text-gray-600">
                      <input
                        type="checkbox"
                        checked={useCustomSession}
                        onChange={(event) => setUseCustomSession(event.target.checked)}
                        className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                      />
                      Custom session
                    </label>
                  </div>
                  {useCustomSession ? (
                    <input
                      type="text"
                      value={customSession}
                      onChange={(event) => setCustomSession(event.target.value)}
                      placeholder="e.g. 2028/2029"
                      className="h-12 w-full max-w-md rounded-xl border border-[#cfe8d8] bg-white px-4 text-sm text-gray-900 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
                    />
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {sessionOptions.map((option) => {
                        const active = academicSession === option;
                        return (
                          <button
                            key={option}
                            type="button"
                            onClick={() => setAcademicSession(option)}
                            className={`h-12 rounded-xl px-5 text-sm font-semibold transition ${
                              active
                                ? 'bg-emerald-600 text-white shadow-sm'
                                : 'border border-[#cfe8d8] bg-white text-gray-700 hover:bg-emerald-50'
                            }`}
                          >
                            {option}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  <p className="mt-2 text-xs text-gray-500">
                    Format YYYY/YYYY — the second year must be the next calendar year.
                  </p>
                </div>

                <div>
                  <label className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-900">
                    <BookOpen className="h-4 w-4 text-emerald-700" />
                    Semester
                  </label>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {semesterOptions.map((option) => {
                      const active = semester === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() => setSemester(option)}
                          className={`rounded-2xl border px-5 py-5 text-left transition ${
                            active
                              ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-100'
                              : 'border-[#e5f3ea] bg-white hover:bg-[#f8fcf9]'
                          }`}
                        >
                          <p className="text-lg font-bold text-gray-900">{option} Semester</p>
                          <p className="mt-1 text-sm text-gray-500">
                            {option === 'First'
                              ? 'Used for first-term registration and results'
                              : 'Used for second-term registration and results'}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-3 border-t border-[#eef6f1] pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-gray-500">
                    Saves to system settings for the whole portal.
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleSave()}
                    disabled={saving || !hasChanges}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {saving ? (
                      <RefreshCw className="h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4" />
                    )}
                    Save active session
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {[
                {
                  icon: GraduationCap,
                  title: 'Student dashboard',
                  text: 'Shows this session and semester as the current term.',
                },
                {
                  icon: BookOpen,
                  title: 'Course registration',
                  text: 'Students register courses against the active session.',
                },
                {
                  icon: Wallet,
                  title: 'Fees & results',
                  text: 'Session-keyed invoices and GPA views follow these values.',
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-[#e5f3ea] bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
                  >
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-3 font-semibold text-gray-900">{item.title}</h3>
                    <p className="mt-1 text-sm text-gray-500">{item.text}</p>
                  </div>
                );
              })}
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-amber-100 bg-amber-50 px-5 py-4">
              <ArrowRightLeft className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
              <p className="text-sm text-amber-900">
                Changing session does not move existing registrations or invoices. Review student
                enrollments after you switch terms.
              </p>
            </div>
          </>
        )}
      </div>
    </DeputyCenterLeaderLayout>
  );
}
