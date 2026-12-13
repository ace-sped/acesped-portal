'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Briefcase,
  Eye,
  Filter,
  GraduationCap,
  Mail,
  Phone,
  Search,
  Users,
  X,
} from 'lucide-react';
import PageLoader from '@/app/components/shared/PageLoader';
import RoleLayout from '../../components/shared/RoleLayout';

type Lecturer = {
  id: string;
  email: string;
  firstname: string | null;
  surname: string | null;
  avatar: string | null;
  phoneNumber: string | null;
  role: string;
  staffId: string | null;
  title: string | null;
  department: string | null;
  faculty: string | null;
  qualification: string | null;
  specialization: string | null;
  bio: string | null;
  employmentType: string | null;
  status: string;
  appointmentDate: string | null;
  createdAt: string;
  updatedAt: string;
};

const STATUS_OPTIONS = [
  { value: 'ALL', label: 'All statuses' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'ON_LEAVE', label: 'On leave' },
  { value: 'INACTIVE', label: 'Inactive' },
] as const;

const EMPLOYMENT_OPTIONS = [
  { value: 'ALL', label: 'All types' },
  { value: 'Full-time', label: 'Full-time' },
  { value: 'Adjunct', label: 'Adjunct' },
  { value: 'Visiting', label: 'Visiting' },
] as const;

function displayName(lecturer: Lecturer) {
  const name = [lecturer.firstname, lecturer.surname].filter(Boolean).join(' ').trim();
  return name || lecturer.email;
}

function statusTone(status: string) {
  const value = status.toUpperCase();
  if (value === 'ACTIVE') return 'bg-emerald-50 text-emerald-700 ring-emerald-100';
  if (value === 'ON_LEAVE' || value === 'SABBATICAL') {
    return 'bg-amber-50 text-amber-700 ring-amber-100';
  }
  return 'bg-rose-50 text-rose-700 ring-rose-100';
}

