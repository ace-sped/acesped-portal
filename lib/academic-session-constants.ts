export const ACADEMIC_SESSION_OPTIONS = ['2025/2026', '2026/2027', '2027/2028'] as const;
export const SEMESTER_OPTIONS = ['First', 'Second'] as const;

export type AcademicSessionOption = (typeof ACADEMIC_SESSION_OPTIONS)[number];
export type SemesterOption = (typeof SEMESTER_OPTIONS)[number];

const SESSION_PATTERN = /^\d{4}\/\d{4}$/;

export function isValidAcademicSession(value: string): boolean {
  const trimmed = value.trim();
  if (!SESSION_PATTERN.test(trimmed)) return false;
  const [start, end] = trimmed.split('/').map(Number);
  return end === start + 1;
}

export function isKnownAcademicSession(
  value: string
): value is AcademicSessionOption {
  return (ACADEMIC_SESSION_OPTIONS as readonly string[]).includes(value);
}

export function isKnownSemester(value: string): value is SemesterOption {
  return (SEMESTER_OPTIONS as readonly string[]).includes(value);
}