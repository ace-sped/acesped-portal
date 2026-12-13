'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Eye,
  Filter,
  FlaskConical,
  MapPin,
  Search,
  Users,
  X,
} from 'lucide-react';
import PageLoader from '@/app/components/shared/PageLoader';
import RoleLayout from '../../../components/shared/RoleLayout';
import { asStringList } from '@/lib/laboratories-shared';

type Laboratory = {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string | null;
  color: string | null;
  image: string | null;
  equipment: unknown;
  researchAreas: unknown;
  capacity: string | null;
  location: string | null;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

const STATUS_OPTIONS = [
  { value: 'ALL', label: 'All statuses' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
] as const;

export default function DataScientistLaboratoriesPage() {
  const [laboratories, setLaboratories] = useState<Laboratory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ACTIVE');
  const [selected, setSelected] = useState<Laboratory | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setSearchTerm(searchInput.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    void fetchLaboratories();
  }, []);

  const fetchLaboratories = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/admin/laboratories?all=true');
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to load laboratories');
      }
      setLaboratories(Array.isArray(data.laboratories) ? data.laboratories : []);
    } catch (err) {
      console.error(err);
      setLaboratories([]);
      setError(err instanceof Error ? err.message : 'Failed to load laboratories');
    } finally {
      setLoading(false);
    }
  };

  const filtered = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return laboratories
      .filter((lab) => {
        if (statusFilter === 'ACTIVE' && !lab.isActive) return false;
        if (statusFilter === 'INACTIVE' && lab.isActive) return false;
        if (!q) return true;
        const equipment = asStringList(lab.equipment).join(' ').toLowerCase();
        const areas = asStringList(lab.researchAreas).join(' ').toLowerCase();
        return (
          lab.name.toLowerCase().includes(q) ||
          lab.slug.toLowerCase().includes(q) ||
          lab.description.toLowerCase().includes(q) ||
          (lab.location || '').toLowerCase().includes(q) ||
          (lab.capacity || '').toLowerCase().includes(q) ||
          equipment.includes(q) ||
          areas.includes(q)
        );
      })
      .sort(
        (a, b) =>
          a.displayOrder - b.displayOrder || a.name.localeCompare(b.name)
      );
  }, [laboratories, searchTerm, statusFilter]);

  const stats = useMemo(() => {
    const active = laboratories.filter((item) => item.isActive).length;
    const withLocation = laboratories.filter((item) => Boolean(item.location)).length;
    const equipmentCount = laboratories.reduce(
      (sum, item) => sum + asStringList(item.equipment).length,
      0
    );
    return {
      total: laboratories.length,
      active,
      withLocation,
      equipmentCount,
    };
  }, [laboratories]);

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
              <FlaskConical className="h-3.5 w-3.5" />
              Facilities
            </div>
            <h1 className="text-3xl font-bold text-gray-900">Laboratories</h1>
            <p className="mt-1 text-sm text-gray-500">
              Browse ACE-SPED research laboratories, equipment, and capacity
            </p>
          </div>
          <div className="inline-flex h-11 shrink-0 items-center gap-2 rounded-lg border border-[#cfe8d8] bg-emerald-50 px-4 text-sm font-semibold text-emerald-800">
            <FlaskConical className="h-4 w-4" />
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
              With location
            </p>
            <p className="mt-1 text-2xl font-bold text-gray-900">{stats.withLocation}</p>
          </div>
          <div className="rounded-2xl border border-[#e5f3ea] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Equipment items
            </p>
            <p className="mt-1 text-2xl font-bold text-gray-900">{stats.equipmentCount}</p>
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-3 rounded-2xl border border-[#e5f3ea] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search name, location, capacity, equipment, or research area..."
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
                <FlaskConical className="h-7 w-7 text-emerald-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900">No laboratories found</h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
                Try clearing search or changing the status filter.
              </p>
            </div>
          ) : (
            <div className="min-w-0 overflow-x-auto">
              <table className="w-full min-w-[960px] text-left">
                <thead>
                  <tr className="border-b border-[#e5f3ea] bg-[#f7fbf8]">
                    <th className="px-5 py-3.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                      Laboratory
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                      Location
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                      Capacity
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                      Equipment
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
                  {filtered.map((lab) => {
                    const equipmentCount = asStringList(lab.equipment).length;
                    return (
                      <tr key={lab.id} className="hover:bg-[#f7fbf8]/70">
                        <td className="px-5 py-4">
                          <div className="flex min-w-0 items-center gap-3">
                            {lab.image ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={lab.image}
                                alt={lab.name}
                                className="h-11 w-11 shrink-0 rounded-xl object-cover ring-2 ring-emerald-50"
                              />
                            ) : (
                              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
                                <FlaskConical className="h-5 w-5" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-gray-900">
                                {lab.name}
                              </p>
                              <p className="mt-0.5 line-clamp-1 text-xs text-gray-500">
                                {lab.description}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-sm text-gray-600">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                            {lab.location || '—'}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-sm text-gray-600">
                          <span className="inline-flex items-center gap-1">
                            <Users className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                            {lab.capacity || '—'}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-sm font-medium text-gray-800">
                          {equipmentCount}
                        </td>
                        <td className="px-4 py-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${
                              lab.isActive
                                ? 'bg-emerald-50 text-emerald-700 ring-emerald-100'
                                : 'bg-rose-50 text-rose-700 ring-rose-100'
                            }`}
                          >
                            {lab.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => setSelected(lab)}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#cfe8d8] text-gray-500 hover:bg-emerald-50 hover:text-emerald-700"
                              title="View laboratory"
                              aria-label={`View ${lab.name}`}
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
            Showing {filtered.length} of {laboratories.length} laboratories
          </div>
        </div>
      </div>

      {selected ? (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#e5f3ea] bg-white shadow-xl">
            <div className="flex items-start justify-between border-b border-[#e5f3ea] px-6 py-4">
              <div className="flex min-w-0 items-center gap-4 pr-4">
                {selected.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={selected.image}
                    alt={selected.name}
                    className="h-14 w-14 shrink-0 rounded-xl object-cover ring-2 ring-emerald-50"
                  />
                ) : (
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
                    <FlaskConical className="h-6 w-6" />
                  </div>
                )}
                <div className="min-w-0">
                  <h2 className="text-lg font-bold text-gray-900">{selected.name}</h2>
                  <p className="mt-1 text-sm text-gray-500">
                    {selected.location || selected.slug}
                  </p>
                </div>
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
                  className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${
                    selected.isActive
                      ? 'bg-emerald-50 text-emerald-700 ring-emerald-100'
                      : 'bg-rose-50 text-rose-700 ring-rose-100'
                  }`}
                >
                  {selected.isActive ? 'Active' : 'Inactive'}
                </span>
                {selected.capacity ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700 ring-1 ring-sky-100">
                    <Users className="h-3 w-3" />
                    {selected.capacity}
                  </span>
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3">
                  <p className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    Location
                  </p>
                  <p className="mt-1 text-sm text-gray-900">
                    {selected.location || '—'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3">
                  <p className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    Capacity
                  </p>
                  <p className="mt-1 text-sm text-gray-900">
                    {selected.capacity || '—'}
                  </p>
                </div>
                <div className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3">
                  <p className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    Slug
                  </p>
                  <p className="mt-1 text-sm text-gray-900">{selected.slug}</p>
                </div>
                <div className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3">
                  <p className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    Display order
                  </p>
                  <p className="mt-1 text-sm text-gray-900">{selected.displayOrder}</p>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
                  Description
                </p>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-gray-700">
                  {selected.description || 'No description provided.'}
                </p>
              </div>

              {asStringList(selected.equipment).length > 0 ? (
                <div>
                  <p className="mb-2 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    Equipment
                  </p>
                  <ul className="space-y-1.5">
                    {asStringList(selected.equipment).map((item) => (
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

              {asStringList(selected.researchAreas).length > 0 ? (
                <div>
                  <p className="mb-2 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    Research areas
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {asStringList(selected.researchAreas).map((item) => (
                      <span
                        key={item}
                        className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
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
