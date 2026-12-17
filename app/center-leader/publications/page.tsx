"use client";

import React, { useEffect, useMemo, useState } from 'react';
import {
  CONTENT_TYPES,
  RESEARCH_CATEGORIES,
  type ContentType,
  type Publication,
} from '@/lib/publications-shared';
import {
  AlertCircle,
  Check,
  FileText,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import CenterLeaderLayout from '../components/CenterLeaderLayout';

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

const fieldClass =
  'mt-1 h-11 w-full rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100';

function slugify(title: string) {
  return title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export default function CenterLeaderPublicationsPage() {
  const [publications, setPublications] = useState<Publication[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editing, setEditing] = useState<Publication | null>(null);
  const [selected, setSelected] = useState<Publication | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 4000);
  };

  const fetchPublications = async (options?: { silent?: boolean }) => {
    if (!options?.silent) setLoading(true);
    try {
      const res = await fetch('/api/admin/publications');
      const data = await res.json();
      if (data.success) setPublications(data.publications || []);
      else showMessage('error', data.message || 'Failed to load publications');
    } catch (error) {
      console.error(error);
      if (!options?.silent) showMessage('error', 'Failed to load publications');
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
        item.type.toLowerCase().includes(q) ||
        String(item.year).includes(q) ||
        (item.journal || '').toLowerCase().includes(q)
    );
  }, [publications, search]);

  const stats = useMemo(
    () => [
      { label: 'Total', value: publications.length },
      {
        label: 'Published',
        value: publications.filter((item) => item.isPublished !== false).length,
      },
      {
        label: 'Featured',
        value: publications.filter((item) => item.isFeatured).length,
      },
    ],
    [publications]
  );

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setFormOpen(true);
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
    setFormOpen(true);
  };

  const openDelete = (item: Publication) => {
    setSelected(item);
    setDeleteOpen(true);
  };

  const handleTitleChange = (title: string) => {
    setForm((prev) => {
      const autoSlug = !editing || prev.slug === slugify(prev.title) || !prev.slug;
      return {
        ...prev,
        title,
        slug: autoSlug ? slugify(title) : prev.slug,
      };
    });
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...(editing ? { id: editing.id } : {}),
        ...form,
        slug: form.slug.trim() || slugify(form.title),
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
      setFormOpen(false);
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

  const handleDelete = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/publications?id=${selected.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!data.success) {
        showMessage('error', data.message || 'Failed to delete publication');
        return;
      }
      showMessage('success', 'Publication deleted');
      setPublications((current) => current.filter((item) => item.id !== selected.id));
      setDeleteOpen(false);
      setSelected(null);
      await fetchPublications({ silent: true });
    } catch (error) {
      console.error(error);
      showMessage('error', 'Failed to delete publication');
    } finally {
      setSaving(false);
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
    <CenterLeaderLayout>
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Publications</h1>
            <p className="mt-1 text-sm text-gray-500">
              Manage archive entries shown on the public publications pages
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex h-11 items-center justify-center rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add publication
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

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-[#e5f3ea] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                {stat.label}
              </p>
              <p className="mt-1 text-2xl font-bold text-gray-900">{stat.value}</p>
            </div>
          ))}
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by title, author, type, or year..."
            className="h-11 w-full rounded-lg border border-[#cfe8d8] bg-white pl-10 pr-4 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
          />
        </div>

        <section className="overflow-hidden rounded-2xl border border-[#e5f3ea] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-sm text-gray-500">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-emerald-600" />
              Loading publications...
            </div>
          ) : filtered.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <FileText className="mx-auto h-8 w-8 text-emerald-300" />
              <p className="mt-2 text-sm font-medium text-gray-700">No publications found</p>
              <p className="mt-1 text-xs text-gray-500">
                Add a publication to show it on the public archive
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#eef6f1]">
              {filtered.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 px-5 py-4 hover:bg-[#f8fcf9] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <h3 className="truncate font-semibold text-gray-900">{item.title}</h3>
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                        {item.type}
                      </span>
                      {item.isPublished === false ? (
                        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-gray-600">
                          Draft
                        </span>
                      ) : null}
                      {item.isFeatured ? (
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-700">
                          Featured
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs text-gray-500">
                      {item.year} · {item.authors.map((author) => author.name).join(', ')}
                      {item.journal ? ` · ${item.journal}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-emerald-700 hover:bg-emerald-50"
                      title="Edit"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openDelete(item)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-rose-600 hover:bg-rose-50"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {formOpen ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 sm:items-center">
          <form
            onSubmit={handleSubmit}
            className="my-6 flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
          >
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-gray-100 px-6 py-5">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">
                  {editing ? 'Edit Publication' : 'Add Publication'}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Entries appear in the public research archive
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFormOpen(false);
                  setEditing(null);
                }}
                className="inline-flex h-9 items-center rounded-lg border border-gray-200 bg-white px-3 text-sm font-medium text-gray-800 hover:bg-gray-50"
              >
                Close
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5">
              <label className="block text-sm font-semibold text-gray-900">
                Title *
                <input
                  required
                  value={form.title}
                  onChange={(event) => handleTitleChange(event.target.value)}
                  className={fieldClass}
                  placeholder="Publication title"
                />
              </label>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold text-gray-900">
                  Year *
                  <input
                    type="number"
                    required
                    value={form.year}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        year: Number(event.target.value) || prev.year,
                      }))
                    }
                    className={fieldClass}
                  />
                </label>
                <label className="block text-sm font-semibold text-gray-900">
                  Type *
                  <select
                    value={form.type}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        type: event.target.value as ContentType,
                      }))
                    }
                    className={fieldClass}
                  >
                    {CONTENT_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm font-semibold text-gray-900 sm:col-span-2">
                  Authors * (comma-separated)
                  <input
                    required
                    value={form.authors}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, authors: event.target.value }))
                    }
                    className={fieldClass}
                    placeholder="Nweke, Chioma, Sani, Ibrahim"
                  />
                </label>
                <label className="block text-sm font-semibold text-gray-900">
                  Journal
                  <input
                    value={form.journal}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, journal: event.target.value }))
                    }
                    className={fieldClass}
                  />
                </label>
                <label className="block text-sm font-semibold text-gray-900">
                  DOI
                  <input
                    value={form.doi}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, doi: event.target.value }))
                    }
                    className={fieldClass}
                    placeholder="10.1000/xyz"
                  />
                </label>
                <label className="block text-sm font-semibold text-gray-900 sm:col-span-2">
                  Source URL
                  <input
                    value={form.sourceUrl}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, sourceUrl: event.target.value }))
                    }
                    className={fieldClass}
                    placeholder="https://..."
                  />
                </label>
                <label className="block text-sm font-semibold text-gray-900 sm:col-span-2">
                  Slug
                  <input
                    value={form.slug}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, slug: event.target.value }))
                    }
                    className={`${fieldClass} font-mono`}
                  />
                </label>
              </div>

              <label className="block text-sm font-semibold text-gray-900">
                Abstract *
                <textarea
                  required
                  rows={5}
                  value={form.abstract}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, abstract: event.target.value }))
                  }
                  className="mt-1 w-full resize-y rounded-lg border border-[#cfe8d8] bg-white px-3 py-2.5 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
                />
              </label>

              <div>
                <p className="mb-2 text-sm font-semibold text-gray-900">Categories</p>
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
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        {category}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap gap-4">
                <label className="inline-flex items-center gap-2 text-sm font-semibold text-gray-900">
                  <input
                    type="checkbox"
                    checked={form.isPublished}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, isPublished: event.target.checked }))
                    }
                    className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  Published
                </label>
                <label className="inline-flex items-center gap-2 text-sm font-semibold text-gray-900">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, isFeatured: event.target.checked }))
                    }
                    className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  Featured
                </label>
              </div>
            </div>

            <div className="flex shrink-0 justify-end gap-2 border-t border-gray-100 px-6 py-4">
              <button
                type="button"
                onClick={() => {
                  setFormOpen(false);
                  setEditing(null);
                }}
                className="h-10 rounded-lg border border-gray-200 px-4 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-10 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {saving ? 'Saving...' : editing ? 'Save changes' : 'Create publication'}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {deleteOpen && selected ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Delete publication</h2>
                <p className="mt-2 text-sm text-gray-600">
                  Delete <span className="font-semibold">{selected.title}</span>? This cannot be
                  undone.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDeleteOpen(false)}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-50 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-6 flex justify-end gap-2">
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
                className="h-10 rounded-lg bg-rose-600 px-4 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {saving ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </CenterLeaderLayout>
  );
}
