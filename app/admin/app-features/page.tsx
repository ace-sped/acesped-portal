"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Minus, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'react-hot-toast';
import AdminLayout from '../components/AdminLayout';

type FeatureType = 'Page' | 'Menu';
type FeatureStatus = 'Active' | 'Inactive';

type ModuleNode = {
  name: string;
  children?: ModuleNode[];
};

type AppFeature = {
  id: string;
  name: string;
  description: string;
  route: string;
  type: FeatureType;
  modules: ModuleNode[];
  status: FeatureStatus;
  roleIds: string[];
};

type RoleOption = {
  id: string;
  role: string;
  displayName: string;
  kind: string;
};

const INITIAL_FEATURES: AppFeature[] = [
  {
    id: 'dashboard',
    name: 'Dashboard',
    description: 'Admin home dashboard and portal overview.',
    route: '/admin',
    type: 'Page',
    modules: [],
    status: 'Active',
    roleIds: [],
  },
  {
    id: 'administration',
    name: 'Administration',
    description: 'Staff accounts, team profiles, and lecturer records.',
    route: '/admin/users',
    type: 'Menu',
    modules: [{ name: 'Users' }, { name: 'Manage Team' }, { name: 'Lecturers' }],
    status: 'Active',
    roleIds: [],
  },
  {
    id: 'admissions',
    name: 'Admissions',
    description: 'Applicant review, IVET applications, and the admission exercise.',
    route: '/admin/applicants',
    type: 'Menu',
    modules: [{ name: 'Applicants' }, { name: 'IVET Applicants' }, { name: 'Admission Exercise' }],
    status: 'Active',
    roleIds: [],
  },
  {
    id: 'academics',
    name: 'Academics',
    description: 'Services, programmes, and courses managed from the admin portal.',
    route: '/admin/services',
    type: 'Menu',
    modules: [
      { name: 'Manage Services' },
      { name: 'Manage Programs' },
      { name: 'Manage Courses' },
    ],
    status: 'Active',
    roleIds: [],
  },
  {
    id: 'app-features',
    name: 'App Features',
    description: 'Sidebar modules available in the admin portal.',
    route: '/admin/app-features',
    type: 'Menu',
    modules: [{ name: 'App Features' }, { name: 'App Roles' }],
    status: 'Active',
    roleIds: [],
  },
  {
    id: 'all-settings',
    name: 'All Settings',
    description: 'Publications, news, fees, hero, YouTube, and access code settings.',
    route: '/admin/news',
    type: 'Menu',
    modules: [
      { name: 'Profile' },
      { name: 'Publications' },
      { name: 'News Settings' },
      { name: 'Fees Settings' },
      { name: 'Hero Settings' },
      { name: 'Auto email Responses' },
      { name: 'YouTube Settings' },
      { name: 'Access Codes' },
    ],
    status: 'Active',
    roleIds: [],
  },
  {
    id: 'profile',
    name: 'Profile',
    description: 'Signed-in administrator account details.',
    route: '/admin/profile',
    type: 'Page',
    modules: [],
    status: 'Active',
    roleIds: [],
  },
  {
    id: 'services',
    name: 'Manage Services',
    description: 'Public services that group the centre programmes.',
    route: '/admin/services',
    type: 'Page',
    modules: [],
    status: 'Active',
    roleIds: [],
  },
  {
    id: 'courses',
    name: 'Manage Courses',
    description: 'Course catalogue used for registration and results.',
    route: '/admin/courses',
    type: 'Page',
    modules: [],
    status: 'Active',
    roleIds: [],
  },
  {
    id: 'programs',
    name: 'Manage Programs',
    description: 'Postgraduate programmes published on the portal.',
    route: '/admin/programs',
    type: 'Page',
    modules: [],
    status: 'Active',
    roleIds: [],
  },
  {
    id: 'news',
    name: 'Manage News',
    description: 'News and announcements shown on the public site.',
    route: '/admin/news',
    type: 'Page',
    modules: [],
    status: 'Active',
    roleIds: [],
  },
  {
    id: 'youtube',
    name: 'Manage Youtube',
    description: 'Videos featured on the public site.',
    route: '/admin/youtube',
    type: 'Page',
    modules: [],
    status: 'Active',
    roleIds: [],
  },
  {
    id: 'hero',
    name: 'Manage Hero',
    description: 'Homepage hero slides and call-to-action content.',
    route: '/admin/hero',
    type: 'Page',
    modules: [],
    status: 'Active',
    roleIds: [],
  },
  {
    id: 'dlis',
    name: 'DLIs',
    description: 'Disbursement-linked indicators and related ICT records.',
    route: '/admin/dlis',
    type: 'Page',
    modules: [],
    status: 'Active',
    roleIds: [],
  },
  {
    id: 'roles',
    name: 'Manage Roles',
    description: 'Role permissions for staff menus and actions.',
    route: '/admin/roles',
    type: 'Page',
    modules: [],
    status: 'Active',
    roleIds: [],
  },
  {
    id: 'email',
    name: 'Manage Email Messages',
    description: 'Confirmation, approval, and welcome email templates.',
    route: '/admin/email-messages',
    type: 'Page',
    modules: [],
    status: 'Active',
    roleIds: [],
  },
  {
    id: 'access-codes',
    name: 'Access Codes',
    description: 'Codes that unlock shared project documents.',
    route: '/admin/access-codes',
    type: 'Page',
    modules: [],
    status: 'Active',
    roleIds: [],
  },
  {
    id: 'logs',
    name: 'Activity Logs',
    description: 'Recent actions taken inside the admin portal.',
    route: '/admin/logs',
    type: 'Page',
    modules: [],
    status: 'Active',
    roleIds: [],
  },
  {
    id: 'settings',
    name: 'System Settings',
    description: 'Site, security, notification, and maintenance options.',
    route: '/admin/settings',
    type: 'Page',
    modules: [],
    status: 'Active',
    roleIds: [],
  },
  {
    id: 'reports',
    name: 'Reports',
    description: 'Admissions and academic activity reports.',
    route: '/admin/reports',
    type: 'Page',
    modules: [],
    status: 'Active',
    roleIds: [],
  },
  {
    id: 'share-docs',
    name: 'Share Docs',
    description: 'Documents shared with an access code.',
    route: '/admin/share-docs',
    type: 'Page',
    modules: [],
    status: 'Active',
    roleIds: [],
  },
  {
    id: 'database',
    name: 'Database',
    description: 'Operational data behind the portal.',
    route: '/admin/database',
    type: 'Page',
    modules: [],
    status: 'Active',
    roleIds: [],
  },
];

