import type { AppFeatureStatus, AppFeatureType, AppRoleKind, Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { ROLE_DASHBOARD_ROUTES } from '@/lib/role-dashboard-routes';

export { ROLE_DASHBOARD_ROUTES };

export type ModuleInput = {
  id?: string;
  name: string;
  route?: string | null;
  children?: ModuleInput[];
};

export type FeatureSeed = {
  slug: string;
  name: string;
  description?: string | null;
  route: string;
  type: AppFeatureType;
  status?: AppFeatureStatus;
  sortOrder: number;
  modules?: ModuleInput[];
};

export const DEFAULT_APP_FEATURES: FeatureSeed[] = [
  {
    slug: 'dashboard',
    name: 'Dashboard',
    description: 'Admin home dashboard and portal overview.',
    route: '/admin',
    type: 'PAGE',
    sortOrder: 0,
  },
  {
    slug: 'administration',
    name: 'Administration',
    description: 'Staff accounts, team profiles, and lecturer records.',
    route: '/admin/users',
    type: 'MENU',
    sortOrder: 1,
    modules: [{ name: 'Users' }, { name: 'Manage Team' }, { name: 'Lecturers' }],
  },
  {
    slug: 'admissions',
    name: 'Admissions',
    description: 'Applicant review, IVET applications, and the admission exercise.',
    route: '/admin/applicants',
    type: 'MENU',
    sortOrder: 2,
    modules: [{ name: 'Applicants' }, { name: 'IVET Applicants' }, { name: 'Admission Exercise' }],
  },
  {
    slug: 'academics',
    name: 'Academics',
    description: 'Services, programmes, and courses managed from the admin portal.',
    route: '/admin/services',
    type: 'MENU',
    sortOrder: 3,
    modules: [
      { name: 'Manage Services', route: '/admin/services' },
      { name: 'Manage Session', route: '/admin/services/manage-session' },
      { name: 'Manage Programs', route: '/admin/programs' },
      { name: 'Manage Courses', route: '/admin/courses' },
    ],
  },
  {
    slug: 'app-features',
    name: 'App Features',
    description: 'Sidebar modules available in the admin portal.',
    route: '/admin/app-features',
    type: 'MENU',
    sortOrder: 4,
    modules: [{ name: 'App Features' }, { name: 'App Roles' }],
  },
  {
    slug: 'all-settings',
    name: 'All Settings',
    description: 'Publications, news, fees, hero, YouTube, and access code settings.',
    route: '/admin/news',
    type: 'MENU',
    sortOrder: 5,
    modules: [
      { name: 'Profile', route: '/admin/profile' },
      { name: 'Publications', route: '/admin/publications' },
      { name: 'News Settings', route: '/admin/news' },
      { name: 'Fees Settings', route: '/admin/news/fees-settings' },
      { name: 'Hero Settings', route: '/admin/hero' },
      { name: 'Auto email Responses', route: '/admin/news/auto-email-responses' },
      { name: 'YouTube Settings', route: '/admin/youtube' },
      { name: 'Access Codes', route: '/admin/access-codes' },
    ],
  },
  {
    slug: 'profile',
    name: 'Profile',
    description: 'Signed-in administrator account details.',
    route: '/admin/profile',
    type: 'PAGE',
    sortOrder: 6,
  },
  {
    slug: 'services',
    name: 'Manage Services',
    description: 'Public services that group the centre programmes.',
    route: '/admin/services',
    type: 'PAGE',
    sortOrder: 7,
  },
  {
    slug: 'courses',
    name: 'Manage Courses',
    description: 'Course catalogue used for registration and results.',
    route: '/admin/courses',
    type: 'PAGE',
    sortOrder: 8,
  },
  {
    slug: 'programs',
    name: 'Manage Programs',
    description: 'Postgraduate programmes published on the portal.',
    route: '/admin/programs',
    type: 'PAGE',
    sortOrder: 9,
  },
  {
    slug: 'manage-fees',
    name: 'Manage Fees',
    description: 'Acceptance, school, application, and other fees by programme.',
    route: '/admin/manage-fees',
    type: 'PAGE',
    sortOrder: 10,
  },
  {
    slug: 'news',
    name: 'Manage News',
    description: 'News and announcements shown on the public site.',
    route: '/admin/news',
    type: 'PAGE',
    sortOrder: 11,
  },
  {
    slug: 'headline-stats',
    name: 'Headline Stats',
    description: 'Homepage and About page figures for enrolment, people, research, and partners.',
    route: '/admin/headline-stats',
    type: 'PAGE',
    sortOrder: 12,
  },
  {
    slug: 'youtube',
    name: 'Manage Youtube',
    description: 'Videos featured on the public site.',
    route: '/admin/youtube',
    type: 'PAGE',
    sortOrder: 13,
  },
  {
    slug: 'hero',
    name: 'Manage Hero',
    description: 'Homepage hero slides and call-to-action content.',
    route: '/admin/hero',
    type: 'PAGE',
    sortOrder: 14,
  },
  {
    slug: 'dlis',
    name: 'DLIs',
    description: 'Disbursement-linked indicators and related ICT records.',
    route: '/admin/dlis',
    type: 'PAGE',
    sortOrder: 15,
  },
  {
    slug: 'roles',
    name: 'Manage Roles',
    description: 'Role permissions for staff menus and actions.',
    route: '/admin/roles',
    type: 'PAGE',
    sortOrder: 16,
  },
  {
    slug: 'email',
    name: 'Manage Email Messages',
    description: 'Confirmation, approval, and welcome email templates.',
    route: '/admin/email-messages',
    type: 'PAGE',
    sortOrder: 17,
  },
  {
    slug: 'access-codes',
    name: 'Access Codes',
    description: 'Codes that unlock shared project documents.',
    route: '/admin/access-codes',
    type: 'PAGE',
    sortOrder: 18,
  },
  {
    slug: 'logs',
    name: 'Activity Logs',
    description: 'Recent actions taken inside the admin portal.',
    route: '/admin/logs',
    type: 'PAGE',
    sortOrder: 19,
  },
  {
    slug: 'settings',
    name: 'System Settings',
    description: 'Site, security, notification, and maintenance options.',
    route: '/admin/settings',
    type: 'PAGE',
    sortOrder: 20,
  },
  {
    slug: 'reports',
    name: 'Reports',
    description: 'Admissions and academic activity reports.',
    route: '/admin/reports',
    type: 'PAGE',
    sortOrder: 21,
  },
  {
    slug: 'share-docs',
    name: 'Share Docs',
    description: 'Documents shared with an access code.',
    route: '/admin/share-docs',
    type: 'PAGE',
    sortOrder: 22,
  },
  {
    slug: 'database',
    name: 'Database',
    description: 'Operational data behind the portal.',
    route: '/admin/database',
    type: 'PAGE',
    sortOrder: 23,
  },
];

/** Map legacy Role.permissions strings onto AppFeature names/slugs. */
export const PERMISSION_TO_FEATURE_SLUG: Record<string, string> = {
  Dashboard: 'dashboard',
  Profile: 'profile',
  'User Management': 'administration',
  'Manage Applicants': 'admissions',
  'Skill Applicants': 'admissions',
  'Manage Services': 'services',
  'Manage Courses': 'courses',
  'Manage Programs': 'programs',
  'Manage News': 'news',
  'Headline Stats': 'headline-stats',
  'Manage Youtube': 'youtube',
  'Manage Hero': 'hero',
  DLIs: 'dlis',
  'Manage Team': 'administration',
  'Role Management': 'roles',
  'Manage Email Messages': 'email',
  'Activity Logs': 'logs',
  'System Settings': 'settings',
  Reports: 'reports',
  'Share Docs': 'share-docs',
  Database: 'database',
  'App Features': 'app-features',
  'All Settings': 'all-settings',
  Academics: 'academics',
  Administration: 'administration',
  Admissions: 'admissions',
};

export const PORTAL_ROLE_KEYS = new Set(['Student', 'Applicant']);

export function roleKindFor(roleKey: string): AppRoleKind {
  return PORTAL_ROLE_KEYS.has(roleKey) ? 'PORTAL' : 'ADMIN';
}

export function mapPermissionStringsToFeatureSlugs(permissions: string[] = []): string[] {
  const slugs: string[] = [];
  for (const permission of permissions) {
    const slug = PERMISSION_TO_FEATURE_SLUG[permission] || DEFAULT_APP_FEATURES.find((f) => f.name === permission)?.slug;
    if (slug && !slugs.includes(slug)) slugs.push(slug);
  }
  return slugs;
}

type FeatureModuleDb = Pick<Prisma.TransactionClient, 'appFeatureModule'>;

async function createModulesRecursive(
  tx: FeatureModuleDb,
  featureId: string,
  modules: ModuleInput[],
  parentId: string | null = null
) {
  for (let index = 0; index < modules.length; index += 1) {
    const module = modules[index];
    const name = module.name.trim();
    if (!name) continue;

    const created = await tx.appFeatureModule.create({
      data: {
        featureId,
        parentId,
        name,
        route: module.route?.trim() || null,
        sortOrder: index,
      },
    });

    if (module.children?.length) {
      await createModulesRecursive(tx, featureId, module.children, created.id);
    }
  }
}

export function buildModuleTree(
  modules: Array<{
    id: string;
    parentId: string | null;
    name: string;
    route: string | null;
    sortOrder: number;
  }>
): ModuleInput[] {
  const byParent = new Map<string | null, typeof modules>();
  for (const module of modules) {
    const key = module.parentId;
    const list = byParent.get(key) || [];
    list.push(module);
    byParent.set(key, list);
  }

  const walk = (parentId: string | null): ModuleInput[] => {
    const children = (byParent.get(parentId) || []).sort((a, b) => a.sortOrder - b.sortOrder);
    return children.map((child) => {
      const nested = walk(child.id);
      return {
        id: child.id,
        name: child.name,
        route: child.route,
        ...(nested.length ? { children: nested } : {}),
      };
    });
  };

  return walk(null);
}

export function collectModuleIds(modules: ModuleInput[] = []): string[] {
  const ids: string[] = [];
  const walk = (nodes: ModuleInput[]) => {
    for (const node of nodes) {
      if (node.id) ids.push(node.id);
      if (node.children?.length) walk(node.children);
    }
  };
  walk(modules);
  return ids;
}

export async function replaceFeatureModules(
  tx: FeatureModuleDb,
  featureId: string,
  modules: ModuleInput[] = []
) {
  await tx.appFeatureModule.deleteMany({ where: { featureId } });
  if (modules.length) {
    await createModulesRecursive(tx, featureId, modules, null);
  }
}

type RoleFeatureDb = Pick<
  Prisma.TransactionClient,
  'roleFeature' | 'roleFeatureModule' | 'role' | 'appFeature' | 'appFeatureModule'
>;

export async function syncRoleFeatures(
  tx: RoleFeatureDb,
  roleId: string,
  featureIds: string[],
  moduleIds: string[] = []
) {
  await tx.roleFeature.deleteMany({ where: { roleId } });
  await tx.roleFeatureModule.deleteMany({ where: { roleId } });

  if (!featureIds.length) {
    await tx.role.update({
      where: { id: roleId },
      data: { permissions: [] },
    });
    return [];
  }

  const features = await tx.appFeature.findMany({
    where: { id: { in: featureIds } },
    select: { id: true, name: true },
  });
  const byId = new Map(features.map((feature) => [feature.id, feature]));
  const ordered = featureIds.map((id) => byId.get(id)).filter(Boolean) as Array<{ id: string; name: string }>;

  await tx.roleFeature.createMany({
    data: ordered.map((feature, index) => ({
      roleId,
      featureId: feature.id,
      sortOrder: index,
    })),
  });

  if (moduleIds.length) {
    const modules = await tx.appFeatureModule.findMany({
      where: {
        id: { in: moduleIds },
        featureId: { in: ordered.map((feature) => feature.id) },
      },
      select: { id: true },
    });
    const allowed = new Set(modules.map((module) => module.id));
    const orderedModules = moduleIds.filter((id) => allowed.has(id));
    if (orderedModules.length) {
      await tx.roleFeatureModule.createMany({
        data: orderedModules.map((moduleId, index) => ({
          roleId,
          moduleId,
          sortOrder: index,
        })),
      });
    }
  }

  const permissions = ordered.map((feature) => feature.name);
  await tx.role.update({
    where: { id: roleId },
    data: { permissions },
  });

  return permissions;
}

async function ensureSuperAdminHasFeature(
  featureId: string,
  featureName: string,
  afterSlug?: string
) {
  const role = await prisma.role.findUnique({
    where: { role: 'SUPER_ADMIN' },
    include: {
      features: {
        include: { feature: { select: { slug: true, name: true } } },
        orderBy: { sortOrder: 'asc' },
      },
    },
  });
  if (!role) return;
  if (role.features.some((link) => link.featureId === featureId)) return;

  const after = afterSlug
    ? role.features.find((link) => link.feature.slug === afterSlug)
    : undefined;
  const insertAt = after ? after.sortOrder + 1 : role.features.length;

  await prisma.roleFeature.updateMany({
    where: { roleId: role.id, sortOrder: { gte: insertAt } },
    data: { sortOrder: { increment: 1 } },
  });

  await prisma.roleFeature.create({
    data: {
      roleId: role.id,
      featureId,
      sortOrder: insertAt,
    },
  });

  const permissions = Array.isArray(role.permissions) ? [...(role.permissions as string[])] : [];
  if (!permissions.includes(featureName)) {
    permissions.push(featureName);
    await prisma.role.update({
      where: { id: role.id },
      data: { permissions },
    });
  }
}

/** Process-local memo so request handlers don't re-seed on every page load. */
let defaultsEnsured = false;
let defaultsEnsurePromise: Promise<void> | null = null;

/**
 * Seed catalog defaults only on a fresh/empty install.
 * Intentionally does NOT recreate features that admins deleted — otherwise
 * /api/auth/nav and /api/admin/roles would bring them back on every refresh.
 */
export async function ensureDefaultAppFeatures() {
  if (defaultsEnsured) return;
  if (defaultsEnsurePromise) return defaultsEnsurePromise;

  defaultsEnsurePromise = (async () => {
    const existingCount = await prisma.appFeature.count();
    if (existingCount > 0) {
      defaultsEnsured = true;
      return;
    }

    for (const seed of DEFAULT_APP_FEATURES) {
      const created = await prisma.appFeature.create({
        data: {
          slug: seed.slug,
          name: seed.name,
          description: seed.description || null,
          route: seed.route,
          type: seed.type,
          status: seed.status || 'ACTIVE',
          sortOrder: seed.sortOrder,
        },
      });
      if (seed.modules?.length) {
        await replaceFeatureModules(prisma, created.id, seed.modules);
      }
      const afterSlug =
        seed.slug === 'academics'
          ? 'admissions'
          : seed.slug === 'all-settings'
            ? 'app-features'
            : undefined;
      await ensureSuperAdminHasFeature(created.id, seed.name, afterSlug);
    }

    defaultsEnsured = true;
  })().finally(() => {
    defaultsEnsurePromise = null;
  });

  return defaultsEnsurePromise;
}

export async function backfillRoleFeatureLinks() {
  const features = await prisma.appFeature.findMany({ select: { id: true, slug: true, name: true } });
  const bySlug = new Map(features.map((feature) => [feature.slug, feature]));
  const byName = new Map(features.map((feature) => [feature.name, feature]));

  const roles = await prisma.role.findMany();
  for (const role of roles) {
    const permissions = Array.isArray(role.permissions) ? (role.permissions as string[]) : [];
    const slugs = mapPermissionStringsToFeatureSlugs(permissions);
    const featureIds = slugs
      .map((slug) => bySlug.get(slug)?.id)
      .filter((id): id is string => Boolean(id));

    // Also accept direct feature names already stored in permissions.
    for (const permission of permissions) {
      const feature = byName.get(permission);
      if (feature && !featureIds.includes(feature.id)) {
        featureIds.push(feature.id);
      }
    }

    await prisma.role.update({
      where: { id: role.id },
      data: {
        kind: roleKindFor(role.role),
        dashboardRoute: ROLE_DASHBOARD_ROUTES[role.role] || role.dashboardRoute || '/admin',
      },
    });
    await syncRoleFeatures(prisma, role.id, featureIds);
  }
}

/** Assign which roles can view a feature (and its modules). Updates Role.permissions. */
export async function syncFeatureRoles(
  featureId: string,
  roleIds: string[],
  options?: { grantAllModules?: boolean }
) {
  const grantAllModules = options?.grantAllModules !== false;
  const uniqueRoleIds = Array.from(new Set(roleIds.filter(Boolean)));

  const [feature, roles, existingLinks] = await Promise.all([
    prisma.appFeature.findUnique({
      where: { id: featureId },
      select: {
        id: true,
        name: true,
        modules: { select: { id: true } },
      },
    }),
    prisma.role.findMany({
      where: { id: { in: uniqueRoleIds } },
      select: { id: true },
    }),
    prisma.roleFeature.findMany({
      where: { featureId },
      select: { roleId: true },
    }),
  ]);

  if (!feature) return;

  const validRoleIds = new Set(roles.map((role) => role.id));
  const targetRoleIds = uniqueRoleIds.filter((id) => validRoleIds.has(id));
  const currentRoleIds = existingLinks.map((link) => link.roleId);
  const toAdd = targetRoleIds.filter((id) => !currentRoleIds.includes(id));
  const toRemove = currentRoleIds.filter((id) => !targetRoleIds.includes(id));
  const moduleIds = feature.modules.map((module) => module.id);

  for (const roleId of toRemove) {
    await prisma.roleFeature.deleteMany({ where: { roleId, featureId } });
    if (moduleIds.length) {
      await prisma.roleFeatureModule.deleteMany({
        where: { roleId, moduleId: { in: moduleIds } },
      });
    }

    const role = await prisma.role.findUnique({
      where: { id: roleId },
      select: { permissions: true },
    });
    if (!role) continue;
    const permissions = Array.isArray(role.permissions)
      ? (role.permissions as string[]).filter((name) => name !== feature.name)
      : [];
    await prisma.role.update({
      where: { id: roleId },
      data: { permissions },
    });
  }

  const grantModulesToRole = async (roleId: string) => {
    if (!grantAllModules || !moduleIds.length) return;
    const existingModules = await prisma.roleFeatureModule.findMany({
      where: { roleId, moduleId: { in: moduleIds } },
      select: { moduleId: true },
    });
    const existingSet = new Set(existingModules.map((item) => item.moduleId));
    const missing = moduleIds.filter((id) => !existingSet.has(id));
    if (!missing.length) return;

    const maxModuleSort = await prisma.roleFeatureModule.aggregate({
      where: { roleId },
      _max: { sortOrder: true },
    });
    await prisma.roleFeatureModule.createMany({
      data: missing.map((moduleId, index) => ({
        roleId,
        moduleId,
        sortOrder: (maxModuleSort._max.sortOrder ?? -1) + 1 + index,
      })),
    });
  };

  for (const roleId of toAdd) {
    const maxSort = await prisma.roleFeature.aggregate({
      where: { roleId },
      _max: { sortOrder: true },
    });
    await prisma.roleFeature.create({
      data: {
        roleId,
        featureId,
        sortOrder: (maxSort._max.sortOrder ?? -1) + 1,
      },
    });

    await grantModulesToRole(roleId);

    const role = await prisma.role.findUnique({
      where: { id: roleId },
      select: { permissions: true },
    });
    if (!role) continue;
    const permissions = Array.isArray(role.permissions)
      ? [...(role.permissions as string[])]
      : [];
    if (!permissions.includes(feature.name)) {
      permissions.push(feature.name);
      await prisma.role.update({
        where: { id: roleId },
        data: { permissions },
      });
    }
  }

  // Keep nested menu modules in sync for roles that already have this feature.
  for (const roleId of targetRoleIds.filter((id) => !toAdd.includes(id))) {
    await grantModulesToRole(roleId);
  }
}

export function serializeFeature(
  feature: {
    id: string;
    slug: string;
    name: string;
    description: string | null;
    route: string;
    type: AppFeatureType;
    status: AppFeatureStatus;
    sortOrder: number;
    modules?: Array<{
      id: string;
      parentId: string | null;
      name: string;
      route: string | null;
      sortOrder: number;
    }>;
    roleFeatures?: Array<{ roleId: string }>;
  }
) {
  return {
    id: feature.id,
    slug: feature.slug,
    name: feature.name,
    description: feature.description || '',
    route: feature.route,
    type: feature.type === 'MENU' ? 'Menu' : 'Page',
    status: feature.status === 'ACTIVE' ? 'Active' : 'Inactive',
    sortOrder: feature.sortOrder,
    modules: buildModuleTree(feature.modules || []),
    roleIds: (feature.roleFeatures || []).map((link) => link.roleId),
  };
}
