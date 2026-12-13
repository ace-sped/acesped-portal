'use client';

import React, { useEffect, useState } from 'react';
import {
  Download,
  FileText,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import PageLoader from '@/app/components/shared/PageLoader';
import RoleLayout from '../../components/shared/RoleLayout';

type StatsPayload = {
  students: number;
  activeStudents: number;
  applicants: number;
  approvedApplicants: number;
  programs: number;
  schoolFeePaid: number;
  acceptanceFeePaid: number;
  recentStudents: number;
  recentApplicants: number;
  schoolFeePaidRate: number;
  acceptanceFeePaidRate: number;
  approvalRate: number;
};

type ChartItem = { label: string; count: number };

export default function DataScientistReportsPage() {
  const [stats, setStats] = useState<StatsPayload | null>(null);
  const [applicationsByType, setApplicationsByType] = useState<ChartItem[]>([]);
  const [studentsByType, setStudentsByType] = useState<ChartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/data-scientist/stats');
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to load report data');
      }
      setStats(data.stats || null);
      setApplicationsByType(data.charts?.applicationsByType || []);
      setStudentsByType(data.charts?.studentsByType || []);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Failed to load report data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const exportCsv = () => {
    if (!stats) return;
    const rows: string[][] = [
      ['Metric', 'Value'],
      ['Students enrolled', String(stats.students)],
      ['Active students', String(stats.activeStudents)],
      ['Applications', String(stats.applicants)],
      ['Approved applications', String(stats.approvedApplicants)],
      ['Approval rate %', String(stats.approvalRate)],
      ['Active programs', String(stats.programs)],
      ['School fees paid', String(stats.schoolFeePaid)],
      ['School fee paid rate %', String(stats.schoolFeePaidRate)],
      ['Acceptance fees paid', String(stats.acceptanceFeePaid)],
      ['Acceptance fee paid rate %', String(stats.acceptanceFeePaidRate)],
      ['New students (30d)', String(stats.recentStudents)],
      ['New applications (30d)', String(stats.recentApplicants)],
      [],
      ['Applications by type', 'Count'],
      ...applicationsByType.map((item) => [item.label, String(item.count)]),
      [],
      ['Students by type', 'Count'],
      ...studentsByType.map((item) => [item.label, String(item.count)]),
    ];

    const csv = rows
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ace-sped-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <RoleLayout
      rolePath="data-scientist"
      roleDisplayName="Data Scientist"
      roleColor="teal"
    >
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-emerald-700">
              <FileText className="h-3.5 w-3.5" />
              Reports
            </div>
            <h1 className="text-3xl font-bold text-gray-900">Analytics reports</h1>
            <p className="mt-1 text-sm text-gray-500">
              Export current portal enrolment and admissions metrics
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void load()}
              disabled={loading}
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#cfe8d8] bg-white px-4 text-sm font-semibold text-emerald-800 hover:bg-[#f7fbf8] disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
              Refresh
            </button>
            <button
              type="button"
              onClick={exportCsv}
              disabled={loading || !stats}
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </button>
          </div>
        </div>

        {error ? (
          <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</div>
        ) : null}

        {loading || !stats ? (
          <div className="flex min-h-[240px] items-center justify-center rounded-2xl border border-[#e5f3ea] bg-white">
            <PageLoader />
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-[#e5f3ea] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-[#e5f3ea] bg-[#f7fbf8]">
                  <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Metric
                  </th>
                  <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Value
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef6f1] text-sm">
                {[
                  ['Students enrolled', stats.students],
                  ['Active students', stats.activeStudents],
                  ['Applications', stats.applicants],
                  ['Approved applications', stats.approvedApplicants],
                  ['Approval rate', `${stats.approvalRate}%`],
                  ['Active programs', stats.programs],
                  ['School fees paid', stats.schoolFeePaid],
                  ['School fee paid rate', `${stats.schoolFeePaidRate}%`],
                  ['Acceptance fees paid', stats.acceptanceFeePaid],
                  ['Acceptance fee paid rate', `${stats.acceptanceFeePaidRate}%`],
                  ['New students (30 days)', stats.recentStudents],
                  ['New applications (30 days)', stats.recentApplicants],
                ].map(([label, value]) => (
                  <tr key={String(label)}>
                    <td className="px-5 py-3 font-medium text-gray-800">{label}</td>
                    <td className="px-5 py-3 font-mono text-gray-600">
                      {typeof value === 'number' ? value.toLocaleString() : value}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </RoleLayout>
  );
}