type FormModule = {
  id: string;
  name: string;
  children: FormModule[];
};

type FeatureForm = {
  name: string;
  description: string;
  route: string;
  type: FeatureType;
  modules: FormModule[];
  status: FeatureStatus;
  roleIds: string[];
};

const EMPTY_FORM: FeatureForm = {
  name: '',
  description: '',
  route: '',
  type: 'Page',
  modules: [],
  status: 'Active',
  roleIds: [],
};

const fieldClass =
  'mt-1 h-11 w-full rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100';

const moduleInputClass =
  'h-10 w-full rounded-full border border-[#cfe8d8] bg-white px-4 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100';

function slugifyFeatureName(name: string) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function buildFeatureRoute(name: string, existingRoutes: string[], excludeRoute?: string | null) {
  const slug = slugifyFeatureName(name) || `feature-${Date.now()}`;
  const base = `/admin/${slug}`;
  const taken = new Set(
    existingRoutes
      .map((route) => route.trim().toLowerCase())
      .filter((route) => route && route !== (excludeRoute || '').trim().toLowerCase())
  );

  if (!taken.has(base.toLowerCase())) return base;

  let index = 2;
  while (taken.has(`${base}-${index}`.toLowerCase())) {
    index += 1;
  }
  return `${base}-${index}`;
}

