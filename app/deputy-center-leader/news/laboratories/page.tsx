'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Battery,
  Camera,
  Check,
  Cpu,
  Eye,
  FlaskConical,
  Gauge,
  MapPin,
  Pencil,
  Plus,
  Search,
  Settings,
  Sun,
  Trash2,
  Upload,
  Users,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import PageLoader from '@/app/components/shared/PageLoader';
import DeputyCenterLeaderLayout from '../../components/DeputyCenterLeaderLayout';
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

const ICON_OPTIONS: { name: string; Icon: LucideIcon }[] = [
  { name: 'FlaskConical', Icon: FlaskConical },
  { name: 'Zap', Icon: Zap },
  { name: 'Sun', Icon: Sun },
  { name: 'Battery', Icon: Battery },
  { name: 'Gauge', Icon: Gauge },
  { name: 'Cpu', Icon: Cpu },
  { name: 'Settings', Icon: Settings },
];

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
    image: '',
    equipment: '',
    researchAreas: '',
    capacity: '',
    location: '',
    displayOrder: 0,
    isActive: true,
    slugTouched: false,
  };
}

function resolveIcon(name: string | null): LucideIcon {
  return ICON_OPTIONS.find((item) => item.name === name)?.Icon || FlaskConical;
}

export default function DeputyLaboratoriesPage() {
  const [laboratories, setLaboratories] = useState<Laboratory[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editing, setEditing] = useState<Laboratory | null>(null);
  const [selected, setSelected] = useState<Laboratory | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [formError, setFormError] = useState('');
  const [deleteError, setDeleteError] = useState('');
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
      const response = await fetch('/api/deputy-center-leader/laboratories?all=true');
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
    const q = searchTerm.trim().toLowerCase();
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
      .sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name));
  }, [laboratories, searchTerm, statusFilter]);

  const stats = useMemo(() => {
    const active = laboratories.filter((item) => item.isActive).length;
    const equipmentCount = laboratories.reduce(
      (sum, item) => sum + asStringList(item.equipment).length,
      0
    );
    return [
      { label: 'Total laboratories', value: laboratories.length },
      { label: 'Published', value: active },
      { label: 'Hidden', value: laboratories.length - active },
      { label: 'Equipment items', value: equipmentCount },
    ];
  }, [laboratories]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (lab: Laboratory) => {
    setEditing(lab);
    setForm({
      name: lab.name,
      slug: lab.slug,
      description: lab.description,
      icon: lab.icon || 'FlaskConical',
      color: lab.color || 'from-green-500 to-emerald-500',
      image: lab.image || '',
      equipment: asStringList(lab.equipment).join('\n'),
      researchAreas: asStringList(lab.researchAreas).join('\n'),
      capacity: lab.capacity || '',
      location: lab.location || '',
      displayOrder: lab.displayOrder ?? 0,
      isActive: lab.isActive,
      slugTouched: true,
    });
    setFormError('');
    setViewOpen(false);
    setFormOpen(true);
  };

  const openView = (lab: Laboratory) => {
    setSelected(lab);
    setViewOpen(true);
  };

  const openDelete = (lab: Laboratory) => {
    setSelected(lab);
    setDeleteError('');
    setDeleteOpen(true);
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
      setFormError('File size must be less than 10MB');
      return;
    }
    if (!file.type.startsWith('image/')) {
      setFormError('Please upload an image file');
      return;
    }

    setUploading(true);
    setFormError('');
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
        { method: 'POST', body: formDataValue }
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
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Failed to upload image');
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
      setFormError('Name, description, and slug are required');
      return;
    }

    setSaving(true);
    setFormError('');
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
          ? `/api/deputy-center-leader/laboratories/${editing.id}`
          : '/api/deputy-center-leader/laboratories',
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
      setFormOpen(false);
      setEditing(null);
      setForm(emptyForm());
      await fetchLaboratories();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Failed to save laboratory');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selected || saving) return;
    setSaving(true);
    setDeleteError('');
    try {
      const response = await fetch(`/api/deputy-center-leader/laboratories/${selected.id}`, {
        method: 'DELETE',
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to delete laboratory');
      }
      showMessage('success', 'Laboratory deleted');
      setDeleteOpen(false);
      setViewOpen(false);
      setSelected(null);
      await fetchLaboratories();
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'Failed to delete laboratory');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DeputyCenterLeaderLayout>
      <div className="mx-auto max-w-[1600px] space-y-6">
        <div className="overflow-hidden rounded-3xl bg-linear-to-br from-green-900 via-emerald-800 to-teal-800 px-6 py-8 text-white shadow-lg sm:px-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-100">
                News
              </p>
              <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Laboratories</h1>
              <p className="mt-2 text-sm text-emerald-50/90">
                Research facilities published on the public About page. Keep names, equipment,
                and capacity current so students and visitors see the right labs.
              </p>
            </div>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex h-11 items-center justify-center rounded-xl bg-white px-5 text-sm font-semibold text-emerald-800 hover:bg-emerald-50"
            >
              <Plus className="mr-2 h-4 w-4" />
              Add laboratory
            </button>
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

        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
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

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search name, location, equipment, or research area…"
              className="h-11 w-full rounded-xl border border-[#cfe8d8] bg-white pr-4 pl-10 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
            />
          </div>
          <div className="flex rounded-xl border border-[#cfe8d8] bg-white p-1">
            {(['ALL', 'ACTIVE', 'INACTIVE'] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setStatusFilter(value)}
                className={`h-9 rounded-lg px-3 text-xs font-semibold uppercase tracking-wide ${
                  statusFilter === value
                    ? 'bg-emerald-600 text-white'
                    : 'text-gray-600 hover:bg-emerald-50'
                }`}
              >
                {value === 'ALL' ? 'All' : value === 'ACTIVE' ? 'Published' : 'Hidden'}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-[40vh] items-center justify-center rounded-2xl border border-[#e5f3ea] bg-white">
            <PageLoader label="Loading laboratories…" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-emerald-200 bg-white px-6 py-16 text-center">
            <FlaskConical className="mx-auto h-10 w-10 text-emerald-300" />
            <p className="mt-3 text-base font-semibold text-gray-800">No laboratories found</p>
            <p className="mt-1 text-sm text-gray-500">
              {laboratories.length === 0
                ? 'Add a laboratory to publish it on the About page.'
                : 'Try a different search or status filter.'}
            </p>
            {laboratories.length === 0 ? (
              <button
                type="button"
                onClick={openCreate}
                className="mt-5 inline-flex h-10 items-center rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                <Plus className="mr-2 h-4 w-4" />
                Add laboratory
              </button>
            ) : null}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((lab) => {
              const Icon = resolveIcon(lab.icon);
              const color = lab.color || 'from-green-500 to-emerald-500';
              const equipment = asStringList(lab.equipment);
              const areas = asStringList(lab.researchAreas);
              return (
                <article
                  key={lab.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-[#e5f3ea] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="relative aspect-[16/9] bg-emerald-50">
                    {lab.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={lab.image} alt={lab.name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-emerald-300">
                        <FlaskConical className="h-10 w-10" />
                      </div>
                    )}
                    <span
                      className={`absolute top-3 left-3 inline-flex rounded-lg bg-gradient-to-br p-2 shadow-md ${color}`}
                    >
                      <Icon className="h-4 w-4 text-white" />
                    </span>
                    <span
                      className={`absolute top-3 right-3 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${
                        lab.isActive
                          ? 'bg-white text-emerald-700'
                          : 'bg-white text-gray-500'
                      }`}
                    >
                      {lab.isActive ? 'Published' : 'Hidden'}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <h2 className="text-lg font-bold text-gray-900">{lab.name}</h2>
                    <p className="mt-1 line-clamp-2 text-sm text-gray-500">{lab.description}</p>
                    <div className="mt-4 space-y-1.5 text-sm text-gray-600">
                      <p className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 shrink-0 text-emerald-600" />
                        <span className="truncate">{lab.location || 'Location TBA'}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Users className="h-4 w-4 shrink-0 text-emerald-600" />
                        <span className="truncate">{lab.capacity || 'Capacity TBA'}</span>
                      </p>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <span className="rounded-full bg-[#f6fbf8] px-2.5 py-1 text-xs font-medium text-gray-700">
                        {equipment.length} equipment
                      </span>
                      {areas.slice(0, 2).map((area) => (
                        <span
                          key={area}
                          className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800"
                        >
                          {area}
                        </span>
                      ))}
                      {areas.length > 2 ? (
                        <span className="rounded-full bg-gray-50 px-2.5 py-1 text-xs font-medium text-gray-500">
                          +{areas.length - 2}
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-[#eef6f1] pt-4">
                      <p className="font-mono text-xs text-gray-400">Order {lab.displayOrder}</p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => openView(lab)}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-600 hover:bg-emerald-50 hover:text-emerald-800"
                          title="View"
                          aria-label={`View ${lab.name}`}
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(lab)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-gray-200 px-3 text-sm font-medium text-emerald-800 hover:bg-emerald-50"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => openDelete(lab)}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-rose-600 hover:bg-rose-50"
                          title="Delete"
                          aria-label={`Delete ${lab.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {!loading ? (
          <p className="text-sm text-gray-500">
            Showing {filtered.length} of {laboratories.length} laboratories
          </p>
        ) : null}
      </div>

      {formOpen ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSubmit}
            className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-gray-100 px-6 py-5">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">
                  {editing ? 'Edit laboratory' : 'Add laboratory'}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Published laboratories appear on the public About page.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-50 hover:text-gray-700"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5">
              {formError ? (
                <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{formError}</p>
              ) : null}

              <div className="flex flex-col items-center text-center sm:flex-row sm:items-center sm:gap-5 sm:text-left">
                <div className="relative h-28 w-40 shrink-0 overflow-hidden rounded-2xl border border-[#cfe8d8] bg-[#f7fbf8]">
                  {form.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={form.image} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <Camera className="h-7 w-7 text-gray-400" />
                    </div>
                  )}
                  {uploading ? (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                      <PageLoader size="sm" label="" />
                    </div>
                  ) : null}
                </div>
                <div>
                  <input
                    type="file"
                    id="deputy-laboratory-image"
                    accept="image/*"
                    className="hidden"
                    disabled={uploading}
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) void handleImageUpload(file);
                      event.target.value = '';
                    }}
                  />
                  <label
                    htmlFor="deputy-laboratory-image"
                    className={`inline-flex cursor-pointer items-center rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 ${
                      uploading ? 'pointer-events-none opacity-60' : ''
                    }`}
                  >
                    <Upload className="mr-2 h-4 w-4" />
                    {uploading ? 'Uploading…' : form.image ? 'Change image' : 'Upload image'}
                  </label>
                  <p className="mt-2 text-xs text-gray-500">JPG, PNG, or GIF. Max 10MB.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold text-gray-900">
                  Name *
                  <input
                    required
                    value={form.name}
                    onChange={(event) => handleNameChange(event.target.value)}
                    className={fieldClass}
                    placeholder="Power Systems Laboratory"
                  />
                </label>
                <label className="block text-sm font-semibold text-gray-900">
                  Slug *
                  <input
                    required
                    value={form.slug}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        slug: event.target.value,
                        slugTouched: true,
                      }))
                    }
                    className={`${fieldClass} font-mono`}
                    placeholder="power-systems-laboratory"
                  />
                </label>
                <label className="block text-sm font-semibold text-gray-900">
                  Location
                  <input
                    value={form.location}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, location: event.target.value }))
                    }
                    className={fieldClass}
                    placeholder="Building A, Floor 2"
                  />
                </label>
                <label className="block text-sm font-semibold text-gray-900">
                  Capacity
                  <input
                    value={form.capacity}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, capacity: event.target.value }))
                    }
                    className={fieldClass}
                    placeholder="20 students"
                  />
                </label>
                <label className="block text-sm font-semibold text-gray-900">
                  Icon
                  <select
                    value={form.icon}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, icon: event.target.value }))
                    }
                    className={fieldClass}
                  >
                    {ICON_OPTIONS.map((option) => (
                      <option key={option.name} value={option.name}>
                        {option.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm font-semibold text-gray-900">
                  Colour
                  <select
                    value={form.color}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, color: event.target.value }))
                    }
                    className={fieldClass}
                  >
                    {COLOR_OPTIONS.map((color) => (
                      <option key={color} value={color}>
                        {color.replace('from-', '').replace(' to-', ' → ')}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm font-semibold text-gray-900">
                  Display order
                  <input
                    type="number"
                    min={0}
                    value={form.displayOrder}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        displayOrder: Number(event.target.value) || 0,
                      }))
                    }
                    className={fieldClass}
                  />
                </label>
                <div className="flex items-end">
                  <label className="inline-flex items-center gap-2 pb-2 text-sm font-semibold text-gray-900">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, isActive: event.target.checked }))
                      }
                      className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    Published on the About page
                  </label>
                </div>
              </div>

              <label className="block text-sm font-semibold text-gray-900">
                Description *
                <textarea
                  required
                  rows={4}
                  value={form.description}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, description: event.target.value }))
                  }
                  className={fieldClass}
                  placeholder="What this laboratory is used for"
                />
              </label>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold text-gray-900">
                  Equipment (one per line)
                  <textarea
                    rows={5}
                    value={form.equipment}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, equipment: event.target.value }))
                    }
                    className={fieldClass}
                    placeholder={'Power system simulators\nHigh-voltage testing equipment'}
                  />
                </label>
                <label className="block text-sm font-semibold text-gray-900">
                  Research areas (one per line)
                  <textarea
                    rows={5}
                    value={form.researchAreas}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, researchAreas: event.target.value }))
                    }
                    className={fieldClass}
                    placeholder={'Power system stability\nSmart grid technologies'}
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
                disabled={saving || uploading}
                className="h-10 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {saving ? 'Saving…' : editing ? 'Save changes' : 'Create laboratory'}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {viewOpen && selected ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="relative aspect-[16/8] shrink-0 bg-emerald-50">
              {selected.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={selected.image} alt={selected.name} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center text-emerald-300">
                  <FlaskConical className="h-10 w-10" />
                </div>
              )}
              <button
                type="button"
                onClick={() => setViewOpen(false)}
                className="absolute top-3 right-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/70"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-2xl font-bold text-gray-900">{selected.name}</h2>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${
                      selected.isActive
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {selected.isActive ? 'Published' : 'Hidden'}
                  </span>
                </div>
                <p className="mt-1 font-mono text-xs text-gray-400">/{selected.slug}</p>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3">
                  <p className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    Location
                  </p>
                  <p className="mt-1 text-sm text-gray-900">{selected.location || '—'}</p>
                </div>
                <div className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] px-4 py-3">
                  <p className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    Capacity
                  </p>
                  <p className="mt-1 text-sm text-gray-900">{selected.capacity || '—'}</p>
                </div>
              </div>
              <p className="text-sm leading-relaxed text-gray-700">
                {selected.description || 'No description provided.'}
              </p>
              <div>
                <p className="mb-2 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                  Equipment
                </p>
                {asStringList(selected.equipment).length > 0 ? (
                  <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {asStringList(selected.equipment).map((item) => (
                      <li
                        key={item}
                        className="rounded-lg border border-[#e5f3ea] bg-[#f7fbf8] px-3 py-2 text-sm text-gray-800"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-gray-500">No equipment listed yet.</p>
                )}
              </div>
              {asStringList(selected.researchAreas).length > 0 ? (
                <div>
                  <p className="mb-2 text-xs font-semibold tracking-wide text-gray-500 uppercase">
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
            <div className="flex shrink-0 justify-end gap-2 border-t border-gray-100 px-6 py-4">
              <button
                type="button"
                onClick={() => openDelete(selected)}
                className="h-10 rounded-lg border border-rose-200 px-4 text-sm font-medium text-rose-700 hover:bg-rose-50"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => openEdit(selected)}
                className="h-10 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Edit
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {deleteOpen && selected ? (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-100">
              <AlertCircle className="h-6 w-6 text-rose-600" />
            </div>
            <h2 className="mt-4 text-center text-xl font-bold text-gray-900">Delete laboratory</h2>
            <p className="mt-2 text-center text-sm text-gray-600">
              Delete <span className="font-semibold">{selected.name}</span>? It will disappear
              from the public About page. This cannot be undone.
            </p>
            {deleteError ? (
              <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {deleteError}
              </p>
            ) : null}
            <div className="mt-6 flex justify-center gap-2">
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
                {saving ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </DeputyCenterLeaderLayout>
  );
}
