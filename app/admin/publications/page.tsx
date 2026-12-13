'use client';

import React, { useEffect, useMemo, useState } from 'react';
import AdminLayout from '../components/AdminLayout';
import {
  CONTENT_TYPES,
  RESEARCH_CATEGORIES,
  type ContentType,
  type Publication,
} from '@/lib/publications-shared';
import {
  AlertCircle,
  Check,
  Edit,
  FileText,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';

type FormState = {
  title: string;
  slug: string;
  abstract: string;
  authors: string;
  year: number;
  type: ContentType;
  center: string;
  categories: string[];
  journal: string;
  doi: string;
  sourceUrl: string;
  isPublished: boolean;
  isFeatured: boolean;
  displayOrder: number;
};

const emptyForm = (): FormState => ({
  title: '',
  slug: '',
  abstract: '',
  authors: '',
  year: new Date().getFullYear(),
  type: 'Discussion Paper',
  center: 'ACE-SPED',
  categories: [],
  journal: '',
  doi: '',
  sourceUrl: '',
  isPublished: true,
  isFeatured: false,
  displayOrder: 0,
});

export default function PublicationsSettingsPage() {
  const [publications, setPublications] = useState<Publication[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Publication | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 4000);
  };

  const fetchPublications = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/publications');
      const data = await res.json();
      if (data.success) setPublications(data.publications || []);
      else showMessage('error', data.message || 'Failed to load publications');
    } catch (error) {
      console.error(error);
      showMessage('error', 'Failed to load publications');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchPublications();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return publications;
    return publications.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.authors.some((author) => author.name.toLowerCase().includes(q)) ||
        item.type.toLowerCase().includes(q)
    );
  }, [publications, search]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setShowModal(true);
  };

  const openEdit = (item: Publication) => {
    setEditing(item);
    setForm({
      title: item.title,
      slug: item.slug,
      abstract: item.abstract,
      authors: item.authors.map((author) => author.name).join(', '),
      year: item.year,
      type: item.type,
      center: item.center,
      categories: item.categories || [],
      journal: item.journal || '',
      doi: item.doi || '',
      sourceUrl: item.sourceUrl || '',
      isPublished: item.isPublished !== false,
      isFeatured: Boolean(item.isFeatured),
      displayOrder: 0,
    });
    setShowModal(true);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...(editing ? { id: editing.id } : {}),
        ...form,
        authors: form.authors
          .split(',')
          .map((name) => name.trim())
          .filter(Boolean)
          .map((name) => ({ name })),
      };
      const res = await fetch('/api/admin/publications', {
        method: editing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!data.success) {
        showMessage('error', data.message || 'Failed to save publication');
        return;
      }
      showMessage('success', editing ? 'Publication updated' : 'Publication created');
      setShowModal(false);
      setEditing(null);
      setForm(emptyForm());
      await fetchPublications();
    } catch (error) {
      console.error(error);
      showMessage('error', 'Failed to save publication');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: Publication) => {
    if (!confirm(`Delete "${item.title}"?`)) return;
    try {
      const res = await fetch(`/api/admin/publications?id=${item.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!data.success) {
        showMessage('error', data.message || 'Failed to delete publication');
        return;
      }
      showMessage('success', 'Publication deleted');
      await fetchPublications();
    } catch (error) {
      console.error(error);
      showMessage('error', 'Failed to delete publication');
    }
  };

  const toggleCategory = (category: string) => {
    setForm((prev) => ({
      ...prev,
      categories: prev.categories.includes(category)
        ? prev.categories.filter((item) => item !== category)
        : [...prev.categories, category],
    }));
  };

  return (
    <AdminLayout>
      <div className="p-8">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Publications</h1>
            <p className="mt-1 text-gray-600 dark:text-gray-400">
              Manage archive entries shown on the public publications pages.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center rounded-lg bg-emerald-600 px-4 py-2 text-white hover:bg-emerald-700"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add Publication
          </button>
        </div>

        {message ? (
          <div
            className={`mb-6 flex items-center rounded-lg p-4 ${
              message.type === 'success'
                ? 'bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-300'
                : 'bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-300'
            }`}
          >
            {message.type === 'success' ? (
              <Check className="mr-2 h-5 w-5" />
            ) : (
              <AlertCircle className="mr-2 h-5 w-5" />
            )}
            {message.text}
          </div>
        ) : null}

        <div className="mb-6 relative max-w-md">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search publications..."
            className="w-full rounded-lg border border-gray-300 bg-white py-2.5 pr-4 pl-10 text-sm dark:border-gray-600 dark:bg-gray-800"
          />
        </div>

        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-gray-500">
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Loading publications...
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-gray-500">
              <FileText className="mb-3 h-8 w-8" />
              No publications found.
            </div>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-gray-700">
              {filtered.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <h3 className="truncate font-semibold text-gray-900 dark:text-white">
                        {item.title}
                      </h3>
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                        {item.type}
                      </span>
                      {item.isPublished === false ? (
                        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-600">
                          Draft
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs text-gray-500">
                      {item.year} · {item.authors.map((author) => author.name).join(', ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="rounded-lg p-2 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/20"
                    >
                      <Edit className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      className="rounded-lg p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {showModal ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white shadow-2xl dark:bg-gray-800">
              <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4 dark:border-gray-700">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                  {editing ? 'Edit Publication' : 'Add Publication'}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setEditing(null);
                  }}
                  className="p-2 text-gray-500 hover:text-gray-800"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4 p-6">
                <div>
                  <label className="mb-1 block text-sm font-medium">Title *</label>
                  <input
                    required
                    value={form.title}
                    onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm font-medium">Year *</label>
                    <input
                      type="number"
                      required
                      value={form.year}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, year: Number(e.target.value) || prev.year }))
                      }
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium">Type *</label>
                    <select
                      value={form.type}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, type: e.target.value as ContentType }))
                      }
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700"
                    >
                      {CONTENT_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">Authors * (comma-separated)</label>
                  <input
                    required
                    value={form.authors}
                    onChange={(e) => setForm((prev) => ({ ...prev, authors: e.target.value }))}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">Abstract *</label>
                  <textarea
                    required
                    rows={5}
                    value={form.abstract}
                    onChange={(e) => setForm((prev) => ({ ...prev, abstract: e.target.value }))}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">Categories</label>
                  <div className="flex flex-wrap gap-2">
                    {RESEARCH_CATEGORIES.map((category) => {
                      const active = form.categories.includes(category);
                      return (
                        <button
                          key={category}
                          type="button"
                          onClick={() => toggleCategory(category)}
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            active
                              ? 'bg-emerald-600 text-white'
                              : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200'
                          }`}
                        >
                          {category}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm font-medium">Journal</label>
                    <input
                      value={form.journal}
                      onChange={(e) => setForm((prev) => ({ ...prev, journal: e.target.value }))}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium">DOI</label>
                    <input
                      value={form.doi}
                      onChange={(e) => setForm((prev) => ({ ...prev, doi: e.target.value }))}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-4">
                  <label className="inline-flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={form.isPublished}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, isPublished: e.target.checked }))
                      }
                    />
                    Published
                  </label>
                  <label className="inline-flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={form.isFeatured}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, isFeatured: e.target.checked }))
                      }
                    />
                    Featured
                  </label>
                </div>

                <div className="flex justify-end gap-3 border-t border-gray-200 pt-4 dark:border-gray-700">
                  <button
                    type="button"
                    onClick={() => {
                      setShowModal(false);
                      setEditing(null);
                    }}
                    className="rounded-lg border border-gray-300 px-4 py-2 dark:border-gray-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-emerald-600 px-4 py-2 text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : editing ? 'Update' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        ) : null}
      </div>
    </AdminLayout>
  );
}
