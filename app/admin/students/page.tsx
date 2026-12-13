'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock3,
  ExternalLink,
  FileText,
  Filter,
  GraduationCap,
  Loader2,
  Mail,
  Receipt,
  Search,
  Users,
  X,
} from 'lucide-react';
import PageLoader from '@/app/components/shared/PageLoader';
import AdminLayout from '../components/AdminLayout';

type FeeTypeTab = 'SCHOOL' | 'ACCEPTANCE';

type PaymentRow = {
  id: string;
  approveId: string;
  feeType: FeeTypeTab;
  fullName: string;
  email: string;
  avatar: string | null;
  matricNumber: string | null;
  registrationNumber: string | null;
  applicationNumber: string | null;
  programTitle: string;
  programLevel: string | null;
  admissionSession: string;
  paymentReference: string | null;
  paidAt: string | null;
  evidenceUrl: string | null;
  evidenceKind: 'pdf' | 'image' | 'file' | null;
  paymentStatus: string;
  updatedAt: string;
};

type Stats = {
  total: number;
  paid: number;
  withEvidence: number;
  pendingReview: number;
};

const FEE_TYPE_TABS: { value: FeeTypeTab; label: string; description: string }[] = [
  {
    value: 'SCHOOL',
    label: 'School fee',
    description: 'Enrolled students with school fee payment slips',
  },
  {
    value: 'ACCEPTANCE',
    label: 'Acceptance fee',
    description: 'Applicants/students with acceptance fee payment slips',
  },
];

const STATUS_OPTIONS = [
  { value: 'EVIDENCE', label: 'With evidence' },
  { value: 'PENDING', label: 'Pending approval' },
  { value: 'PAID', label: 'Approved / paid' },
  { value: 'ALL', label: 'All submissions' },
] as const;

function paymentTone(status: string) {
  switch (status) {
    case 'PAID_WITH_EVIDENCE':
      return 'bg-emerald-50 text-emerald-700 ring-emerald-100';
    case 'PAID':
    case 'ONLINE_PAID':
      return 'bg-sky-50 text-sky-700 ring-sky-100';
    case 'EVIDENCE_PENDING':
      return 'bg-amber-50 text-amber-700 ring-amber-100';
    default:
      return 'bg-gray-50 text-gray-600 ring-gray-100';
  }
}

function paymentLabel(status: string) {
  switch (status) {
    case 'PAID_WITH_EVIDENCE':
      return 'Approved';
    case 'PAID':
    case 'ONLINE_PAID':
      return 'Paid';
    case 'EVIDENCE_PENDING':
      return 'Pending approval';
    default:
      return status;
  }
}

function formatDate(value: string | null | undefined) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function normalizeSchoolRows(rows: any[]): PaymentRow[] {
  return rows
    .map((row) => ({
      id: `school-${row.id}`,
      approveId: row.studentId || row.id,
      feeType: 'SCHOOL' as const,
      fullName: row.fullName || 'Student',
      email: row.email || '—',
      avatar: row.avatar || null,
      matricNumber: row.matricNumber || null,
      registrationNumber: row.registrationNumber || null,
      applicationNumber: row.applicationNumber || null,
      programTitle: row.programTitle || '—',
      programLevel: row.programLevel || null,
      admissionSession: row.admissionSession || '—',
      paymentReference: row.schoolPaymentReference || null,
      paidAt: row.schoolPaidAt || null,
      evidenceUrl: row.evidenceUrl || null,
      evidenceKind: row.evidenceKind || null,
      paymentStatus: row.paymentStatus || 'EVIDENCE_PENDING',
      updatedAt: row.updatedAt,
    }))
    .filter((row) => Boolean(row.evidenceUrl));
}

function normalizeAcceptanceRows(rows: any[]): PaymentRow[] {
  return rows
    .map((row) => ({
      id: `acceptance-${row.id}`,
      approveId: row.id,
      feeType: 'ACCEPTANCE' as const,
      fullName: row.fullName || 'Applicant',
      email: row.email || '—',
      avatar: row.avatar || null,
      matricNumber: row.matricNumber || null,
      registrationNumber: row.registrationNumber || null,
      applicationNumber: row.applicationNumber || null,
      programTitle: row.programChoice || '—',
      programLevel: row.programType || null,
      admissionSession: row.admissionSession || '—',
      paymentReference: row.acceptancePaymentReference || null,
      paidAt: row.acceptancePaidAt || null,
      evidenceUrl: row.evidenceUrl || null,
      evidenceKind: row.evidenceKind || null,
      paymentStatus: row.paymentStatus || 'EVIDENCE_PENDING',
      updatedAt: row.updatedAt,
    }))
    .filter((row) => Boolean(row.evidenceUrl));
}

