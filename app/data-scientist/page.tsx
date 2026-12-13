'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  GraduationCap,
  Loader2,
  PieChart,
  Receipt,
  TrendingUp,
  Users,
} from 'lucide-react';
import PageLoader from '@/app/components/shared/PageLoader';
import RoleLayout from '../components/shared/RoleLayout';

type ChartItem = {
  label: string;
  count: number;
  percent: number;
};

type HeadlineStat = {
  key: string;
  label: string;
  value: string;
};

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

const EMPTY_STATS: StatsPayload = {
  students: 0,
  activeStudents: 0,
  applicants: 0,
  approvedApplicants: 0,
  programs: 0,
  schoolFeePaid: 0,
  acceptanceFeePaid: 0,
  recentStudents: 0,
  recentApplicants: 0,
  schoolFeePaidRate: 0,
  acceptanceFeePaidRate: 0,
  approvalRate: 0,
};

function formatNumber(value: number) {
  return value.toLocaleString();
}

export default function DataScientistDashboard() {
  const [stats, setStats] = useState<StatsPayload>(EMPTY_STATS);
  const [applicationsByType, setApplicationsByType] = useState<ChartItem[]>([]);
  const [studentsByType, setStudentsByType] = useState<ChartItem[]>([]);
  const [headlineStats, setHeadlineStats] = useState<HeadlineStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState('');

  useEffect(() => {
    setCurrentTime(new Date().toLocaleTimeString());
    void fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/data-scientist/stats');
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to load analytics');
      }
      setStats(data.stats || EMPTY_STATS);
      setApplicationsByType(data.charts?.applicationsByType || []);
      setStudentsByType(data.charts?.studentsByType || []);
      setHeadlineStats(data.headlineStats || []);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  const kpiCards = useMemo(
    () => [
      {
        title: 'Students enrolled',
        value: stats.students,
        hint: `${stats.activeStudents} active`,
        icon: GraduationCap,
      },
      {
        title: 'Applications',
        value: stats.applicants,
        hint: `${stats.approvalRate}% approved`,
        icon: ClipboardList,
      },
      {
        title: 'Active programs',
        value: stats.programs,
        hint: 'Catalog programmes',
        icon: BarChart3,
      },
      {
        title: 'School fees paid',
        value: stats.schoolFeePaid,
        hint: `${stats.schoolFeePaidRate}% of students`,
        icon: Receipt,
      },
    ],
    [stats]
  );

  return (
    <RoleLayout
      rolePath="data-scientist"
      roleDisplayName="Data Scientist"
      roleColor="teal"
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-emerald-700">
              <PieChart className="h-3.5 w-3.5" />
              Analytics
            </div>
            <h1 className="text-3xl font-bold text-gray-900">Data Scientist Dashboard</h1>
            <p className="mt-1 max-w-2xl text-sm text-gray-500">
              Portal enrolment, admissions, and fee payment signals at a glance
            </p>
          </div>
          <button
            type="button"
            onClick={() => void fetchAnalytics()}
            disabled={loading}
            className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#cfe8d8] bg-white px-4 text-sm font-semibold text-emerald-800 hover:bg-[#f7fbf8] disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Activity className="h-4 w-4" />}
            Refresh
          </button>
        </div>

        {error ? (
          <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</div>
        ) : null}

        {loading ? (
          <div className="flex min-h-[320px] items-center justify-center rounded-2xl border border-[#e5f3ea] bg-white">
            <PageLoader />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {kpiCards.map((card) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.title}
                    className="rounded-2xl border border-[#e5f3ea] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                          {card.title}
                        </p>
                        <p className="mt-2 text-3xl font-bold text-gray-900">
                          {formatNumber(card.value)}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">{card.hint}</p>
                      </div>
                      <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                        <Icon className="h-5 w-5" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
              <div className="overflow-hidden rounded-2xl border border-[#e5f3ea] bg-gradient-to-br from-gray-900 via-emerald-950 to-gray-900 text-white shadow-[0_1px_2px_rgba(16,24,40,0.04)] xl:col-span-1">
                <div className="border-b border-white/10 px-5 py-3 text-xs font-semibold uppercase tracking-wide text-emerald-300/90">
                  30-day movement
                </div>
                <div className="space-y-4 px-5 py-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-300">New students</p>
                      <p className="mt-1 text-2xl font-bold">{formatNumber(stats.recentStudents)}</p>
                    </div>
                    <TrendingUp className="h-5 w-5 text-emerald-400" />
                  </div>
                  <div className="flex items-center justify-between border-t border-white/10 pt-4">
                    <div>
                      <p className="text-sm text-gray-300">New applications</p>
                      <p className="mt-1 text-2xl font-bold">
                        {formatNumber(stats.recentApplicants)}
                      </p>
                    </div>
                    <Users className="h-5 w-5 text-emerald-400" />
                  </div>
                  <div className="flex items-center justify-between border-t border-white/10 pt-4">
                    <div>
                      <p className="text-sm text-gray-300">Acceptance fees paid</p>
                      <p className="mt-1 text-2xl font-bold">
                        {formatNumber(stats.acceptanceFeePaid)}
                      </p>
                    </div>
                    <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-[#e5f3ea] bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] xl:col-span-2">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-gray-900">
                      Applications by programme type
                    </h2>
                    <p className="text-xs text-gray-500">Share of submitted applications</p>
                  </div>
                  <BarChart3 className="h-5 w-5 text-emerald-600" />
                </div>
                {applicationsByType.length === 0 ? (
                  <p className="py-10 text-center text-sm text-gray-500">No application data yet</p>
                ) : (
                  <div className="space-y-3">
                    {applicationsByType.map((item) => (
                      <div key={item.label}>
                        <div className="mb-1 flex items-center justify-between text-sm">
                          <span className="font-medium text-gray-800">{item.label}</span>
                          <span className="font-mono text-gray-500">{formatNumber(item.count)}</span>
                        </div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-[#eef6f1]">
                          <div
                            className="h-full rounded-full bg-emerald-500"
                            style={{ width: `${Math.max(item.percent, 4)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded-2xl border border-[#e5f3ea] bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                <div className="mb-4">
                  <h2 className="text-base font-semibold text-gray-900">Students by type</h2>
                  <p className="text-xs text-gray-500">Enrolled student distribution</p>
                </div>
                {studentsByType.length === 0 ? (
                  <p className="py-10 text-center text-sm text-gray-500">No student data yet</p>
                ) : (
                  <div className="space-y-3">
                    {studentsByType.map((item) => (
                      <div key={item.label}>
                        <div className="mb-1 flex items-center justify-between text-sm">
                          <span className="font-medium text-gray-800">{item.label}</span>
                          <span className="font-mono text-gray-500">{formatNumber(item.count)}</span>
                        </div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-[#eef6f1]">
                          <div
                            className="h-full rounded-full bg-teal-500"
                            style={{ width: `${Math.max(item.percent, 4)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-[#e5f3ea] bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                <div className="mb-4">
                  <h2 className="text-base font-semibold text-gray-900">Public headline stats</h2>
                  <p className="text-xs text-gray-500">Figures currently shown on the public site</p>
                </div>
                {headlineStats.length === 0 ? (
                  <p className="py-10 text-center text-sm text-gray-500">No headline stats configured</p>
                ) : (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {headlineStats.map((stat) => (
                      <div
                        key={stat.key}
                        className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3"
                      >
                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                          {stat.label}
                        </p>
                        <p className="mt-1 text-xl font-bold text-gray-900">{stat.value}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-[#e5f3ea] bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
              <h2 className="mb-4 text-base font-semibold text-gray-900">Quick links</h2>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <Link
                  href="/data-scientist/reports"
                  className="group flex items-start justify-between rounded-xl border border-[#e5f3ea] px-4 py-3 hover:bg-[#f7fbf8]"
                >
                  <div>
                    <p className="font-semibold text-gray-900">Reports</p>
                    <p className="mt-0.5 text-xs text-gray-500">Open reporting workspace</p>
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-emerald-600 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>
                <Link
                  href="/data-scientist/headline-stats"
                  className="group flex items-start justify-between rounded-xl border border-[#e5f3ea] px-4 py-3 hover:bg-[#f7fbf8]"
                >
                  <div>
                    <p className="font-semibold text-gray-900">Headline stats</p>
                    <p className="mt-0.5 text-xs text-gray-500">Edit public site figures</p>
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-emerald-600 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>
                <Link
                  href="/data-scientist/profile"
                  className="group flex items-start justify-between rounded-xl border border-[#e5f3ea] px-4 py-3 hover:bg-[#f7fbf8]"
                >
                  <div>
                    <p className="font-semibold text-gray-900">Profile</p>
                    <p className="mt-0.5 text-xs text-gray-500">Account and preferences</p>
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-emerald-600 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>
              </div>
            </div>
          </>
        )}

        {currentTime ? (
          <p className="text-center text-xs text-gray-400">Last updated: {currentTime}</p>
        ) : null}
      </div>
    </RoleLayout>
  );
}
