'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Navbar from '../components/navbar/page';
import Footer from '../components/footer/page';
import { Filter, GraduationCap, Globe2, Loader2, Search, X } from 'lucide-react';

interface AdmissionRecord {
  id: string;
  firstname: string;
  surname: string;
  programChoice: string;
  admissionSession: string;
  applicationNumber: string;
  nationality: string;
  state: string;
}

const sessionOptions = ['2025/2026', '2026/2027'];

export default function AdmissionListPage() {
  const [session, setSession] = useState(sessionOptions[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [records, setRecords] = useState<AdmissionRecord[]>([]);
  const [searchInput, setSearchInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [programFilter, setProgramFilter] = useState('ALL');

  useEffect(() => {
    const timer = setTimeout(() => setSearchTerm(searchInput.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    setSearchInput('');
    setSearchTerm('');
    setProgramFilter('ALL');
  }, [session]);

  useEffect(() => {
    const fetchAdmissions = async () => {
      if (!session) return;
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`/api/admissions?session=${encodeURIComponent(session)}`);
        const data = await response.json().catch(() => null);
        if (!response.ok || !data?.success) {
          throw new Error(data?.message || 'Failed to load admission list.');
        }
        setRecords(data.admissions || []);
      } catch (err: unknown) {
        console.error('Admission list error:', err);
        setError(
          err instanceof Error ? err.message : 'Unable to load admission list at this time.'
        );
        setRecords([]);
      } finally {
        setLoading(false);
      }
    };

    void fetchAdmissions();
  }, [session]);

  const programOptions = useMemo(() => {
    const programs = new Set<string>();
    for (const record of records) {
      const program = (record.programChoice || '').trim();
      if (program) programs.add(program);
    }
    return Array.from(programs).sort((a, b) => a.localeCompare(b));
  }, [records]);

  const filteredRecords = useMemo(() => {
    const term = searchTerm.toLowerCase();
    return records.filter((record) => {
      if (programFilter !== 'ALL' && (record.programChoice || '').trim() !== programFilter) {
        return false;
      }
      if (!term) return true;
      const haystack = [
        record.firstname,
        record.surname,
        record.applicationNumber,
        record.programChoice,
        record.nationality,
        record.state,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(term);
    });
  }, [records, searchTerm, programFilter]);

  const clearFilters = () => {
    setSearchInput('');
    setSearchTerm('');
    setProgramFilter('ALL');
  };

  const hasActiveFilters = Boolean(searchTerm) || programFilter !== 'ALL';

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Navbar />
      <main className="page-shell py-16">
        <div className="mb-12 text-center">
          <span className="mb-4 inline-flex items-center rounded-full bg-green-100 px-4 py-1 text-sm font-medium text-green-700 dark:bg-green-900/30 dark:text-green-300">
            <GraduationCap className="mr-2 h-4 w-4" />
            Admission List
          </span>
          <h1 className="mb-4 text-4xl font-bold text-gray-900 dark:text-white">
            Approved Applicants
          </h1>
          <p className="mx-auto max-w-2xl text-lg text-gray-600 dark:text-gray-400">
            Select an admission session to view applicants who have been offered admission.
          </p>
        </div>

        <div className="mb-6 rounded-2xl border border-gray-100 bg-white p-4 shadow-lg dark:border-gray-700 dark:bg-gray-800 sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="grid flex-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-600 dark:text-gray-300">
                  Admission Session
                </label>
                <select
                  value={session}
                  onChange={(e) => setSession(e.target.value)}
                  className="h-11 w-full rounded-lg border border-gray-300 bg-gray-50 px-3 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-green-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                >
                  {sessionOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-600 dark:text-gray-300">
                  Search
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="search"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Name, application number..."
                    className="h-11 w-full rounded-lg border border-gray-300 bg-gray-50 py-2 pl-10 pr-3 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:ring-2 focus:ring-green-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-600 dark:text-gray-300">
                  Program
                </label>
                <div className="relative">
                  <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <select
                    value={programFilter}
                    onChange={(e) => setProgramFilter(e.target.value)}
                    className="h-11 w-full appearance-none rounded-lg border border-gray-300 bg-gray-50 py-2 pl-10 pr-8 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-green-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                  >
                    <option value="ALL">All programs</option>
                    {programOptions.map((program) => (
                      <option key={program} value={program}>
                        {program}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-gray-200 px-3 text-sm font-medium text-gray-600 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
                >
                  <X className="h-4 w-4" />
                  Clear filters
                </button>
              ) : null}
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {loading
                  ? 'Loading...'
                  : `${filteredRecords.length} of ${records.length} applicant${
                      records.length === 1 ? '' : 's'
                    }`}
              </p>
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-800">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-900/40">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Applicant Name
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Application Number
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Program
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Nationality
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                    State
                  </th>
                </tr>
              </thead>
              <tbody>
                {loading && (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-gray-500 dark:text-gray-400">
                      <div className="flex items-center justify-center space-x-3">
                        <Loader2 className="h-5 w-5 animate-spin text-green-600" />
                        <span>Loading admitted applicants...</span>
                      </div>
                    </td>
                  </tr>
                )}
                {!loading && filteredRecords.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-gray-500 dark:text-gray-400">
                      {records.length === 0
                        ? `No admitted applicants found for ${session}.`
                        : 'No applicants match your search or program filter.'}
                    </td>
                  </tr>
                )}
                {!loading &&
                  filteredRecords.map((record) => (
                    <tr
                      key={record.id}
                      className="border-t border-gray-100 transition-colors hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-900/20"
                    >
                      <td className="px-6 py-4">
                        <div className="font-semibold text-gray-900 dark:text-white">
                          {record.firstname} {record.surname}
                        </div>
                      </td>
                      <td className="px-6 py-4 font-mono text-sm text-gray-700 dark:text-gray-300">
                        {record.applicationNumber}
                      </td>
                      <td className="px-6 py-4 text-gray-700 dark:text-gray-300">
                        {record.programChoice || '—'}
                      </td>
                      <td className="px-6 py-4 text-gray-700 dark:text-gray-300">
                        <span className="inline-flex items-center gap-2">
                          <Globe2 className="h-4 w-4 text-gray-400" />
                          <span>{record.nationality || '—'}</span>
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-700 dark:text-gray-300">
                        {record.state || '—'}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          {error && (
            <div className="border-t border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-300">
              {error}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
