/** Normalize role strings so Super_Admin / SUPER_ADMIN / super-admin match. */
export function normalizeRoleKey(role: string): string {
  return role.trim().replace(/[\s-]+/g, '_').replace(/_+/g, '_').toUpperCase();
}

/** Turn a role key into a URL path segment: Data_Scientist → data-scientist */
export function roleKeyToPathSegment(role: string): string {
  return normalizeRoleKey(role).replace(/_/g, '-').toLowerCase();
}

const CANONICAL_ROLE_MAP: Record<string, string> = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  CENTER_LEADER: 'Center_Leader',
  DEPUTY_CENTER_LEADER: 'Deputy_Center_Leader',
  CENTER_SECRETARY: 'Center_Secretary',
  ACADEMIC_PROGRAM_COORDINATOR: 'Academic_Program_Coordinator',
  APPLIED_RESEARCH_COORDINATOR: 'Applied_Research_Coordinator',
  HEAD_OF_PROGRAM: 'Head_of_Program',
  CO_HEAD_OF_PROGRAM: 'Co_Head_of_Program',
  LECTURER: 'Lecturer',
  PG_REP: 'PG_Rep',
  STAFF: 'Staff',
  HEAD_OF_FINANCE: 'Head_of_Finance',
  INDUSTRIAL_LIAISON_OFFICER: 'Industrial_Liaison_Officer',
  ICT: 'ICT',
  MONITORING_AND_EVALUATION_OFFICER: 'Monitoring_and_Evaluation_Officer',
  DATA_SCIENTIST: 'Data_Scientist',
  HEAD_OF_INNOVATION: 'Head_of_Innovation',
  STUDENT: 'Student',
  APPLICANT: 'Applicant',
};

/** Map any casing/spacing variant to the canonical Role.role key used in App Roles. */
export function canonicalizeRole(role: string | null | undefined): string | null {
  if (!role) return null;
  const normalized = normalizeRoleKey(role);
  return CANONICAL_ROLE_MAP[normalized] || role;
}

export function roleMatches(role: string | null | undefined, allowed: Iterable<string>): boolean {
  const canonical = canonicalizeRole(role);
  if (!canonical) return false;
  const allowedSet = new Set(
    Array.from(allowed).map((r) => canonicalizeRole(r) || r)
  );
  return allowedSet.has(canonical);
}
