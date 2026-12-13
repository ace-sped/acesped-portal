'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  Calendar,
  Check,
  ClipboardList,
  Download,
  FileText,
  GraduationCap,
  Loader2,
  TrendingUp,
  Users,
} from 'lucide-react';
import CenterLeaderLayout from '../components/CenterLeaderLayout';

type CenterLeaderStats = {
  totalUsers: number;
  activeUsers: number;
  lecturers: number;
  students: number;
  applicants: number;
  staff: number;
  recentActivity: number;
};

type GeneratedReport = {
  id: string;
  name: string;
  type: string;
  date: string;
  size: string;
  rangeLabel: string;
};

const DATE_RANGES = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'last7days', label: 'Last 7 days' },
  { value: 'last30days', label: 'Last 30 days' },
  { value: 'thismonth', label: 'This month' },
  { value: 'lastmonth', label: 'Last month' },
  { value: 'thisyear', label: 'This year' },
] as const;

const REPORT_TYPES = [
  {
    id: 'admissions',
    title: 'Admissions Overview',
    description: 'Applicant volume, programme mix, and admission exercise outcomes.',
    icon: ClipboardList,
    type: 'Admissions',
  },
  {
    id: 'students',
    title: 'Student Enrolment',
    description: 'Enrolled students by programme, session, and academic level.',
    icon: GraduationCap,
    type: 'Students',
  },
  {
    id: 'users',
    title: 'Portal Users',
    description: 'Staff, lecturers, and role distribution across the centre.',
    icon: Users,
    type: 'Users',
  },
  {
    id: 'activity',
    title: 'Centre Activity',
    description: 'Recent registrations and day-to-day portal activity trends.',
    icon: TrendingUp,
    type: 'Activity',
  },
  {
    id: 'academic',
    title: 'Academic Summary',
    description: 'Courses, programmes, and teaching capacity at a glance.',
    icon: BarChart3,
    type: 'Academic',
  },
  {
    id: 'fees',
    title: 'Fees Snapshot',
    description: 'Configured fee types and payment readiness for the period.',
    icon: FileText,
    type: 'Fees',
  },
] as const;

const INITIAL_REPORTS: GeneratedReport[] = [
  {
    id: '1',
    name: 'Admissions Overview - November 2025',
    type: 'Admissions',
    date: new Date().toISOString(),
    size: '2.1 MB',
    rangeLabel: 'Last 30 days',
  },
  {
    id: '2',
    name: 'Student Enrolment - October 2025',
    type: 'Students',
    date: new Date(Date.now() - 2592000000).toISOString(),
    size: '2.8 MB',
    rangeLabel: 'This month',
  },
  {
    id: '3',
    name: 'Centre Activity - Q4 2025',
    type: 'Activity',
    date: new Date(Date.now() - 5184000000).toISOString(),
    size: '1.6 MB',
    rangeLabel: 'This year',
  },
];

