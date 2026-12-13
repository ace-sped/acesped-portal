'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import PageLoader from '@/app/components/shared/PageLoader';
import AdminLayout from '../components/AdminLayout';
import { dliTypeConfig } from '@/lib/dli-milestones';
import type { DocType, MilestoneDocument } from '@/lib/dli-milestones';

const DOC_TYPES: DocType[] = [
  'report',
  'assessment',
  'policy',
  'framework',
  'guideline',
  'milestone',
];

type UploadRow = {
  id: string;
  file: File | null;
  fileLabel: string;
};

type DliForm = {
  title: string;
  type: DocType;
};

const EMPTY_FORM: DliForm = {
  title: '',
  type: 'report',
};

const fieldClass =
  'mt-1 h-11 w-full rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100';

const createUploadRow = (): UploadRow => ({
  id: `upload-${Date.now()}-${Math.random().toString(36).slice(2)}`,
  file: null,
  fileLabel: '',
});

function typeTone(type: DocType) {
  switch (type) {
    case 'report':
      return 'bg-sky-50 text-sky-700 ring-sky-100';
    case 'assessment':
      return 'bg-amber-50 text-amber-700 ring-amber-100';
    case 'policy':
      return 'bg-violet-50 text-violet-700 ring-violet-100';
    case 'framework':
      return 'bg-emerald-50 text-emerald-700 ring-emerald-100';
    case 'guideline':
      return 'bg-teal-50 text-teal-700 ring-teal-100';
    default:
      return 'bg-slate-50 text-slate-700 ring-slate-100';
  }
}

function fileExtension(name: string) {
  const ext = name.split('.').pop();
  return ext ? `.${ext}` : 'file';
}

