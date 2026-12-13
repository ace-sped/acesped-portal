/** Canonical compare key for application program types (Masters ≈ MSC, etc.). */
export function programTypeCompareKey(value: unknown): string {
  const raw = String(value || '')
    .trim()
    .toUpperCase()
    .replace(/[\s.-]+/g, '_');

  if (!raw || raw === 'ALL') return 'ALL';
  if (raw === 'MSC' || raw.includes('MASTER') || raw === 'MS' || raw === 'M_SC') return 'MASTERS';
  if (raw === 'PHD' || raw.includes('DOCTOR') || raw === 'PH_D') return 'PHD';
  if (raw === 'PGD' || raw.includes('DIPLOMA') || raw === 'PG_D') return 'PGD';
  return raw;
}

/** Persist program type from applications as trimmed text, or ALL. */
export function normalizeFeeProgramType(value: unknown): string {
  const raw = String(value || '').trim();
  if (!raw || raw.toUpperCase() === 'ALL') return 'ALL';
  return raw;
}

export function feeProgramTypeLabel(value: string | null | undefined): string {
  const raw = String(value || '').trim();
  if (!raw || raw.toUpperCase() === 'ALL') return 'All types';
  return raw;
}

export function normalizeFeeProgramChoice(value: unknown): string {
  const raw = String(value || '').trim();
  if (!raw || raw.toUpperCase() === 'ALL') return 'ALL';
  return raw;
}

export function feeProgramChoiceLabel(value: string | null | undefined): string {
  const raw = String(value || '').trim();
  if (!raw || raw.toUpperCase() === 'ALL') return 'All Programs';
  return raw;
}

export function programTypesMatch(a: unknown, b: unknown): boolean {
  return programTypeCompareKey(a) === programTypeCompareKey(b);
}

/**
 * Map Program.level (CourseLevel) to application programType labels.
 * Prefers labels already used in applications (e.g. Masters/PhD) when provided.
 */
export function programLevelToApplicationTypes(
  level: unknown,
  preferredLabels: string[] = []
): string[] {
  const key = String(level || '')
    .trim()
    .toUpperCase()
    .replace(/[\s.-]+/g, '_');

  const labelFor = (canonical: string, fallback: string) => {
    const match = preferredLabels.find(
      (label) => programTypeCompareKey(label) === canonical
    );
    return match || fallback;
  };

  switch (key) {
    case 'MASTERS_AND_PHD':
      return [labelFor('MASTERS', 'Masters'), labelFor('PHD', 'PhD')];
    case 'MASTERS':
    case 'MSC':
    case 'M_SC':
      return [labelFor('MASTERS', 'Masters')];
    case 'PHD':
    case 'PH_D':
      return [labelFor('PHD', 'PhD')];
    case 'PGD':
    case 'PG_D':
    case 'DIPLOMA':
      return [labelFor('PGD', 'PGD')];
    default:
      return [];
  }
}
