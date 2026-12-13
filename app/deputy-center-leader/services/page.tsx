'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Briefcase,
  Check,
  GraduationCap,
  Lightbulb,
  Microscope,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import PageLoader from '@/app/components/shared/PageLoader';
import DeputyCenterLeaderLayout from '../components/DeputyCenterLeaderLayout';

interface Service {
  id: string;
  title: string;
  slug: string;
  subtitle: string | null;
  description: string;
  icon: string | null;
  color: string | null;
  totalCourses: number;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

type ServiceForm = {
  title: string;
  slug: string;
  subtitle: string;
  description: string;
  icon: string;
  color: string;
  displayOrder: number;
  isActive: boolean;
};

const EMPTY_FORM: ServiceForm = {
  title: '',
  slug: '',
  subtitle: '',
  description: '',
  icon: 'GraduationCap',
  color: 'from-green-500 to-emerald-500',
  displayOrder: 0,
  isActive: true,
};

const COLOR_PRESETS = [
  'from-green-500 to-emerald-500',
  'from-teal-500 to-cyan-500',
  'from-blue-500 to-indigo-500',
  'from-amber-500 to-orange-500',
  'from-purple-500 to-fuchsia-500',
  'from-rose-500 to-pink-500',
];

const ICON_OPTIONS = [
  { name: 'GraduationCap', Icon: GraduationCap },
  { name: 'Microscope', Icon: Microscope },
  { name: 'Briefcase', Icon: Briefcase },
  { name: 'Lightbulb', Icon: Lightbulb },
  { name: 'BookOpen', Icon: BookOpen },
] as const;

const fieldClass =
  'mt-1 h-11 w-full rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100';

function generateSlug(title: string) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function ServiceIcon({ name }: { name: string | null }) {
  const match = ICON_OPTIONS.find((item) => item.name === name);
  const Icon = match?.Icon || GraduationCap;
  return <Icon className="h-6 w-6" />;
}

export default function DeputyServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [form, setForm] = useState<ServiceForm>(EMPTY_FORM);
  const [deleteError, setDeleteError] = useState('');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const filteredServices = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return services.filter((service) => {
      if (statusFilter === 'ACTIVE' && !service.isActive) return false;
      if (statusFilter === 'INACTIVE' && service.isActive) return false;
      if (!q) return true;
      const haystack = [service.title, service.slug, service.subtitle || '', service.description]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [services, searchTerm, statusFilter]);

  const stats = useMemo(
    () => [
      { label: 'Total services', value: services.length },
      { label: 'Published', value: services.filter((service) => service.isActive).length },
      {
        label: 'Linked programmes',
        value: services.reduce((sum, service) => sum + (service.totalCourses || 0), 0),
      },
    ],
    [services]
  );

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 5000);
  };

  const fetchServices = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/deputy-center-leader/services');
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to fetch services');
      }
      setServices(data.services || []);
    } catch (error) {
      console.error(error);
      showMessage('error', error instanceof Error ? error.message : 'Failed to fetch services');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchServices();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setSelectedService(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEdit = (service: Service) => {
    setEditingId(service.id);
    setSelectedService(service);
    setForm({
      title: service.title,
      slug: service.slug,
      subtitle: service.subtitle || '',
      description: service.description,
      icon: service.icon || 'GraduationCap',
      color: service.color || 'from-green-500 to-emerald-500',
      displayOrder: service.displayOrder || 0,
      isActive: service.isActive,
    });
    setFormOpen(true);
  };

  const openDelete = (service: Service) => {
    setSelectedService(service);
    setDeleteError('');
    setDeleteOpen(true);
  };

  const handleTitleChange = (title: string) => {
    setForm((current) => {
      const autoSlug =
        !editingId || current.slug === generateSlug(current.title) || !current.slug;
      return {
        ...current,
        title,
        slug: autoSlug ? generateSlug(title) : current.slug,
      };
    });
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    const title = form.title.trim();
    const slug = (form.slug.trim() || generateSlug(title)).toLowerCase();
    const description = form.description.trim();
    if (!title || !slug || !description) return;

    setSaving(true);
    try {
      const payload = {
        title,
        slug,
        subtitle: form.subtitle.trim(),
        description,
        icon: form.icon.trim(),
        color: form.color.trim() || 'from-green-500 to-emerald-500',
        displayOrder: form.displayOrder,
        isActive: form.isActive,
      };

      const response = await fetch(
        editingId
          ? `/api/deputy-center-leader/services/${editingId}`
          : '/api/deputy-center-leader/services',
        {
          method: editingId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to save service');
      }

      showMessage('success', editingId ? 'Service updated' : 'Service created');
      setFormOpen(false);
      setForm(EMPTY_FORM);
      setEditingId(null);
      await fetchServices();
    } catch (error) {
      console.error(error);
      showMessage('error', error instanceof Error ? error.message : 'Failed to save service');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedService || saving) return;
    setSaving(true);
    setDeleteError('');
    try {
      const response = await fetch(
        `/api/deputy-center-leader/services/${selectedService.id}`,
        { method: 'DELETE' }
      );
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to delete service');
      }
      showMessage('success', 'Service deleted');
      setDeleteOpen(false);
      setSelectedService(null);
      await fetchServices();
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'Failed to delete service');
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
                Academics
              </p>
              <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Manage Services</h1>
              <p className="mt-2 text-sm text-emerald-50/90">
                Service groups organise programmes on the public ACE-SPED site. Keep titles,
                icons, and order aligned with how applicants browse.
              </p>
            </div>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex h-11 items-center justify-center rounded-xl bg-white px-5 text-sm font-semibold text-emerald-800 hover:bg-emerald-50"
            >
              <Plus className="mr-2 h-4 w-4" />
              Add service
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

        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search services by title, slug, or description…"
              className="h-11 w-full rounded-xl border border-[#cfe8d8] bg-white pl-10 pr-4 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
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
            <PageLoader label="Loading services…" />
          </div>
        ) : filteredServices.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-emerald-200 bg-white px-6 py-16 text-center">
            <BookOpen className="mx-auto h-10 w-10 text-emerald-300" />
            <p className="mt-3 text-base font-semibold text-gray-800">No services found</p>
            <p className="mt-1 text-sm text-gray-500">
              Add a service to group programmes for the public portal.
            </p>
            <button
              type="button"
              onClick={openCreate}
              className="mt-5 inline-flex h-10 items-center rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <Plus className="mr-2 h-4 w-4" />
              Add service
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredServices.map((service) => (
              <article
                key={service.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-[#e5f3ea] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className={`h-2 bg-linear-to-r ${service.color || 'from-green-500 to-emerald-500'}`} />
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-linear-to-br text-white ${
                        service.color || 'from-green-500 to-emerald-500'
                      }`}
                    >
                      <ServiceIcon name={service.icon} />
                    </div>
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
                        service.isActive
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {service.isActive ? 'Published' : 'Hidden'}
                    </span>
                  </div>
                  <h2 className="mt-4 text-lg font-bold text-gray-900">{service.title}</h2>
                  {service.subtitle ? (
                    <p className="mt-1 line-clamp-2 text-sm text-gray-500">{service.subtitle}</p>
                  ) : (
                    <p className="mt-1 line-clamp-2 text-sm text-gray-500">{service.description}</p>
                  )}
                  <p className="mt-3 font-mono text-xs text-gray-400">/{service.slug}</p>
                  <div className="mt-4 flex items-center justify-between border-t border-[#eef6f1] pt-4 text-sm">
                    <span className="font-medium text-gray-700">
                      {service.totalCourses} programme{service.totalCourses === 1 ? '' : 's'}
                    </span>
                    <span className="text-xs text-gray-400">Order {service.displayOrder}</span>
                  </div>
                  <div className="mt-4 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(service)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-gray-200 px-3 text-sm font-medium text-emerald-800 hover:bg-emerald-50"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => openDelete(service)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-rose-600 hover:bg-rose-50"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {formOpen ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSave}
            className="flex w-[80%] max-h-[80vh] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-gray-100 px-6 py-5">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">
                  {editingId ? 'Edit Service' : 'Create New Service'}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Services appear on the public site and group related programmes.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-50 hover:text-gray-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold text-gray-900">
                  Title *
                  <input
                    required
                    value={form.title}
                    onChange={(event) => handleTitleChange(event.target.value)}
                    className={fieldClass}
                    placeholder="e.g. Postgraduate Studies"
                  />
                </label>
                <label className="block text-sm font-semibold text-gray-900">
                  Slug *
                  <input
                    required
                    value={form.slug}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, slug: event.target.value }))
                    }
                    className={`${fieldClass} font-mono`}
                    placeholder="postgraduate-studies"
                  />
                </label>
                <label className="block text-sm font-semibold text-gray-900 sm:col-span-2">
                  Subtitle
                  <input
                    value={form.subtitle}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, subtitle: event.target.value }))
                    }
                    className={fieldClass}
                    placeholder="Short supporting line"
                  />
                </label>
                <label className="block text-sm font-semibold text-gray-900">
                  Display order
                  <input
                    type="number"
                    min={0}
                    value={form.displayOrder}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        displayOrder: parseInt(event.target.value, 10) || 0,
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
                        setForm((current) => ({ ...current, isActive: event.target.checked }))
                      }
                      className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    Published on the public site
                  </label>
                </div>
              </div>

              <div>
                <p className="text-sm font-semibold text-gray-900">Icon</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {ICON_OPTIONS.map(({ name, Icon }) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => setForm((current) => ({ ...current, icon: name }))}
                      className={`inline-flex h-11 items-center gap-2 rounded-xl border px-3 text-sm ${
                        form.icon === name
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                          : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-sm font-semibold text-gray-900">Accent colour</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {COLOR_PRESETS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setForm((current) => ({ ...current, color }))}
                      className={`h-10 w-16 rounded-xl bg-linear-to-r ${color} ring-offset-2 ${
                        form.color === color ? 'ring-2 ring-emerald-600' : ''
                      }`}
                      title={color}
                    />
                  ))}
                </div>
              </div>

              <label className="block text-sm font-semibold text-gray-900">
                Description *
                <textarea
                  required
                  rows={5}
                  value={form.description}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, description: event.target.value }))
                  }
                  className="mt-1 w-full resize-y rounded-lg border border-[#cfe8d8] bg-white px-3 py-2.5 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
                  placeholder="What this service covers for applicants and the public"
                />
              </label>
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
                className="h-10 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {saving ? 'Saving…' : editingId ? 'Save changes' : 'Create service'}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {deleteOpen && selectedService ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-100">
              <AlertCircle className="h-6 w-6 text-rose-600" />
            </div>
            <h2 className="mt-4 text-center text-xl font-bold text-gray-900">Delete service</h2>
            <p className="mt-2 text-center text-sm text-gray-600">
              Delete <span className="font-semibold">{selectedService.title}</span>? Linked
              programmes may block this action. This cannot be undone.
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
