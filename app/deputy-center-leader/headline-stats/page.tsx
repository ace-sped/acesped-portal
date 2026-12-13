'use client';

import React, { useEffect, useState } from 'react';
import DeputyCenterLeaderLayout from '../components/DeputyCenterLeaderLayout';
import {
  Award,
  BarChart3,
  Globe,
  Loader2,
  Microscope,
  Save,
  Users,
} from 'lucide-react';

import PageLoader from '@/app/components/shared/PageLoader';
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

export default function HeadlineStatsPage() {
  const [stats, setStats] = useState<HeadlineStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 4000);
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

  return (
    <DeputyCenterLeaderLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
              <BarChart3 className="h-3.5 w-3.5" />
              Public site
            </div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">
              Headline Stats
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-gray-500 dark:text-gray-400">
              Update the four figures shown in the homepage hero strip and on the About page.
            </p>
          </div>
          <button
            type="submit"
            form="headline-stats-form"
            disabled={loading || saving || !stats.length}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? 'Saving...' : 'Save changes'}
          </button>
        </div>

        {message && (
          <div
            className={`rounded-xl border px-4 py-3 text-sm ${
              message.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-900/20 dark:text-emerald-200'
                : 'border-red-200 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-900/20 dark:text-red-200'
            }`}
          >
            {message.text}
          </div>
        )}

        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-gradient-to-br from-gray-900 via-emerald-950 to-gray-900 text-white shadow-sm dark:border-gray-700">
          <div className="border-b border-white/10 px-5 py-3 text-xs font-semibold uppercase tracking-wide text-emerald-300/90">
            Live preview
          </div>
          <div className="grid grid-cols-2 gap-4 px-5 py-5 sm:grid-cols-4">
            {(stats.length
              ? stats
              : [
                  { id: '1', key: 'students-enrolled', label: 'Students Enrolled', value: '—' },
                  { id: '2', key: 'resource-persons', label: 'Number of Resource Persons', value: '—' },
                  { id: '3', key: 'research-projects', label: 'Research Projects', value: '—' },
                  { id: '4', key: 'global-partners', label: 'Global Partners', value: '—' },
                ]
            ).map((stat) => {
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

        {loading ? (
          <div className="flex min-h-[240px] items-center justify-center rounded-2xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
            <PageLoader />
          </div>
        ) : (
          <form id="headline-stats-form" onSubmit={(event) => void handleSave(event)}>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {stats.map((stat) => {
                const Icon = ICON_BY_KEY[stat.key] || BarChart3;
                return (
                  <div
                    key={stat.id}
                    className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-900"
                  >
                    <div className="mb-4 flex items-start gap-3">
                      <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <h2 className="text-base font-semibold text-gray-900 dark:text-white">
                          {stat.label || 'Statistic'}
                        </h2>
                        <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                          {DESCRIPTION_BY_KEY[stat.key] || 'Displayed on public pages.'}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <label className="block text-sm font-semibold text-gray-900 dark:text-white">
                        Value
                        <input
                          value={stat.value}
                          onChange={(event) => updateStat(stat.id, 'value', event.target.value)}
                          placeholder="e.g. 401+"
                          className="mt-1 h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                        />
                      </label>
                      <label className="block text-sm font-semibold text-gray-900 dark:text-white">
                        Label
                        <input
                          value={stat.label}
                          onChange={(event) => updateStat(stat.id, 'label', event.target.value)}
                          placeholder="e.g. Students Enrolled"
                          className="mt-1 h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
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
    </DeputyCenterLeaderLayout>
  );
}
