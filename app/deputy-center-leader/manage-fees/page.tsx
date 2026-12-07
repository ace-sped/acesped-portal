'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import DeputyCenterLeaderLayout from '../components/DeputyCenterLeaderLayout';

type FeeType = 'APPLICATION' | 'ACCEPTANCE' | 'SCHOOL' | 'OTHER';

type ProgramOption = {
  id: string;
  title: string;
  level: string;
  slug: string;
};

type ProgramFee = {
  id: string;
  programId: string | null;
  feeType: FeeType;
  label: string | null;
  amount: number;
  currency: string;
  session: string;
  description: string | null;
  isActive: boolean;
  program: (ProgramOption & { isActive?: boolean }) | null;
};

const SESSION_OPTIONS = ['ALL', '2025/2026', '2026/2027', '2027/2028'];

type FeeForm = {
  programId: string;
  feeType: FeeType;
  label: string;
  amount: string;
  currency: string;
  session: string;
  description: string;
  isActive: boolean;
};

const FEE_TYPE_OPTIONS: { value: FeeType; label: string }[] = [
  { value: 'APPLICATION', label: 'Application Fee' },
  { value: 'ACCEPTANCE', label: 'Acceptance Fee' },
  { value: 'SCHOOL', label: 'School Fee' },
  { value: 'OTHER', label: 'Other Fee' },
];