function createFormModule(name = ''): FormModule {
  return {
    id: `module-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name,
    children: [],
  };
}

function toFormModules(modules: ModuleNode[]): FormModule[] {
  return modules.map((module) => ({
    id: `module-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: module.name,
    children: toFormModules(module.children ?? []),
  }));
}

function toModuleNodes(modules: FormModule[]): ModuleNode[] {
  return modules
    .map((module) => {
      const name = module.name.trim();
      if (!name) return null;
      const children = toModuleNodes(module.children);
      return children.length > 0 ? { name, children } : { name };
    })
    .filter((module): module is ModuleNode => Boolean(module));
}

function flattenModuleNames(modules: ModuleNode[]): string[] {
  return modules.flatMap((module) => [module.name, ...flattenModuleNames(module.children ?? [])]);
}

function countNestedModules(modules: ModuleNode[]): number {
  return modules.reduce(
    (total, module) => total + (module.children?.length ?? 0) + countNestedModules(module.children ?? []),
    0
  );
}

function isMenuType(type: string | undefined) {
  return String(type || '').toLowerCase() === 'menu';
}

function modulesLabel(feature: AppFeature) {
  if (feature.modules.length === 0) return null;
  const nested = countNestedModules(feature.modules);
  if (nested > 0) {
    return `${feature.modules.length} module${feature.modules.length === 1 ? '' : 's'} · ${nested} nested`;
  }
  return `${feature.modules.length} module${feature.modules.length === 1 ? '' : 's'}`;
}

function ModuleNames({ modules, depth = 0 }: { modules: ModuleNode[]; depth?: number }) {
  if (!modules.length) return null;
  return (
    <ul className={depth === 0 ? 'mt-0.5 space-y-0.5 text-gray-500' : 'mt-0.5 space-y-0.5 pl-3'}>
      {modules.map((module, index) => (
        <li key={`${module.name}-${index}`}>
          {module.name}
          {module.children?.length ? (
            <ModuleNames modules={module.children} depth={depth + 1} />
          ) : null}
        </li>
      ))}
    </ul>
  );
}

function updateModuleTree(
  modules: FormModule[],
  targetId: string,
  updater: (module: FormModule, siblings: FormModule[], index: number) => FormModule[]
): FormModule[] {
  const index = modules.findIndex((module) => module.id === targetId);
  if (index !== -1) {
    return updater(modules[index], modules, index);
  }

  return modules.map((module) => ({
    ...module,
    children: updateModuleTree(module.children, targetId, updater),
  }));
}

