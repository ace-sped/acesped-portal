'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Eye,
  Filter,
  GraduationCap,
  Search,
  X,
} from 'lucide-react';
import PageLoader from '@/app/components/shared/PageLoader';
import RoleLayout from '../../components/shared/RoleLayout';

type Program = {
  id: string;
  title: string;
  courseCode: string | null;
  slug: string;
  level: string;
  duration: string | null;
  studyMode: string | null;
  fee: string | null;
  brochure: string | null;
  overview: string;
  objectives: unknown;
  curriculum: unknown;
  requirements: unknown;
  careerPaths: unknown;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  service?: {
    id: string;
    title: string;
    slug: string;
  } | null;
  headOfProgram?: {
    id: string;
    email: string;
    firstname: string | null;
    surname: string | null;
  } | null;
};

const STATUS_OPTIONS = [
  { value: 'ALL', label: 'All statuses' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
] as const;

const LEVEL_OPTIONS = [
  { value: 'ALL', label: 'All levels' },
  { value: 'CERTIFICATE', label: 'Certificate' },
  { value: 'DIPLOMA', label: 'Diploma' },
  { value: 'BACHELORS', label: 'Bachelors' },
  { value: 'PGD', label: 'PGD' },
  { value: 'MSC', label: 'MSc' },
  { value: 'MASTERS', label: 'Masters' },
  { value: 'PHD', label: 'PhD' },
  { value: 'MASTERS_AND_PHD', label: 'Masters & PhD' },
] as const;

function asStringList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === 'string' && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item).trim()).filter(Boolean);
      }
    } catch {
      return value
        .split('\n')
        .map((item) => item.trim())
        .filter(Boolean);
    }
  }
  return [];
}

function levelTone(level: string) {
  switch (level?.toUpperCase()) {
    case 'PHD':
      return 'bg-violet-50 text-violet-700 ring-violet-100';
    case 'MASTERS':
      return 'bg-sky-50 text-sky-700 ring-sky-100';
    case 'PGD':
      return 'bg-amber-50 text-amber-700 ring-amber-100';
    case 'DIPLOMA':
      return 'bg-emerald-50 text-emerald-700 ring-emerald-100';
    case 'CERTIFICATE':
      return 'bg-slate-50 text-slate-700 ring-slate-100';
    default:
      return 'bg-gray-50 text-gray-600 ring-gray-100';
  }
}

function headName(program: Program) {
  const person = program.headOfProgram;
  if (!person) return null;
  const name = [person.firstname, person.surname].filter(Boolean).join(' ').trim();
  return name || person.email;
}