export default function AdminDlisPage() {
  const [documents, setDocuments] = useState<MilestoneDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selected, setSelected] = useState<MilestoneDocument | null>(null);
  const [form, setForm] = useState<DliForm>(EMPTY_FORM);
  const [existingFiles, setExistingFiles] = useState<{ url: string; fileLabel?: string }[]>([]);
  const [uploadRows, setUploadRows] = useState<UploadRow[]>([createUploadRow()]);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    window.setTimeout(() => setMessage(null), 4000);
  };

  const loadDlis = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/ict/dlis');
      if (!response.ok) {
        throw new Error('Failed to load DLIs');
      }
      const data = await response.json();
      setDocuments(Array.isArray(data) ? (data as MilestoneDocument[]) : []);
    } catch (error) {
      console.error(error);
      showMessage('error', error instanceof Error ? error.message : 'Failed to load DLIs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDlis();
  }, []);

  const stats = useMemo(() => {
    const byType = DOC_TYPES.map((type) => ({
      value: type,
      label: dliTypeConfig[type].label,
      count: documents.filter((doc) => doc.type === type).length,
    })).filter((item) => item.count > 0);

    return {
      total: documents.length,
      withFiles: documents.filter((doc) => (doc.files?.length || 0) > 0 || Boolean(doc.documentUrl && doc.documentUrl !== '#')).length,
      byType,
    };
  }, [documents]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return documents.filter((doc) => {
      if (filterType !== 'ALL' && doc.type !== filterType) return false;
      if (!q) return true;
      const labels = (doc.files || [])
        .map((file) => file.fileLabel || '')
        .join(' ')
        .toLowerCase();
      return (
        doc.title.toLowerCase().includes(q) ||
        dliTypeConfig[doc.type]?.label.toLowerCase().includes(q) ||
        labels.includes(q) ||
        (doc.fileLabel || '').toLowerCase().includes(q)
      );
    });
  }, [documents, filterType, searchTerm]);

  const openCreate = () => {
    setEditingId(null);
    setSelected(null);
    setForm(EMPTY_FORM);
    setExistingFiles([]);
    setUploadRows([createUploadRow()]);
    setFormOpen(true);
  };

  const openEdit = (doc: MilestoneDocument) => {
    setEditingId(doc.id);
    setSelected(doc);
    setForm({ title: doc.title, type: doc.type });
    setExistingFiles(doc.files ?? [{ url: doc.documentUrl, fileLabel: doc.fileLabel }].filter((f) => f.url && f.url !== '#'));
    setUploadRows([createUploadRow()]);
    setFormOpen(true);
  };

  const openDelete = (doc: MilestoneDocument) => {
    setSelected(doc);
    setDeleteOpen(true);
  };

  const updateUploadRow = (id: string, updates: Partial<UploadRow>) => {
    setUploadRows((prev) => prev.map((row) => (row.id === id ? { ...row, ...updates } : row)));
  };

  const uploadSelectedFiles = async () => {
    const rowsWithFile = uploadRows.filter((row) => row.file);
    const uploaded: { url: string; fileLabel?: string }[] = [];

    for (const row of rowsWithFile) {
      const formData = new FormData();
      formData.append('file', row.file!);
      const uploadResponse = await fetch('/api/upload/dli', { method: 'POST', body: formData });
      const data = await uploadResponse.json();
      if (!uploadResponse.ok || !data.success) {
        throw new Error(data.error?.message || data.message || 'Upload failed');
      }
      uploaded.push({ url: data.path, fileLabel: row.fileLabel || undefined });
    }

    return uploaded;
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.title.trim()) {
      showMessage('error', 'Title is required');
      return;
    }

    setSaving(true);
    try {
      const newFiles = await uploadSelectedFiles();
      const files = editingId ? [...existingFiles, ...newFiles] : newFiles;
      const response = await fetch(
        editingId ? `/api/ict/dlis/${editingId}` : '/api/ict/dlis',
        {
          method: editingId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: form.title.trim(),
            type: form.type,
            files,
          }),
        }
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || data.message || 'Failed to save DLI');
      }

      showMessage('success', editingId ? 'DLI updated' : 'DLI created');
      setFormOpen(false);
      await loadDlis();
    } catch (error) {
      console.error(error);
      showMessage('error', error instanceof Error ? error.message : 'Failed to save DLI');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const response = await fetch(`/api/ict/dlis/${selected.id}`, { method: 'DELETE' });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || data.message || 'Failed to delete DLI');
      }
      showMessage('success', 'DLI deleted');
      setDeleteOpen(false);
      setSelected(null);
      await loadDlis();
    } catch (error) {
      console.error(error);
      showMessage('error', error instanceof Error ? error.message : 'Failed to delete DLI');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">DLIs</h1>
            <p className="mt-1 text-sm text-gray-500">
              Manage disbursement-linked indicator milestone documents and supporting files
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex h-11 items-center justify-center rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add DLI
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
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Total DLIs</p>
            <p className="mt-1 text-2xl font-bold text-gray-900">{stats.total}</p>
          </div>
          <div className="rounded-2xl border border-[#e5f3ea] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">With files</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">{stats.withFiles}</p>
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
              placeholder="Search title, type, or file label..."
              className="h-11 w-full rounded-lg border border-[#cfe8d8] bg-white pl-10 pr-3 text-sm outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
            />
          </div>
          <select
            value={filterType}
            onChange={(event) => setFilterType(event.target.value)}
            className="h-11 rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
          >
            <option value="ALL">All types</option>
            {DOC_TYPES.map((type) => (
              <option key={type} value={type}>
                {dliTypeConfig[type].label}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#e5f3ea] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          {loading ? (
            <div className="flex items-center justify-center px-6 py-16">
              <PageLoader />
            </div>
          ) : filtered.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50">
                <FileText className="h-7 w-7 text-emerald-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900">No DLIs found</h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
                Add milestone documents so staff can view and download disbursement-linked indicator
                records.
              </p>
              <button
                type="button"
                onClick={openCreate}
                className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                <Plus className="h-4 w-4" />
                Add DLI
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left">
                <thead>
                  <tr className="border-b border-[#e5f3ea] bg-[#f7fbf8]">
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Title
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Type
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Files
                    </th>
                    <th className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef6f1]">
                  {filtered.map((doc) => {
                    const files =
                      doc.files && doc.files.length > 0
                        ? doc.files
                        : doc.documentUrl && doc.documentUrl !== '#'
                          ? [{ url: doc.documentUrl, fileLabel: doc.fileLabel }]
                          : [];
                    const TypeIcon = dliTypeConfig[doc.type]?.icon || FileText;

                    return (
                      <tr key={doc.id} className="hover:bg-[#f7fbf8]/70">
                        <td className="px-5 py-4">
                          <div className="font-medium text-gray-900">{doc.title}</div>
                          {doc.description ? (
                            <div className="mt-1 line-clamp-1 text-xs text-gray-500">
                              {doc.description}
                            </div>
                          ) : null}
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${typeTone(doc.type)}`}
                          >
                            <TypeIcon className="h-3.5 w-3.5" />
                            {dliTypeConfig[doc.type]?.label || doc.type}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          {files.length === 0 ? (
                            <span className="text-sm text-gray-400">No files</span>
                          ) : (
                            <div className="flex flex-wrap gap-2">
                              {files.slice(0, 2).map((file, index) => (
                                <a
                                  key={`${doc.id}-${index}`}
                                  href={file.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex max-w-[180px] items-center gap-1.5 truncate rounded-lg border border-[#cfe8d8] bg-[#f7fbf8] px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-50"
                                  title={file.fileLabel || 'Document'}
                                >
                                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                                  <span className="truncate">{file.fileLabel || 'Document'}</span>
                                </a>
                              ))}
                              {files.length > 2 ? (
                                <span className="inline-flex items-center rounded-lg bg-gray-50 px-2.5 py-1.5 text-xs font-medium text-gray-500">
                                  +{files.length - 2} more
                                </span>
                              ) : null}
                            </div>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openEdit(doc)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-200 text-emerald-600 hover:bg-emerald-50"
                              aria-label={`Edit ${doc.title}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openDelete(doc)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 text-rose-500 hover:bg-rose-50"
                              aria-label={`Delete ${doc.title}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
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
        </div>
      </div>

      {formOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#e5f3ea] px-6 py-4">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  {editingId ? 'Edit DLI' : 'Add DLI'}
                </h2>
                <p className="mt-0.5 text-sm text-gray-500">
                  {editingId
                    ? 'Update the milestone title, type, and attached documents'
                    : 'Create a milestone record and attach supporting documents'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-5 px-6 py-5">
              <div>
                <label className="text-sm font-medium text-gray-700">Title *</label>
                <input
                  required
                  value={form.title}
                  onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
                  placeholder="e.g. DLI Inception Report"
                  className={fieldClass}
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">Type</label>
                <select
                  value={form.type}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, type: event.target.value as DocType }))
                  }
                  className={fieldClass}
                >
                  {DOC_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {dliTypeConfig[type].label}
                    </option>
                  ))}
                </select>
              </div>

              {editingId ? (
                <div>
                  <label className="text-sm font-medium text-gray-700">Uploaded files</label>
                  {existingFiles.length === 0 ? (
                    <p className="mt-2 text-sm text-gray-500">No files uploaded yet</p>
                  ) : (
                    <div className="mt-2 space-y-2">
                      {existingFiles.map((file, index) => (
                        <div
                          key={`${file.url}-${index}`}
                          className="flex items-center justify-between gap-3 rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-3 py-2.5"
                        >
                          <span className="truncate text-sm font-medium text-gray-900">
                            {file.fileLabel || 'Document'}
                          </span>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <a
                              href={file.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-50"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              View
                            </a>
                            <a
                              href={file.url}
                              download={file.fileLabel}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#cfe8d8] px-2 py-1.5 text-xs font-medium text-gray-600 hover:bg-white"
                            >
                              <Download className="h-3.5 w-3.5" />
                              Download
                            </a>
                            <button
                              type="button"
                              onClick={() =>
                                setExistingFiles((prev) => prev.filter((_, i) => i !== index))
                              }
                              className="rounded-lg p-1.5 text-gray-400 hover:bg-rose-50 hover:text-rose-500"
                              aria-label="Remove file"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : null}

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-sm font-medium text-gray-700">
                    {editingId ? 'Add more documents' : 'Upload files'}
                  </label>
                  <button
                    type="button"
                    onClick={() => setUploadRows((prev) => [createUploadRow(), ...prev])}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-emerald-700 hover:bg-emerald-50"
                  >
                    <Plus className="h-4 w-4" />
                    Add another
                  </button>
                </div>
                <div className="space-y-3">
                  {uploadRows.map((row) => (
                    <div
                      key={row.id}
                      className="flex gap-3 rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] p-3"
                    >
                      <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-2">
                        <div>
                          <span className="mb-1 block text-xs font-medium text-gray-500">File</span>
                          <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-[#cfe8d8] bg-white px-3 py-2 hover:bg-gray-50">
                            <Upload className="h-4 w-4 text-gray-400" />
                            <span className="truncate text-sm text-gray-700">
                              {row.file ? fileExtension(row.file.name) : 'Choose file'}
                            </span>
                            <input
                              type="file"
                              className="sr-only"
                              accept=".pdf,.doc,.docx,.xls,.xlsx,image/*"
                              onChange={(event) => {
                                const file = event.target.files?.[0];
                                updateUploadRow(row.id, {
                                  file: file || null,
                                  fileLabel: file ? file.name : '',
                                });
                                if (event.target) event.target.value = '';
                              }}
                            />
                          </label>
                        </div>
                        <div>
                          <span className="mb-1 block text-xs font-medium text-gray-500">
                            File label
                          </span>
                          <input
                            type="text"
                            value={row.fileLabel}
                            onChange={(event) =>
                              updateUploadRow(row.id, { fileLabel: event.target.value })
                            }
                            placeholder="Auto-filled from file name"
                            className="h-11 w-full rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
                          />
                        </div>
                      </div>
                      {uploadRows.length > 1 ? (
                        <button
                          type="button"
                          onClick={() =>
                            setUploadRows((prev) => prev.filter((item) => item.id !== row.id))
                          }
                          className="h-fit rounded-lg p-2 text-gray-400 hover:bg-rose-50 hover:text-rose-500"
                          aria-label="Remove upload row"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-[#e5f3ea] pt-4">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="h-11 rounded-lg border border-gray-200 px-4 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex h-11 items-center rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : editingId ? (
                    'Save changes'
                  ) : (
                    'Add DLI'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {deleteOpen && selected ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-gray-900">Delete DLI</h2>
            <p className="mt-2 text-sm text-gray-600">
              Delete <span className="font-semibold text-gray-900">{selected.title}</span>? This
              removes the milestone record and its file links. This cannot be undone.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteOpen(false)}
                className="h-10 rounded-lg border border-gray-200 px-4 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleDelete()}
                disabled={saving}
                className="inline-flex h-10 items-center rounded-lg bg-rose-600 px-4 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Delete
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </AdminLayout>
  );
}
