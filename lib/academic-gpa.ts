const GRADE_POINTS: Record<string, number> = {
  A: 5,
  B: 4,
  C: 3,
  D: 2,
  E: 1,
  F: 0,
};

export function gradePoints(grade: string | null | undefined) {
  if (!grade) return null;
  const key = grade.trim().toUpperCase();
  return Object.prototype.hasOwnProperty.call(GRADE_POINTS, key) ? GRADE_POINTS[key] : null;
}

export function computeGpa(
  rows: { grade?: string | null; units?: number | null }[]
): { gpa: number | null; units: number } {
  let points = 0;
  let units = 0;

  for (const row of rows) {
    const gp = gradePoints(row.grade);
    const credit = Number(row.units || 0);
    if (gp === null || credit <= 0) continue;
    points += gp * credit;
    units += credit;
  }

  return {
    gpa: units > 0 ? points / units : null,
    units,
  };
}

export function formatGpa(value: number | null) {
  return value === null ? '—' : value.toFixed(2);
}
