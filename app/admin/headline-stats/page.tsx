'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Award,
  BarChart3,
  Check,
  Globe,
  Loader2,
  Microscope,
  Plus,
  Save,
  Users,
  X,
} from 'lucide-react';
import PageLoader from '@/app/components/shared/PageLoader';
import AdminLayout from '../components/AdminLayout';

type HeadlineStat = {
  id: string;
  key: string;
  label: string;
  value: string;
  displayOrder: number;
  isActive: boolean;
};

const ICON_BY_KEY: Record<string, React.ComponentType<{ className?: string }>> = {
  'students-enrolled': Users,
  'resource-persons': Award,
  'research-projects': Microscope,
  'global-partners': Globe,
};

const DESCRIPTION_BY_KEY: Record<string, string> = {
  'students-enrolled': 'Shown on the homepage hero and About page.',
  'resource-persons': 'Faculty, facilitators, and visiting experts.',
  'research-projects': 'Active and completed research activity.',
  'global-partners': 'Institutional and industry partnerships.',
};

const fieldClass =
  'mt-1 h-11 w-full rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100';

function slugifyKey(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

export default function AdminHeadlineStatsPage() {
  const [stats, setStats] = useState<HeadlineStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [adding, setAdding] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [addForm, setAddForm] = useState({
    label: '',
    value: '',
    key: '',
    keyTouched: false,
  });
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    window.setTimeout(() => setMessage(null), 4000);
  };

  const fetchStats = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/headline-stats?all=true');
      const data = await response.json();
      if (data.success) {
        setStats(data.stats || []);
      } else {
        showMessage('error', data.message || 'Failed to load headline stats');
      }
    } catch (error) {
      console.error(error);
      showMessage('error', 'Failed to load headline stats');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchStats();
  }, []);

  const updateStat = (id: string, field: 'label' | 'value', value: string) => {
    setStats((current) =>
      current.map((stat) => (stat.id === id ? { ...stat, [field]: value } : stat))
    );
  };

  const openAddModal = () => {
    setAddForm({ label: '', value: '', key: '', keyTouched: false });
    setShowAddModal(true);
  };

  const handleAddLabelChange = (label: string) => {
    setAddForm((current) => ({
      ...current,
      label,
      key: current.keyTouched ? current.key : slugifyKey(label),
    }));
  };

  const handleAddStat = async (event: React.FormEvent) => {
    event.preventDefault();
    const label = addForm.label.trim();
    const value = addForm.value.trim();
    const key = slugifyKey(addForm.key || label);

    if (!label || !value || !key) {
      showMessage('error', 'Label, value, and key are required');
      return;
    }

    setAdding(true);
    try {
      const response = await fetch('/api/headline-stats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ label, value, key, isActive: true }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to add statistic');
      }
      setStats(data.stats || []);
      setShowAddModal(false);
      setAddForm({ label: '', value: '', key: '', keyTouched: false });
      showMessage('success', 'Statistic added');
    } catch (error) {
      console.error(error);
      showMessage(
        'error',
        error instanceof Error ? error.message : 'Failed to add statistic'
      );
    } finally {
      setAdding(false);
    }
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();

    const invalid = stats.find((stat) => !stat.label.trim() || !stat.value.trim());
    if (invalid) {
      showMessage('error', 'Each statistic needs both a label and a value');
      return;
    }

    setSaving(true);
    try {
      const response = await fetch('/api/headline-stats', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stats: stats.map((stat) => ({
            id: stat.id,
            label: stat.label.trim(),
            value: stat.value.trim(),
            displayOrder: stat.displayOrder,
            isActive: stat.isActive,
          })),
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to save headline stats');
      }
      setStats(data.stats || []);
      showMessage('success', 'Headline stats updated');
    } catch (error) {
      console.error(error);
      showMessage(
        'error',
        error instanceof Error ? error.message : 'Failed to save headline stats'
      );
    } finally {
      setSaving(false);
    }
  };

  const previewStats =
    stats.length > 0
      ? stats
      : [
          { id: '1', key: 'students-enrolled', label: 'Students Enrolled', value: '—' },
          { id: '2', key: 'resource-persons', label: 'Number of Resource Persons', value: '—' },
          { id: '3', key: 'research-projects', label: 'Research Projects', value: '—' },
          { id: '4', key: 'global-partners', label: 'Global Partners', value: '—' },
        ];

  return (
    <AdminLayout>
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-emerald-700">
              <BarChart3 className="h-3.5 w-3.5" />
              Public site
            </div>
            <h1 className="text-3xl font-bold text-gray-900">Headline Stats</h1>
            <p className="mt-1 max-w-2xl text-sm text-gray-500">
              Manage the figures shown in the homepage hero strip and on the About page
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openAddModal}
              disabled={loading || adding}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-[#cfe8d8] bg-white px-5 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              Add stat
            </button>
            <button
              type="submit"
              form="admin-headline-stats-form"
              disabled={loading || saving || !stats.length}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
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

        <div className="overflow-hidden rounded-2xl border border-[#e5f3ea] bg-gradient-to-br from-gray-900 via-emerald-950 to-gray-900 text-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          <div className="border-b border-white/10 px-5 py-3 text-xs font-semibold uppercase tracking-wide text-emerald-300/90">
            Live preview
          </div>
          <div className="grid grid-cols-2 gap-4 px-5 py-5 sm:grid-cols-4">
            {previewStats.map((stat) => {
              const Icon = ICON_BY_KEY[stat.key] || BarChart3;
              return (
                <div key={stat.id} className="flex items-start gap-2.5">
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <div>
                    <p className="text-sm font-bold leading-none text-white">
                      {stat.value || '—'}
                    </p>
                    <p className="mt-1 text-[11px] leading-snug text-gray-400">
                      {stat.label || 'Untitled'}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#e5f3ea] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Statistics
            </p>
            <p className="mt-1 text-2xl font-bold text-gray-900">{stats.length || 0}</p>
          </div>
          <div className="rounded-2xl border border-[#e5f3ea] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Active</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">
              {stats.filter((stat) => stat.isActive).length || '—'}
            </p>
          </div>
          <div className="rounded-2xl border border-[#e5f3ea] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Surfaces
            </p>
            <p className="mt-1 text-2xl font-bold text-gray-900">Home · About</p>
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-[240px] items-center justify-center rounded-2xl border border-[#e5f3ea] bg-white">
            <PageLoader />
          </div>
        ) : (
          <form
            id="admin-headline-stats-form"
            onSubmit={(event) => void handleSave(event)}
          >
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {stats.map((stat) => {
                const Icon = ICON_BY_KEY[stat.key] || BarChart3;
                return (
                  <div
                    key={stat.id}
                    className="rounded-2xl border border-[#e5f3ea] bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
                  >
                    <div className="mb-4 flex items-start gap-3">
                      <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <h2 className="text-base font-semibold text-gray-900">
                          {stat.label || 'Statistic'}
                        </h2>
                        <p className="mt-0.5 text-xs text-gray-500">
                          {DESCRIPTION_BY_KEY[stat.key] ||
                            `Key: ${stat.key} · Displayed on public pages.`}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <label className="block text-sm font-semibold text-gray-900">
                        Value
                        <input
                          value={stat.value}
                          onChange={(event) =>
                            updateStat(stat.id, 'value', event.target.value)
                          }
                          placeholder="e.g. 401+"
                          className={fieldClass}
                        />
                      </label>
                      <label className="block text-sm font-semibold text-gray-900">
                        Label
                        <input
                          value={stat.label}
                          onChange={(event) =>
                            updateStat(stat.id, 'label', event.target.value)
                          }
                          placeholder="e.g. Students Enrolled"
                          className={fieldClass}
                        />
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          </form>
        )}
      </div>

      {showAddModal ? (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#e5f3ea] bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#e5f3ea] px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Add statistic</h2>
                <p className="text-sm text-gray-500">
                  Create a new figure for the public site
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={(event) => void handleAddStat(event)} className="space-y-4 px-6 py-5">
              <label className="block text-sm font-semibold text-gray-900">
                Label
                <input
                  value={addForm.label}
                  onChange={(event) => handleAddLabelChange(event.target.value)}
                  placeholder="e.g. Alumni Network"
                  required
                  className={fieldClass}
                />
              </label>
              <label className="block text-sm font-semibold text-gray-900">
                Value
                <input
                  value={addForm.value}
                  onChange={(event) =>
                    setAddForm((current) => ({ ...current, value: event.target.value }))
                  }
                  placeholder="e.g. 1,200+"
                  required
                  className={fieldClass}
                />
              </label>
              <label className="block text-sm font-semibold text-gray-900">
                Key
                <input
                  value={addForm.key}
                  onChange={(event) =>
                    setAddForm((current) => ({
                      ...current,
                      key: event.target.value,
                      keyTouched: true,
                    }))
                  }
                  placeholder="e.g. alumni-network"
                  required
                  className={fieldClass}
                />
                <span className="mt-1 block text-xs font-normal text-gray-500">
                  Unique identifier used internally. Auto-generated from the label.
                </span>
              </label>

              <div className="flex justify-end gap-2 border-t border-[#e5f3ea] pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  disabled={adding}
                  className="inline-flex h-11 items-center rounded-lg border border-gray-200 px-4 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adding}
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-emerald-600 px-5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {adding ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  {adding ? 'Adding...' : 'Add stat'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </AdminLayout>
  );
}
