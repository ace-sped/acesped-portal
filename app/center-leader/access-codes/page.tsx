'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Key,
  Loader2,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import PageLoader from '@/app/components/shared/PageLoader';
import CenterLeaderLayout from '../components/CenterLeaderLayout';

type AccessCode = {
  id: string;
  code: string;
  accessTo: string[];
  isActive: boolean;
  maxUses?: number | null;
  usageCount: number;
  createdAt: string;
};

type AccessCodeForm = {
  code: string;
  accessTo: string;
  maxUses: string;
};

const EMPTY_FORM: AccessCodeForm = {
  code: '',
  accessTo: '',
  maxUses: '',
};

const fieldClass =
  'mt-1 h-11 w-full rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100';

function parseAccessTo(value: string) {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function isMaxedOut(maxUses?: number | null, usageCount?: number) {
  if (!maxUses) return false;
  return (usageCount || 0) >= maxUses;
}

export default function CenterLeaderAccessCodesPage() {
  const [accessCodes, setAccessCodes] = useState<AccessCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [selected, setSelected] = useState<AccessCode | null>(null);
  const [form, setForm] = useState<AccessCodeForm>(EMPTY_FORM);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 4000);
  };

  const loadAccessCodes = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/project-access-codes');
      if (!response.ok) throw new Error('Failed to load access codes');
      const data = await response.json();
      setAccessCodes(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error(error);
      showMessage('error', error instanceof Error ? error.message : 'Failed to load access codes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAccessCodes();
  }, []);

  const filteredCodes = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return accessCodes.filter((item) => {
      const maxed = isMaxedOut(item.maxUses, item.usageCount);
      if (statusFilter === 'ACTIVE' && (!item.isActive || maxed)) return false;
      if (statusFilter === 'INACTIVE' && item.isActive) return false;
      if (statusFilter === 'MAXED' && !maxed) return false;
      if (!q) return true;
      return (
        item.code.toLowerCase().includes(q) ||
        item.accessTo.some((target) => target.toLowerCase().includes(q))
      );
    });
  }, [accessCodes, searchTerm, statusFilter]);

  const stats = useMemo(() => {
    const active = accessCodes.filter(
      (item) => item.isActive && !isMaxedOut(item.maxUses, item.usageCount)
    ).length;
    const maxed = accessCodes.filter((item) =>
      isMaxedOut(item.maxUses, item.usageCount)
    ).length;
    return [
      { label: 'Total codes', value: accessCodes.length },
      { label: 'Active', value: active },
      { label: 'Maxed out', value: maxed },
    ];
  }, [accessCodes]);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const createAccessCode = async (event: React.FormEvent) => {
    event.preventDefault();
    const accessTo = parseAccessTo(form.accessTo);
    if (!form.code.trim()) {
      showMessage('error', 'Access code is required');
      return;
    }
    if (accessTo.length === 0) {
      showMessage('error', 'Add at least one project ID');
      return;
    }

    setSaving(true);
    try {
      const response = await fetch('/api/project-access-codes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: form.code.trim(),
          accessTo,
          maxUses: form.maxUses ? Number.parseInt(form.maxUses, 10) : undefined,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || 'Failed to create access code');
      }
      showMessage('success', 'Access code created');
      setFormOpen(false);
      setForm(EMPTY_FORM);
      await loadAccessCodes();
    } catch (error) {
      console.error(error);
      showMessage(
        'error',
        error instanceof Error ? error.message : 'Failed to create access code'
      );
    } finally {
      setSaving(false);
    }
  };

  const toggleActiveStatus = async (item: AccessCode) => {
    try {
      const response = await fetch(`/api/project-access-codes/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !item.isActive }),
      });
      if (!response.ok) throw new Error('Failed to update access code');
      showMessage('success', item.isActive ? 'Access code deactivated' : 'Access code activated');
      await loadAccessCodes();
    } catch (error) {
      console.error(error);
      showMessage('error', 'Failed to update access code');
    }
  };

  const deleteAccessCode = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const response = await fetch(`/api/project-access-codes/${selected.id}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to delete access code');
      showMessage('success', 'Access code deleted');
      setDeleteOpen(false);
      setSelected(null);
      await loadAccessCodes();
    } catch (error) {
      console.error(error);
      showMessage('error', 'Failed to delete access code');
    } finally {
      setSaving(false);
    }
  };

  return (
    <CenterLeaderLayout>
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Access Codes</h1>
            <p className="mt-1 text-sm text-gray-500">
              Create and manage codes that unlock project viewing on the public site
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex h-11 items-center justify-center rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="mr-2 h-4 w-4" />
            Create code
          </button>
        </div>

        {message ? (
          <div
            className={`flex items-center rounded-xl px-4 py-3 text-sm ${
              message.type === 'success'
                ? 'bg-emerald-50 text-emerald-800'
                : 'bg-rose-50 text-rose-800'
            }`}
          >
            {message.type === 'success' ? (
              <Check className="mr-2 h-5 w-5 shrink-0" />
            ) : (
              <AlertCircle className="mr-2 h-5 w-5 shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-[#e5f3ea] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                {stat.label}
              </p>
              <p className="mt-1 text-2xl font-bold text-gray-900">{stat.value}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-3 rounded-2xl border border-[#e5f3ea] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search code or project ID..."
              className="h-11 w-full rounded-lg border border-[#cfe8d8] bg-white pl-10 pr-3 text-sm outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="h-11 rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
          >
            <option value="ALL">All status</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="MAXED">Maxed out</option>
          </select>
        </div>

        {loading ? (
          <div className="flex items-center justify-center rounded-2xl border border-dashed border-[#cfe8d8] bg-white py-20">
            <PageLoader />
          </div>
        ) : filteredCodes.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#cfe8d8] bg-white px-6 py-16 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50">
              <Key className="h-7 w-7 text-emerald-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900">No access codes found</h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
              Create a code to grant visitors access to selected projects.
            </p>
            <button
              type="button"
              onClick={openCreate}
              className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              Create code
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredCodes.map((item) => {
              const maxed = isMaxedOut(item.maxUses, item.usageCount);
              const invalid = !item.isActive || maxed;

              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] ${
                    invalid ? 'border-rose-200 opacity-80' : 'border-[#e5f3ea]'
                  }`}
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1 space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <code className="font-mono text-lg font-semibold text-emerald-700">
                          {item.code}
                        </code>
                        {!item.isActive ? (
                          <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-500">
                            Inactive
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                            Active
                          </span>
                        )}
                        {maxed ? (
                          <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
                            Max uses reached
                          </span>
                        ) : null}
                      </div>

                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                          Access to
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {item.accessTo.length > 0 ? (
                            item.accessTo.map((target) => (
                              <span
                                key={target}
                                className="rounded-md border border-[#cfe8d8] bg-[#f7fbf8] px-2 py-0.5 font-mono text-xs text-gray-700"
                              >
                                {target}
                              </span>
                            ))
                          ) : (
                            <span className="text-sm italic text-gray-500">
                              No projects specified
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 text-sm text-gray-500">
                        <Users className="h-3.5 w-3.5" />
                        <span>
                          Used {item.usageCount}
                          {item.maxUses ? ` / ${item.maxUses}` : ' (unlimited)'}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={() => void toggleActiveStatus(item)}
                        className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium ${
                          item.isActive
                            ? 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                            : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                        }`}
                      >
                        {item.isActive ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Active
                          </>
                        ) : (
                          <>
                            <X className="h-3.5 w-3.5" />
                            Inactive
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelected(item);
                          setDeleteOpen(true);
                        }}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-rose-200 text-rose-500 hover:bg-rose-50"
                        aria-label={`Delete ${item.code}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {formOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={(event) => void createAccessCode(event)}
            className="flex w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#e5f3ea] px-6 py-5">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Create access code</h2>
                <p className="mt-1 text-sm text-gray-500">
                  Codes unlock selected projects for visitors who enter them.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFormOpen(false);
                  setForm(EMPTY_FORM);
                }}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 px-6 py-5">
              <label className="block text-sm font-semibold text-gray-900">
                Access code
                <input
                  required
                  value={form.code}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, code: event.target.value }))
                  }
                  placeholder="e.g. INNOV2024"
                  className={fieldClass}
                />
              </label>

              <label className="block text-sm font-semibold text-gray-900">
                Access to (project IDs)
                <input
                  required
                  value={form.accessTo}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, accessTo: event.target.value }))
                  }
                  placeholder="proj1, proj2, proj3"
                  className={fieldClass}
                />
                <p className="mt-1.5 text-[11px] font-normal text-gray-500">
                  Enter project IDs separated by commas.
                </p>
              </label>

              <label className="block text-sm font-semibold text-gray-900">
                Max uses
                <input
                  type="number"
                  min="1"
                  value={form.maxUses}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, maxUses: event.target.value }))
                  }
                  placeholder="Leave blank for unlimited"
                  className={fieldClass}
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 border-t border-[#e5f3ea] px-6 py-4">
              <button
                type="button"
                onClick={() => {
                  setFormOpen(false);
                  setForm(EMPTY_FORM);
                }}
                className="h-10 rounded-lg border border-gray-200 px-4 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                {saving ? 'Creating...' : 'Create code'}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {deleteOpen && selected ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-gray-900">Delete access code?</h2>
            <p className="mt-2 text-sm text-gray-500">
              This will permanently remove{' '}
              <code className="font-mono font-medium text-gray-800">{selected.code}</code>. Visitors
              will no longer be able to use it.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setDeleteOpen(false);
                  setSelected(null);
                }}
                className="h-10 rounded-lg border border-gray-200 px-4 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void deleteAccessCode()}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-rose-600 px-4 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Delete
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </CenterLeaderLayout>
  );
}
