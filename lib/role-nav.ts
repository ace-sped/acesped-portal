import { prisma } from '@/lib/prisma';
import {
  buildModuleTree,
  type ModuleInput,
} from '@/lib/app-features';
import { resolveDashboardRouteForRole } from '@/lib/dashboard-route';
import {
  MODULE_PATH_BY_NAME,
  remapFeatureRoute,
  resolveModuleDisplayRoute,
} from '@/lib/remap-routes';
import { normalizeRoleKey } from '@/lib/roles';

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

export { MODULE_PATH_BY_NAME, remapFeatureRoute };

function resolveModuleRoute(
  module: ModuleInput,
  dashboardRoute: string,
  parentRoute: string
): string {
  return resolveModuleDisplayRoute(module, dashboardRoute, parentRoute);
}

function isModuleAllowed(
  module: ModuleInput,
  allowedModuleIds: Set<string>
): boolean {
  if (module.id && allowedModuleIds.has(module.id)) return true;
  return (module.children || []).some((child) =>
    isModuleAllowed(child, allowedModuleIds)
  );
}

function mapModules(
  modules: ModuleInput[],
  dashboardRoute: string,
  parentRoute: string,
  allowedModuleIds?: Set<string> | null
): NavFeatureModule[] {
  return modules
    .filter((module) => {
      // When a role has nested selections, only checked modules appear.
      // Keep a parent if it or any descendant is checked.
      if (!allowedModuleIds) return true;
      return isModuleAllowed(module, allowedModuleIds);
    })
    .map((module) => {
      const route = resolveModuleRoute(module, dashboardRoute, parentRoute);
      const wasParent = Boolean(module.children?.length);
      const children = wasParent
        ? mapModules(module.children || [], dashboardRoute, route, allowedModuleIds)
        : [];
      // Drop empty parent folders after child filtering.
      if (wasParent && children.length === 0) return null;
      return {
        id: module.id,
        name: module.name,
        route,
        ...(children.length ? { children } : {}),
      } satisfies NavFeatureModule;
    })
    .filter((module): module is NavFeatureModule => module !== null);
}

export async function getOrderedNavFeaturesForRole(roleKey: string): Promise<{
  role: string;
  dashboardRoute: string;
  features: NavFeature[];
} | null> {
  const include = {
    features: {
      orderBy: { sortOrder: 'asc' as const },
      include: {
        feature: {
          include: { modules: true },
        },
      },
    },
    featureModules: {
      orderBy: { sortOrder: 'asc' as const },
      select: { moduleId: true },
    },
  };

  let role = await prisma.role.findUnique({
    where: { role: roleKey },
    include,
  });

  // Match casing variants (DATA_SCIENTIST ≈ Data_Scientist).
  if (!role) {
    const normalized = normalizeRoleKey(roleKey);
    const candidates = await prisma.role.findMany({ include });
    role =
      candidates.find((item) => normalizeRoleKey(item.role) === normalized) || null;
  }

  if (!role) return null;

  const dashboardRoute =
    (role.dashboardRoute && role.dashboardRoute.trim()) ||
    resolveDashboardRouteForRole(role.role);

  const selectedModuleIds = new Set(role.featureModules.map((item) => item.moduleId));
  const isSuperAdmin = role.role === 'SUPER_ADMIN';

  const features = role.features
    .map((link) => link.feature)
    .filter((feature) => feature && feature.status === 'ACTIVE')
    .map((feature) => {
      const route = remapFeatureRoute(feature.route, dashboardRoute);
      const tree = buildModuleTree(feature.modules || []);
      // Super Admin sees every nested item under a checked feature.
      // All other roles only see explicitly checked menu items.
      const allowed = isSuperAdmin ? null : selectedModuleIds;
      return {
        id: feature.id,
        slug: feature.slug,
        name: feature.name,
        route,
        type: feature.type === 'MENU' ? 'Menu' : 'Page',
        modules: mapModules(tree, dashboardRoute, route, allowed),
      } satisfies NavFeature;
    })
    .filter((feature) => {
      const isMenu = feature.type === 'Menu' || feature.type === 'MENU';
      // Checked MENU with no checked items should not appear as a bare parent link.
      if (!isSuperAdmin && isMenu && feature.modules.length === 0) return false;
      return true;
    });

  return {
    role: role.role,
    dashboardRoute,
    features,
  };
}