function formatDate(value: string | null | undefined) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export default function DataScientistProgramsPage() {
  const [programs, setPrograms] = useState<Program[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ACTIVE');
  const [levelFilter, setLevelFilter] = useState('ALL');
  const [serviceFilter, setServiceFilter] = useState('ALL');
  const [selected, setSelected] = useState<Program | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setSearchTerm(searchInput.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    void fetchPrograms();
  }, []);

  const fetchPrograms = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/admin/programs');
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to load programmes');
      }
      setPrograms(Array.isArray(data.programs) ? data.programs : []);
    } catch (err) {
      console.error(err);
      setPrograms([]);
      setError(err instanceof Error ? err.message : 'Failed to load programmes');
    } finally {
      setLoading(false);
    }
  };

  const serviceOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const program of programs) {
      if (program.service?.id) {
        map.set(program.service.id, program.service.title);
      }
    }
    return Array.from(map.entries())
      .map(([value, label]) => ({ value, label }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [programs]);

  const filtered = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return programs
      .filter((program) => {
        if (statusFilter === 'ACTIVE' && !program.isActive) return false;
        if (statusFilter === 'INACTIVE' && program.isActive) return false;
        if (levelFilter !== 'ALL' && program.level?.toUpperCase() !== levelFilter) {
          return false;
        }
        if (serviceFilter !== 'ALL' && program.service?.id !== serviceFilter) {
          return false;
        }
        if (!q) return true;
        return (
          program.title.toLowerCase().includes(q) ||
          program.slug.toLowerCase().includes(q) ||
          (program.courseCode || '').toLowerCase().includes(q) ||
          (program.service?.title || '').toLowerCase().includes(q) ||
          (headName(program) || '').toLowerCase().includes(q)
        );
      })
      .sort(
        (a, b) =>
          a.displayOrder - b.displayOrder || a.title.localeCompare(b.title)
      );
  }, [programs, searchTerm, statusFilter, levelFilter, serviceFilter]);

  const stats = useMemo(() => {
    const active = programs.filter((item) => item.isActive).length;
    const masters = programs.filter(
      (item) => item.level?.toUpperCase() === 'MASTERS'
    ).length;
    const phd = programs.filter((item) => item.level?.toUpperCase() === 'PHD').length;
    return { total: programs.length, active, masters, phd };
  }, [programs]);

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
              Catalog
            </div>
            <h1 className="text-3xl font-bold text-gray-900">Programmes</h1>
            <p className="mt-1 text-sm text-gray-500">
              Browse academic programmes by level, service, and leadership
            </p>
          </div>
          <div className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#cfe8d8] bg-emerald-50 px-4 text-sm font-semibold text-emerald-800">
            <GraduationCap className="h-4 w-4" />
            {stats.active.toLocaleString()} active
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-[#e5f3ea] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Total
            </p>
            <p className="mt-1 text-2xl font-bold text-gray-900">{stats.total}</p>
          </div>
          <div className="rounded-2xl border border-[#e5f3ea] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Active
            </p>
            <p className="mt-1 text-2xl font-bold text-gray-900">{stats.active}</p>
          </div>
          <div className="rounded-2xl border border-[#e5f3ea] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Masters
            </p>
            <p className="mt-1 text-2xl font-bold text-gray-900">{stats.masters}</p>
          </div>
          <div className="rounded-2xl border border-[#e5f3ea] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              PhD
            </p>
            <p className="mt-1 text-2xl font-bold text-gray-900">{stats.phd}</p>
          </div>
        </div>

        <div className="flex flex-col gap-3 rounded-2xl border border-[#e5f3ea] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search title, code, service, or head of programme..."
              className="h-11 w-full rounded-lg border border-[#cfe8d8] bg-white pr-3 pl-10 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-gray-400 uppercase">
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
              value={levelFilter}
              onChange={(event) => setLevelFilter(event.target.value)}
              className="h-11 rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm text-gray-800 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
            >
              {LEVEL_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <select
              value={serviceFilter}
              onChange={(event) => setServiceFilter(event.target.value)}
              className="h-11 max-w-[220px] rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm text-gray-800 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
            >
              <option value="ALL">All services</option>
              {serviceOptions.map((option) => (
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
              <h3 className="text-lg font-semibold text-gray-900">No programmes found</h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
                Try clearing search or changing the level, service, and status filters.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1080px] text-left">
                <thead>
                  <tr className="border-b border-[#e5f3ea] bg-[#f7fbf8]">
                    <th className="px-5 py-3.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                      Programme
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                      Level
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                      Service
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                      Mode / Duration
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                      Status
                    </th>
                    <th className="px-5 py-3.5 text-right text-xs font-semibold tracking-wide text-gray-500 uppercase">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef6f1]">
                  {filtered.map((program) => (
                    <tr key={program.id} className="hover:bg-[#f7fbf8]/70">
                      <td className="px-5 py-4">
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-gray-900">
                            {program.title}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-gray-500">
                            {program.courseCode || program.slug}
                          </p>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${levelTone(
                            program.level
                          )}`}
                        >
                          {program.level || '—'}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-600">
                        {program.service?.title || '—'}
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-sm text-gray-700">
                          {program.studyMode || '—'}
                        </p>
                        <p className="mt-0.5 text-xs text-gray-500">
                          {program.duration || 'Duration not set'}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${
                            program.isActive
                              ? 'bg-emerald-50 text-emerald-700 ring-emerald-100'
                              : 'bg-rose-50 text-rose-700 ring-rose-100'
                          }`}
                        >
                          {program.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => setSelected(program)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#cfe8d8] text-gray-500 hover:bg-emerald-50 hover:text-emerald-700"
                            title="View programme"
                            aria-label={`View ${program.title}`}
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="border-t border-[#e5f3ea] px-5 py-4 text-sm text-gray-500">
            Showing {filtered.length} of {programs.length} programmes
          </div>
        </div>
      </div>

      {selected ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#e5f3ea] bg-white shadow-xl">
            <div className="flex items-start justify-between border-b border-[#e5f3ea] px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-gray-900">{selected.title}</h2>
                <p className="mt-1 text-sm text-gray-500">
                  {selected.courseCode || selected.slug}
                </p>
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
                  className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${levelTone(
                    selected.level
                  )}`}
                >
                  {selected.level || '—'}
                </span>
                <span
                  className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${
                    selected.isActive
                      ? 'bg-emerald-50 text-emerald-700 ring-emerald-100'
                      : 'bg-rose-50 text-rose-700 ring-rose-100'
                  }`}
                >
                  {selected.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3">
                  <p className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    Service
                  </p>
                  <p className="mt-1 text-sm text-gray-900">
                    {selected.service?.title || '—'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3">
                  <p className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    Head of programme
                  </p>
                  <p className="mt-1 text-sm text-gray-900">
                    {headName(selected) || '—'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3">
                  <p className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    Study mode
                  </p>
                  <p className="mt-1 text-sm text-gray-900">
                    {selected.studyMode || '—'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3">
                  <p className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    Duration
                  </p>
                  <p className="mt-1 text-sm text-gray-900">
                    {selected.duration || '—'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3">
                  <p className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    Fee
                  </p>
                  <p className="mt-1 text-sm text-gray-900">{selected.fee || '—'}</p>
                </div>
                <div className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3">
                  <p className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    Updated
                  </p>
                  <p className="mt-1 text-sm text-gray-900">
                    {formatDate(selected.updatedAt)}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
                  Overview
                </p>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-gray-700">
                  {selected.overview || 'No overview provided.'}
                </p>
              </div>

              {asStringList(selected.objectives).length > 0 ? (
                <div>
                  <p className="mb-2 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    Objectives
                  </p>
                  <ul className="space-y-1.5">
                    {asStringList(selected.objectives).map((item) => (
                      <li
                        key={item}
                        className="rounded-lg border border-[#e5f3ea] bg-emerald-50/50 px-3 py-2 text-sm text-emerald-900"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {asStringList(selected.requirements).length > 0 ? (
                <div>
                  <p className="mb-2 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    Requirements
                  </p>
                  <ul className="space-y-1.5">
                    {asStringList(selected.requirements).map((item) => (
                      <li
                        key={item}
                        className="rounded-lg border border-[#e5f3ea] bg-[#f7fbf8] px-3 py-2 text-sm text-gray-800"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {asStringList(selected.careerPaths).length > 0 ? (
                <div>
                  <p className="mb-2 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    Career paths
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {asStringList(selected.careerPaths).map((item) => (
                      <span
                        key={item}
                        className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-800"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}

              {selected.brochure ? (
                <div>
                  <p className="mb-2 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    Brochure
                  </p>
                  <a
                    href={selected.brochure}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                  >
                    Open brochure
                  </a>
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
