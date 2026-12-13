'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Eye,
  Filter,
  Search,
  X,
} from 'lucide-react';
import PageLoader from '@/app/components/shared/PageLoader';
import RoleLayout from '../../components/shared/RoleLayout';

type Course = {
  id: string;
  title: string;
  slug: string;
  overview: string;
  isActive: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
  programId: string;
  courseCode: string | null;
  courseType: string | null;
  programType: string | null;
  semester: string | null;
  creditHours: number | null;
  program?: {
    id: string;
    title: string;
    slug: string;
  } | null;
};

type ProgramOption = {
  id: string;
  title: string;
};

const STATUS_OPTIONS = [
  { value: 'ALL', label: 'All statuses' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
] as const;

const PROGRAM_TYPE_OPTIONS = [
  { value: 'ALL', label: 'All types' },
  { value: 'CERTIFICATE', label: 'Certificate' },
  { value: 'DIPLOMA', label: 'Diploma' },
  { value: 'BACHELORS', label: 'Bachelors' },
  { value: 'PGD', label: 'PGD' },
  { value: 'MSC', label: 'MSc' },
  { value: 'MASTERS', label: 'Masters' },
  { value: 'PHD', label: 'PhD' },
  { value: 'MASTERS_AND_PHD', label: 'Masters & PhD' },
] as const;

function typeTone(value: string | null | undefined) {
  switch ((value || '').toUpperCase()) {
    case 'PHD':
      return 'bg-violet-50 text-violet-700 ring-violet-100';
    case 'MASTERS':
    case 'MSC':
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

export default function DataScientistCoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [programs, setPrograms] = useState<ProgramOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ACTIVE');
  const [programFilter, setProgramFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [selected, setSelected] = useState<Course | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setSearchTerm(searchInput.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    void loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [coursesRes, programsRes] = await Promise.all([
        fetch('/api/admin/courses?limit=1000&page=1'),
        fetch('/api/admin/programs'),
      ]);
      const coursesData = await coursesRes.json();
      const programsData = await programsRes.json();

      if (!coursesRes.ok || !coursesData.success) {
        throw new Error(coursesData.message || 'Failed to load courses');
      }

      setCourses(Array.isArray(coursesData.courses) ? coursesData.courses : []);
      setPrograms(
        Array.isArray(programsData.programs)
          ? programsData.programs.map((item: { id: string; title: string }) => ({
              id: item.id,
              title: item.title,
            }))
          : []
      );
    } catch (err) {
      console.error(err);
      setCourses([]);
      setError(err instanceof Error ? err.message : 'Failed to load courses');
    } finally {
      setLoading(false);
    }
  };

  const filtered = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return courses
      .filter((course) => {
        if (statusFilter === 'ACTIVE' && !course.isActive) return false;
        if (statusFilter === 'INACTIVE' && course.isActive) return false;
        if (programFilter !== 'ALL' && course.programId !== programFilter) return false;
        if (
          typeFilter !== 'ALL' &&
          (course.programType || '').toUpperCase() !== typeFilter
        ) {
          return false;
        }
        if (!q) return true;
        return (
          course.title.toLowerCase().includes(q) ||
          course.slug.toLowerCase().includes(q) ||
          (course.courseCode || '').toLowerCase().includes(q) ||
          (course.program?.title || '').toLowerCase().includes(q) ||
          (course.courseType || '').toLowerCase().includes(q)
        );
      })
      .sort(
        (a, b) =>
          a.displayOrder - b.displayOrder || a.title.localeCompare(b.title)
      );
  }, [courses, searchTerm, statusFilter, programFilter, typeFilter]);

  const stats = useMemo(() => {
    const active = courses.filter((item) => item.isActive).length;
    const withCode = courses.filter((item) => Boolean(item.courseCode)).length;
    const programmes = new Set(courses.map((item) => item.programId).filter(Boolean))
      .size;
    return { total: courses.length, active, withCode, programmes };
  }, [courses]);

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
              <BookOpen className="h-3.5 w-3.5" />
              Catalog
            </div>
            <h1 className="text-3xl font-bold text-gray-900">Courses</h1>
            <p className="mt-1 text-sm text-gray-500">
              Browse courses by programme, type, semester, and credit hours
            </p>
          </div>
          <div className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#cfe8d8] bg-emerald-50 px-4 text-sm font-semibold text-emerald-800">
            <BookOpen className="h-4 w-4" />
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
              With code
            </p>
            <p className="mt-1 text-2xl font-bold text-gray-900">{stats.withCode}</p>
          </div>
          <div className="rounded-2xl border border-[#e5f3ea] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Programmes
            </p>
            <p className="mt-1 text-2xl font-bold text-gray-900">{stats.programmes}</p>
          </div>
        </div>

        <div className="flex flex-col gap-3 rounded-2xl border border-[#e5f3ea] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search title, code, programme, or type..."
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
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value)}
              className="h-11 rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm text-gray-800 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
            >
              {PROGRAM_TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <select
              value={programFilter}
              onChange={(event) => setProgramFilter(event.target.value)}
              className="h-11 max-w-[240px] rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm text-gray-800 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
            >
              <option value="ALL">All programmes</option>
              {programs
                .slice()
                .sort((a, b) => a.title.localeCompare(b.title))
                .map((program) => (
                  <option key={program.id} value={program.id}>
                    {program.title}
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
                <BookOpen className="h-7 w-7 text-emerald-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900">No courses found</h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
                Try clearing search or changing the programme, type, and status filters.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1080px] text-left">
                <thead>
                  <tr className="border-b border-[#e5f3ea] bg-[#f7fbf8]">
                    <th className="px-5 py-3.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                      Course
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                      Programme
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                      Type
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                      Semester
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                      Credits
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
                  {filtered.map((course) => (
                    <tr key={course.id} className="hover:bg-[#f7fbf8]/70">
                      <td className="px-5 py-4">
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-gray-900">
                            {course.title}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-gray-500">
                            {course.courseCode || course.slug}
                          </p>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-600">
                        {course.program?.title || '—'}
                      </td>
                      <td className="px-4 py-4">
                        {course.programType ? (
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${typeTone(
                              course.programType
                            )}`}
                          >
                            {course.programType.replaceAll('_', ' ')}
                          </span>
                        ) : (
                          <span className="text-sm text-gray-500">—</span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-600">
                        {course.semester || '—'}
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-600">
                        {course.creditHours ?? '—'}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${
                            course.isActive
                              ? 'bg-emerald-50 text-emerald-700 ring-emerald-100'
                              : 'bg-rose-50 text-rose-700 ring-rose-100'
                          }`}
                        >
                          {course.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => setSelected(course)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#cfe8d8] text-gray-500 hover:bg-emerald-50 hover:text-emerald-700"
                            title="View course"
                            aria-label={`View ${course.title}`}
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
            Showing {filtered.length} of {courses.length} courses
          </div>
        </div>
      </div>

      {selected ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#e5f3ea] bg-white shadow-xl">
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
                  className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${
                    selected.isActive
                      ? 'bg-emerald-50 text-emerald-700 ring-emerald-100'
                      : 'bg-rose-50 text-rose-700 ring-rose-100'
                  }`}
                >
                  {selected.isActive ? 'Active' : 'Inactive'}
                </span>
                {selected.programType ? (
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${typeTone(
                      selected.programType
                    )}`}
                  >
                    {selected.programType.replaceAll('_', ' ')}
                  </span>
                ) : null}
                {selected.courseType ? (
                  <span className="inline-flex rounded-full bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-100">
                    {selected.courseType}
                  </span>
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3">
                  <p className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    Programme
                  </p>
                  <p className="mt-1 text-sm text-gray-900">
                    {selected.program?.title || '—'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3">
                  <p className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    Course code
                  </p>
                  <p className="mt-1 text-sm text-gray-900">
                    {selected.courseCode || '—'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3">
                  <p className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    Semester
                  </p>
                  <p className="mt-1 text-sm text-gray-900">
                    {selected.semester || '—'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3">
                  <p className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    Credit hours
                  </p>
                  <p className="mt-1 text-sm text-gray-900">
                    {selected.creditHours ?? '—'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3">
                  <p className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    Display order
                  </p>
                  <p className="mt-1 text-sm text-gray-900">{selected.displayOrder}</p>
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
