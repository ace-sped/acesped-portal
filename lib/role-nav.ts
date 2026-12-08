import { prisma } from '@/lib/prisma';
import {
  ROLE_DASHBOARD_ROUTES,
  buildModuleTree,
  collectModuleIds,
  type ModuleInput,
} from '@/lib/app-features';

export type NavFeatureModule = {
  id?: string;
  name: string;
  route: string;
  children?: NavFeatureModule[];
};

export type NavFeature = {
  id: string;
  slug: string;
  name: string;
  route: string;
  type: 'PAGE' | 'MENU' | 'Page' | 'Menu';
  modules: NavFeatureModule[];
};

/** Path suffixes for feature modules that were seeded without explicit routes. */
export const MODULE_PATH_BY_NAME: Record<string, string> = {
  Users: '/users',
  'Manage Team': '/team',
  Lecturers: '/lecturers',
  Applicants: '/applicants',
  'IVET Applicants': '/skill-applicants',
  'Admission Exercise': '/admission-exercise',
  'App Features': '/app-features',
  'App Roles': '/app-roles',
  'All Students': '/all-students',
  Students: '/students',
  'Students Fees': '/students',
  'Manage Fees': '/manage-fees',
  'Acceptance Fee': '/manage-fees/acceptance-fee',
  'Acceptance Fees': '/manage-fees/acceptance-fee',
  'School Fees': '/manage-fees/school-fees',
  'Other Fees': '/manage-fees/other-fees',
  'Headline Stats': '/headline-stats',
};

export function remapFeatureRoute(route: string, dashboardRoute: string): string {
  const base = dashboardRoute.replace(/\/$/, '') || '/admin';
  const normalized = route.trim() || base;

  if (normalized === '/admin') return base;
  if (normalized.startsWith('/admin/')) {
    return `${base}${normalized.slice('/admin'.length)}`;
  }
  if (normalized === base || normalized.startsWith(`${base}/`)) {
    return normalized;
  }

  // Absolute portal routes that already match another area keep their path.
  if (normalized.startsWith('/')) return normalized;
  return `${base}/${normalized.replace(/^\/+/, '')}`;
}

function resolveModuleRoute(
  module: ModuleInput,
  dashboardRoute: string,
  parentRoute: string
): string {
  if (module.route?.trim()) {
    return remapFeatureRoute(module.route.trim(), dashboardRoute);
  }

  const known = MODULE_PATH_BY_NAME[module.name.trim()];
  if (known) {
    return remapFeatureRoute(`/admin${known}`, dashboardRoute);
  }

  const slug = module.name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!slug) return parentRoute;
  return `${dashboardRoute.replace(/\/$/, '')}/${slug}`;
}

function mapModules(
  modules: ModuleInput[],
  dashboardRoute: string,
  parentRoute: string,
  allowedModuleIds?: Set<string> | null
): NavFeatureModule[] {
  return modules
    .filter((module) => !allowedModuleIds || !module.id || allowedModuleIds.has(module.id))
    .map((module) => {
      const route = resolveModuleRoute(module, dashboardRoute, parentRoute);
      const children = module.children?.length
        ? mapModules(module.children, dashboardRoute, route, allowedModuleIds)
        : undefined;
      return {
        id: module.id,
        name: module.name,
        route,
        ...(children?.length ? { children } : {}),
      };
    });
}

export async function getOrderedNavFeaturesForRole(roleKey: string): Promise<{
  role: string;
  dashboardRoute: string;
  features: NavFeature[];
} | null> {
  const role = await prisma.role.findUnique({
    where: { role: roleKey },
    include: {
      features: {
        orderBy: { sortOrder: 'asc' },
        include: {
          feature: {
            include: { modules: true },
          },
        },
      },
      featureModules: {
        orderBy: { sortOrder: 'asc' },
        select: { moduleId: true },
      },
    },
  });

  if (!role) return null;

  const dashboardRoute =
    role.dashboardRoute || ROLE_DASHBOARD_ROUTES[role.role] || `/${role.role.toLowerCase()}`;

  const selectedModuleIds = new Set(role.featureModules.map((item) => item.moduleId));

  const features = role.features
    .map((link) => link.feature)
    .filter((feature) => feature && feature.status === 'ACTIVE')
    .map((feature) => {
      const route = remapFeatureRoute(feature.route, dashboardRoute);
      const tree = buildModuleTree(feature.modules || []);
      const featureModuleIds = collectModuleIds(tree);
      const selectedForFeature = featureModuleIds.filter((id) => selectedModuleIds.has(id));
      // Super Admin sees every nested menu under a selected feature.
      // Other roles: if a feature has no saved nested selections, show all of its menus.
      const allowed =
        role.role === 'SUPER_ADMIN' ||
        selectedModuleIds.size === 0 ||
        selectedForFeature.length === 0
          ? null
          : selectedModuleIds;
      return {
        id: feature.id,
        slug: feature.slug,
        name: feature.name,
        route,
        type: feature.type === 'MENU' ? 'Menu' : 'Page',
        modules: mapModules(tree, dashboardRoute, route, allowed),
      } satisfies NavFeature;
    });

  return {
    role: role.role,
    dashboardRoute,
    features,
  };
}
