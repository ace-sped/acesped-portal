'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import PageLoader from '@/app/components/shared/PageLoader';
import { toast } from 'react-hot-toast';
import DeputyCenterLeaderLayout from '../components/DeputyCenterLeaderLayout';
import {
  feeProgramChoiceLabel,
  feeProgramTypeLabel,
  normalizeFeeProgramChoice,
  normalizeFeeProgramType,
  programTypesMatch,
} from '@/lib/program-fee-type';

type FeeType = 'APPLICATION' | 'ACCEPTANCE' | 'SCHOOL' | 'OTHER';

type ProgramOption = {
  id: string;
  title: string;
  level: string;
  slug: string;
};

type ProgramChoiceOption = {
  name: string;
  programId: string | null;
  programTypes: string[];
};

type ProgramFee = {
  id: string;
  programId: string | null;
  feeType: FeeType;
  programType: string;
  programChoice: string;
  label: string | null;
  amount: number;
  currency: string;
  session: string;
  description: string | null;
  isActive: boolean;
  program: (ProgramOption & { isActive?: boolean }) | null;
};

type FeeForm = {
  programChoice: string;
  feeType: FeeType;
  programType: string;
  label: string;
  amount: string;
  currency: string;
  session: string;
  description: string;
  isActive: boolean;
};

const SESSION_OPTIONS = ['ALL', '2025/2026', '2026/2027', '2027/2028'];

const FEE_TYPE_OPTIONS: { value: FeeType; label: string }[] = [
  { value: 'APPLICATION', label: 'Application Fee' },
  { value: 'ACCEPTANCE', label: 'Acceptance Fee' },
  { value: 'SCHOOL', label: 'School Fee' },
  { value: 'OTHER', label: 'Other Fee' },
];

const EMPTY_FORM: FeeForm = {
  programChoice: 'ALL',
  feeType: 'ACCEPTANCE',
  programType: 'ALL',
  label: '',
  amount: '',
  currency: 'NGN',
  session: 'ALL',
  description: '',
  isActive: true,
};

const fieldClass =
  'mt-1 h-11 w-full rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100';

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

function feeTypeLabel(type: FeeType) {
  return FEE_TYPE_OPTIONS.find((option) => option.value === type)?.label || type;
}

function feeTypeTone(type: FeeType) {
  switch (type) {
    case 'ACCEPTANCE':
      return 'bg-emerald-50 text-emerald-700 ring-emerald-100';
    case 'SCHOOL':
      return 'bg-sky-50 text-sky-700 ring-sky-100';
    case 'APPLICATION':
      return 'bg-amber-50 text-amber-700 ring-amber-100';
    default:
      return 'bg-violet-50 text-violet-700 ring-violet-100';
  }
}

type ManageFeesScreenProps = {
  initialFeeType?: FeeType | 'ALL';
  title?: string;
  description?: string;
};

