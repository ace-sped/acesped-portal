"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { remapFeatureRoute, resolveModuleDisplayRoute } from '@/lib/remap-routes';
import AdminLayout from '../components/AdminLayout';

type RoleKind = 'ADMIN' | 'PORTAL';
type FeatureType = 'PAGE' | 'MENU' | 'Page' | 'Menu';

type FeatureModuleNode = {
  id?: string;
  name: string;
  route?: string | null;
  children?: FeatureModuleNode[];
};

type AppFeatureOption = {
  id: string;
  name: string;
  route: string;
  type: FeatureType;
  modules: FeatureModuleNode[];
};

function collectModuleIds(modules: FeatureModuleNode[] = []): string[] {
  const ids: string[] = [];
  const walk = (nodes: FeatureModuleNode[]) => {
    for (const node of nodes) {
      if (node.id) ids.push(node.id);
      if (node.children?.length) walk(node.children);
    }
  };
  walk(modules);
  return ids;
}

function FeatureModuleTree({
  modules,
  selectedModuleIds,
  onToggle,
  dashboardRoute,
  parentRoute,
  depth = 0,
}: {
  modules: FeatureModuleNode[];
  selectedModuleIds: string[];
  onToggle: (moduleId: string, moduleTree: FeatureModuleNode) => void;
  dashboardRoute: string;
  parentRoute: string;
  depth?: number;
}) {
  if (!modules.length) return null;

  return (
    <ul
      className={`mt-1.5 space-y-1 ${depth === 0 ? 'border-l border-emerald-100 pl-3' : 'pl-3'}`}
      onClick={(event) => event.stopPropagation()}
    >
      {modules.map((module, index) => {
        const moduleId = module.id;
        const checked = moduleId ? selectedModuleIds.includes(moduleId) : false;
        const displayRoute = resolveModuleDisplayRoute(module, dashboardRoute, parentRoute);
        return (
          <li key={moduleId || `${module.name}-${index}`}>
            <label className="flex min-w-0 cursor-pointer items-start gap-2 rounded-md px-1 py-1 hover:bg-white">
              <input
                type="checkbox"
                checked={checked}
                disabled={!moduleId}
                onChange={() => {
                  if (moduleId) onToggle(moduleId, module);
                }}
                className="mt-0.5 h-3.5 w-3.5 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-gray-700">{module.name}</span>
                  <span className="font-mono text-[10px] text-gray-400">{displayRoute}</span>
                </span>
              </span>
            </label>
            {module.children?.length ? (
              <FeatureModuleTree
                modules={module.children}
                selectedModuleIds={selectedModuleIds}
                onToggle={onToggle}
                dashboardRoute={dashboardRoute}
                parentRoute={displayRoute}
                depth={depth + 1}
              />
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

type AppRole = {
  id: string;
  role: string;
  name: string;
  kind: RoleKind;
  dashboardRoute: string;
  description: string;
  featureIds: string[];
  moduleIds: string[];
};

const fieldClass =
  'mt-1 h-11 w-full rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100';

function slugifyRoute(name: string) {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug ? `/${slug}` : '/admin';
}

type RoleForm = {
  name: string;
  kind: RoleKind;
  dashboardRoute: string;
  autoRoute: boolean;
  featureIds: string[];
  moduleIds: string[];
};

const EMPTY_FORM: RoleForm = {
  name: '',
  kind: 'ADMIN',
  dashboardRoute: '/admin',
  autoRoute: true,
  featureIds: [],
  moduleIds: [],
};

export function AppRolesScreen() {
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [features, setFeatures] = useState<AppFeatureOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<RoleForm>(EMPTY_FORM);

  const loadData = async () => {
    try {
      setLoading(true);
      const [rolesResponse, featuresResponse] = await Promise.all([
        fetch('/api/admin/roles'),
        fetch('/api/admin/app-features'),
      ]);
      const rolesData = await rolesResponse.json();
      const featuresData = await featuresResponse.json();

      if (!rolesResponse.ok || !rolesData.success) {
        throw new Error(rolesData.message || rolesData.error || 'Failed to load roles');
      }
      if (!featuresResponse.ok || !featuresData.success) {
        throw new Error(featuresData.message || 'Failed to load features');
      }

      const mappedFeatures = (featuresData.features || []).map(
        (feature: {
          id: string;
          name: string;
          route: string;
          type: FeatureType;
          modules?: FeatureModuleNode[];
        }) => ({
          id: feature.id,
          name: feature.name,
          route: feature.route,
          type: feature.type,
          modules: Array.isArray(feature.modules) ? feature.modules : [],
        })
      );
      setFeatures(mappedFeatures);

      setRoles(
        (rolesData.roles || []).map(
          (role: {
            id: string;
            role: string;
            displayName: string;
            description: string;
            kind?: RoleKind;
            dashboardRoute?: string;
            featureIds?: string[];
            moduleIds?: string[];
          }) => {
            const featureIds = Array.isArray(role.featureIds) ? role.featureIds : [];
            let moduleIds = Array.isArray(role.moduleIds) ? role.moduleIds : [];
            // Legacy roles with features but no module rows: treat nested modules as selected.
            if (featureIds.length && moduleIds.length === 0) {
              moduleIds = mappedFeatures
                .filter((feature: AppFeatureOption) => featureIds.includes(feature.id))
                .flatMap((feature: AppFeatureOption) => collectModuleIds(feature.modules));
            }
            return {
              id: role.id,
              role: role.role,
              name: role.displayName,
              kind: role.kind === 'PORTAL' ? 'PORTAL' : 'ADMIN',
              dashboardRoute: role.dashboardRoute || '/admin',
              description: role.description || '',
              featureIds,
              moduleIds,
            };
          }
        )
      );
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : 'Failed to load roles');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return roles;
    return roles.filter((role) => {
      const haystack = [role.name, role.kind, role.dashboardRoute, role.description]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [query, roles]);

  const allModuleIds = useMemo(
    () => features.flatMap((feature) => collectModuleIds(feature.modules)),
    [features]
  );

  const allSelected =
    features.length > 0 &&
    form.featureIds.length === features.length &&
    (allModuleIds.length === 0 || form.moduleIds.length === allModuleIds.length);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEdit = (role: AppRole) => {
    setEditingId(role.role);
    setForm({
      name: role.name,
      kind: role.kind,
      dashboardRoute: role.dashboardRoute,
      autoRoute: false,
      featureIds: role.featureIds,
      moduleIds: role.moduleIds,
    });
    setFormOpen(true);
  };

  const handleNameChange = (value: string) => {
    setForm((current) => ({
      ...current,
      name: value,
      dashboardRoute: current.autoRoute ? slugifyRoute(value) : current.dashboardRoute,
    }));
  };

  const toggleFeature = (featureId: string) => {
    const feature = features.find((item) => item.id === featureId);
    const nestedIds = collectModuleIds(feature?.modules || []);

    setForm((current) => {
      const isSelected = current.featureIds.includes(featureId);
      if (isSelected) {
        return {
          ...current,
          featureIds: current.featureIds.filter((id) => id !== featureId),
          moduleIds: current.moduleIds.filter((id) => !nestedIds.includes(id)),
        };
      }
      return {
        ...current,
        featureIds: [...current.featureIds, featureId],
        moduleIds: Array.from(new Set([...current.moduleIds, ...nestedIds])),
      };
    });
  };

  const toggleModule = (
    featureId: string,
    moduleId: string,
    moduleTree: FeatureModuleNode
  ) => {
    const nestedIds = collectModuleIds([moduleTree]);

    setForm((current) => {
      const isSelected = current.moduleIds.includes(moduleId);
      if (isSelected) {
        const nextModuleIds = current.moduleIds.filter((id) => !nestedIds.includes(id));
        const featureModules = collectModuleIds(
          features.find((item) => item.id === featureId)?.modules || []
        );
        const stillHasNested = featureModules.some((id) => nextModuleIds.includes(id));
        return {
          ...current,
          moduleIds: nextModuleIds,
          featureIds: stillHasNested
            ? current.featureIds.includes(featureId)
              ? current.featureIds
              : [...current.featureIds, featureId]
            : current.featureIds.filter((id) => id !== featureId),
        };
      }

      return {
        ...current,
        moduleIds: Array.from(new Set([...current.moduleIds, ...nestedIds])),
        featureIds: current.featureIds.includes(featureId)
          ? current.featureIds
          : [...current.featureIds, featureId],
      };
    });
  };

  const moveFeature = (featureId: string, direction: 'up' | 'down') => {
    setForm((current) => {
      const index = current.featureIds.indexOf(featureId);
      if (index === -1) return current;

      const targetIndex = direction === 'up' ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= current.featureIds.length) return current;

      const next = [...current.featureIds];
      const [item] = next.splice(index, 1);
      next.splice(targetIndex, 0, item);
      return { ...current, featureIds: next };
    });
  };

  const toggleSelectAll = () => {
    setForm((current) => ({
      ...current,
      featureIds: allSelected ? [] : features.map((feature) => feature.id),
      moduleIds: allSelected ? [] : allModuleIds,
    }));
  };

  const orderedFeatures = useMemo(() => {
    const selected = form.featureIds
      .map((id) => features.find((feature) => feature.id === id))
      .filter((feature): feature is AppFeatureOption => Boolean(feature));
    const unselected = features.filter((feature) => !form.featureIds.includes(feature.id));
    return [...selected, ...unselected];
  }, [features, form.featureIds]);

  const saveRole = async (event: React.FormEvent) => {
    event.preventDefault();
    const name = form.name.trim();
    const dashboardRoute = form.dashboardRoute.trim();
    if (!name || !dashboardRoute) return;

    const payload = {
      displayName: name,
      description:
        roles.find((role) => role.role === editingId)?.description ||
        `Users with the ${name} role land on ${dashboardRoute} after login.`,
      kind: form.kind,
      dashboardRoute: dashboardRoute.startsWith('/') ? dashboardRoute : `/${dashboardRoute}`,
      featureIds: form.featureIds,
      moduleIds: form.moduleIds,
    };

    try {
      setSaving(true);
      const response = await fetch(
        editingId ? `/api/admin/roles/${encodeURIComponent(editingId)}` : '/api/admin/roles',
        {
          method: editingId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || data.error || 'Failed to save role');
      }
      toast.success(editingId ? 'Role updated' : 'Role created');
      setFormOpen(false);
      await loadData();
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : 'Failed to save role');
    } finally {
      setSaving(false);
    }
  };

  const deleteRole = async (roleKey: string) => {
    try {
      const response = await fetch(`/api/admin/roles/${encodeURIComponent(roleKey)}`, {
        method: 'DELETE',
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || data.error || 'Failed to delete role');
      }
      toast.success('Role deleted');
      await loadData();
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : 'Failed to delete role');
    }
  };

  return (
    <>
      <div className="-mx-4 -mt-6 -mb-12 min-h-[calc(100vh-4.5rem)] bg-[#f3faf6] px-4 py-6 sm:-mx-6 sm:-mt-8 sm:px-6 lg:-mx-8 lg:px-8 xl:-mx-10 xl:px-10">
        <div className="mx-auto max-w-6xl space-y-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Roles</h1>
              <p className="mt-1 text-sm text-gray-500">
                Platform roles including admin and portal system roles
              </p>
            </div>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search roles..."
                  className="h-10 w-full rounded-lg border border-gray-200 bg-white pl-9 pr-3 text-sm text-gray-800 outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 sm:w-64"
                />
              </div>
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-violet-200 bg-violet-50 px-3 text-sm font-semibold text-violet-700 hover:bg-violet-100"
              >
                <Plus className="h-4 w-4" />
                Add role
              </button>
            </div>
          </div>

          <section className="overflow-hidden rounded-2xl border border-[#e5f3ea] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <div className="border-b border-gray-100 px-5 py-4">
              <h2 className="text-base font-semibold text-gray-900">System roles</h2>
              <p className="mt-0.5 text-sm text-gray-500">
                {filtered.length} of {roles.length} roles
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-left">
                <thead>
                  <tr className="border-b border-gray-100 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                    <th className="px-5 py-3 font-semibold">Role</th>
                    <th className="px-4 py-3 font-semibold">Kind</th>
                    <th className="px-4 py-3 font-semibold">Dashboard route</th>
                    <th className="px-4 py-3 font-semibold">Description</th>
                    <th className="px-4 py-3 font-semibold">Features</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-10 text-center text-sm text-gray-500">
                        Loading roles...
                      </td>
                    </tr>
                  ) : filtered.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-10 text-center text-sm text-gray-500">
                        No roles match that search.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((role) => (
                      <tr key={role.role} className="border-b border-gray-100 last:border-0">
                        <td className="px-5 py-4">
                          <p className="font-semibold text-gray-900">{role.name}</p>
                        </td>
                        <td className="px-4 py-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide ${
                              role.kind === 'ADMIN'
                                ? 'bg-violet-100 text-violet-700'
                                : 'bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            {role.kind}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <span className="font-mono text-sm text-gray-500">{role.dashboardRoute}</span>
                        </td>
                        <td className="max-w-[280px] px-4 py-4 text-sm text-gray-600">
                          <p className="line-clamp-2">{role.description}</p>
                        </td>
                        <td className="px-4 py-4 text-sm text-gray-700">
                          {role.featureIds.length} permission{role.featureIds.length === 1 ? '' : 's'}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openEdit(role)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-white hover:bg-emerald-600"
                              aria-label={`Edit ${role.name}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void deleteRole(role.role)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-rose-500 text-white hover:bg-rose-600"
                              aria-label={`Delete ${role.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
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
      </div>

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 sm:items-center">
          <form
            onSubmit={saveRole}
            className="my-6 flex h-[80vh] max-h-[80vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
          >
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-gray-100 px-6 py-5 sm:px-7">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">
                  {editingId ? 'Edit Role' : 'Add New Role'}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Create a role and assign admin features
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

            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5 sm:px-7">
              <label className="block text-sm font-semibold text-gray-900">
                Role name
                <input
                  required
                  value={form.name}
                  onChange={(event) => handleNameChange(event.target.value)}
                  placeholder="e.g. Admin"
                  className={fieldClass}
                />
              </label>

              <label className="block text-sm font-semibold text-gray-900">
                Kind
                <select
                  value={form.kind}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, kind: event.target.value as RoleKind }))
                  }
                  className={fieldClass}
                >
                  <option value="ADMIN">Admin</option>
                  <option value="PORTAL">Portal</option>
                </select>
              </label>

              <div>
                <div className="mb-1 flex items-center justify-between gap-3">
                  <label className="text-sm font-semibold text-gray-900">Role dashboard route</label>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((current) => ({
                        ...current,
                        autoRoute: true,
                        dashboardRoute: slugifyRoute(current.name),
                      }))
                    }
                    className="rounded-md bg-[#e8f7ee] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#1f9d55]"
                  >
                    Auto create
                  </button>
                </div>
                <input
                  required
                  value={form.dashboardRoute}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      autoRoute: false,
                      dashboardRoute: event.target.value,
                    }))
                  }
                  placeholder="/admin"
                  className={`${fieldClass} font-mono`}
                />
                <p className="mt-1.5 text-xs text-gray-500">
                  Auto-generated from the role name. Users with this role land here on login.
                </p>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-gray-900">Features</p>
                  <button
                    type="button"
                    onClick={toggleSelectAll}
                    className="text-sm font-semibold text-emerald-600 hover:text-emerald-700"
                  >
                    {allSelected ? 'Clear all' : 'Select all'}
                  </button>
                </div>
                <p className="mb-2 text-xs text-gray-500">
                  Check sidebar features this role can access. Shown routes are auto-mapped under this
                  role&apos;s dashboard (e.g. Profile becomes{' '}
                  <span className="font-mono text-emerald-700">
                    {(form.dashboardRoute.replace(/\/$/, '') || '/admin') + '/profile'}
                  </span>
                  ). Use the arrows to set the menu order.
                </p>
                <div className="max-h-80 space-y-1 overflow-y-auto rounded-xl border border-gray-200 bg-gray-50 p-2">
                  {orderedFeatures.length === 0 ? (
                    <p className="px-2 py-4 text-center text-sm text-gray-500">
                      No features available yet.
                    </p>
                  ) : (
                    orderedFeatures.map((feature) => {
                      const checked = form.featureIds.includes(feature.id);
                      const selectedIndex = form.featureIds.indexOf(feature.id);
                      const roleRoute = remapFeatureRoute(
                        feature.route,
                        form.dashboardRoute.trim() || '/admin'
                      );
                      return (
                        <div
                          key={feature.id}
                          className="rounded-lg px-2 py-2 hover:bg-white"
                        >
                          <div className="flex items-start gap-2">
                            <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 px-1 py-0.5">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleFeature(feature.id)}
                                className="mt-1 h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                              />
                              <span className="min-w-0 flex-1">
                                <span className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-semibold text-gray-900">
                                    {feature.name}
                                  </span>
                                  <span className="rounded-full bg-gray-200 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-gray-600">
                                    {feature.type}
                                  </span>
                                  {feature.modules.length > 0 ? (
                                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                                      {feature.modules.length} nested
                                    </span>
                                  ) : null}
                                </span>
                                <span className="mt-0.5 block font-mono text-xs text-emerald-700">
                                  {roleRoute}
                                </span>
                                {roleRoute !== feature.route ? (
                                  <span className="mt-0.5 block font-mono text-[10px] text-gray-400">
                                    from {feature.route}
                                  </span>
                                ) : null}
                              </span>
                            </label>
                            <div className="flex shrink-0 items-center gap-1 pt-0.5">
                              <button
                                type="button"
                                onClick={() => moveFeature(feature.id, 'up')}
                                disabled={!checked || selectedIndex <= 0}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-500 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                                aria-label={`Move ${feature.name} up`}
                                title="Move up in dashboard menu"
                              >
                                <ChevronUp className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveFeature(feature.id, 'down')}
                                disabled={
                                  !checked ||
                                  selectedIndex === -1 ||
                                  selectedIndex >= form.featureIds.length - 1
                                }
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-500 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                                aria-label={`Move ${feature.name} down`}
                                title="Move down in dashboard menu"
                              >
                                <ChevronDown className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                          <div className="pl-8">
                            <FeatureModuleTree
                              modules={feature.modules}
                              selectedModuleIds={form.moduleIds}
                              onToggle={(moduleId, moduleTree) =>
                                toggleModule(feature.id, moduleId, moduleTree)
                              }
                              dashboardRoute={form.dashboardRoute.trim() || '/admin'}
                              parentRoute={roleRoute}
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 justify-end gap-2 border-t border-gray-100 px-6 py-4 sm:px-7">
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
                className="h-10 rounded-lg bg-violet-600 px-4 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
              >
                {saving ? 'Saving...' : editingId ? 'Save changes' : 'Add role'}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

export default function AppRolesPage() {
  return (
    <AdminLayout>
      <AppRolesScreen />
    </AdminLayout>
  );
}