const EMPTY_FORM: FeeForm = {
  programId: '',
  feeType: 'ACCEPTANCE',
  label: '',
  amount: '',
  currency: 'NGN',
  session: 'ALL',
  description: '',
  isActive: true,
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
  const [programs, setPrograms] = useState<ProgramOption[]>([]);
  const [sessions, setSessions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterProgramId, setFilterProgramId] = useState('ALL');
  const [filterFeeType, setFilterFeeType] = useState<string>(initialFeeType);
  const [filterSession, setFilterSession] = useState('ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FeeForm>({
    ...EMPTY_FORM,
    feeType: initialFeeType === 'ALL' ? 'ACCEPTANCE' : initialFeeType,
  });
  const lockFeeType = initialFeeType !== 'ALL';

  const loadFees = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/deputy-center-leader/fees');
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to load fees');
      }
      setFees(data.fees || []);
      setPrograms(data.programs || []);
      setSessions(data.sessions || []);
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : 'Failed to load fees');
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
      if (filterProgramId !== 'ALL' && fee.programId !== filterProgramId) return false;
      if (filterFeeType !== 'ALL' && fee.feeType !== filterFeeType) return false;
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
        fee.program?.level || '',
        fee.feeType,
        fee.label || '',
        fee.session,
        fee.description || '',
        String(fee.amount),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [fees, searchTerm, filterProgramId, filterFeeType, filterSession]);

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
      programId: filterProgramId !== 'ALL' ? filterProgramId : '',
      feeType: lockFeeType ? (initialFeeType as FeeType) : EMPTY_FORM.feeType,
    });
    setFormOpen(true);
  };

  const openEdit = (fee: ProgramFee) => {
    setEditingId(fee.id);
    setForm({
      programId: fee.programId || '',
      feeType: fee.feeType,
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
    if (form.feeType === 'SCHOOL' && !form.programId) {
      toast.error('Select a programme for school fees');
      return;
    }
    const amount = Number(form.amount);
    if (!Number.isFinite(amount) || amount < 0) {
      toast.error('Enter a valid amount');
      return;
    }

    const payload = {
      programId: form.feeType === 'SCHOOL' ? form.programId : null,
      feeType: form.feeType,
      label: form.label.trim() || null,
      amount,
      currency: form.currency.trim() || 'NGN',
      session: form.session.trim() || 'ALL',
      description: form.description.trim() || null,
      isActive: form.isActive,
    };

    try {
      setSaving(true);
      const response = await fetch(
        editingId ? `/api/deputy-center-leader/fees/${editingId}` : '/api/deputy-center-leader/fees',
        {
          method: editingId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to save fee');
      }
      toast.success(editingId ? 'Fee updated' : 'Fee created');
      setFormOpen(false);
      await loadFees();
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : 'Failed to save fee');
    } finally {
      setSaving(false);
    }
  };

  const deleteFee = async (fee: ProgramFee) => {
    const confirmed = window.confirm(
      `Delete ${feeTypeLabel(fee.feeType)}${fee.program ? ` for ${fee.program.title}` : ''}?`
    );
    if (!confirmed) return;
    try {
      const response = await fetch(`/api/deputy-center-leader/fees/${fee.id}`, {
        method: 'DELETE',
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to delete fee');
      }
      toast.success('Fee deleted');
      await loadFees();
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : 'Failed to delete fee');
    }
  };

  return (
    <>
      <div className="mx-auto w-full max-w-[1600px]">
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-emerald-50 p-2.5 ring-1 ring-emerald-100">
              <Wallet className="h-5 w-5 text-emerald-700" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
              <p className="mt-1 text-sm text-gray-500">{description}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            Add Fee
          </button>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
          <div className="rounded-2xl border border-gray-200 bg-white p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-400">Total fees</p>
            <p className="mt-2 text-2xl font-bold text-gray-900">{stats.total}</p>
          </div>
          <div className="rounded-2xl border border-gray-200 bg-white p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-400">Active</p>
            <p className="mt-2 text-2xl font-bold text-emerald-700">{stats.active}</p>
          </div>
          {stats.byType.slice(0, 3).map((item) => (
            <div key={item.value} className="rounded-2xl border border-gray-200 bg-white p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-400">{item.label}</p>
              <p className="mt-2 text-2xl font-bold text-gray-900">{item.count}</p>
            </div>
          ))}
        </div>

        <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search programme, fee type, session..."
              className="h-11 w-full rounded-xl border border-gray-200 bg-gray-50 pl-10 pr-3 text-sm outline-none focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100"
            />
          </div>
          <select
            value={filterProgramId}
            onChange={(event) => setFilterProgramId(event.target.value)}
            className="h-11 rounded-xl border border-gray-200 bg-white px-3 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
          >
            <option value="ALL">All programmes</option>
            {programs.map((program) => (
              <option key={program.id} value={program.id}>
                {program.title}
              </option>
            ))}
          </select>
          <select
            value={filterFeeType}
            onChange={(event) => setFilterFeeType(event.target.value)}
            disabled={lockFeeType}
            className="h-11 rounded-xl border border-gray-200 bg-white px-3 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 disabled:bg-gray-50 disabled:text-gray-500"
          >
            <option value="ALL">All fee types</option>
            {FEE_TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <select
            value={filterSession}
            onChange={(event) => setFilterSession(event.target.value)}
            className="h-11 rounded-xl border border-gray-200 bg-white px-3 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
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

        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          {loading ? (
            <div className="flex items-center justify-center px-6 py-16">
              <Loader2 className="h-7 w-7 animate-spin text-emerald-600" />
            </div>
          ) : filteredFees.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50">
                <Wallet className="h-7 w-7 text-emerald-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900">No fees configured</h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
                Add acceptance, school, or other fees for each programme so students are charged the
                correct amounts.
              </p>
              <button
                type="button"
                onClick={openCreate}
                className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                <Plus className="h-4 w-4" />
                Add Fee
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50/80">
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Programme
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Fee type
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
                <tbody className="divide-y divide-gray-100">
                  {filteredFees.map((fee) => (
                    <tr key={fee.id} className="hover:bg-gray-50/70">
                      <td className="px-5 py-4">
                        {fee.program ? (
                          <>
                            <div className="font-medium text-gray-900">{fee.program.title}</div>
                            <div className="text-xs text-gray-500">{fee.program.level}</div>
                          </>
                        ) : (
                          <div className="font-medium text-gray-900">All programmes</div>
                        )}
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
                            onClick={() => void deleteFee(fee)}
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

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 sm:items-center">
          <form
            onSubmit={(event) => void saveFee(event)}
            className="my-6 flex max-h-[80vh] w-[60%] min-w-0 flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
          >
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-gray-100 px-6 py-5">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  {editingId ? 'Edit Fee' : 'Add Fee'}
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
                    disabled={lockFeeType}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        feeType: event.target.value as FeeType,
                        programId:
                          event.target.value === 'SCHOOL' ? current.programId : '',
                      }))
                    }
                    className="mt-1 h-11 w-full rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 disabled:bg-gray-50 disabled:text-gray-500"
                  >
                    {FEE_TYPE_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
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
                    className="mt-1 h-11 w-full rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
                  >
                    {sessionOptions.map((session) => (
                      <option key={session} value={session}>
                        {session === 'ALL' ? 'All sessions' : session}
                      </option>
                    ))}
                  </select>
                </label>

                {form.feeType === 'SCHOOL' && (
                  <label className="block text-sm font-semibold text-gray-900 sm:col-span-2">
                    Programme
                    <select
                      required
                      value={form.programId}
                      onChange={(event) =>
                        setForm((current) => ({ ...current, programId: event.target.value }))
                      }
                      className="mt-1 h-11 w-full rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
                    >
                      <option value="">Select programme</option>
                      {programs.map((program) => (
                        <option key={program.id} value={program.id}>
                          {program.title} ({program.level})
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {form.feeType === 'OTHER' && (
                  <label className="block text-sm font-semibold text-gray-900 sm:col-span-2">
                    Fee label
                    <input
                      value={form.label}
                      onChange={(event) =>
                        setForm((current) => ({ ...current, label: event.target.value }))
                      }
                      placeholder="e.g. Hostel Fee"
                      className="mt-1 h-11 w-full rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
                    />
                  </label>
                )}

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
                    className="mt-1 h-11 w-full rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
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
                    className="mt-1 h-11 w-full rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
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
                    className="mt-1 w-full resize-y rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
                  />
                </label>
              </div>
            </div>

            <div className="flex shrink-0 justify-end gap-2 border-t border-gray-100 px-6 py-4">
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
      )}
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
