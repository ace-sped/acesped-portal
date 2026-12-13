'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck,
  CreditCard,
  ExternalLink,
  Loader2,
  Receipt,
  Upload,
  Wallet,
  X,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import PageLoader from '@/app/components/shared/PageLoader';
import {
  feeProgramChoiceLabel,
  feeProgramTypeLabel,
  normalizeFeeProgramChoice,
  normalizeFeeProgramType,
} from '@/lib/program-fee-type';

export type FeeType = 'APPLICATION' | 'ACCEPTANCE' | 'SCHOOL' | 'OTHER';
type FeeStatus = 'Paid' | 'Pending' | 'Pending Verification';

type StudentFeeItem = {
  id: string;
  feeType: FeeType;
  label: string | null;
  amount: number;
  currency: string;
  session: string;
  description: string | null;
  programType?: string;
  programChoice?: string;
  program: {
    id: string;
    title: string;
    level: string;
    slug: string;
  } | null;
  status: FeeStatus;
  paidAt: string | null;
  paymentReference: string | null;
  paymentProof?: string | null;
};

type FeesResponse = {
  success: boolean;
  message?: string;
  feeType?: FeeType;
  admissionSession?: string | null;
  programme?: {
    id: string | null;
    title: string;
    level: string;
    slug: string;
    admissionSession: string | null;
    programType?: string | null;
    programChoice?: string | null;
  } | null;
  paymentLinks?: {
    nigeria: string;
    international: {
      accountName: string;
      accountNumber: string;
      bankName: string;
      swiftCode: string;
    };
  } | null;
  fees?: StudentFeeItem[];
  totals?: {
    amount: number;
    pending: number;
    paid: number;
    paidAmount: number;
    pendingAmount: number;
  };
};

