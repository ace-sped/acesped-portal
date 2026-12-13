'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Eye,
  FileText,
  Filter,
  Search,
  X,
} from 'lucide-react';
import PageLoader from '@/app/components/shared/PageLoader';
import RoleLayout from '../../components/shared/RoleLayout';
import {
  CONTENT_TYPES,
  formatAuthorNames,
  type ContentType,
  type Publication,
} from '@/lib/publications-shared';

const STATUS_OPTIONS = [
  { value: 'ALL', label: 'All statuses' },
  { value: 'PUBLISHED', label: 'Published' },
  { value: 'DRAFT', label: 'Draft' },
] as const;

const FEATURED_OPTIONS = [
  { value: 'ALL', label: 'All items' },
  { value: 'FEATURED', label: 'Featured' },
  { value: 'STANDARD', label: 'Standard' },
] as const;

function typeTone(type: ContentType | string) {
  switch (type) {
    case 'Discussion Paper':
      return 'bg-violet-50 text-violet-700 ring-violet-100';
    case 'Peer Review':
      return 'bg-sky-50 text-sky-700 ring-sky-100';
    case 'Policy Brief':
      return 'bg-amber-50 text-amber-700 ring-amber-100';
    case 'External Media / Newspaper':
      return 'bg-rose-50 text-rose-700 ring-rose-100';
    case 'Book / Chapter':
      return 'bg-indigo-50 text-indigo-700 ring-indigo-100';
    case 'Thesis':
      return 'bg-teal-50 text-teal-700 ring-teal-100';
    default:
      return 'bg-slate-50 text-slate-700 ring-slate-100';
  }
}

