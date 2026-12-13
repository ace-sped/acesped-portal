"use client";

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import PageLoader from '@/app/components/shared/PageLoader';
import CenterLeaderLayout from '../components/CenterLeaderLayout';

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
  icon: '',
  color: 'from-green-500 to-emerald-500',
  displayOrder: 0,
  isActive: true,
};

const fieldClass =
  'mt-1 h-11 w-full rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100';

function generateSlug(title: string) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export default function CenterLeaderServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [form, setForm] = useState<ServiceForm>(EMPTY_FORM);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const filteredServices = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return services;
    return services.filter((service) => {
      const haystack = [service.title, service.slug, service.subtitle || '', service.description]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [services, searchTerm]);

  const stats = useMemo(
    () => [
      { label: 'Total services', value: services.length },
      { label: 'Active', value: services.filter((service) => service.isActive).length },
      {
        label: 'Programmes linked',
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
      const response = await fetch('/api/center-leader/services');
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
      icon: service.icon || '',
      color: service.color || 'from-green-500 to-emerald-500',
      displayOrder: service.displayOrder || 0,
      isActive: service.isActive,
    });
    setFormOpen(true);
  };

  const openDelete = (service: Service) => {
    setSelectedService(service);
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
        editingId ? `/api/center-leader/services/${editingId}` : '/api/center-leader/services',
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
    if (!selectedService) return;
    setSaving(true);
    try {
      const response = await fetch(`/api/center-leader/services/${selectedService.id}`, {
        method: 'DELETE',
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to delete service');
      }
      showMessage('success', 'Service deleted');
      setDeleteOpen(false);
      setSelectedService(null);
      await fetchServices();
    } catch (error) {
      console.error(error);
      showMessage('error', error instanceof Error ? error.message : 'Failed to delete service');
    } finally {
      setSaving(false);
    }
  };

  return (
    <CenterLeaderLayout>
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Manage Services</h1>
            <p className="mt-1 text-sm text-gray-500">
              Public service groups that organise centre programmes on the portal
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex h-11 items-center justify-center rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add service
          </button>
        </div>

        {message && (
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
        )}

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
            type="text"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search services by title, slug, or description..."
            className="h-11 w-full rounded-lg border border-[#cfe8d8] bg-white pl-10 pr-4 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
          />
        </div>

        <section className="overflow-hidden rounded-2xl border border-[#e5f3ea] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px]">
              <thead className="bg-[#f6fbf8]">
                <tr className="text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                  <th className="px-5 py-3">Service</th>
                  <th className="px-5 py-3">Slug</th>
                  <th className="px-5 py-3">Programmes</th>
                  <th className="px-5 py-3">Order</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-16 text-center text-sm text-gray-500">
                      <PageLoader />
                    </td>
                  </tr>
                ) : filteredServices.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-16 text-center">
                      <BookOpen className="mx-auto h-8 w-8 text-emerald-300" />
                      <p className="mt-2 text-sm font-medium text-gray-700">No services found</p>
                      <p className="mt-1 text-xs text-gray-500">
                        Add a service to group programmes on the public site
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredServices.map((service) => (
                    <tr
                      key={service.id}
                      className="border-t border-[#eef6f1] text-sm hover:bg-[#f8fcf9]"
                    >
                      <td className="px-5 py-4">
                        <div className="font-semibold text-gray-900">{service.title}</div>
                        {service.subtitle ? (
                          <div className="mt-0.5 text-xs text-gray-500">{service.subtitle}</div>
                        ) : null}
                      </td>
                      <td className="px-5 py-4 font-mono text-xs text-gray-500">{service.slug}</td>
                      <td className="px-5 py-4 text-gray-700">{service.totalCourses}</td>
                      <td className="px-5 py-4 text-gray-700">{service.displayOrder}</td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
                            service.isActive
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {service.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(service)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-emerald-700 hover:bg-emerald-50"
                            title="Edit"
                          >
                            <Pencil className="h-4 w-4" />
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
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 sm:items-center">
          <form
            onSubmit={handleSave}
            className="my-6 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
          >
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-gray-100 px-6 py-5">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">
                  {editingId ? 'Edit Service' : 'Add Service'}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Services appear on the public site and group related programmes
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="inline-flex h-9 items-center rounded-lg border border-gray-200 bg-white px-3 text-sm font-medium text-gray-800 hover:bg-gray-50"
              >
                Close
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5">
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
                <label className="block text-sm font-semibold text-gray-900">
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
                  Icon
                  <input
                    value={form.icon}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, icon: event.target.value }))
                    }
                    className={fieldClass}
                    placeholder="GraduationCap, Microscope, Briefcase"
                  />
                </label>
                <label className="block text-sm font-semibold text-gray-900">
                  Color
                  <input
                    value={form.color}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, color: event.target.value }))
                    }
                    className={fieldClass}
                    placeholder="from-green-500 to-emerald-500"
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
              </div>

              <label className="block text-sm font-semibold text-gray-900">
                Description *
                <textarea
                  required
                  rows={4}
                  value={form.description}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, description: event.target.value }))
                  }
                  className="mt-1 w-full resize-y rounded-lg border border-[#cfe8d8] bg-white px-3 py-2.5 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
                  placeholder="What this service covers for applicants and the public"
                />
              </label>

              <label className="inline-flex items-center gap-2 text-sm font-semibold text-gray-900">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, isActive: event.target.checked }))
                  }
                  className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                />
                Active on the public site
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
                {saving ? 'Saving...' : editingId ? 'Save changes' : 'Create service'}
              </button>
            </div>
          </form>
        </div>
      )}

      {deleteOpen && selectedService && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Delete service</h2>
                <p className="mt-2 text-sm text-gray-600">
                  Delete <span className="font-semibold">{selectedService.title}</span>? Linked
                  programmes may be affected. This cannot be undone.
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
      )}
    </CenterLeaderLayout>
  );
}
