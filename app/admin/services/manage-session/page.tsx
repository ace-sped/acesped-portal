'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRightLeft,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import PageLoader from '@/app/components/shared/PageLoader';
import { toast } from 'react-hot-toast';
import AdminLayout from '../../components/AdminLayout';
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
  options?: {
    academicSessions: string[];
    semesters: string[];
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

export default function ManageSessionPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  const loadSettings = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch('/api/admin/academic-session');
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

      const updated =
        data.updatedAt?.session || data.updatedAt?.semester || null;
      setLastUpdated(updated);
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
    const sessionToSave = effectiveSession;
    if (!isValidAcademicSession(sessionToSave)) {
      toast.error('Enter a valid session like 2025/2026');
      return;
    }
    if (!semesterOptions.includes(semester as (typeof semesterOptions)[number])) {
      toast.error('Select First or Second semester');
      return;
    }

    try {
      setSaving(true);
      const res = await fetch('/api/admin/academic-session', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ academicSession: sessionToSave, semester }),
      });
      const data = (await res.json()) as SessionResponse;

      if (!res.ok || !data.success) {
        toast.error(data.message || 'Failed to update session');
        return;
      }

      toast.success(data.message || 'Active session saved');
      await loadSettings();
    } catch {
      toast.error('An error occurred while saving');
    } finally {
      setSaving(false);
    }
  };

  const previewText = `${effectiveSession || '—'} · ${semester} Semester`;

  return (
    <AdminLayout>
      <div className="mx-auto w-full max-w-[1200px] space-y-6 p-4 sm:p-6 lg:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold tracking-wide text-violet-700 uppercase dark:bg-violet-900/30 dark:text-violet-300">
              <ArrowRightLeft className="h-3.5 w-3.5" />
              Academics
            </div>
            <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl dark:text-white">
              Manage Session
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-gray-600 sm:text-base dark:text-gray-400">
              Set the active academic session and semester used across the student portal —
              course registration, fees, and dashboard displays.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadSettings()}
            disabled={loading}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {error ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
            {error}
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="rounded-xl border border-violet-100 bg-gradient-to-br from-violet-50 to-white p-5 dark:border-violet-900/50 dark:from-violet-950/40 dark:to-gray-900 lg:col-span-1">
            <p className="text-[10px] font-semibold tracking-wide text-violet-700 uppercase dark:text-violet-300">
              Currently active
            </p>
            <p className="mt-2 text-xl font-bold text-gray-900 dark:text-white">
              {loading ? '…' : `${savedSession} · ${savedSemester}`}
            </p>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Semester</p>
            <p className="mt-4 text-xs text-gray-500">
              Last updated: {formatWhen(lastUpdated)}
            </p>
          </div>

          <div className="rounded-xl border border-gray-100 bg-white p-5 dark:border-gray-700 dark:bg-gray-800 lg:col-span-2">
            <p className="text-sm font-semibold text-gray-900 dark:text-white">Preview</p>
            <p className="mt-1 text-2xl font-bold text-violet-700 dark:text-violet-300">
              {loading ? '…' : previewText}
            </p>
            {hasChanges && !loading ? (
              <p className="mt-2 flex items-center gap-2 text-xs font-medium text-amber-700 dark:text-amber-400">
                <AlertCircle className="h-3.5 w-3.5" />
                Unsaved changes — save to apply portal-wide
              </p>
            ) : (
              <p className="mt-2 flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Matches saved settings
              </p>
            )}
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
          <div className="border-b border-gray-100 px-5 py-4 sm:px-6 dark:border-gray-700">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Active academic session
            </h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Students and staff workflows read these values from system settings.
            </p>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-16">
              <PageLoader />
            </div>
          ) : (
            <div className="space-y-6 p-5 sm:p-6">
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <FormField
                  label="Academic session"
                  icon={CalendarDays}
                  hint="Format: YYYY/YYYY (second year must be next calendar year)"
                >
                  <label className="mb-3 flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                    <input
                      type="checkbox"
                      checked={useCustomSession}
                      onChange={(e) => setUseCustomSession(e.target.checked)}
                      className="h-4 w-4 rounded border-gray-300 text-violet-600"
                    />
                    Use custom session
                  </label>
                  {useCustomSession ? (
                    <input
                      type="text"
                      value={customSession}
                      onChange={(e) => setCustomSession(e.target.value)}
                      placeholder="e.g. 2028/2029"
                      className={fieldClass}
                    />
                  ) : (
                    <select
                      value={academicSession}
                      onChange={(e) => setAcademicSession(e.target.value)}
                      className={fieldClass}
                    >
                      {sessionOptions.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  )}
                </FormField>

                <FormField label="Semester" icon={BookOpen} hint="First or Second semester">
                  <div className="flex flex-wrap gap-2">
                    {semesterOptions.map((s) => {
                      const active = semester === s;
                      return (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setSemester(s)}
                          className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                            active
                              ? 'bg-violet-600 text-white shadow-sm'
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-200'
                          }`}
                        >
                          {s}
                        </button>
                      );
                    })}
                  </div>
                </FormField>
              </div>

              <div className="flex flex-col gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:items-center sm:justify-between dark:border-gray-700">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  This updates{' '}
                  <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs dark:bg-gray-900">
                    active_academic_session
                  </code>{' '}
                  and{' '}
                  <code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs dark:bg-gray-900">
                    active_semester
                  </code>
                  .
                </p>
                <button
                  type="button"
                  onClick={() => void handleSave()}
                  disabled={saving || !hasChanges}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-violet-600 px-6 text-sm font-semibold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  Save active session
                </button>
              </div>
            </div>
          )}
        </div>

        <InfoNote />
      </div>
    </AdminLayout>
  );
}

const fieldClass =
  'w-full max-w-md rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100 dark:border-gray-600 dark:bg-gray-900 dark:text-white';

function FormField({
  label,
  icon: Icon,
  hint,
  children,
}: {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-800 dark:text-gray-200">
        <Icon className="h-4 w-4 text-violet-600 dark:text-violet-400" />
        {label}
      </label>
      {children}
      {hint ? <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">{hint}</p> : null}
    </div>
  );
}

function InfoNote() {
  return (
    <div className="rounded-xl border border-violet-100 bg-violet-50/80 px-4 py-4 dark:border-violet-900/50 dark:bg-violet-950/20">
      <p className="text-sm text-violet-900 dark:text-violet-100">
        <strong className="font-semibold">Note:</strong> Course registration, programme fees keyed
        by session, and the student dashboard use these settings. Changing the session does not
        migrate existing registrations — review enrollments after switching terms.
      </p>
    </div>
  );
}