function formatAmount(amount: number, currency = 'NGN') {
  try {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString()}`;
  }
}

function feeTitle(fee: StudentFeeItem) {
  if (fee.label) return fee.label;
  if (fee.feeType === 'ACCEPTANCE') return 'Acceptance Fee';
  if (fee.feeType === 'SCHOOL') {
    const name =
      fee.program?.title ||
      (fee.programChoice && normalizeFeeProgramChoice(fee.programChoice) !== 'ALL'
        ? feeProgramChoiceLabel(fee.programChoice)
        : null);
    return name ? `${name} School Fee` : 'School Fee';
  }
  if (fee.feeType === 'APPLICATION') return 'Application Fee';
  return 'Other Fee';
}

function feeProgramSubtitle(
  fee: StudentFeeItem,
  programme: FeesResponse['programme']
) {
  const programName =
    fee.program?.title ||
    (fee.programChoice && normalizeFeeProgramChoice(fee.programChoice) !== 'ALL'
      ? feeProgramChoiceLabel(fee.programChoice)
      : null) ||
    programme?.title ||
    (programme?.programChoice
      ? feeProgramChoiceLabel(programme.programChoice)
      : null);

  const programmeType =
    programme?.programType?.trim() ||
    (fee.programType && normalizeFeeProgramType(fee.programType) !== 'ALL'
      ? feeProgramTypeLabel(fee.programType)
      : null) ||
    fee.program?.level ||
    (programme?.level ? feeProgramTypeLabel(programme.level) : null);

  if (!programName && !programmeType) return null;

  const lines: string[] = [];
  if (programName) lines.push(`Program: ${programName}`);
  if (programmeType) lines.push(`Programme Type: ${programmeType}`);
  return lines;
}

function statusTone(status: FeeStatus) {
  if (status === 'Paid') {
    return 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100';
  }
  if (status === 'Pending Verification') {
    return 'bg-sky-50 text-sky-700 ring-1 ring-sky-100';
  }
  return 'bg-amber-50 text-amber-700 ring-1 ring-amber-100';
}

export function StudentFeesPage({
  title = 'Manage Fees',
  description = 'View your fee breakdown, complete payments, and upload evidence.',
  feeType,
}: {
  title?: string;
  description?: string;
  feeType?: FeeType;
}) {
  const [loading, setLoading] = useState(Boolean(feeType));
  const [fees, setFees] = useState<StudentFeeItem[]>([]);
  const [totals, setTotals] = useState({
    amount: 0,
    pending: 0,
    paid: 0,
    paidAmount: 0,
    pendingAmount: 0,
  });
  const [programme, setProgramme] = useState<FeesResponse['programme']>(null);
  const [paymentLinks, setPaymentLinks] = useState<{
    nigeria: string;
    international: {
      accountName: string;
      accountNumber: string;
      bankName: string;
      swiftCode: string;
    };
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [showEvidenceUpload, setShowEvidenceUpload] = useState(false);
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
  const [savingEvidence, setSavingEvidence] = useState(false);

  const loadFees = async () => {
    if (!feeType) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const response = await fetch(`/api/students/fees?type=${feeType}`);
      const data = (await response.json()) as FeesResponse;
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to load fees');
      }
      setFees(data.fees || []);
      setTotals(
        data.totals || {
          amount: 0,
          pending: 0,
          paid: 0,
          paidAmount: 0,
          pendingAmount: 0,
        }
      );
      setProgramme(data.programme || null);
      setPaymentLinks(data.paymentLinks || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load fees');
      setFees([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadFees();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feeType]);

  const currency = fees[0]?.currency || 'NGN';
  const isAcceptance = feeType === 'ACCEPTANCE';
  const isSchool = feeType === 'SCHOOL';
  const canPay = isAcceptance || isSchool;

  const subtitle = useMemo(() => {
    if (!feeType) return description;
    if (programme?.title) {
      const type =
        programme.programType?.trim() ||
        (programme.level ? feeProgramTypeLabel(programme.level) : '');
      return `${description} Program: ${programme.title}${
        type ? ` · Programme Type: ${type}` : ''
      }.`;
    }
    return description;
  }, [description, feeType, programme]);

  const openPaymentModal = () => {
    if (!canPay) {
      toast.error('Payment is not available for this fee yet');
      return;
    }
    setShowEvidenceUpload(false);
    setEvidenceFile(null);
    setPaymentModalOpen(true);
  };

  const closePaymentModal = () => {
    if (savingEvidence) return;
    setPaymentModalOpen(false);
    setShowEvidenceUpload(false);
    setEvidenceFile(null);
  };

  const saveEvidence = async () => {
    if (!evidenceFile) {
      toast.error('Select evidence of payment to upload');
      return;
    }

    try {
      setSavingEvidence(true);
      const formData = new FormData();
      formData.append('file', evidenceFile);
      const endpoint = isSchool
        ? '/api/students/school-payment-evidence'
        : '/api/students/acceptance-payment-evidence';
      const response = await fetch(endpoint, {
        method: 'POST',
        body: formData,
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to save evidence');
      }
      toast.success(data.message || 'Payment evidence saved');
      closePaymentModal();
      await loadFees();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save evidence');
    } finally {
      setSavingEvidence(false);
    }
  };

  return (
    <>
      <div className="mx-auto w-full max-w-[1600px] space-y-5 sm:space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-emerald-700">
              <BadgeCheck className="h-3.5 w-3.5" />
              Student Fees
            </div>
            <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl dark:text-white">
              {title}
            </h1>
            <p className="mt-1 text-sm text-gray-600 sm:text-base dark:text-gray-400">
              {subtitle}
            </p>
          </div>

          <div className="inline-flex shrink-0 items-center gap-3 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 dark:border-emerald-800 dark:bg-emerald-900/20">
            <Wallet className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            <div>
              <p className="text-[10px] font-semibold tracking-wide text-emerald-700 uppercase dark:text-emerald-300">
                Outstanding
              </p>
              <p className="text-sm font-bold text-emerald-900 dark:text-emerald-100">
                {loading ? '…' : formatAmount(totals.pendingAmount, currency)}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
          <div className="rounded-xl border border-gray-100 bg-white p-4 sm:p-5 dark:border-gray-700 dark:bg-gray-800">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold tracking-wide text-gray-500 uppercase">
                  Total Paid
                </p>
                <p className="mt-1 truncate text-lg font-bold text-gray-900 sm:text-xl dark:text-white">
                  {loading ? '…' : formatAmount(totals.paidAmount, currency)}
                </p>
              </div>
              <div className="rounded-lg bg-emerald-50 p-2.5 dark:bg-emerald-900/30">
                <Receipt className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-gray-100 bg-white p-4 sm:p-5 dark:border-gray-700 dark:bg-gray-800">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold tracking-wide text-gray-500 uppercase">
                  Pending
                </p>
                <p className="mt-1 text-lg font-bold text-gray-900 sm:text-xl dark:text-white">
                  {loading ? '…' : totals.pending}
                </p>
              </div>
              <div className="rounded-lg bg-amber-50 p-2.5 dark:bg-amber-900/30">
                <CreditCard className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-gray-100 bg-white p-4 sm:p-5 dark:border-gray-700 dark:bg-gray-800">
            <p className="text-[10px] font-semibold tracking-wide text-gray-500 uppercase">
              Fee Amount
            </p>
            <p className="mt-1 text-sm font-semibold text-gray-800 dark:text-gray-200">
              {loading
                ? 'Loading…'
                : fees.length > 0
                  ? formatAmount(totals.amount, currency)
                  : feeType
                    ? 'Not configured yet'
                    : 'Select a fee category'}
            </p>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-gray-100 bg-white dark:border-gray-700 dark:bg-gray-800">
          <div className="flex flex-col gap-3 border-b border-gray-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 dark:border-gray-700">
            <h2 className="text-base font-semibold text-gray-900 sm:text-lg dark:text-white">
              Fee Summary
            </h2>
            {totals.pending > 0 && canPay ? (
              <button
                type="button"
                onClick={openPaymentModal}
                className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 sm:w-auto"
              >
                <CreditCard className="mr-2 h-4 w-4" />
                Make Payment
              </button>
            ) : null}
          </div>

          {loading ? (
            <div className="flex items-center justify-center px-4 py-16">
              <PageLoader label="Loading fees…" />
            </div>
          ) : error ? (
            <div className="m-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 sm:m-6">
              {error}
            </div>
          ) : fees.length === 0 ? (
            <div className="px-4 py-14 text-center text-sm text-gray-500 sm:px-6">
              No fees found for your programme and session.
            </div>
          ) : (
            <>
              {/* Mobile cards */}
              <div className="space-y-3 p-4 sm:hidden">
                {fees.map((fee) => (
                  <div
                    key={fee.id}
                    className="rounded-xl border border-gray-100 p-4 dark:border-gray-700"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-900 dark:text-white">
                          {feeTitle(fee)}
                        </p>
                        <p className="mt-0.5 text-xs text-gray-500">
                          Session {fee.session}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusTone(
                          fee.status
                        )}`}
                      >
                        {fee.status}
                      </span>
                    </div>
                    <p className="mt-3 text-lg font-bold text-gray-900 dark:text-white">
                      {formatAmount(fee.amount, fee.currency)}
                    </p>
                    {isSchool
                      ? feeProgramSubtitle(fee, programme)?.map((line) => (
                          <p key={line} className="mt-1 text-xs text-gray-500">
                            {line}
                          </p>
                        ))
                      : fee.program ? (
                          <p className="mt-1 text-xs text-gray-500">
                            {fee.program.title} · {fee.program.level}
                          </p>
                        ) : null}
                    <div className="mt-4 flex flex-wrap gap-3">
                      {fee.status !== 'Paid' && canPay ? (
                        <button
                          type="button"
                          onClick={openPaymentModal}
                          className="text-sm font-bold text-emerald-700 hover:text-emerald-800"
                        >
                          Pay Now
                        </button>
                      ) : null}
                      <button
                        type="button"
                        disabled={fee.status !== 'Paid'}
                        className={`text-sm font-semibold ${
                          fee.status === 'Paid'
                            ? 'text-gray-700 hover:underline'
                            : 'cursor-not-allowed text-gray-400'
                        }`}
                      >
                        Print Receipt
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop table */}
              <div className="hidden min-w-0 overflow-x-auto sm:block">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-gray-100 bg-gray-50/80 dark:border-gray-700 dark:bg-gray-900/40">
                      <th className="px-5 py-3 font-semibold text-gray-600 dark:text-gray-300">
                        Fee
                      </th>
                      <th className="px-4 py-3 font-semibold text-gray-600 dark:text-gray-300">
                        Session
                      </th>
                      <th className="px-4 py-3 font-semibold text-gray-600 dark:text-gray-300">
                        Amount
                      </th>
                      <th className="px-4 py-3 font-semibold text-gray-600 dark:text-gray-300">
                        Status
                      </th>
                      {!isAcceptance ? (
                        <th className="px-4 py-3 font-semibold text-gray-600 dark:text-gray-300">
                          Notes
                        </th>
                      ) : null}
                      <th className="px-5 py-3 font-semibold text-gray-600 dark:text-gray-300">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                    {fees.map((fee) => (
                      <tr
                        key={fee.id}
                        className="hover:bg-gray-50/80 dark:hover:bg-gray-900/30"
                      >
                        <td className="px-5 py-4">
                          <div className="font-medium text-gray-900 dark:text-white">
                            {feeTitle(fee)}
                          </div>
                          {isSchool ? (
                            <div className="mt-0.5 space-y-0.5 text-xs text-gray-500">
                              {feeProgramSubtitle(fee, programme)?.map((line) => (
                                <div key={line}>{line}</div>
                              ))}
                            </div>
                          ) : fee.program ? (
                            <div className="text-xs text-gray-500">
                              {fee.program.title} · {fee.program.level}
                            </div>
                          ) : null}
                        </td>
                        <td className="px-4 py-4 text-gray-700 dark:text-gray-200">
                          {fee.session}
                        </td>
                        <td className="px-4 py-4 font-semibold text-gray-900 dark:text-white">
                          {formatAmount(fee.amount, fee.currency)}
                        </td>
                        <td className="px-4 py-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusTone(
                              fee.status
                            )}`}
                          >
                            {fee.status}
                          </span>
                        </td>
                        {!isAcceptance ? (
                          <td className="px-4 py-4 text-gray-600 dark:text-gray-300">
                            {fee.description ||
                              (fee.paymentReference
                                ? `Ref: ${fee.paymentReference}`
                                : fee.paymentProof
                                  ? 'Evidence uploaded'
                                  : '—')}
                          </td>
                        ) : null}
                        <td className="px-5 py-4">
                          <div className="flex flex-wrap items-center gap-3">
                            {fee.status !== 'Paid' && canPay ? (
                              <button
                                type="button"
                                onClick={openPaymentModal}
                                className="text-sm font-bold text-emerald-700 hover:underline"
                              >
                                Pay Now
                              </button>
                            ) : null}
                            <button
                              type="button"
                              disabled={fee.status !== 'Paid'}
                              className={`text-sm font-semibold ${
                                fee.status === 'Paid'
                                  ? 'text-gray-700 hover:underline dark:text-gray-200'
                                  : 'cursor-not-allowed text-gray-400'
                              }`}
                            >
                              Print Receipt
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>

      {paymentModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4">
          <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-xl sm:rounded-2xl dark:bg-gray-900">
            <div className="flex shrink-0 items-start justify-between border-b border-gray-100 px-4 py-4 sm:px-6 sm:py-5 dark:border-gray-800">
              <div className="min-w-0 pr-3">
                <h3 className="text-base font-semibold text-gray-900 sm:text-lg dark:text-white">
                  {isSchool ? 'School Fee Payment' : 'Acceptance Fee Payment'}
                </h3>
                <p className="mt-1 text-xs text-gray-500 sm:text-sm dark:text-gray-400">
                  Use the option for your category, then upload payment evidence.
                </p>
              </div>
              <button
                type="button"
                onClick={closePaymentModal}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-4 dark:border-emerald-900 dark:bg-emerald-950/30">
                  <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-100">
                    Nigerian Students
                  </p>
                  <p className="mt-1 text-xs text-emerald-800/80 dark:text-emerald-200/80">
                    Pay via the Nigerian Remita payment link.
                  </p>
                  {paymentLinks?.nigeria ? (
                    <a
                      href={paymentLinks.nigeria}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-emerald-700 hover:underline dark:text-emerald-300"
                    >
                      Open Nigerian payment link
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <p className="mt-3 text-sm text-amber-700">
                      Payment link not configured.
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-sky-100 bg-sky-50/70 p-4 dark:border-sky-900 dark:bg-sky-950/30">
                  <p className="text-sm font-semibold text-sky-900 dark:text-sky-100">
                    International Students
                  </p>
                  <p className="mt-1 text-xs text-sky-800/80 dark:text-sky-200/80">
                    Pay to the account below, then upload evidence.
                  </p>
                  {paymentLinks?.international ? (
                    <dl className="mt-3 space-y-2 text-sm text-sky-950 dark:text-sky-100">
                      <div>
                        <dt className="text-[10px] font-semibold tracking-wide text-sky-700/80 uppercase">
                          Account Name
                        </dt>
                        <dd className="font-medium">
                          {paymentLinks.international.accountName}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[10px] font-semibold tracking-wide text-sky-700/80 uppercase">
                          Account Number
                        </dt>
                        <dd className="font-medium tracking-wide">
                          {paymentLinks.international.accountNumber}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[10px] font-semibold tracking-wide text-sky-700/80 uppercase">
                          Bank Name
                        </dt>
                        <dd className="font-medium">
                          {paymentLinks.international.bankName}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[10px] font-semibold tracking-wide text-sky-700/80 uppercase">
                          Swift Code
                        </dt>
                        <dd className="font-medium">
                          {paymentLinks.international.swiftCode}
                        </dd>
                      </div>
                    </dl>
                  ) : (
                    <p className="mt-3 text-sm text-amber-700">
                      International account details unavailable. Contact admissions.
                    </p>
                  )}
                </div>
              </div>

              {!showEvidenceUpload ? (
                <button
                  type="button"
                  onClick={() => setShowEvidenceUpload(true)}
                  className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  {isSchool
                    ? 'I have Completed School Fee Payment'
                    : 'I have Completed Acceptance Payment'}
                </button>
              ) : (
                <div className="space-y-3 rounded-xl border border-gray-200 p-4 dark:border-gray-700">
                  <label className="block text-sm font-semibold text-gray-900 dark:text-white">
                    Upload Evidence of Payment
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/*"
                      onChange={(event) =>
                        setEvidenceFile(event.target.files?.[0] || null)
                      }
                      className="mt-2 block w-full text-sm text-gray-600 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-emerald-700 hover:file:bg-emerald-100 dark:text-gray-300"
                    />
                  </label>
                  {evidenceFile ? (
                    <p className="flex items-center gap-2 text-xs text-gray-500">
                      <Upload className="h-3.5 w-3.5" />
                      {evidenceFile.name}
                    </p>
                  ) : null}
                  <p className="text-xs text-gray-500">
                    PDF or image, max 5MB. Admissions will verify before confirming payment.
                  </p>
                  <button
                    type="button"
                    onClick={() => void saveEvidence()}
                    disabled={savingEvidence || !evidenceFile}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {savingEvidence ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Saving…
                      </>
                    ) : (
                      'Save'
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

export default StudentFeesPage;
