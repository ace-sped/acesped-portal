'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Filter,
  GraduationCap,
  Mail,
  Search,
  Users,
  X,
} from 'lucide-react';
import PageLoader from '@/app/components/shared/PageLoader';
import RoleLayout from '../../components/shared/RoleLayout';

type StudentRow = {
  id: string;
  matricNumber: string | null;
  registrationNumber: string | null;
  firstname?: string;
  surname?: string;
  name: string;
  email: string | null;
  avatar?: string | null;
  program: string;
  programType: string;
  status: string;
  password?: string | null;
  hasPassword?: boolean;
};

const STATUS_OPTIONS = [
  { value: 'ALL', label: 'All statuses' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'GRADUATED', label: 'Graduated' },
  { value: 'WITHDRAWN', label: 'Withdrawn' },
  { value: 'SUSPENDED', label: 'Suspended' },
] as const;

const PROGRAM_OPTIONS = [
  { value: 'ALL', label: 'All program types' },
  { value: 'MSC', label: 'Masters' },
  { value: 'PHD', label: 'PhD' },
  { value: 'PGD', label: 'PGD' },
] as const;

function statusTone(status: string) {
  switch (status) {
    case 'ACTIVE':
      return 'bg-emerald-50 text-emerald-700 ring-emerald-100';
    case 'GRADUATED':
      return 'bg-sky-50 text-sky-700 ring-sky-100';
    case 'SUSPENDED':
      return 'bg-amber-50 text-amber-700 ring-amber-100';
    case 'WITHDRAWN':
      return 'bg-rose-50 text-rose-700 ring-rose-100';
    default:
      return 'bg-gray-50 text-gray-600 ring-gray-100';
  }
}

