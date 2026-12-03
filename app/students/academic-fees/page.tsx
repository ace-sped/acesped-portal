"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Wallet,
  Receipt,
  CreditCard,
  Loader2,
  X,
  ExternalLink,
  Upload,
} from "lucide-react";
import { toast } from "react-hot-toast";
import StudentLayout from "../components/StudentLayout";

type FeeType = "APPLICATION" | "ACCEPTANCE" | "SCHOOL" | "OTHER";
type FeeStatus = "Paid" | "Pending" | "Pending Verification";

type StudentFeeItem = {
  id: string;
  feeType: FeeType;
  label: string | null;
  amount: number;
  currency: string;
  session: string;
  description: string | null;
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
    id: string;
    title: string;
    level: string;
    slug: string;
    admissionSession: string;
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

function formatAmount(amount: number, currency = "NGN") {
  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString()}`;
  }
}

function feeTitle(fee: StudentFeeItem) {
  if (fee.label) return fee.label;
  if (fee.feeType === "ACCEPTANCE") return "Acceptance Fee";
  if (fee.feeType === "SCHOOL") {
    return fee.program ? `${fee.program.title} School Fee` : "School Fee";
  }
  if (fee.feeType === "APPLICATION") return "Application Fee";
  return "Other Fee";
}

function statusTone(status: FeeStatus) {
  if (status === "Paid") {
    return "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200";
  }
  if (status === "Pending Verification") {
    return "bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200";
  }
  return "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200";
}

export function AcademicFeesPage({
  title = "Academic Fees",
  description = "View your fee breakdown, payment history and generate receipts.",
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
  const [programme, setProgramme] = useState<FeesResponse["programme"]>(null);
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
        throw new Error(data.message || "Failed to load fees");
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
      setError(err instanceof Error ? err.message : "Failed to load fees");
      setFees([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadFees();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feeType]);

  const currency = fees[0]?.currency || "NGN";
  const isAcceptance = feeType === "ACCEPTANCE";
  const isSchool = feeType === "SCHOOL";
  const canPay = isAcceptance || isSchool;

  const subtitle = useMemo(() => {
    if (!feeType) return description;
    if (programme) {
      return `${description} Programme: ${programme.title} (${programme.level}).`;
    }
    return description;
  }, [description, feeType, programme]);

  const openPaymentModal = () => {
    if (!canPay) {
      toast.error("Payment is not available for this fee yet");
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
      toast.error("Select evidence of payment to upload");
      return;
    }

    try {
      setSavingEvidence(true);
      const formData = new FormData();
      formData.append("file", evidenceFile);
      const endpoint = isSchool
        ? "/api/students/school-payment-evidence"
        : "/api/students/acceptance-payment-evidence";
      const response = await fetch(endpoint, {
        method: "POST",
        body: formData,
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to save evidence");
      }
      toast.success(data.message || "Payment evidence saved");
      closePaymentModal();
      await loadFees();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save evidence");
    } finally {
      setSavingEvidence(false);
    }
  };

  return (
    <StudentLayout>
      <div className="w-full max-w-[1600px] mx-auto">
        <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-2">
              {title}
            </h1>
            <p className="text-gray-600 dark:text-gray-400">{subtitle}</p>
          </div>
          <div className="flex items-center space-x-3 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800 rounded-xl px-4 py-3">
            <Wallet className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                Outstanding Balance
              </p>
              <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-100">
                {loading ? "…" : formatAmount(totals.pendingAmount, currency)}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">
                Total Paid
              </p>
              <p className="text-xl font-semibold text-gray-900 dark:text-white">
                {loading ? "…" : formatAmount(totals.paidAmount, currency)}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-900/30">
              <Receipt className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">
                Pending Payments
              </p>
              <p className="text-xl font-semibold text-gray-900 dark:text-white">
                {loading ? "…" : totals.pending}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-900/30">
              <CreditCard className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-5">
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">
              Fee Amount
            </p>
            <p className="text-sm text-gray-700 dark:text-gray-300">
              {loading
                ? "Loading configured fees…"
                : fees.length > 0
                  ? `Configured total: ${formatAmount(totals.amount, currency)}`
                  : feeType
                    ? "No active fee has been configured for your programme/session yet."
                    : "Select a fee category from the menu to view invoices."}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Fee Summary
            </h2>
            {totals.pending > 0 && canPay && !isSchool && (
              <button
                type="button"
                onClick={openPaymentModal}
                className="inline-flex items-center px-3 py-2 rounded-md text-xs font-medium bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
              >
                <CreditCard className="h-4 w-4 mr-2" />
                Make Payment
              </button>
            )}
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-16 text-gray-500">
              <Loader2 className="h-5 w-5 animate-spin mr-2" />
              Loading fees…
            </div>
          ) : error ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          ) : fees.length === 0 ? (
            <div className="rounded-lg border border-dashed border-gray-200 dark:border-gray-700 px-4 py-10 text-center text-sm text-gray-500">
              No fees found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700">
                    <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">
                      Fee
                    </th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">
                      Session
                    </th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">
                      Amount
                    </th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">
                      Status
                    </th>
                    {!isSchool && (
                      <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">
                        Notes
                      </th>
                    )}
                    <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {fees.map((fee) => (
                    <tr
                      key={fee.id}
                      className="border-b border-gray-100 dark:border-gray-700/60 hover:bg-gray-50 dark:hover:bg-gray-800/60"
                    >
                      <td className="py-3 px-4 text-gray-800 dark:text-gray-100">
                        <div className="font-medium">{feeTitle(fee)}</div>
                        {fee.program ? (
                          <div className="text-xs text-gray-500">
                            {fee.program.title} · {fee.program.level}
                          </div>
                        ) : null}
                      </td>
                      <td className="py-3 px-4 text-gray-700 dark:text-gray-200">
                        {fee.session}
                      </td>
                      <td className="py-3 px-4 text-gray-900 dark:text-white font-medium">
                        {formatAmount(fee.amount, fee.currency)}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusTone(
                            fee.status
                          )}`}
                        >
                          {fee.status}
                        </span>
                      </td>
                      {!isSchool && (
                        <td className="py-3 px-4 text-gray-700 dark:text-gray-200">
                          {fee.description ||
                            (fee.paymentReference
                              ? `Ref: ${fee.paymentReference}`
                              : fee.paymentProof
                                ? "Evidence uploaded"
                                : "—")}
                        </td>
                      )}
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap items-center gap-3">
                          {fee.status !== "Paid" && canPay ? (
                            <button
                              type="button"
                              onClick={openPaymentModal}
                              className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
                            >
                              Pay Now
                            </button>
                          ) : null}
                          <button
                            type="button"
                            disabled={fee.status !== "Paid"}
                            className={`text-xs font-medium ${
                              fee.status === "Paid"
                                ? "text-gray-700 dark:text-gray-200 hover:underline"
                                : "cursor-not-allowed text-gray-400 dark:text-gray-500"
                            }`}
                            title={
                              fee.status === "Paid"
                                ? "Print receipt"
                                : "Available after payment is approved"
                            }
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
          )}
        </div>
      </div>

      {paymentModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div
            className={`flex w-full max-h-[80vh] flex-col overflow-hidden rounded-2xl bg-white shadow-xl dark:bg-gray-900 ${
              isSchool ? "max-w-4xl" : "max-w-lg"
            }`}
          >
            <div className="flex shrink-0 items-start justify-between border-b border-gray-100 px-6 py-5 dark:border-gray-800">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  {isSchool ? "School Fee Payment" : "Acceptance Fee Payment"}
                </h3>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Use the payment option that matches your student category, then upload
                  evidence after paying.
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

            <div className="space-y-4 overflow-y-auto px-6 py-5">
              <div
                className={`gap-4 ${
                  isSchool ? "grid grid-cols-1 md:grid-cols-2" : "space-y-4"
                }`}
              >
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
                    className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-300"
                  >
                    Open Nigerian payment link
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : (
                  <p className="mt-3 text-sm text-amber-700">Payment link not configured.</p>
                )}
              </div>

              <div className="rounded-xl border border-sky-100 bg-sky-50/70 p-4 dark:border-sky-900 dark:bg-sky-950/30">
                <p className="text-sm font-semibold text-sky-900 dark:text-sky-100">
                  International Students
                </p>
                <p className="mt-1 text-xs text-sky-800/80 dark:text-sky-200/80">
                  Make payment to the bank account below, then upload evidence of payment.
                </p>
                {paymentLinks?.international ? (
                  <dl className="mt-3 space-y-2 text-sm text-sky-950 dark:text-sky-100">
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-sky-700/80 dark:text-sky-300/80">
                        Account Name
                      </dt>
                      <dd className="font-medium">{paymentLinks.international.accountName}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-sky-700/80 dark:text-sky-300/80">
                        Account Number
                      </dt>
                      <dd className="font-medium tracking-wide">
                        {paymentLinks.international.accountNumber}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-sky-700/80 dark:text-sky-300/80">
                        Bank Name
                      </dt>
                      <dd className="font-medium">{paymentLinks.international.bankName}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-sky-700/80 dark:text-sky-300/80">
                        Swift Code
                      </dt>
                      <dd className="font-medium">{paymentLinks.international.swiftCode}</dd>
                    </div>
                  </dl>
                ) : (
                  <p className="mt-3 text-sm text-amber-700">
                    International account details are not available. Contact admissions.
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
                    ? "I have Completed School Fee Payment"
                    : "I have Completed Acceptance Payment"}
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
                      "Save"
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </StudentLayout>
  );
}

export default function AcademicFeesRoute() {
  return <AcademicFeesPage />;
}