function formatDate(value: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export default function DataScientistLecturersPage() {
  const [lecturers, setLecturers] = useState<Lecturer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ACTIVE');
  const [employmentFilter, setEmploymentFilter] = useState('ALL');
  const [selected, setSelected] = useState<Lecturer | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setSearchTerm(searchInput.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    void fetchLecturers();
  }, []);

  const fetchLecturers = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/admin/lecturers');
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to load lecturers');
      }
      setLecturers(Array.isArray(data.lecturers) ? data.lecturers : []);
    } catch (err) {
      console.error(err);
      setLecturers([]);
      setError(err instanceof Error ? err.message : 'Failed to load lecturers');
    } finally {
      setLoading(false);
    }
  };

  const filtered = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return lecturers
      .filter((lecturer) => {
        if (statusFilter !== 'ALL' && lecturer.status.toUpperCase() !== statusFilter) {
          return false;
        }
        if (
          employmentFilter !== 'ALL' &&
          (lecturer.employmentType || '').toLowerCase() !== employmentFilter.toLowerCase()
        ) {
          return false;
        }
        if (!q) return true;
        const name = displayName(lecturer).toLowerCase();
        return (
          name.includes(q) ||
          lecturer.email.toLowerCase().includes(q) ||
          (lecturer.staffId || '').toLowerCase().includes(q) ||
          (lecturer.department || '').toLowerCase().includes(q) ||
          (lecturer.faculty || '').toLowerCase().includes(q) ||
          (lecturer.specialization || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => displayName(a).localeCompare(displayName(b)));
  }, [lecturers, searchTerm, statusFilter, employmentFilter]);

  const stats = useMemo(() => {
    const active = lecturers.filter((item) => item.status.toUpperCase() === 'ACTIVE').length;
    const onLeave = lecturers.filter((item) => {
      const status = item.status.toUpperCase();
      return status === 'ON_LEAVE' || status === 'SABBATICAL';
    }).length;
    const departments = new Set(
      lecturers.map((item) => item.department?.trim()).filter(Boolean)
    ).size;
    return { total: lecturers.length, active, onLeave, departments };
  }, [lecturers]);

  return (
    <RoleLayout
      rolePath="data-scientist"
      roleDisplayName="Data Scientist"
      roleColor="teal"
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-emerald-700">
              <GraduationCap className="h-3.5 w-3.5" />
              Directory
            </div>
            <h1 className="text-3xl font-bold text-gray-900">Lecturers</h1>
            <p className="mt-1 text-sm text-gray-500">
              Browse academic staff profiles, departments, and employment status
            </p>
          </div>
          <div className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#cfe8d8] bg-emerald-50 px-4 text-sm font-semibold text-emerald-800">
            <Users className="h-4 w-4" />
            {stats.active.toLocaleString()} active
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-[#e5f3ea] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Total</p>
            <p className="mt-1 text-2xl font-bold text-gray-900">{stats.total}</p>
          </div>
          <div className="rounded-2xl border border-[#e5f3ea] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Active</p>
            <p className="mt-1 text-2xl font-bold text-gray-900">{stats.active}</p>
          </div>
          <div className="rounded-2xl border border-[#e5f3ea] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">On leave</p>
            <p className="mt-1 text-2xl font-bold text-gray-900">{stats.onLeave}</p>
          </div>
          <div className="rounded-2xl border border-[#e5f3ea] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Departments
            </p>
            <p className="mt-1 text-2xl font-bold text-gray-900">{stats.departments}</p>
          </div>
        </div>

        <div className="flex flex-col gap-3 rounded-2xl border border-[#e5f3ea] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search name, email, staff ID, department..."
              className="h-11 w-full rounded-lg border border-[#cfe8d8] bg-white pl-10 pr-3 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-gray-400">
              <Filter className="h-3.5 w-3.5" />
              Filters
            </span>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="h-11 rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm text-gray-800 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <select
              value={employmentFilter}
              onChange={(event) => setEmploymentFilter(event.target.value)}
              className="h-11 rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm text-gray-800 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
            >
              {EMPLOYMENT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error ? (
          <div className="flex items-center rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-800">
            <AlertCircle className="mr-2 h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        <div className="overflow-hidden rounded-2xl border border-[#e5f3ea] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          {loading ? (
            <div className="flex items-center justify-center px-6 py-16">
              <PageLoader />
            </div>
          ) : filtered.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50">
                <GraduationCap className="h-7 w-7 text-emerald-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900">No lecturers found</h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
                Try clearing search or changing the status and employment filters.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] text-left">
                <thead>
                  <tr className="border-b border-[#e5f3ea] bg-[#f7fbf8]">
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Lecturer
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Department
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Employment
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Status
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Contact
                    </th>
                    <th className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef6f1]">
                  {filtered.map((lecturer) => {
                    const name = displayName(lecturer);
                    return (
                      <tr key={lecturer.id} className="hover:bg-[#f7fbf8]/70">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            {lecturer.avatar ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={lecturer.avatar}
                                alt={name}
                                className="h-11 w-11 rounded-full object-cover ring-2 ring-emerald-50"
                              />
                            ) : (
                              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-800">
                                {name.charAt(0).toUpperCase()}
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-gray-900">
                                {[lecturer.title, name].filter(Boolean).join(' ')}
                              </p>
                              <p className="mt-0.5 truncate text-xs text-gray-500">
                                {lecturer.staffId || lecturer.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <p className="text-sm text-gray-700">{lecturer.department || '—'}</p>
                          {lecturer.faculty ? (
                            <p className="mt-0.5 text-xs text-gray-500">{lecturer.faculty}</p>
                          ) : null}
                        </td>
                        <td className="px-4 py-4 text-sm text-gray-600">
                          {lecturer.employmentType || '—'}
                        </td>
                        <td className="px-4 py-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${statusTone(
                              lecturer.status
                            )}`}
                          >
                            {lecturer.status.replaceAll('_', ' ')}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <p className="flex items-center gap-1 truncate text-sm text-gray-600">
                            <Mail className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                            {lecturer.email}
                          </p>
                          {lecturer.phoneNumber ? (
                            <p className="mt-1 flex items-center gap-1 text-xs text-gray-500">
                              <Phone className="h-3 w-3 shrink-0" />
                              {lecturer.phoneNumber}
                            </p>
                          ) : null}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => setSelected(lecturer)}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#cfe8d8] text-gray-500 hover:bg-emerald-50 hover:text-emerald-700"
                              title="View profile"
                              aria-label={`View ${name}`}
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="border-t border-[#e5f3ea] px-5 py-4 text-sm text-gray-500">
            Showing {filtered.length} of {lecturers.length} lecturers
          </div>
        </div>
      </div>

      {selected ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#e5f3ea] bg-white shadow-xl">
            <div className="flex items-start justify-between border-b border-[#e5f3ea] px-6 py-4">
              <div className="flex items-center gap-4">
                {selected.avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={selected.avatar}
                    alt={displayName(selected)}
                    className="h-14 w-14 rounded-full object-cover ring-2 ring-emerald-50"
                  />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-lg font-bold text-emerald-800">
                    {displayName(selected).charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <h2 className="text-lg font-bold text-gray-900">
                    {[selected.title, displayName(selected)].filter(Boolean).join(' ')}
                  </h2>
                  <p className="text-sm text-gray-500">
                    {selected.specialization || selected.department || 'Lecturer'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5 px-6 py-5">
              <div className="flex flex-wrap gap-2">
                <span
                  className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${statusTone(
                    selected.status
                  )}`}
                >
                  {selected.status.replaceAll('_', ' ')}
                </span>
                {selected.employmentType ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700 ring-1 ring-sky-100">
                    <Briefcase className="h-3 w-3" />
                    {selected.employmentType}
                  </span>
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Staff ID
                  </p>
                  <p className="mt-1 text-sm text-gray-900">{selected.staffId || '—'}</p>
                </div>
                <div className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Email
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-gray-900">
                    <Mail className="h-3.5 w-3.5 text-gray-400" />
                    {selected.email}
                  </p>
                </div>
                <div className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Phone
                  </p>
                  <p className="mt-1 text-sm text-gray-900">{selected.phoneNumber || '—'}</p>
                </div>
                <div className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Appointment
                  </p>
                  <p className="mt-1 text-sm text-gray-900">
                    {formatDate(selected.appointmentDate)}
                  </p>
                </div>
                <div className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Department
                  </p>
                  <p className="mt-1 text-sm text-gray-900">{selected.department || '—'}</p>
                </div>
                <div className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Faculty
                  </p>
                  <p className="mt-1 text-sm text-gray-900">{selected.faculty || '—'}</p>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Bio</p>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-gray-700">
                  {selected.bio || 'No biography provided.'}
                </p>
              </div>

              {selected.qualification ? (
                <div>
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                    <GraduationCap className="h-3.5 w-3.5" />
                    Qualification
                  </p>
                  <p className="rounded-xl border border-[#e5f3ea] bg-emerald-50/60 px-4 py-3 text-sm text-emerald-900">
                    {selected.qualification}
                  </p>
                </div>
              ) : null}

              {selected.specialization ? (
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Specialization
                  </p>
                  <p className="rounded-xl border border-[#e5f3ea] bg-sky-50/60 px-4 py-3 text-sm text-sky-900">
                    {selected.specialization}
                  </p>
                </div>
              ) : null}
            </div>

            <div className="flex justify-end border-t border-[#e5f3ea] px-6 py-4">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="inline-flex h-11 items-center rounded-lg border border-gray-200 px-4 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </RoleLayout>
  );
}