export function AppFeaturesScreen() {
  const [features, setFeatures] = useState<AppFeature[]>(INITIAL_FEATURES);
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<FeatureForm>(EMPTY_FORM);

  const loadFeatures = async () => {
    try {
      setLoading(true);
      const [featuresResponse, rolesResponse] = await Promise.all([
        fetch('/api/admin/app-features'),
        fetch('/api/admin/roles'),
      ]);
      const [featuresData, rolesData] = await Promise.all([
        featuresResponse.json(),
        rolesResponse.json(),
      ]);
      if (!featuresResponse.ok || !featuresData.success) {
        throw new Error(featuresData.message || 'Failed to load features');
      }
      setFeatures(
        (featuresData.features || []).map((feature: AppFeature & { modules?: ModuleNode[] }) => ({
          id: feature.id,
          name: feature.name,
          description: feature.description || '',
          route: feature.route,
          type: isMenuType(feature.type) ? 'Menu' : 'Page',
          status: feature.status === 'Inactive' ? 'Inactive' : 'Active',
          modules: feature.modules || [],
          roleIds: Array.isArray(feature.roleIds) ? feature.roleIds : [],
        }))
      );
      if (rolesResponse.ok && rolesData.success) {
        setRoles(
          (rolesData.roles || []).map(
            (role: { id: string; role: string; displayName?: string; name?: string; kind?: string }) => ({
              id: role.id,
              role: role.role,
              displayName: role.displayName || role.name || role.role,
              kind: role.kind || 'ADMIN',
            })
          )
        );
      }
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : 'Failed to load features');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadFeatures();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return features;
    return features.filter((feature) => {
      const haystack = [
        feature.name,
        feature.description,
        feature.route,
        feature.type,
        feature.status,
        ...flattenModuleNames(feature.modules),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [features, query]);

  const stats = useMemo(
    () => [
      { label: 'Total features', value: features.length },
      { label: 'Active', value: features.filter((feature) => feature.status === 'Active').length },
      { label: 'Menus', value: features.filter((feature) => feature.type === 'Menu').length },
      { label: 'Pages', value: features.filter((feature) => feature.type === 'Page').length },
    ],
    [features]
  );

  const existingRoutes = useMemo(() => features.map((feature) => feature.route), [features]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEdit = (feature: AppFeature) => {
    setEditingId(feature.id);
    setForm({
      name: feature.name,
      description: feature.description,
      route: feature.route,
      type: feature.type,
      modules: toFormModules(feature.modules),
      status: feature.status,
      roleIds: feature.roleIds || [],
    });
    setFormOpen(true);
  };

  const toggleRole = (roleId: string) => {
    setForm((current) => ({
      ...current,
      roleIds: current.roleIds.includes(roleId)
        ? current.roleIds.filter((id) => id !== roleId)
        : [...current.roleIds, roleId],
    }));
  };

  const toggleSelectAllRoles = () => {
    setForm((current) => ({
      ...current,
      roleIds:
        current.roleIds.length === roles.length ? [] : roles.map((role) => role.id),
    }));
  };

  const handleFeatureNameChange = (value: string) => {
    setForm((current) => {
      const nextName = value;
      // Auto-create a unique route while adding a feature; keep existing route when editing.
      if (editingId) {
        return { ...current, name: nextName };
      }
      return {
        ...current,
        name: nextName,
        route: buildFeatureRoute(nextName, existingRoutes),
      };
    });
  };

  const addSubMenu = () => {
    setForm((current) => ({
      ...current,
      type: current.type === 'Page' ? 'Menu' : current.type,
      modules: [...current.modules, createFormModule()],
    }));
  };

  const updateSubMenuName = (id: string, value: string) => {
    setForm((current) => ({
      ...current,
      modules: updateModuleTree(current.modules, id, (module, siblings) =>
        siblings.map((item) => (item.id === module.id ? { ...item, name: value } : item))
      ),
    }));
  };

  const addNestedSubMenu = (parentId: string) => {
    setForm((current) => ({
      ...current,
      type: 'Menu',
      modules: updateModuleTree(current.modules, parentId, (module, siblings) =>
        siblings.map((item) =>
          item.id === module.id
            ? { ...item, children: [...item.children, createFormModule()] }
            : item
        )
      ),
    }));
  };

  const removeSubMenu = (id: string) => {
    setForm((current) => ({
      ...current,
      modules: updateModuleTree(current.modules, id, (_module, siblings, index) =>
        siblings.filter((_, itemIndex) => itemIndex !== index)
      ),
    }));
  };

  const moveSubMenu = (id: string, direction: 'up' | 'down') => {
    setForm((current) => ({
      ...current,
      modules: updateModuleTree(current.modules, id, (_module, siblings, index) => {
        const targetIndex = direction === 'up' ? index - 1 : index + 1;
        if (targetIndex < 0 || targetIndex >= siblings.length) return siblings;
        const next = [...siblings];
        const [item] = next.splice(index, 1);
        next.splice(targetIndex, 0, item);
        return next;
      }),
    }));
  };

  const saveFeature = async (event: React.FormEvent) => {
    event.preventDefault();
    const name = form.name.trim();
    if (!name) return;

    // Menu features don't expose a route in the UI; keep/auto-create one for storage.
    const route =
      form.type === 'Menu'
        ? form.route.trim() ||
          (editingId
            ? features.find((feature) => feature.id === editingId)?.route ||
              buildFeatureRoute(name, existingRoutes, form.route)
            : buildFeatureRoute(name, existingRoutes))
        : editingId
          ? form.route.trim()
          : buildFeatureRoute(name, existingRoutes);

    if (!route) return;

    const modules = form.type === 'Menu' ? toModuleNodes(form.modules) : [];
    const payload = {
      name,
      description: form.description.trim(),
      route: route.startsWith('/') ? route : `/${route}`,
      type: form.type,
      status: form.status,
      modules,
      roleIds: form.roleIds,
    };

    try {
      setSaving(true);
      const response = await fetch(
        editingId ? `/api/admin/app-features/${editingId}` : '/api/admin/app-features',
        {
          method: editingId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to save feature');
      }
      toast.success(editingId ? 'Feature updated' : 'Feature created');
      setFormOpen(false);
      await loadFeatures();
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : 'Failed to save feature');
    } finally {
      setSaving(false);
    }
  };

  const deleteFeature = async (featureId: string) => {
    try {
      const response = await fetch(`/api/admin/app-features/${featureId}`, { method: 'DELETE' });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to delete feature');
      }
      toast.success('Feature deleted');
      await loadFeatures();
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : 'Failed to delete feature');
    }
  };

  const showModuleEditor = form.type === 'Menu' || form.modules.length > 0;

  const renderModuleRows = (modules: FormModule[], depth = 0) =>
    modules.map((module, index) => {
      const nestedTone =
        depth === 0
          ? 'border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100'
          : 'border-violet-200 bg-violet-50 text-violet-700 hover:bg-violet-100';

      return (
        <div key={module.id} className="space-y-2">
          <div className="flex items-center gap-2">
            <input
              value={module.name}
              onChange={(event) => updateSubMenuName(module.id, event.target.value)}
              placeholder={depth === 0 ? 'e.g. Users' : 'Nested item'}
              className={moduleInputClass}
            />
            <button
              type="button"
              onClick={() => moveSubMenu(module.id, 'up')}
              disabled={index === 0}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-500 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Move up"
            >
              <ChevronUp className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => moveSubMenu(module.id, 'down')}
              disabled={index === modules.length - 1}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-500 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Move down"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => addNestedSubMenu(module.id)}
              className={`inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border px-2.5 text-sm font-semibold ${nestedTone}`}
            >
              <Plus className="h-3.5 w-3.5" />
              Nested
            </button>
            <button
              type="button"
              onClick={() => removeSubMenu(module.id)}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-500 hover:bg-rose-100"
              aria-label="Remove module"
            >
              <Minus className="h-4 w-4" />
            </button>
          </div>

          {module.children.length > 0 && (
            <div
              className={`ml-4 space-y-2 border-l-2 pl-3 ${
                depth === 0 ? 'border-sky-300' : 'border-violet-300'
              }`}
            >
              {renderModuleRows(module.children, depth + 1)}
            </div>
          )}
        </div>
      );
    });

  return (
    <>
      <div className="-mx-4 -mt-6 -mb-12 min-h-[calc(100vh-4.5rem)] bg-[#f3faf6] px-4 py-6 sm:-mx-6 sm:-mt-8 sm:px-6 lg:-mx-8 lg:px-8 xl:-mx-10 xl:px-10">
        <div className="mx-auto max-w-6xl space-y-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">App Features</h1>
              <p className="mt-1 text-sm text-gray-500">
                Admin dashboard sidebar modules available in the portal
              </p>
            </div>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search features..."
                  className="h-10 w-full rounded-lg border border-gray-200 bg-white pl-9 pr-3 text-sm text-gray-800 outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 sm:w-64"
                />
              </div>
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-3 text-sm font-semibold text-emerald-600 hover:bg-emerald-50"
              >
                <Plus className="h-4 w-4" />
                Add Feature
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="flex items-center gap-3 rounded-xl border border-[#e5f3ea] bg-white px-3 py-3 shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
              >
                <span className="flex h-9 min-w-9 items-center justify-center rounded-lg bg-[#e8f7ee] px-2 text-sm font-bold text-[#1f9d55]">
                  {stat.value}
                </span>
                <span className="text-sm font-medium text-gray-700">{stat.label}</span>
              </div>
            ))}
          </div>

          <section className="overflow-hidden rounded-2xl border border-[#e5f3ea] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <div className="border-b border-gray-100 px-5 py-4">
              <h2 className="text-base font-semibold text-gray-900">Dashboard sidebar features</h2>
              <p className="mt-0.5 text-sm text-gray-500">
                {filtered.length} of {features.length} admin portal modules
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-left">
                <thead>
                  <tr className="border-b border-gray-100 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                    <th className="px-5 py-3 font-semibold">Feature</th>
                    <th className="px-4 py-3 font-semibold">Route</th>
                    <th className="px-4 py-3 font-semibold">Type</th>
                    <th className="px-4 py-3 font-semibold">Modules</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-10 text-center text-sm text-gray-500">
                        Loading features...
                      </td>
                    </tr>
                  ) : filtered.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-10 text-center text-sm text-gray-500">
                        No features match that search.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((feature) => (
                      <tr key={feature.id} className="border-b border-gray-100 last:border-0">
                        <td className="max-w-[280px] px-5 py-4">
                          <p className="font-semibold text-gray-900">{feature.name}</p>
                          <p className="mt-0.5 truncate text-sm text-gray-500">{feature.description}</p>
                        </td>
                        <td className="px-4 py-4">
                          <span className="inline-flex rounded-md bg-gray-100 px-2 py-1 font-mono text-xs text-gray-600">
                            {feature.route}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              isMenuType(feature.type)
                                ? 'bg-violet-100 text-violet-600'
                                : 'bg-blue-100 text-blue-600'
                            }`}
                          >
                            {feature.type}
                          </span>
                        </td>
                        <td className="max-w-[240px] px-4 py-4 text-sm text-gray-600">
                          {modulesLabel(feature) ? (
                            <div>
                              <p className="font-semibold text-gray-800">{modulesLabel(feature)}</p>
                              <ModuleNames modules={feature.modules} />
                            </div>
                          ) : (
                            <span className="text-gray-400">—</span>
                          )}
                        </td>
                        <td className="px-4 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                              feature.status === 'Active'
                                ? 'bg-[#e8f8ee] text-[#1a9d4a]'
                                : 'bg-gray-100 text-gray-500'
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                feature.status === 'Active' ? 'bg-[#22a35a]' : 'bg-gray-400'
                              }`}
                            />
                            {feature.status}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openEdit(feature)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-200 text-emerald-600 hover:bg-emerald-50"
                              aria-label={`Edit ${feature.name}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void deleteFeature(feature.id)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 text-rose-500 hover:bg-rose-50"
                              aria-label={`Delete ${feature.name}`}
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
            onSubmit={saveFeature}
            className="my-6 flex h-[80vh] max-h-[80vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
          >
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-gray-100 px-6 py-5 sm:px-7">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">
                  {editingId ? 'Edit Feature' : 'Add New Feature'}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Register an admin dashboard sidebar module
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
                Feature name
                <input
                  required
                  value={form.name}
                  onChange={(event) => handleFeatureNameChange(event.target.value)}
                  placeholder="e.g. Inventory"
                  className={fieldClass}
                />
              </label>

              <div
                className={`grid grid-cols-1 gap-4 ${
                  form.type === 'Page' ? 'sm:grid-cols-2' : ''
                }`}
              >
                {form.type === 'Page' ? (
                  <label className="block text-sm font-semibold text-gray-900">
                    Route
                    <input
                      required
                      value={form.route}
                      readOnly={!editingId}
                      onChange={
                        editingId
                          ? (event) =>
                              setForm((current) => ({ ...current, route: event.target.value }))
                          : undefined
                      }
                      placeholder={editingId ? '/admin/inventory' : 'Auto-created from feature name'}
                      className={`${fieldClass} font-mono ${!editingId ? 'bg-gray-50 text-gray-600' : ''}`}
                    />
                    {!editingId && (
                      <span className="mt-1 block text-xs font-normal text-gray-500">
                        Auto-created from the feature name to avoid duplicate routes
                      </span>
                    )}
                  </label>
                ) : null}
                <label className="block text-sm font-semibold text-gray-900">
                  Type
                  <select
                    value={form.type}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, type: event.target.value as FeatureType }))
                    }
                    className={fieldClass}
                  >
                    <option value="Page">Page</option>
                    <option value="Menu">Menu</option>
                  </select>
                </label>
              </div>

              <label className="block text-sm font-semibold text-gray-900">
                Status
                <select
                  value={form.status}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, status: event.target.value as FeatureStatus }))
                  }
                  className={fieldClass}
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </label>

              <div>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-gray-900">
                    Modules{' '}
                    <span className="font-normal text-gray-400">(sidebar sub-menus)</span>
                  </p>
                  <button
                    type="button"
                    onClick={addSubMenu}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#cfe8d8] bg-white px-2.5 text-sm font-semibold text-emerald-600 hover:bg-emerald-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add sub-menu
                  </button>
                </div>

                {showModuleEditor ? (
                  <div className="space-y-3 rounded-xl border border-gray-200 bg-white p-3">
                    {form.modules.length === 0 ? (
                      <p className="px-2 py-4 text-center text-sm text-gray-500">
                        No sub-menus yet. Add one to build this menu.
                      </p>
                    ) : (
                      renderModuleRows(form.modules)
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-[#cfe8d8] bg-[#f8fcf9] px-4 py-8 text-center text-sm text-gray-500">
                    Page features have no sub-menus. Switch type to Menu or add a sub-menu to edit
                    modules.
                  </div>
                )}
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-gray-900">Who can view</p>
                  {roles.length > 0 ? (
                    <button
                      type="button"
                      onClick={toggleSelectAllRoles}
                      className="text-sm font-semibold text-emerald-600 hover:text-emerald-700"
                    >
                      {form.roleIds.length === roles.length ? 'Clear all' : 'Select all'}
                    </button>
                  ) : null}
                </div>
                <p className="mb-2 text-xs text-gray-500">
                  Users with these roles see this feature in their dashboard sidebar.
                </p>
                <div className="max-h-52 space-y-1 overflow-y-auto rounded-xl border border-gray-200 bg-gray-50 p-2">
                  {roles.length === 0 ? (
                    <p className="px-2 py-4 text-center text-sm text-gray-500">
                      No roles available yet. Create roles under App Roles first.
                    </p>
                  ) : (
                    roles.map((role) => {
                      const checked = form.roleIds.includes(role.id);
                      return (
                        <label
                          key={role.id}
                          className={`flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 ${
                            checked ? 'bg-white' : 'hover:bg-white'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleRole(role.id)}
                            className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-semibold text-gray-900">
                              {role.displayName}
                            </span>
                            <span className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-gray-500">
                              <span className="font-mono">{role.role}</span>
                              <span className="rounded-full bg-gray-200 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-gray-600">
                                {role.kind}
                              </span>
                            </span>
                          </span>
                        </label>
                      );
                    })
                  )}
                </div>
                {form.roleIds.length > 0 ? (
                  <p className="mt-2 text-xs text-gray-500">
                    {form.roleIds.length} role{form.roleIds.length === 1 ? '' : 's'} selected
                  </p>
                ) : null}
              </div>

              <label className="block text-sm font-semibold text-gray-900">
                Description
                <textarea
                  value={form.description}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, description: event.target.value }))
                  }
                  rows={4}
                  placeholder="What this sidebar feature unlocks for the portal"
                  className="mt-1 w-full resize-y rounded-lg border border-[#cfe8d8] bg-white px-3 py-2.5 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
                />
              </label>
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
                className="h-10 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {saving ? 'Saving...' : editingId ? 'Save changes' : 'Add feature'}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

export default function AppFeaturesPage() {
  return (
    <AdminLayout>
      <AppFeaturesScreen />
    </AdminLayout>
  );
}