export default function AdminStudentsPage() {
  const [feeType, setFeeType] = useState<FeeTypeTab>('SCHOOL');
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [stats, setStats] = useState<Stats>({
    total: 0,
    paid: 0,
    withEvidence: 0,
    pendingReview: 0,
  });
  const [tabCounts, setTabCounts] = useState<Record<FeeTypeTab, number>>({
    SCHOOL: 0,
    ACCEPTANCE: 0,
  });
  const [sessions, setSessions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [searchInput, setSearchInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('EVIDENCE');
  const [filterSession, setFilterSession] = useState('ALL');
  const [slipOpen, setSlipOpen] = useState(false);
  const [approveOpen, setApproveOpen] = useState(false);
  const [selected, setSelected] = useState<PaymentRow | null>(null);
  const [approving, setApproving] = useState(false);

  const activeTab = FEE_TYPE_TABS.find((tab) => tab.value === feeType) || FEE_TYPE_TABS[0];

  const showFlash = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    window.setTimeout(() => setMessage(null), 4000);
  };

  useEffect(() => {
    const timer = setTimeout(() => setSearchTerm(searchInput.trim()), 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    void fetchPayments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm, filterStatus, filterSession, feeType]);

  useEffect(() => {
    void fetchTabCounts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchTabCounts = async () => {
    try {
      const params = new URLSearchParams({ status: 'EVIDENCE' });
      const [schoolRes, acceptanceRes] = await Promise.all([
        fetch(`/api/deputy-center-leader/fees/school-payments?${params.toString()}`),
        fetch(`/api/deputy-center-leader/fees/acceptance-payments?${params.toString()}`),
      ]);
      const [schoolData, acceptanceData] = await Promise.all([
        schoolRes.json(),
        acceptanceRes.json(),
      ]);
      setTabCounts({
        SCHOOL: schoolData?.stats?.withEvidence ?? schoolData?.payments?.length ?? 0,
        ACCEPTANCE:
          acceptanceData?.stats?.withEvidence ?? acceptanceData?.payments?.length ?? 0,
      });
    } catch (err) {
      console.error(err);
    }
  };

  const fetchPayments = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        search: searchTerm,
        status: filterStatus,
        session: filterSession,
      });
      const endpoint =
        feeType === 'ACCEPTANCE'
          ? `/api/deputy-center-leader/fees/acceptance-payments?${params.toString()}`
          : `/api/deputy-center-leader/fees/school-payments?${params.toString()}`;

      const response = await fetch(endpoint);
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to load payment submissions');
      }

      const rows = Array.isArray(data.payments) ? data.payments : [];
      const normalized =
        feeType === 'ACCEPTANCE'
          ? normalizeAcceptanceRows(rows)
          : normalizeSchoolRows(rows);

      setPayments(normalized);
      setSessions(Array.isArray(data.sessions) ? data.sessions : []);
      setStats(
        data.stats || {
          total: normalized.length,
          paid: normalized.filter((row) =>
            ['PAID_WITH_EVIDENCE', 'PAID', 'ONLINE_PAID'].includes(row.paymentStatus)
          ).length,
          withEvidence: normalized.filter((row) => Boolean(row.evidenceUrl)).length,
          pendingReview: normalized.filter((row) => row.paymentStatus === 'EVIDENCE_PENDING')
            .length,
        }
      );
      setTabCounts((prev) => ({
        ...prev,
        [feeType]: data.stats?.withEvidence ?? normalized.length,
      }));
    } catch (err) {
      console.error(err);
      setPayments([]);
      setError(err instanceof Error ? err.message : 'Failed to load payment submissions');
    } finally {
      setLoading(false);
    }
  };

  const pendingCount = useMemo(
    () => payments.filter((row) => row.paymentStatus === 'EVIDENCE_PENDING').length,
    [payments]
  );

  const openSlip = (row: PaymentRow) => {
    setSelected(row);
    setSlipOpen(true);
  };

  const openApprove = (row: PaymentRow) => {
    setSelected(row);
    setApproveOpen(true);
  };

  const handleApprove = async () => {
    if (!selected) return;
    setApproving(true);
    try {
      const endpoint =
        selected.feeType === 'ACCEPTANCE'
          ? `/api/deputy-center-leader/fees/acceptance-payments/${selected.approveId}/approve`
          : `/api/deputy-center-leader/fees/school-payments/${selected.approveId}/approve`;

      const response = await fetch(endpoint, { method: 'POST' });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to approve payment');
      }
      setApproveOpen(false);
      setSelected(null);
      showFlash('success', data.message || 'Payment approved');
      await Promise.all([fetchPayments(), fetchTabCounts()]);
    } catch (err) {
      console.error(err);
      showFlash('error', err instanceof Error ? err.message : 'Failed to approve payment');
    } finally {
      setApproving(false);
    }
  };

  return (
    <AdminLayout>
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Students</h1>
            <p className="mt-1 text-sm text-gray-500">{activeTab.description}</p>
          </div>
          <div className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#cfe8d8] bg-emerald-50 px-4 text-sm font-semibold text-emerald-800">
            <Receipt className="h-4 w-4" />
            {payments.length.toLocaleString()} with slips
          </div>
        </div>

        <div className="inline-flex w-full flex-col gap-2 rounded-2xl border border-[#e5f3ea] bg-white p-2 shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:w-auto sm:flex-row">
          {FEE_TYPE_TABS.map((tab) => {
            const active = feeType === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => {
                  setFeeType(tab.value);
                  setFilterSession('ALL');
                  setSlipOpen(false);
                  setApproveOpen(false);
                  setSelected(null);
                }}
                className={`inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-transparent text-gray-600 hover:bg-[#f7fbf8]'
                }`}
              >
                {tab.label}
                <span
                  className={`inline-flex min-w-6 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                    active ? 'bg-white/20 text-white' : 'bg-emerald-50 text-emerald-700'
                  }`}
                >
                  {tabCounts[tab.value]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-[#e5f3ea] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              With evidence
            </p>
            <p className="mt-1 flex items-center gap-2 text-2xl font-bold text-gray-900">
              <Users className="h-5 w-5 text-emerald-600" />
              {stats.withEvidence}
            </p>
          </div>
          <div className="rounded-2xl border border-[#e5f3ea] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Pending approval
            </p>
            <p className="mt-1 flex items-center gap-2 text-2xl font-bold text-amber-700">
              <Clock3 className="h-5 w-5" />
              {stats.pendingReview}
            </p>
          </div>
          <div className="rounded-2xl border border-[#e5f3ea] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Approved</p>
            <p className="mt-1 flex items-center gap-2 text-2xl font-bold text-emerald-700">
              <CheckCircle2 className="h-5 w-5" />
              {stats.paid}
            </p>
          </div>
          <div className="rounded-2xl border border-[#e5f3ea] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Showing now
            </p>
            <p className="mt-1 text-2xl font-bold text-gray-900">{payments.length}</p>
          </div>
        </div>

        <div className="flex flex-col gap-3 rounded-2xl border border-[#e5f3ea] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search name, email, matric, or payment reference..."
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
              onChange={(event) => setFilterStatus(event.target.value)}
              className="h-11 rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm text-gray-800 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <select
              value={filterSession}
              onChange={(event) => setFilterSession(event.target.value)}
              className="h-11 rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm text-gray-800 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
            >
              <option value="ALL">All sessions</option>
              {sessions.map((session) => (
                <option key={session} value={session}>
                  {session}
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

        {error ? (
          <div className="flex items-center rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-800">
            <AlertCircle className="mr-2 h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        <div className="overflow-hidden rounded-2xl border border-[#e5f3ea] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          {loading ? (
            <div className="flex items-center justify-center px-6 py-16">
              <PageLoader />
            </div>
          ) : payments.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50">
                <GraduationCap className="h-7 w-7 text-emerald-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900">No payment slips found</h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
                {feeType === 'ACCEPTANCE'
                  ? 'Acceptance fee payments with uploaded evidence will appear here.'
                  : 'School fee payments with uploaded evidence will appear here.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1080px] text-left">
                <thead>
                  <tr className="border-b border-[#e5f3ea] bg-[#f7fbf8]">
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      {feeType === 'ACCEPTANCE' ? 'Applicant / student' : 'Student'}
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Program
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Reference
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Submitted
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Status
                    </th>
                    <th className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef6f1]">
                  {payments.map((row) => {
                    const canApprove = row.paymentStatus === 'EVIDENCE_PENDING';
                    return (
                      <tr key={row.id} className="hover:bg-[#f7fbf8]/70">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            {row.avatar ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={row.avatar}
                                alt={row.fullName}
                                className="h-10 w-10 rounded-full object-cover ring-2 ring-emerald-50"
                              />
                            ) : (
                              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-800">
                                {(row.fullName || 'S').charAt(0).toUpperCase()}
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-gray-900">{row.fullName}</p>
                              <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-gray-500">
                                <Mail className="h-3 w-3 shrink-0" />
                                {row.email || 'No email'}
                              </p>
                              <p className="mt-0.5 font-mono text-xs text-gray-400">
                                {row.matricNumber ||
                                  row.registrationNumber ||
                                  row.applicationNumber ||
                                  '—'}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="max-w-[240px] px-4 py-4">
                          <p className="line-clamp-2 text-sm text-gray-700">{row.programTitle}</p>
                          <p className="mt-1 text-xs text-gray-400">
                            {row.programLevel || '—'} · {row.admissionSession}
                          </p>
                        </td>
                        <td className="px-4 py-4 font-mono text-sm text-gray-600">
                          {row.paymentReference || '—'}
                        </td>
                        <td className="px-4 py-4 text-sm text-gray-600">
                          {formatDate(row.paidAt || row.updatedAt)}
                        </td>
                        <td className="px-4 py-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${paymentTone(
                              row.paymentStatus
                            )}`}
                          >
                            {paymentLabel(row.paymentStatus)}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openSlip(row)}
                              disabled={!row.evidenceUrl}
                              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#cfe8d8] bg-white px-3 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <FileText className="h-3.5 w-3.5" />
                              View slip
                            </button>
                            <button
                              type="button"
                              onClick={() => openApprove(row)}
                              disabled={!canApprove}
                              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {canApprove ? 'Approve' : 'Approved'}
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
            {pendingCount > 0
              ? `${pendingCount} ${activeTab.label.toLowerCase()} payment${
                  pendingCount === 1 ? '' : 's'
                } waiting for approval`
              : `No pending ${activeTab.label.toLowerCase()} approvals in this view`}
          </div>
        </div>
      </div>

      {slipOpen && selected ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#e5f3ea] bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#e5f3ea] px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Payment slip</h2>
                <p className="text-sm text-gray-500">
                  {selected.fullName}
                  {selected.paymentReference ? ` · ${selected.paymentReference}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {selected.evidenceUrl ? (
                  <a
                    href={selected.evidenceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#cfe8d8] px-3 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open
                  </a>
                ) : null}
                <button
                  type="button"
                  onClick={() => {
                    setSlipOpen(false);
                    setSelected(null);
                  }}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <div className="min-h-[420px] flex-1 bg-[#f7fbf8] p-4">
              {!selected.evidenceUrl ? (
                <div className="flex h-full min-h-[420px] items-center justify-center text-sm text-gray-500">
                  No payment slip available
                </div>
              ) : selected.evidenceKind === 'image' ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={selected.evidenceUrl}
                  alt={`Payment slip for ${selected.fullName}`}
                  className="mx-auto max-h-[70vh] rounded-xl border border-[#e5f3ea] object-contain shadow-sm"
                />
              ) : (
                <iframe
                  title={`Payment slip for ${selected.fullName}`}
                  src={selected.evidenceUrl}
                  className="h-[70vh] w-full rounded-xl border border-[#e5f3ea] bg-white"
                />
              )}
            </div>
            {selected.paymentStatus === 'EVIDENCE_PENDING' ? (
              <div className="flex justify-end gap-3 border-t border-[#e5f3ea] px-6 py-4">
                <button
                  type="button"
                  onClick={() => {
                    setSlipOpen(false);
                    openApprove(selected);
                  }}
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Approve payment
                </button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {approveOpen && selected ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#e5f3ea] bg-white shadow-xl">
            <div className="border-b border-[#e5f3ea] px-6 py-4">
              <h2 className="text-lg font-bold text-gray-900">Approve payment</h2>
              <p className="mt-1 text-sm text-gray-500">
                Confirm{' '}
                {selected.feeType === 'ACCEPTANCE' ? 'acceptance fee' : 'school fee'} payment
                for this record.
              </p>
            </div>
            <div className="space-y-4 px-6 py-5">
              <div className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3 text-sm text-gray-700">
                <p className="font-semibold text-gray-900">{selected.fullName}</p>
                <p className="mt-1">{selected.programTitle}</p>
                <p className="mt-1 font-mono text-xs text-gray-500">
                  {selected.paymentReference ||
                    selected.matricNumber ||
                    selected.applicationNumber ||
                    '—'}
                </p>
              </div>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setApproveOpen(false);
                    setSelected(null);
                  }}
                  className="inline-flex h-11 items-center rounded-lg border border-gray-200 px-4 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleApprove()}
                  disabled={approving}
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {approving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Approve payment
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </AdminLayout>
  );
}