function formatDate(dateString: string) {
  const date = new Date(dateString);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${month}/${day}/${year}`;
}

function slugifyFileName(name: string) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function buildReportCsv(report: GeneratedReport, stats: CenterLeaderStats | null) {
  const rows: string[][] = [
    ['ACE-SPED Centre Report'],
    ['Report Name', report.name],
    ['Type', report.type],
    ['Date Range', report.rangeLabel],
    ['Generated At', new Date(report.date).toLocaleString()],
    [],
    ['Metric', 'Value'],
  ];

  if (stats) {
    rows.push(
      ['Applicants', String(stats.applicants)],
      ['Students', String(stats.students)],
      ['Lecturers', String(stats.lecturers)],
      ['Staff', String(stats.staff)],
      ['Total Users', String(stats.totalUsers)],
      ['Active Users', String(stats.activeUsers)],
      ['Recent Activity (24h)', String(stats.recentActivity)]
    );
  } else {
    rows.push(['Note', 'Live centre stats were unavailable when this report was generated.']);
  }

  rows.push(
    [],
    ['Section', 'Summary'],
    [
      report.type,
      `Snapshot for ${report.rangeLabel.toLowerCase()}. Values reflect centre portal counts at generation time.`,
    ]
  );

  return rows
    .map((row) =>
      row
        .map((cell) => {
          const value = String(cell ?? '');
          if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
          return value;
        })
        .join(',')
    )
    .join('\n');
}

function downloadTextFile(fileName: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  return blob.size;
}

export default function CenterLeaderReportsPage() {
  const [dateRange, setDateRange] = useState<(typeof DATE_RANGES)[number]['value']>('last30days');
  const [stats, setStats] = useState<CenterLeaderStats | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  const [recentReports, setRecentReports] = useState<GeneratedReport[]>(INITIAL_REPORTS);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 4000);
  };

  useEffect(() => {
    const loadStats = async () => {
      setLoadingStats(true);
      try {
        const response = await fetch('/api/center-leader/stats');
        const data = await response.json();
        if (data.success) setStats(data.stats);
      } catch (error) {
        console.error(error);
      } finally {
        setLoadingStats(false);
      }
    };
    void loadStats();
  }, []);

  const rangeLabel = useMemo(
    () => DATE_RANGES.find((item) => item.value === dateRange)?.label || 'Selected period',
    [dateRange]
  );

  const overviewStats = useMemo(() => {
    if (!stats) {
      return [
        { label: 'Applicants', value: '—' },
        { label: 'Students', value: '—' },
        { label: 'Lecturers', value: '—' },
        { label: 'Recent activity', value: '—' },
      ];
    }
    return [
      { label: 'Applicants', value: stats.applicants },
      { label: 'Students', value: stats.students },
      { label: 'Lecturers', value: stats.lecturers },
      { label: 'Recent activity', value: stats.recentActivity },
    ];
  }, [stats]);

  const handleGenerateReport = async (report: (typeof REPORT_TYPES)[number]) => {
    setGeneratingId(report.id);
    try {
      await new Promise((resolve) => setTimeout(resolve, 400));
      const now = new Date();
      const monthLabel = now.toLocaleString('en-US', { month: 'long', year: 'numeric' });
      const draft: GeneratedReport = {
        id: crypto.randomUUID(),
        name: `${report.title} - ${monthLabel}`,
        type: report.type,
        date: now.toISOString(),
        size: '—',
        rangeLabel,
      };
      const csv = buildReportCsv(draft, stats);
      const generated: GeneratedReport = {
        ...draft,
        size: formatFileSize(new Blob([csv]).size),
      };
      setRecentReports((current) => [generated, ...current]);
      showMessage('success', `${report.title} generated for ${rangeLabel.toLowerCase()}`);
    } catch (error) {
      console.error(error);
      showMessage('error', 'Failed to generate report');
    } finally {
      setGeneratingId(null);
    }
  };

  const handleDownload = (report: GeneratedReport) => {
    try {
      const csv = buildReportCsv(report, stats);
      const fileName = `${slugifyFileName(report.name) || 'ace-sped-report'}.csv`;
      const size = downloadTextFile(fileName, csv, 'text/csv;charset=utf-8');
      setRecentReports((current) =>
        current.map((item) =>
          item.id === report.id ? { ...item, size: formatFileSize(size) } : item
        )
      );
      showMessage('success', `Downloaded ${fileName}`);
    } catch (error) {
      console.error(error);
      showMessage('error', 'Failed to download report');
    }
  };

  return (
    <CenterLeaderLayout>
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Reports</h1>
            <p className="mt-1 text-sm text-gray-500">
              Generate admissions and academic activity reports for the centre
            </p>
          </div>
          <div className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm text-gray-700">
            <Calendar className="h-4 w-4 text-emerald-600" />
            <select
              value={dateRange}
              onChange={(event) =>
                setDateRange(event.target.value as (typeof DATE_RANGES)[number]['value'])
              }
              className="bg-transparent outline-none"
              aria-label="Report date range"
            >
              {DATE_RANGES.map((range) => (
                <option key={range.value} value={range.value}>
                  {range.label}
                </option>
              ))}
            </select>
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

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {overviewStats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-[#e5f3ea] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                {stat.label}
              </p>
              <p className="mt-1 text-2xl font-bold text-gray-900">
                {loadingStats ? (
                  <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
                ) : (
                  stat.value
                )}
              </p>
            </div>
          ))}
        </div>

        <div>
          <h2 className="mb-4 text-lg font-semibold text-gray-900">Generate report</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {REPORT_TYPES.map((report) => {
              const Icon = report.icon;
              const generating = generatingId === report.id;
              return (
                <div
                  key={report.id}
                  className="rounded-2xl border border-[#e5f3ea] bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
                >
                  <div className="mb-4 inline-flex rounded-xl bg-emerald-50 p-3 ring-1 ring-emerald-100">
                    <Icon className="h-5 w-5 text-emerald-700" />
                  </div>
                  <h3 className="text-base font-semibold text-gray-900">{report.title}</h3>
                  <p className="mt-1 text-sm text-gray-500">{report.description}</p>
                  <button
                    type="button"
                    disabled={generatingId !== null}
                    onClick={() => void handleGenerateReport(report)}
                    className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {generating ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <FileText className="h-4 w-4" />
                    )}
                    {generating ? 'Generating...' : 'Generate'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#e5f3ea] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          <div className="border-b border-[#e5f3ea] px-5 py-4">
            <h2 className="text-lg font-semibold text-gray-900">Recent reports</h2>
            <p className="mt-0.5 text-sm text-gray-500">
              Downloads are available for reports generated in this session
            </p>
          </div>

          {recentReports.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50">
                <FileText className="h-7 w-7 text-emerald-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900">No reports yet</h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
                Generate a report above to see it listed here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left">
                <thead>
                  <tr className="border-b border-[#e5f3ea] bg-[#f7fbf8]">
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Report
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Type
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Range
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Generated
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Size
                    </th>
                    <th className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef6f1]">
                  {recentReports.map((report) => (
                    <tr key={report.id} className="hover:bg-[#f7fbf8]/70">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50">
                            <FileText className="h-4 w-4 text-emerald-700" />
                          </div>
                          <span className="text-sm font-medium text-gray-900">{report.name}</span>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                          {report.type}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-sm text-gray-600">{report.rangeLabel}</td>
                      <td className="px-5 py-4 text-sm text-gray-600">{formatDate(report.date)}</td>
                      <td className="px-5 py-4 text-sm text-gray-600">{report.size}</td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => handleDownload(report)}
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-emerald-200 px-3 text-sm font-medium text-emerald-700 hover:bg-emerald-50"
                          >
                            <Download className="h-3.5 w-3.5" />
                            Download
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </CenterLeaderLayout>
  );
}
