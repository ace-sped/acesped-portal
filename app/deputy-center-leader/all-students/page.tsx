"use client";

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  ChevronRight,
  Filter,
  GraduationCap,
  Loader2,
  Mail,
  Search,
  Users,
} from 'lucide-react';
import DeputyCenterLeaderLayout from '../components/DeputyCenterLeaderLayout';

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
  passwordChanged?: boolean;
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

export default function DeputyAllStudentsPage() {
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

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchTerm(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    void fetchStudents();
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
      const response = await fetch(`/api/deputy-center-leader/students?${params.toString()}`);
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to load students');
      }

      setStudents(data.students || []);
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
    <DeputyCenterLeaderLayout>
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-emerald-700">
              <Users className="h-3.5 w-3.5" />
              Student directory
            </div>
            <h1 className="text-3xl font-bold text-gray-900">All Students</h1>
            <p className="mt-1 text-sm text-gray-500">
              Browse enrolled students from the portal database
            </p>
          </div>
          <Link
            href="/deputy-center-leader/students"
            className="inline-flex h-11 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 px-4 text-sm font-semibold text-emerald-800 hover:bg-emerald-100"
          >
            Manage students
          </Link>
        </div>

        <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#e5f3ea] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">Showing</p>
            <p className="mt-1 text-2xl font-bold text-gray-900">{rangeLabel}</p>
          </div>
          <div className="rounded-2xl border border-[#e5f3ea] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">Status filter</p>
            <p className="mt-1 text-2xl font-bold text-gray-900">
              {STATUS_OPTIONS.find((option) => option.value === filterStatus)?.label}
            </p>
          </div>
          <div className="rounded-2xl border border-[#e5f3ea] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">Program filter</p>
            <p className="mt-1 text-2xl font-bold text-gray-900">
              {PROGRAM_OPTIONS.find((option) => option.value === filterProgramType)?.label}
            </p>
          </div>
        </section>

        <section className="rounded-2xl border border-[#e5f3ea] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search name, email, or matric number..."
                className="h-11 w-full rounded-lg border border-[#cfe8d8] bg-white pl-10 pr-3 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-gray-400">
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
        </section>

        <section className="overflow-hidden rounded-2xl border border-[#e5f3ea] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          <div>
            <table className="w-full table-fixed text-left">
              <thead>
                <tr className="border-b border-gray-100 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                  <th className="w-[28%] px-5 py-3 font-semibold">Student</th>
                  <th className="w-[14%] px-4 py-3 font-semibold">Matric</th>
                  <th className="w-[16%] px-4 py-3 font-semibold">Temp password</th>
                  <th className="w-[22%] px-4 py-3 font-semibold">Program</th>
                  <th className="w-[10%] px-4 py-3 font-semibold">Type</th>
                  <th className="w-[10%] px-5 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-16 text-center">
                      <div className="inline-flex items-center gap-2 text-sm text-gray-500">
                        <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
                        Loading students...
                      </div>
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-16 text-center text-sm text-rose-600">
                      {error}
                    </td>
                  </tr>
                ) : students.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-16 text-center">
                      <GraduationCap className="mx-auto h-10 w-10 text-emerald-200" />
                      <p className="mt-3 text-sm font-medium text-gray-700">No students found</p>
                      <p className="mt-1 text-xs text-gray-500">
                        Try clearing search or changing filters
                      </p>
                    </td>
                  </tr>
                ) : (
                  students.map((student) => (
                    <tr key={student.id} className="border-b border-gray-100 last:border-0 hover:bg-[#f7fcf9]">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          {student.avatar ? (
                            <img
                              src={student.avatar}
                              alt={student.name}
                              className="h-10 w-10 rounded-full object-cover ring-2 ring-emerald-50"
                            />
                          ) : (
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-800">
                              {(student.name || 'S').charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-gray-900">{student.name}</p>
                            <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-gray-500">
                              <Mail className="h-3 w-3 shrink-0" />
                              {student.email || 'No email'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 font-mono text-sm text-gray-600">
                        {student.matricNumber || '—'}
                      </td>
                      <td className="px-4 py-4">
                        {student.passwordChanged ? (
                          <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-100">
                            Changed
                          </span>
                        ) : (
                          <span className="block truncate font-mono text-sm text-gray-600">
                            {student.password || '—'}
                          </span>
                        )}
                      </td>
                      <td className="max-w-[220px] px-4 py-4 text-sm text-gray-700">
                        <p className="line-clamp-2">{student.program}</p>
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-600">{student.programType}</td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${statusTone(
                            student.status
                          )}`}
                        >
                          {student.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-3 border-t border-gray-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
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
        </section>
      </div>
    </DeputyCenterLeaderLayout>
  );
}
