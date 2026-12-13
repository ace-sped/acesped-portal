import { ROLE_DASHBOARD_ROUTES } from '@/lib/role-dashboard-routes';
import {
  canonicalizeRole,
  normalizeRoleKey,
  roleKeyToPathSegment,
} from '@/lib/roles';

/**
 * Resolve dashboard path for any role casing/spacing variant
 * (e.g. DATA_SCIENTIST, Data Scientist → /data-scientist).
 */
export function resolveDashboardRouteForRole(role: string | null | undefined): string {
  const raw = String(role || '').trim();
  if (!raw) return '/';

  if (ROLE_DASHBOARD_ROUTES[raw]) return ROLE_DASHBOARD_ROUTES[raw];

  const canonical = canonicalizeRole(raw) || raw;
  if (ROLE_DASHBOARD_ROUTES[canonical]) return ROLE_DASHBOARD_ROUTES[canonical];

  const normalized = normalizeRoleKey(raw);
  for (const [key, route] of Object.entries(ROLE_DASHBOARD_ROUTES)) {
    if (normalizeRoleKey(key) === normalized) return route;
  }

  return `/${roleKeyToPathSegment(raw)}`;
}
