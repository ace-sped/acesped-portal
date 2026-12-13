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
  Publications: '/publications',
  'News Settings': '/news',
  'Fees Settings': '/news/fees-settings',
  Laboratories: '/news/laboratories',
  'Hero Settings': '/hero',
  'YouTube Settings': '/youtube',
  'Access Codes': '/access-codes',
  'Share Docs': '/share-docs',
  Reports: '/reports',
  'Auto email Responses': '/news/auto-email-responses',
  Profile: '/profile',
  'My Profile': '/my-profile',
  'Manage Services': '/services',
  'Manage Session': '/services/manage-session',
  'Manage Programs': '/programs',
  'Manage Courses': '/courses',
  'Manage News': '/news',
  'Manage Youtube': '/youtube',
  'Manage Hero': '/hero',
  DLIs: '/dlis',
};

/**
 * Rewrite a catalog feature/module route under a role's dashboard base.
 * e.g. `/admin/profile` + `/deputy-center-leader` → `/deputy-center-leader/profile`
 */
export function remapFeatureRoute(route: string, dashboardRoute: string): string {
  const base = dashboardRoute.replace(/\/$/, '') || '/admin';
  const normalized = route.trim() || base;

  if (normalized === '/admin' || normalized === '/') return base;
  if (normalized.startsWith('/admin/')) {
    return `${base}${normalized.slice('/admin'.length)}`;
  }
  if (normalized === base || normalized.startsWith(`${base}/`)) {
    return normalized;
  }

  // Other absolute area roots (e.g. /center-leader/...) → swap prefix for this role.
  const knownBases = [
    '/admin',
    '/center-leader',
    '/deputy-center-leader',
    '/academic-program-coordinator',
    '/applied-research-coordinator',
    '/head-of-program',
    '/lecturers',
    '/students',
    '/staff',
    '/head-of-finance',
    '/industrial-liaison-officer',
    '/head-of-innovation',
    '/pg-representative',
    '/ict',
    '/monitoring-and-evaluation-officer',
    '/data-scientist',
  ];
  for (const known of knownBases) {
    if (normalized === known) return base;
    if (normalized.startsWith(`${known}/`)) {
      return `${base}${normalized.slice(known.length)}`;
    }
  }

  // Bare path segments like "profile" or "/profile"
  const suffix = normalized.replace(/^\/+/, '');
  if (!suffix) return base;
  return `${base}/${suffix}`;
}

export function resolveModuleDisplayRoute(
  module: { name: string; route?: string | null },
  dashboardRoute: string,
  parentRoute?: string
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
  const base = (parentRoute || dashboardRoute).replace(/\/$/, '') || '/admin';
  if (!slug) return base;
  return `${base}/${slug}`;
}
