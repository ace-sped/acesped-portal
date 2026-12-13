'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Check,
  Edit,
  Eye,
  FlaskConical,
  Loader2,
  MapPin,
  Plus,
  Search,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import PageLoader from '@/app/components/shared/PageLoader';
import AdminLayout from '../../components/AdminLayout';
import { asStringList } from '@/lib/laboratories-shared';

type Laboratory = {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string | null;
  color: string | null;
  image: string | null;
  equipment: unknown;
  researchAreas: unknown;
  capacity: string | null;
  location: string | null;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

type FormState = {
  name: string;
  slug: string;
  description: string;
  icon: string;
  color: string;
  image: string;
  equipment: string;
  researchAreas: string;
  capacity: string;
  location: string;
  displayOrder: number;
  isActive: boolean;
  slugTouched: boolean;
};

const ICON_OPTIONS = ['Zap', 'Sun', 'Battery', 'Gauge', 'Cpu', 'Settings', 'FlaskConical'];
const COLOR_OPTIONS = [
  'from-green-500 to-emerald-500',
  'from-blue-500 to-cyan-500',
  'from-purple-500 to-pink-500',
  'from-orange-500 to-red-500',
  'from-indigo-500 to-blue-500',
  'from-teal-500 to-green-500',
];

const fieldClass =
  'mt-1 w-full rounded-lg border border-[#cfe8d8] bg-white px-3 py-2.5 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100';

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function emptyForm(): FormState {
  return {
    name: '',
    slug: '',
    description: '',
    icon: 'FlaskConical',
    color: 'from-green-500 to-emerald-500',
    image: '/images/lab.jpg',
    equipment: '',
    researchAreas: '',
    capacity: '',
    location: '',
    displayOrder: 0,
    isActive: true,
    slugTouched: false,
  };
}

function linesToText(value: unknown) {
  return asStringList(value).join('\n');
}

export default function AdminLaboratoriesPage() {
  const [laboratories, setLaboratories] = useState<Laboratory[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>(
    'ALL'
  );
  const [showModal, setShowModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [editing, setEditing] = useState<Laboratory | null>(null);
  const [selected, setSelected] = useState<Laboratory | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    window.setTimeout(() => setMessage(null), 4000);
  };

  const fetchLaboratories = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/admin/laboratories?all=true');
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to load laboratories');
      }
      setLaboratories(Array.isArray(data.laboratories) ? data.laboratories : []);
    } catch (error) {
      console.error(error);
      setLaboratories([]);
      showMessage(
        'error',
        error instanceof Error ? error.message : 'Failed to load laboratories'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchLaboratories();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return laboratories
      .filter((lab) => {
        if (statusFilter === 'ACTIVE' && !lab.isActive) return false;
        if (statusFilter === 'INACTIVE' && lab.isActive) return false;
        if (!q) return true;
        return (
          lab.name.toLowerCase().includes(q) ||
          lab.slug.toLowerCase().includes(q) ||
          lab.description.toLowerCase().includes(q) ||
          (lab.location || '').toLowerCase().includes(q) ||
          (lab.capacity || '').toLowerCase().includes(q) ||
          asStringList(lab.equipment).join(' ').toLowerCase().includes(q) ||
          asStringList(lab.researchAreas).join(' ').toLowerCase().includes(q)
        );
      })
      .sort(
        (a, b) =>
          a.displayOrder - b.displayOrder || a.name.localeCompare(b.name)
      );
  }, [laboratories, search, statusFilter]);

  const stats = useMemo(() => {
    const active = laboratories.filter((item) => item.isActive).length;
    return {
      total: laboratories.length,
      active,
      inactive: laboratories.length - active,
    };
  }, [laboratories]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setShowModal(true);
  };

  const openEdit = (lab: Laboratory) => {
    setEditing(lab);
    setForm({
      name: lab.name,
      slug: lab.slug,
      description: lab.description,
      icon: lab.icon || 'FlaskConical',
      color: lab.color || 'from-green-500 to-emerald-500',
      image: lab.image || '/images/lab.jpg',
      equipment: linesToText(lab.equipment),
      researchAreas: linesToText(lab.researchAreas),
      capacity: lab.capacity || '',
      location: lab.location || '',
      displayOrder: lab.displayOrder ?? 0,
      isActive: lab.isActive,
      slugTouched: true,
    });
    setShowModal(true);
  };

  const openView = (lab: Laboratory) => {
    setSelected(lab);
    setShowViewModal(true);
  };

  const openDelete = (lab: Laboratory) => {
    setSelected(lab);
    setShowDeleteModal(true);
  };

  const handleNameChange = (name: string) => {
    setForm((prev) => ({
      ...prev,
      name,
      slug: prev.slugTouched ? prev.slug : slugify(name),
    }));
  };

  const handleImageUpload = async (file: File) => {
    if (file.size > 10 * 1024 * 1024) {
      showMessage('error', 'File size must be less than 10MB');
      return;
    }
    if (!file.type.startsWith('image/')) {
      showMessage('error', 'Please upload an image file');
      return;
    }

    setUploading(true);
    try {
      const sigResponse = await fetch(
        `/api/upload/signature?folder=laboratories&timestamp=${Math.round(Date.now() / 1000)}`
      );
      const sigData = await sigResponse.json();
      if (!sigData.success) throw new Error('Failed to get upload signature');

      const formDataValue = new FormData();
      formDataValue.append('file', file);
      formDataValue.append('api_key', sigData.apiKey);
      formDataValue.append('timestamp', sigData.timestamp.toString());
      formDataValue.append('signature', sigData.signature);
      formDataValue.append('folder', sigData.folder);

      const uploadResponse = await fetch(
        `https://api.cloudinary.com/v1_1/${sigData.cloudName}/image/upload`,
        {
          method: 'POST',
          body: formDataValue,
        }
      );
      const data = await uploadResponse.json();
      if (!uploadResponse.ok) {
        throw new Error(data.error?.message || data.message || 'Upload failed');
      }

      let path = String(data.secure_url || '');
      if (path.includes('res.cloudinary.com')) {
        path = path.replace('/upload/', '/upload/f_auto,q_auto/');
      }
      setForm((prev) => ({ ...prev, image: path }));
      showMessage('success', 'Image uploaded');
    } catch (error) {
      console.error(error);
      showMessage(
        'error',
        error instanceof Error ? error.message : 'Failed to upload image'
      );
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const name = form.name.trim();
    const description = form.description.trim();
    const slug = slugify(form.slug || name);

    if (!name || !description || !slug) {
      showMessage('error', 'Name, description, and slug are required');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name,
        slug,
        description,
        icon: form.icon.trim() || null,
        color: form.color.trim() || null,
        image: form.image.trim() || '/images/lab.jpg',
        equipment: form.equipment,
        researchAreas: form.researchAreas,
        capacity: form.capacity.trim() || null,
        location: form.location.trim() || null,
        displayOrder: Number(form.displayOrder) || 0,
        isActive: form.isActive,
      };

      const response = await fetch(
        editing
          ? `/api/admin/laboratories/${editing.id}`
          : '/api/admin/laboratories',
        {
          method: editing ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to save laboratory');
      }

      showMessage('success', editing ? 'Laboratory updated' : 'Laboratory created');
      setShowModal(false);
      setEditing(null);
      setForm(emptyForm());
      await fetchLaboratories();
    } catch (error) {
      console.error(error);
      showMessage(
        'error',
        error instanceof Error ? error.message : 'Failed to save laboratory'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const response = await fetch(`/api/admin/laboratories/${selected.id}`, {
        method: 'DELETE',
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to delete laboratory');
      }
      showMessage('success', 'Laboratory deleted');
      setShowDeleteModal(false);
      setSelected(null);
      await fetchLaboratories();
    } catch (error) {
      console.error(error);
      showMessage(
        'error',
        error instanceof Error ? error.message : 'Failed to delete laboratory'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <div className="p-8">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-emerald-700">
              <FlaskConical className="h-3.5 w-3.5" />
              News Settings
            </div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              Laboratories
            </h1>
            <p className="mt-1 text-gray-600 dark:text-gray-400">
              Create and manage research laboratories shown on the public About page.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex h-11 items-center rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add Laboratory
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

        <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-[#e5f3ea] bg-white px-5 py-4 dark:border-gray-700 dark:bg-gray-800">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Total
            </p>
            <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
              {stats.total}
            </p>
          </div>
          <div className="rounded-xl border border-[#e5f3ea] bg-white px-5 py-4 dark:border-gray-700 dark:bg-gray-800">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Active
            </p>
            <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
              {stats.active}
            </p>
          </div>
          <div className="rounded-xl border border-[#e5f3ea] bg-white px-5 py-4 dark:border-gray-700 dark:bg-gray-800">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Inactive
            </p>
            <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
              {stats.inactive}
            </p>
          </div>
        </div>

        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, location, capacity, equipment..."
              className="h-11 w-full rounded-lg border border-[#cfe8d8] bg-white pr-3 pl-10 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 dark:border-gray-600 dark:bg-gray-800"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE')
            }
            className="h-11 rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 dark:border-gray-600 dark:bg-gray-800"
          >
            <option value="ALL">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>

        <div className="overflow-hidden rounded-xl border border-[#e5f3ea] bg-white dark:border-gray-700 dark:bg-gray-800">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <PageLoader label="Loading laboratories…" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center text-gray-500">
              <FlaskConical className="mb-3 h-8 w-8 text-emerald-600" />
              <p className="font-medium text-gray-900 dark:text-white">
                No laboratories found
              </p>
              <p className="mt-1 text-sm">Try clearing search or add a new laboratory.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] text-left">
                <thead className="border-b border-[#e5f3ea] bg-[#f7fbf8] dark:border-gray-700 dark:bg-gray-900/40">
                  <tr>
                    <th className="px-5 py-3.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                      Laboratory
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                      Location
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                      Capacity
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                      Order
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                      Status
                    </th>
                    <th className="px-5 py-3.5 text-right text-xs font-semibold tracking-wide text-gray-500 uppercase">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef6f1] dark:divide-gray-700">
                  {filtered.map((lab) => (
                    <tr
                      key={lab.id}
                      className="hover:bg-[#f7fbf8]/70 dark:hover:bg-gray-700/40"
                    >
                      <td className="px-5 py-4">
                        <div className="flex min-w-0 items-center gap-3">
                          {lab.image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={lab.image}
                              alt={lab.name}
                              className="h-11 w-11 shrink-0 rounded-xl object-cover ring-2 ring-emerald-50"
                            />
                          ) : (
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
                              <FlaskConical className="h-5 w-5" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-gray-900 dark:text-white">
                              {lab.name}
                            </p>
                            <p className="mt-0.5 line-clamp-1 text-xs text-gray-500">
                              {lab.slug}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-600 dark:text-gray-300">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                          {lab.location || '—'}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-600 dark:text-gray-300">
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                          {lab.capacity || '—'}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-sm font-medium text-gray-800 dark:text-gray-200">
                        {lab.displayOrder}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${
                            lab.isActive
                              ? 'bg-emerald-50 text-emerald-700 ring-emerald-100'
                              : 'bg-rose-50 text-rose-700 ring-rose-100'
                          }`}
                        >
                          {lab.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openView(lab)}
                            className="rounded-lg p-2 text-gray-500 hover:bg-emerald-50 hover:text-emerald-700"
                            title="View"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(lab)}
                            className="rounded-lg p-2 text-emerald-600 hover:bg-emerald-50"
                            title="Edit"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openDelete(lab)}
                            className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="border-t border-[#e5f3ea] px-5 py-3 text-sm text-gray-500 dark:border-gray-700">
            Showing {filtered.length} of {laboratories.length} laboratories
          </div>
        </div>

        {showModal ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white shadow-2xl dark:bg-gray-800">
              <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4 dark:border-gray-700">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                  {editing ? 'Edit Laboratory' : 'Add Laboratory'}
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
                <div className="flex flex-col items-center text-center">
                  <label className="mb-3 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Laboratory Image
                  </label>
                  <div className="relative mb-3 h-36 w-36 overflow-hidden rounded-2xl border-2 border-[#cfe8d8] bg-[#f7fbf8] dark:border-gray-600 dark:bg-gray-900/40">
                    {form.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={form.image}
                        alt="Laboratory preview"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <Camera className="h-8 w-8 text-gray-400" />
                      </div>
                    )}
                    {uploading ? (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                        <PageLoader size="sm" label="" />
                      </div>
                    ) : null}
                  </div>
                  <input
                    type="file"
                    id="laboratory-image-upload"
                    accept="image/*"
                    className="hidden"
                    disabled={uploading}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleImageUpload(file);
                      e.target.value = '';
                    }}
                  />
                  <label
                    htmlFor="laboratory-image-upload"
                    className={`inline-flex cursor-pointer items-center rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 ${
                      uploading ? 'pointer-events-none opacity-60' : ''
                    }`}
                  >
                    <Upload className="mr-2 h-4 w-4" />
                    {uploading ? 'Uploading...' : form.image ? 'Change Image' : 'Upload Image'}
                  </label>
                  <p className="mt-2 text-xs text-gray-500">
                    Max 10MB. JPG, PNG, or GIF.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Name *
                    </label>
                    <input
                      required
                      value={form.name}
                      onChange={(e) => handleNameChange(e.target.value)}
                      className={fieldClass}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Slug *
                    </label>
                    <input
                      required
                      value={form.slug}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          slug: e.target.value,
                          slugTouched: true,
                        }))
                      }
                      className={fieldClass}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Description *
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={form.description}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, description: e.target.value }))
                    }
                    className={fieldClass}
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Location
                    </label>
                    <input
                      value={form.location}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, location: e.target.value }))
                      }
                      placeholder="Building A, Floor 2"
                      className={fieldClass}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Capacity
                    </label>
                    <input
                      value={form.capacity}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, capacity: e.target.value }))
                      }
                      placeholder="20 students"
                      className={fieldClass}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Icon
                    </label>
                    <select
                      value={form.icon}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, icon: e.target.value }))
                      }
                      className={fieldClass}
                    >
                      {ICON_OPTIONS.map((icon) => (
                        <option key={icon} value={icon}>
                          {icon}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Color gradient
                    </label>
                    <select
                      value={form.color}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, color: e.target.value }))
                      }
                      className={fieldClass}
                    >
                      {COLOR_OPTIONS.map((color) => (
                        <option key={color} value={color}>
                          {color}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Display order
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={form.displayOrder}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          displayOrder: Number(e.target.value) || 0,
                        }))
                      }
                      className={fieldClass}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Equipment (one per line)
                    </label>
                    <textarea
                      rows={5}
                      value={form.equipment}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, equipment: e.target.value }))
                      }
                      placeholder="Power system simulators&#10;High-voltage testing equipment"
                      className={fieldClass}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Research areas (one per line)
                    </label>
                    <textarea
                      rows={5}
                      value={form.researchAreas}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          researchAreas: e.target.value,
                        }))
                      }
                      placeholder="Power system stability&#10;Smart grid technologies"
                      className={fieldClass}
                    />
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, isActive: e.target.checked }))
                    }
                    className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  Active
                </label>

                <div className="flex justify-end gap-3 border-t border-gray-200 pt-4 dark:border-gray-700">
                  <button
                    type="button"
                    onClick={() => {
                      setShowModal(false);
                      setEditing(null);
                    }}
                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium dark:border-gray-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Saving...
                      </>
                    ) : editing ? (
                      'Update Laboratory'
                    ) : (
                      'Create Laboratory'
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        ) : null}

        {showViewModal && selected ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-2xl dark:bg-gray-800">
              <div className="flex items-start justify-between border-b border-gray-200 px-6 py-4 dark:border-gray-700">
                <div className="flex min-w-0 items-center gap-3 pr-4">
                  {selected.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={selected.image}
                      alt={selected.name}
                      className="h-12 w-12 shrink-0 rounded-xl object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
                      <FlaskConical className="h-5 w-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                      {selected.name}
                    </h2>
                    <p className="text-sm text-gray-500">{selected.slug}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowViewModal(false);
                    setSelected(null);
                  }}
                  className="p-2 text-gray-500 hover:text-gray-800"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-4 p-6">
                <p className="text-sm leading-relaxed text-gray-700 dark:text-gray-300">
                  {selected.description}
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-lg border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3 dark:border-gray-700 dark:bg-gray-900/40">
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Location
                    </p>
                    <p className="mt-1 text-sm text-gray-900 dark:text-white">
                      {selected.location || '—'}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3 dark:border-gray-700 dark:bg-gray-900/40">
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Capacity
                    </p>
                    <p className="mt-1 text-sm text-gray-900 dark:text-white">
                      {selected.capacity || '—'}
                    </p>
                  </div>
                </div>

                {asStringList(selected.equipment).length > 0 ? (
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Equipment
                    </p>
                    <ul className="space-y-1.5">
                      {asStringList(selected.equipment).map((item) => (
                        <li
                          key={item}
                          className="rounded-lg border border-[#e5f3ea] px-3 py-2 text-sm dark:border-gray-700"
                        >
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {asStringList(selected.researchAreas).length > 0 ? (
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Research areas
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {asStringList(selected.researchAreas).map((item) => (
                        <span
                          key={item}
                          className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="flex justify-end gap-3 border-t border-gray-200 px-6 py-4 dark:border-gray-700">
                <button
                  type="button"
                  onClick={() => {
                    setShowViewModal(false);
                    openEdit(selected);
                  }}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowViewModal(false);
                    setSelected(null);
                  }}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm dark:border-gray-600"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {showDeleteModal && selected ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl dark:bg-gray-800">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                Delete Laboratory
              </h2>
              <p className="mt-3 text-sm text-gray-600 dark:text-gray-400">
                Delete &quot;{selected.name}&quot;? This cannot be undone.
              </p>
              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowDeleteModal(false);
                    setSelected(null);
                  }}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm dark:border-gray-600"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete()}
                  disabled={saving}
                  className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {saving ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </AdminLayout>
  );
}