export function ManageFeesScreen({
  initialFeeType = 'ALL',
  title = 'Manage Fees',
  description = 'Set acceptance, school, application, and other fees per programme.',
}: ManageFeesScreenProps) {
  const [fees, setFees] = useState<ProgramFee[]>([]);
  const [programTypes, setProgramTypes] = useState<string[]>([]);
  const [programChoices, setProgramChoices] = useState<ProgramChoiceOption[]>([]);
  const [sessions, setSessions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterProgramChoice, setFilterProgramChoice] = useState('ALL');
  const [filterFeeType, setFilterFeeType] = useState<string>(initialFeeType);
  const [filterProgramType, setFilterProgramType] = useState('ALL');
  const [filterSession, setFilterSession] = useState('ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selected, setSelected] = useState<ProgramFee | null>(null);
  const [form, setForm] = useState<FeeForm>({
    ...EMPTY_FORM,
    feeType: initialFeeType === 'ALL' ? 'ACCEPTANCE' : initialFeeType,
  });
  const lockFeeType = initialFeeType !== 'ALL';
  const [alertModal, setAlertModal] = useState<{ title: string; message: string } | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 4000);
  };

  const loadFees = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/deputy-center-leader/fees');
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to load fees');
      }
      setFees(data.fees || []);
      setProgramTypes(data.programTypes || []);
      setProgramChoices(data.programChoices || []);
      setSessions(data.sessions || []);
    } catch (error) {
      console.error(error);
      showMessage('error', error instanceof Error ? error.message : 'Failed to load fees');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadFees();
  }, []);

  const filteredFees = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return fees.filter((fee) => {
      if (
        filterProgramChoice !== 'ALL' &&
        normalizeFeeProgramChoice(fee.programChoice) !== filterProgramChoice &&
        fee.program?.title?.trim() !== filterProgramChoice
      ) {
        return false;
      }
      if (filterFeeType !== 'ALL' && fee.feeType !== filterFeeType) return false;
      if (
        filterProgramType !== 'ALL' &&
        !programTypesMatch(fee.programType, filterProgramType)
      ) {
        return false;
      }
      if (filterSession === 'DEFAULT' && fee.session !== 'ALL') return false;
      if (
        filterSession !== 'ALL' &&
        filterSession !== 'DEFAULT' &&
        fee.session !== filterSession
      ) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        fee.program?.title || '',
        fee.programChoice || '',
        fee.feeType,
        fee.programType || '',
        feeProgramTypeLabel(fee.programType),
        feeProgramChoiceLabel(fee.programChoice),
        fee.label || '',
        fee.session,
        fee.description || '',
        String(fee.amount),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [fees, searchTerm, filterProgramChoice, filterFeeType, filterProgramType, filterSession]);

  const sessionOptions = useMemo(() => {
    const merged = new Set([...SESSION_OPTIONS, ...sessions]);
    return Array.from(merged);
  }, [sessions]);

  const stats = useMemo(() => {
    const active = fees.filter((fee) => fee.isActive).length;
    const byType = FEE_TYPE_OPTIONS.map((option) => ({
      ...option,
      count: fees.filter((fee) => fee.feeType === option.value).length,
    }));
    return { total: fees.length, active, byType };
  }, [fees]);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      programChoice: filterProgramChoice !== 'ALL' ? filterProgramChoice : 'ALL',
      feeType: lockFeeType
        ? (initialFeeType as FeeType)
        : filterFeeType !== 'ALL'
          ? (filterFeeType as FeeType)
          : EMPTY_FORM.feeType,
      programType: filterProgramType !== 'ALL' ? filterProgramType : 'ALL',
    });
    setFormOpen(true);
  };

  const openEdit = (fee: ProgramFee) => {
    setEditingId(fee.id);
    setForm({
      programChoice: normalizeFeeProgramChoice(
        fee.programChoice || fee.program?.title || 'ALL'
      ),
      feeType: fee.feeType,
      programType: normalizeFeeProgramType(fee.programType),
      label: fee.label || '',
      amount: String(fee.amount),
      currency: fee.currency || 'NGN',
      session: fee.session || 'ALL',
      description: fee.description || '',
      isActive: fee.isActive,
    });
    setFormOpen(true);
  };

  const saveFee = async (event: React.FormEvent) => {
    event.preventDefault();
    const amount = Number(form.amount);
    if (!Number.isFinite(amount) || amount < 0) {
      showMessage('error', 'Enter a valid amount');
      return;
    }

    const selectedChoice =
      form.programChoice === 'ALL'
        ? null
        : programChoices.find((choice) => choice.name === form.programChoice) || null;

    const payload = {
      programId: selectedChoice?.programId || null,
      programChoice: form.programChoice || 'ALL',
      feeType: form.feeType,
      programType: form.programType || 'ALL',
      label: form.label.trim() || null,
      amount,
      currency: form.currency.trim() || 'NGN',
      session: form.session.trim() || 'ALL',
      description: form.description.trim() || null,
      isActive: form.isActive,
    };

    setSaving(true);
    try {
      const response = await fetch(
        editingId ? `/api/deputy-center-leader/fees/${editingId}` : '/api/deputy-center-leader/fees',
        {
          method: editingId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) {
        const apiMessage = data.message || 'Failed to save fee';
        setAlertModal({
          title:
            response.status === 409
              ? 'Fee already exists'
              : editingId
                ? 'Could not update fee'
                : 'Could not add fee',
          message: apiMessage,
        });
        return;
      }
      showMessage('success', editingId ? 'Fee updated' : 'Fee created');
      setFormOpen(false);
      setEditingId(null);
      await loadFees();
    } catch {
      setAlertModal({
        title: 'Could not save fee',
        message: 'Something went wrong while saving. Please try again.',
      });
    } finally {
      setSaving(false);
    }
  };

  const deleteFee = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const response = await fetch(`/api/deputy-center-leader/fees/${selected.id}`, {
        method: 'DELETE',
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to delete fee');
      }
      showMessage('success', 'Fee deleted');
      setDeleteOpen(false);
      setSelected(null);
      await loadFees();
    } catch (error) {
      console.error(error);
      showMessage('error', error instanceof Error ? error.message : 'Failed to delete fee');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{title}</h1>
            <p className="mt-1 text-sm text-gray-500">{description}</p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex h-11 items-center justify-center rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add fee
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

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <div className="rounded-2xl border border-[#e5f3ea] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Total fees
            </p>
            <p className="mt-1 text-2xl font-bold text-gray-900">{stats.total}</p>
          </div>
          <div className="rounded-2xl border border-[#e5f3ea] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Active</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">{stats.active}</p>
          </div>
          {stats.byType.slice(0, 3).map((item) => (
            <div
              key={item.value}
              className="rounded-2xl border border-[#e5f3ea] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                {item.label}
              </p>
              <p className="mt-1 text-2xl font-bold text-gray-900">{item.count}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-3 rounded-2xl border border-[#e5f3ea] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search programme, fee type, session..."
              className="h-11 w-full rounded-lg border border-[#cfe8d8] bg-white pl-10 pr-3 text-sm outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
            />
          </div>
          <select
            value={filterProgramChoice}
            onChange={(event) => setFilterProgramChoice(event.target.value)}
            className="h-11 rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
          >
            <option value="ALL">All programmes</option>
            {programChoices.map((choice) => (
              <option key={choice.name} value={choice.name}>
                {choice.name}
              </option>
            ))}
          </select>
          <select
            value={filterFeeType}
            onChange={(event) => setFilterFeeType(event.target.value)}
            className="h-11 rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
          >
            <option value="ALL">All fee types</option>
            {FEE_TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <select
            value={filterProgramType}
            onChange={(event) => setFilterProgramType(event.target.value)}
            className="h-11 rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
          >
            <option value="ALL">All program types</option>
            {programTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
          <select
            value={filterSession}
            onChange={(event) => setFilterSession(event.target.value)}
            className="h-11 rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
          >
            <option value="ALL">All sessions</option>
            <option value="DEFAULT">Default (ALL)</option>
            {sessions.map((session) => (
              <option key={session} value={session}>
                {session}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#e5f3ea] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          {loading ? (
            <div className="flex items-center justify-center px-6 py-16">
              <PageLoader />
            </div>
          ) : filteredFees.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50">
                <Wallet className="h-7 w-7 text-emerald-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900">No fees configured</h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
                Add acceptance, school, or other fees so students are charged the correct amounts.
              </p>
              <button
                type="button"
                onClick={openCreate}
                className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                <Plus className="h-4 w-4" />
                Add fee
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left">
                <thead>
                  <tr className="border-b border-[#e5f3ea] bg-[#f7fbf8]">
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Programme
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Fee type
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Program type
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Amount
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Session
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Status
                    </th>
                    <th className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef6f1]">
                  {filteredFees.map((fee) => (
                    <tr key={fee.id} className="hover:bg-[#f7fbf8]/70">
                      <td className="px-5 py-4">
                        <div className="font-medium text-gray-900">
                          {feeProgramChoiceLabel(fee.programChoice || fee.program?.title)}
                        </div>
                        {fee.label ? (
                          <div className="mt-1 text-xs text-gray-500">{fee.label}</div>
                        ) : null}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${feeTypeTone(fee.feeType)}`}
                        >
                          {feeTypeLabel(fee.feeType)}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-sm font-medium text-gray-700">
                        {feeProgramTypeLabel(fee.programType)}
                      </td>
                      <td className="px-5 py-4 font-semibold text-gray-900">
                        {formatAmount(fee.amount, fee.currency)}
                      </td>
                      <td className="px-5 py-4 text-sm text-gray-600">
                        {fee.session === 'ALL' ? 'All sessions' : fee.session}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                            fee.isActive
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-gray-100 text-gray-500'
                          }`}
                        >
                          {fee.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEdit(fee)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-200 text-emerald-600 hover:bg-emerald-50"
                            aria-label={`Edit ${feeTypeLabel(fee.feeType)}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSelected(fee);
                              setDeleteOpen(true);
                            }}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 text-rose-500 hover:bg-rose-50"
                            aria-label={`Delete ${feeTypeLabel(fee.feeType)}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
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

      {formOpen ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 sm:items-center">
          <form
            onSubmit={(event) => void saveFee(event)}
            className="my-6 flex max-h-[80vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
          >
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[#e5f3ea] px-6 py-5">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  {editingId ? 'Edit fee' : 'Add fee'}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Configure fee amounts by type and session.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold text-gray-900">
                  Fee type
                  <select
                    value={form.feeType}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        feeType: event.target.value as FeeType,
                      }))
                    }
                    className={fieldClass}
                  >
                    {FEE_TYPE_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-sm font-semibold text-gray-900">
                  Program type
                  <select
                    value={form.programType}
                    onChange={(event) => {
                      const nextType = event.target.value;
                      setForm((current) => {
                        const choiceStillValid =
                          current.programChoice === 'ALL' ||
                          programChoices.some(
                            (choice) =>
                              choice.name === current.programChoice &&
                              (nextType === 'ALL' ||
                                choice.programTypes.some((type) =>
                                  programTypesMatch(type, nextType)
                                ))
                          );
                        return {
                          ...current,
                          programType: nextType,
                          programChoice: choiceStillValid ? current.programChoice : 'ALL',
                        };
                      });
                    }}
                    className={fieldClass}
                  >
                    <option value="ALL">All types</option>
                    {programTypes.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-sm font-semibold text-gray-900">
                  Session
                  <select
                    value={form.session}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, session: event.target.value }))
                    }
                    className={fieldClass}
                  >
                    {sessionOptions.map((session) => (
                      <option key={session} value={session}>
                        {session === 'ALL' ? 'All sessions' : session}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-sm font-semibold text-gray-900 sm:col-span-2">
                  Programme
                  <select
                    value={form.programChoice}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        programChoice: event.target.value,
                      }))
                    }
                    className={fieldClass}
                  >
                    <option value="ALL">All Programs</option>
                    {programChoices
                      .filter(
                        (choice) =>
                          form.programType === 'ALL' ||
                          choice.programTypes.some((type) =>
                            programTypesMatch(type, form.programType)
                          )
                      )
                      .map((choice) => (
                        <option key={choice.name} value={choice.name}>
                          {choice.name}
                        </option>
                      ))}
                  </select>
                </label>

                {form.feeType === 'OTHER' ? (
                  <label className="block text-sm font-semibold text-gray-900 sm:col-span-2">
                    Fee label
                    <input
                      value={form.label}
                      onChange={(event) =>
                        setForm((current) => ({ ...current, label: event.target.value }))
                      }
                      placeholder="e.g. Hostel Fee"
                      className={fieldClass}
                    />
                  </label>
                ) : null}

                <label className="block text-sm font-semibold text-gray-900">
                  Amount (NGN)
                  <input
                    required
                    type="number"
                    min="0"
                    step="1"
                    value={form.amount}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, amount: event.target.value }))
                    }
                    placeholder="e.g. 26000"
                    className={fieldClass}
                  />
                </label>

                <label className="block text-sm font-semibold text-gray-900">
                  Status
                  <select
                    value={form.isActive ? 'ACTIVE' : 'INACTIVE'}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        isActive: event.target.value === 'ACTIVE',
                      }))
                    }
                    className={fieldClass}
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="INACTIVE">Inactive</option>
                  </select>
                </label>

                <label className="block text-sm font-semibold text-gray-900 sm:col-span-2">
                  Description
                  <textarea
                    value={form.description}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, description: event.target.value }))
                    }
                    rows={3}
                    placeholder="Optional notes about this fee"
                    className="mt-1 w-full resize-y rounded-lg border border-[#cfe8d8] bg-white px-3 py-2.5 text-sm outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
                  />
                </label>
              </div>
            </div>

            <div className="flex shrink-0 justify-end gap-2 border-t border-[#e5f3ea] px-6 py-4">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="h-10 rounded-lg border border-gray-200 px-4 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {saving ? 'Saving...' : editingId ? 'Save changes' : 'Add fee'}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {deleteOpen && selected ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-gray-900">Delete fee?</h2>
            <p className="mt-2 text-sm text-gray-500">
              This will remove{' '}
              <span className="font-medium text-gray-800">
                {feeTypeLabel(selected.feeType)}
                {selected.program ? ` for ${selected.program.title}` : ''}
              </span>
              . Students will no longer see this amount.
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
                onClick={() => void deleteFee()}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-rose-600 px-4 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Delete
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {alertModal ? (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-xl">
            <div className="flex items-start gap-4 px-6 pt-6">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-50">
                <AlertCircle className="h-5 w-5 text-amber-600" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-bold text-gray-900">{alertModal.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">{alertModal.message}</p>
                <p className="mt-3 text-xs text-gray-500">
                  Change the fee type, degree type, programme, or session, then try again.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAlertModal(null)}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-6 flex justify-end border-t border-gray-100 px-6 py-4">
              <button
                type="button"
                onClick={() => setAlertModal(null)}
                className="h-10 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

export default function ManageFeesPage() {
  return (
    <DeputyCenterLeaderLayout>
      <ManageFeesScreen />
    </DeputyCenterLeaderLayout>
  );
}