export default function DataScientistAllStudentsPage() {
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterProgramType, setFilterProgramType] = useState('ALL');
  const [page, setPage] = useState(1);
  const [limit] = useState(12);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [viewStudent, setViewStudent] = useState<StudentRow | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchTerm(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    void fetchStudents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, searchTerm, filterStatus, filterProgramType, limit]);

  const fetchStudents = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        search: searchTerm,
        status: filterStatus,
        programType: filterProgramType,
      });
      const response = await fetch(
        `/api/deputy-center-leader/students?${params.toString()}`
      );
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to load students');
      }

      setStudents(Array.isArray(data.students) ? data.students : []);
      const pagination = data.pagination || {};
      setTotal(pagination.total || 0);
      setPages(Math.max(1, pagination.pages || 1));
    } catch (err) {
      console.error(err);
      setStudents([]);
      setError(err instanceof Error ? err.message : 'Failed to load students');
    } finally {
      setLoading(false);
    }
  };

  const rangeLabel = useMemo(() => {
    if (total === 0) return '0 students';
    const start = (page - 1) * limit + 1;
    const end = Math.min(page * limit, total);
    return `${start}–${end} of ${total}`;
  }, [page, limit, total]);

  return (
    <RoleLayout
      rolePath="data-scientist"
      roleDisplayName="Data Scientist"
      roleColor="teal"
    >
      <div className="mx-auto min-w-0 max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-emerald-700">
              <GraduationCap className="h-3.5 w-3.5" />
              Enrollment
            </div>
            <h1 className="text-3xl font-bold text-gray-900">All Students</h1>
            <p className="mt-1 text-sm text-gray-500">
              Browse enrolled students across programmes in the portal database
            </p>
          </div>
          <div className="inline-flex h-11 shrink-0 items-center gap-2 rounded-lg border border-[#cfe8d8] bg-emerald-50 px-4 text-sm font-semibold text-emerald-800">
            <Users className="h-4 w-4" />
            {total.toLocaleString()} total
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-[#e5f3ea] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Showing
            </p>
            <p className="mt-1 text-2xl font-bold text-gray-900">{rangeLabel}</p>
          </div>
          <div className="rounded-2xl border border-[#e5f3ea] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Page
            </p>
            <p className="mt-1 text-2xl font-bold text-gray-900">
              {page} / {Math.max(pages, 1)}
            </p>
          </div>
          <div className="rounded-2xl border border-[#e5f3ea] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Status
            </p>
            <p className="mt-1 truncate text-2xl font-bold text-gray-900">
              {STATUS_OPTIONS.find((option) => option.value === filterStatus)?.label}
            </p>
          </div>
          <div className="rounded-2xl border border-[#e5f3ea] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Program type
            </p>
            <p className="mt-1 truncate text-2xl font-bold text-gray-900">
              {
                PROGRAM_OPTIONS.find((option) => option.value === filterProgramType)
                  ?.label
              }
            </p>
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-3 rounded-2xl border border-[#e5f3ea] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search name, email, matric, or registration number..."
              className="h-11 w-full rounded-lg border border-[#cfe8d8] bg-white pr-3 pl-10 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-gray-400 uppercase">
              <Filter className="h-3.5 w-3.5" />
              Filters
            </span>
            <select
              value={filterStatus}
              onChange={(event) => {
                setFilterStatus(event.target.value);
                setPage(1);
              }}
              className="h-11 rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm text-gray-800 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <select
              value={filterProgramType}
              onChange={(event) => {
                setFilterProgramType(event.target.value);
                setPage(1);
              }}
              className="h-11 rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm text-gray-800 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
            >
              {PROGRAM_OPTIONS.map((option) => (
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

        <div className="min-w-0 overflow-hidden rounded-2xl border border-[#e5f3ea] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          {loading ? (
            <div className="flex items-center justify-center px-6 py-16">
              <PageLoader />
            </div>
          ) : students.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50">
                <GraduationCap className="h-7 w-7 text-emerald-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900">No students found</h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
                Try clearing search or changing the status and programme filters.
              </p>
            </div>
          ) : (
            <div className="min-w-0 overflow-x-auto">
              <table className="w-full min-w-[880px] table-fixed text-left">
                <thead>
                  <tr className="border-b border-[#e5f3ea] bg-[#f7fbf8]">
                    <th className="w-[28%] px-5 py-3.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                      Student
                    </th>
                    <th className="w-[12%] px-4 py-3.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                      Matric
                    </th>
                    <th className="w-[14%] px-4 py-3.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                      Registration
                    </th>
                    <th className="w-[22%] px-4 py-3.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                      Program
                    </th>
                    <th className="w-[10%] px-4 py-3.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                      Type
                    </th>
                    <th className="w-[10%] px-4 py-3.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                      Status
                    </th>
                    <th className="w-[4%] px-5 py-3.5 text-right text-xs font-semibold tracking-wide text-gray-500 uppercase">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef6f1]">
                  {students.map((student) => (
                    <tr key={student.id} className="hover:bg-[#f7fbf8]/70">
                      <td className="px-5 py-4">
                        <div className="flex min-w-0 items-center gap-3">
                          {student.avatar ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={student.avatar}
                              alt={student.name}
                              className="h-10 w-10 shrink-0 rounded-full object-cover ring-2 ring-emerald-50"
                            />
                          ) : (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-800">
                              {(student.name || 'S').charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-gray-900">
                              {student.name}
                            </p>
                            <p className="mt-0.5 flex min-w-0 items-center gap-1 truncate text-xs text-gray-500">
                              <Mail className="h-3 w-3 shrink-0" />
                              <span className="truncate">
                                {student.email || 'No email'}
                              </span>
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="truncate px-4 py-4 font-mono text-sm text-gray-600">
                        {student.matricNumber || '—'}
                      </td>
                      <td className="truncate px-4 py-4 font-mono text-sm text-gray-600">
                        {student.registrationNumber || '—'}
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-700">
                        <p className="line-clamp-2">{student.program}</p>
                      </td>
                      <td className="truncate px-4 py-4 text-sm text-gray-600">
                        {student.programType}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${statusTone(
                            student.status
                          )}`}
                        >
                          {student.status}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => {
                              setShowPassword(false);
                              setViewStudent(student);
                            }}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#cfe8d8] text-gray-500 hover:bg-emerald-50 hover:text-emerald-700"
                            title="View student"
                            aria-label={`View ${student.name}`}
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

          <div className="flex flex-col gap-3 border-t border-[#e5f3ea] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-gray-500">{rangeLabel}</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page <= 1 || loading}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
                Prev
              </button>
              <span className="min-w-20 text-center text-sm text-gray-600">
                Page {page} / {Math.max(pages, 1)}
              </span>
              <button
                type="button"
                onClick={() => setPage((current) => Math.min(pages, current + 1))}
                disabled={page >= pages || loading}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {viewStudent ? (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#e5f3ea] bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#e5f3ea] px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Student details</h2>
                <p className="text-sm text-gray-500">Read-only profile summary</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowPassword(false);
                  setViewStudent(null);
                }}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-5 px-6 py-5">
              <div className="flex items-center gap-4">
                {viewStudent.avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={viewStudent.avatar}
                    alt={viewStudent.name}
                    className="h-14 w-14 rounded-full object-cover ring-2 ring-emerald-50"
                  />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-lg font-bold text-emerald-800">
                    {(viewStudent.name || 'S').charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate text-lg font-semibold text-gray-900">
                    {viewStudent.name}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 truncate text-sm text-gray-500">
                    <Mail className="h-3.5 w-3.5 shrink-0" />
                    {viewStudent.email || 'No email'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3">
                  <p className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    Matric number
                  </p>
                  <p className="mt-1 font-mono text-sm text-gray-900">
                    {viewStudent.matricNumber || '—'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3">
                  <p className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    Registration
                  </p>
                  <p className="mt-1 font-mono text-sm text-gray-900">
                    {viewStudent.registrationNumber || '—'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3 sm:col-span-2">
                  <p className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    Program
                  </p>
                  <p className="mt-1 text-sm text-gray-900">{viewStudent.program}</p>
                </div>
                <div className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3">
                  <p className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    Program type
                  </p>
                  <p className="mt-1 text-sm text-gray-900">{viewStudent.programType}</p>
                </div>
                <div className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3">
                  <p className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    Status
                  </p>
                  <span
                    className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${statusTone(
                      viewStudent.status
                    )}`}
                  >
                    {viewStudent.status}
                  </span>
                </div>
                <div className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3 sm:col-span-2">
                  <p className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    Password
                  </p>
                  {viewStudent.password ? (
                    <div className="mt-2 flex items-center gap-2">
                      <p className="flex-1 font-mono text-sm text-gray-900">
                        {showPassword ? viewStudent.password : '••••••••••••'}
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#cfe8d8] text-gray-500 hover:bg-white hover:text-emerald-700"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        title={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  ) : (
                    <p className="mt-2 text-sm text-gray-500">
                      {viewStudent.hasPassword
                        ? 'Password is set but not viewable. Reset it from Students management to issue a new one.'
                        : 'No password has been issued yet.'}
                    </p>
                  )}
                </div>
              </div>
            </div>
            <div className="flex justify-end border-t border-[#e5f3ea] px-6 py-4">
              <button
                type="button"
                onClick={() => {
                  setShowPassword(false);
                  setViewStudent(null);
                }}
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