export default function DataScientistPublicationsPage() {
  const [publications, setPublications] = useState<Publication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('PUBLISHED');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [featuredFilter, setFeaturedFilter] = useState('ALL');
  const [yearFilter, setYearFilter] = useState('ALL');
  const [selected, setSelected] = useState<Publication | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setSearchTerm(searchInput.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    void fetchPublications();
  }, []);

  const fetchPublications = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/admin/publications');
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to load publications');
      }
      setPublications(Array.isArray(data.publications) ? data.publications : []);
    } catch (err) {
      console.error(err);
      setPublications([]);
      setError(err instanceof Error ? err.message : 'Failed to load publications');
    } finally {
      setLoading(false);
    }
  };

  const yearOptions = useMemo(() => {
    const years = Array.from(
      new Set(publications.map((item) => item.year).filter(Boolean))
    ).sort((a, b) => b - a);
    return years;
  }, [publications]);

  const filtered = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return publications
      .filter((item) => {
        if (statusFilter === 'PUBLISHED' && item.isPublished === false) return false;
        if (statusFilter === 'DRAFT' && item.isPublished !== false) return false;
        if (typeFilter !== 'ALL' && item.type !== typeFilter) return false;
        if (featuredFilter === 'FEATURED' && !item.isFeatured) return false;
        if (featuredFilter === 'STANDARD' && item.isFeatured) return false;
        if (yearFilter !== 'ALL' && String(item.year) !== yearFilter) return false;
        if (!q) return true;
        const authors = formatAuthorNames(item.authors || []).toLowerCase();
        return (
          item.title.toLowerCase().includes(q) ||
          authors.includes(q) ||
          item.type.toLowerCase().includes(q) ||
          (item.journal || '').toLowerCase().includes(q) ||
          (item.doi || '').toLowerCase().includes(q) ||
          (item.categories || []).some((category) =>
            category.toLowerCase().includes(q)
          )
        );
      })
      .sort((a, b) => b.year - a.year || a.title.localeCompare(b.title));
  }, [
    publications,
    searchTerm,
    statusFilter,
    typeFilter,
    featuredFilter,
    yearFilter,
  ]);

  const stats = useMemo(() => {
    const published = publications.filter((item) => item.isPublished !== false).length;
    const featured = publications.filter((item) => item.isFeatured).length;
    const years = new Set(publications.map((item) => item.year)).size;
    return {
      total: publications.length,
      published,
      featured,
      years,
    };
  }, [publications]);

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
              <FileText className="h-3.5 w-3.5" />
              Research
            </div>
            <h1 className="text-3xl font-bold text-gray-900">Publications</h1>
            <p className="mt-1 text-sm text-gray-500">
              Browse research outputs by type, year, and publication status
            </p>
          </div>
          <div className="inline-flex h-11 shrink-0 items-center gap-2 rounded-lg border border-[#cfe8d8] bg-emerald-50 px-4 text-sm font-semibold text-emerald-800">
            <FileText className="h-4 w-4" />
            {stats.published.toLocaleString()} published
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
              Published
            </p>
            <p className="mt-1 text-2xl font-bold text-gray-900">{stats.published}</p>
          </div>
          <div className="rounded-2xl border border-[#e5f3ea] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Featured
            </p>
            <p className="mt-1 text-2xl font-bold text-gray-900">{stats.featured}</p>
          </div>
          <div className="rounded-2xl border border-[#e5f3ea] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Years
            </p>
            <p className="mt-1 text-2xl font-bold text-gray-900">{stats.years}</p>
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-3 rounded-2xl border border-[#e5f3ea] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search title, authors, journal, DOI, or category..."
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
              className="h-11 max-w-[200px] rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm text-gray-800 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
            >
              <option value="ALL">All types</option>
              {CONTENT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
            <select
              value={yearFilter}
              onChange={(event) => setYearFilter(event.target.value)}
              className="h-11 rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm text-gray-800 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
            >
              <option value="ALL">All years</option>
              {yearOptions.map((year) => (
                <option key={year} value={String(year)}>
                  {year}
                </option>
              ))}
            </select>
            <select
              value={featuredFilter}
              onChange={(event) => setFeaturedFilter(event.target.value)}
              className="h-11 rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm text-gray-800 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
            >
              {FEATURED_OPTIONS.map((option) => (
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
          ) : filtered.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50">
                <FileText className="h-7 w-7 text-emerald-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900">No publications found</h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
                Try clearing search or changing the type, year, and status filters.
              </p>
            </div>
          ) : (
            <div className="min-w-0 overflow-x-auto">
              <table className="w-full min-w-[1000px] text-left">
                <thead>
                  <tr className="border-b border-[#e5f3ea] bg-[#f7fbf8]">
                    <th className="px-5 py-3.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                      Publication
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                      Type
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                      Year
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                      Status
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                      Views
                    </th>
                    <th className="px-5 py-3.5 text-right text-xs font-semibold tracking-wide text-gray-500 uppercase">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef6f1]">
                  {filtered.map((item) => (
                    <tr key={item.id} className="hover:bg-[#f7fbf8]/70">
                      <td className="px-5 py-4">
                        <div className="min-w-0">
                          <p className="line-clamp-2 font-semibold text-gray-900">
                            {item.title}
                          </p>
                          <p className="mt-0.5 line-clamp-1 text-xs text-gray-500">
                            {formatAuthorNames(item.authors || []) || 'No authors listed'}
                          </p>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${typeTone(
                            item.type
                          )}`}
                        >
                          {item.type}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-700">{item.year}</td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap gap-1.5">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${
                              item.isPublished === false
                                ? 'bg-rose-50 text-rose-700 ring-rose-100'
                                : 'bg-emerald-50 text-emerald-700 ring-emerald-100'
                            }`}
                          >
                            {item.isPublished === false ? 'Draft' : 'Published'}
                          </span>
                          {item.isFeatured ? (
                            <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 ring-1 ring-amber-100">
                              Featured
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-600">
                        {(item.views ?? 0).toLocaleString()}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => setSelected(item)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#cfe8d8] text-gray-500 hover:bg-emerald-50 hover:text-emerald-700"
                            title="View publication"
                            aria-label={`View ${item.title}`}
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
            Showing {filtered.length} of {publications.length} publications
          </div>
        </div>
      </div>

      {selected ? (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#e5f3ea] bg-white shadow-xl">
            <div className="flex items-start justify-between border-b border-[#e5f3ea] px-6 py-4">
              <div className="min-w-0 pr-4">
                <h2 className="text-lg font-bold text-gray-900">{selected.title}</h2>
                <p className="mt-1 text-sm text-gray-500">
                  {formatAuthorNames(selected.authors || []) || 'No authors listed'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5 px-6 py-5">
              <div className="flex flex-wrap gap-2">
                <span
                  className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${typeTone(
                    selected.type
                  )}`}
                >
                  {selected.type}
                </span>
                <span
                  className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${
                    selected.isPublished === false
                      ? 'bg-rose-50 text-rose-700 ring-rose-100'
                      : 'bg-emerald-50 text-emerald-700 ring-emerald-100'
                  }`}
                >
                  {selected.isPublished === false ? 'Draft' : 'Published'}
                </span>
                {selected.isFeatured ? (
                  <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 ring-1 ring-amber-100">
                    Featured
                  </span>
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3">
                  <p className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    Year
                  </p>
                  <p className="mt-1 text-sm text-gray-900">{selected.year}</p>
                </div>
                <div className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3">
                  <p className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    Center
                  </p>
                  <p className="mt-1 text-sm text-gray-900">{selected.center || '—'}</p>
                </div>
                <div className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3">
                  <p className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    Journal
                  </p>
                  <p className="mt-1 text-sm text-gray-900">{selected.journal || '—'}</p>
                </div>
                <div className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3">
                  <p className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    Views
                  </p>
                  <p className="mt-1 text-sm text-gray-900">
                    {(selected.views ?? 0).toLocaleString()}
                  </p>
                </div>
                <div className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3 sm:col-span-2">
                  <p className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    DOI
                  </p>
                  <p className="mt-1 break-all text-sm text-gray-900">
                    {selected.doi || '—'}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
                  Abstract
                </p>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-gray-700">
                  {selected.abstract || 'No abstract provided.'}
                </p>
              </div>

              {(selected.categories || []).length > 0 ? (
                <div>
                  <p className="mb-2 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    Categories
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {selected.categories.map((category) => (
                      <span
                        key={category}
                        className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-800"
                      >
                        {category}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}

              {selected.sourceUrl ? (
                <div>
                  <p className="mb-2 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    Source
                  </p>
                  <a
                    href={selected.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex break-all text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                  >
                    {selected.sourceUrl}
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
