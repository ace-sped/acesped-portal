import type { AppFeatureStatus, AppFeatureType, AppRoleKind, Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';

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
    slug: 'app-features',
    name: 'App Features',
    description: 'Sidebar modules available in the admin portal.',
    route: '/admin/app-features',
    type: 'MENU',
    sortOrder: 3,
    modules: [{ name: 'App Features' }, { name: 'App Roles' }],
  },
  {
    slug: 'profile',
    name: 'Profile',
    description: 'Signed-in administrator account details.',
    route: '/admin/profile',
    type: 'PAGE',
    sortOrder: 4,
  },
  {
    slug: 'services',
    name: 'Manage Services',
    description: 'Public services that group the centre programmes.',
    route: '/admin/services',
    type: 'PAGE',
    sortOrder: 5,
  },
  {
    slug: 'courses',
    name: 'Manage Courses',
    description: 'Course catalogue used for registration and results.',
    route: '/admin/courses',
    type: 'PAGE',
    sortOrder: 6,
  },
  {
    slug: 'programs',
    name: 'Manage Programs',
    description: 'Postgraduate programmes published on the portal.',
    route: '/admin/programs',
    type: 'PAGE',
    sortOrder: 7,
  },
  {
    slug: 'manage-fees',
    name: 'Manage Fees',
    description: 'Acceptance, school, application, and other fees by programme.',
    route: '/admin/manage-fees',
    type: 'PAGE',
    sortOrder: 8,
  },
  {
    slug: 'news',
    name: 'Manage News',
    description: 'News and announcements shown on the public site.',
    route: '/admin/news',
    type: 'PAGE',
    sortOrder: 9,
  },
  {
    slug: 'headline-stats',
    name: 'Headline Stats',
    description: 'Homepage and About page figures for enrolment, people, research, and partners.',
    route: '/admin/headline-stats',
    type: 'PAGE',
    sortOrder: 10,
  },
  {
    slug: 'youtube',
    name: 'Manage Youtube',
    description: 'Videos featured on the public site.',
    route: '/admin/youtube',
    type: 'PAGE',
    sortOrder: 11,
  },
  {
    slug: 'roles',
    name: 'Manage Roles',
    description: 'Role permissions for staff menus and actions.',
    route: '/admin/roles',
    type: 'PAGE',
    sortOrder: 12,
  },
  {
    slug: 'email',
    name: 'Manage Email Messages',
    description: 'Confirmation, approval, and welcome email templates.',
    route: '/admin/email-messages',
    type: 'PAGE',
    sortOrder: 13,
  },
  {
    slug: 'access-codes',
    name: 'Access Codes',
    description: 'Codes that unlock shared project documents.',
    route: '/admin/access-codes',
    type: 'PAGE',
    sortOrder: 14,
  },
  {
    slug: 'logs',
    name: 'Activity Logs',
    description: 'Recent actions taken inside the admin portal.',
    route: '/admin/logs',
    type: 'PAGE',
    sortOrder: 15,
  },
  {
    slug: 'settings',
    name: 'System Settings',
    description: 'Site, security, notification, and maintenance options.',
    route: '/admin/settings',
    type: 'PAGE',
    sortOrder: 16,
  },
  {
    slug: 'reports',
    name: 'Reports',
    description: 'Admissions and academic activity reports.',
    route: '/admin/reports',
    type: 'PAGE',
    sortOrder: 17,
  },
  {
    slug: 'share-docs',
    name: 'Share Docs',
    description: 'Documents shared with an access code.',
    route: '/admin/share-docs',
    type: 'PAGE',
    sortOrder: 18,
  },
  {
    slug: 'database',
    name: 'Database',
    description: 'Operational data behind the portal.',
    route: '/admin/database',
    type: 'PAGE',
    sortOrder: 19,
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
  'Manage Team': 'administration',
  'Role Management': 'roles',
  'Manage Email Messages': 'email',
  'Activity Logs': 'logs',
  'System Settings': 'settings',
  Reports: 'reports',
  'Share Docs': 'share-docs',
  Database: 'database',
  'App Features': 'app-features',
  Administration: 'administration',
  Admissions: 'admissions',
};

export const ROLE_DASHBOARD_ROUTES: Record<string, string> = {
  SUPER_ADMIN: '/admin',
  Center_Leader: '/center-leader',
  Deputy_Center_Leader: '/deputy-center-leader',
  Center_Secretary: '/center-secretary',
  Academic_Program_Coordinator: '/academic-program-coordinator',
  Applied_Research_Coordinator: '/applied-research-coordinator',
  Head_of_Program: '/head-of-program',
  Co_Head_of_Program: '/co-head-of-program',
  Lecturer: '/lecturer',
  PG_Rep: '/pg-rep',
  Staff: '/staff',
  Head_of_Finance: '/head-of-finance',
  Industrial_Liaison_Officer: '/industrial-liaison-officer',
  ICT: '/ict',
  Monitoring_and_Evaluation_Officer: '/monitoring-and-evaluation-officer',
  Student: '/students',
  Applicant: '/applicant',
  Head_of_Innovation: '/head-of-innovation',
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

/** Process-local memo so request handlers don't re-seed on every page load. */
let defaultsEnsured = false;
let defaultsEnsurePromise: Promise<void> | null = null;

export async function ensureDefaultAppFeatures() {
  if (defaultsEnsured) return;
  if (defaultsEnsurePromise) return defaultsEnsurePromise;

  defaultsEnsurePromise = (async () => {
    const existing = await prisma.appFeature.findMany({ select: { slug: true } });
    const existingSlugs = new Set(existing.map((feature) => feature.slug));
    const missing = DEFAULT_APP_FEATURES.filter((seed) => !existingSlugs.has(seed.slug));

    for (const seed of missing) {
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
  };
}
