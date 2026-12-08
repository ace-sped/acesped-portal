import { prisma } from '@/lib/prisma';

export type HeadlineStatSeed = {
  key: string;
  label: string;
  value: string;
  displayOrder: number;
};

export const DEFAULT_HEADLINE_STATS: HeadlineStatSeed[] = [
  {
    key: 'students-enrolled',
    label: 'Students Enrolled',
    value: '401+',
    displayOrder: 0,
  },
  {
    key: 'resource-persons',
    label: 'Number of Resource Persons',
    value: '105+',
    displayOrder: 1,
  },
  {
    key: 'research-projects',
    label: 'Research Projects',
    value: '200+',
    displayOrder: 2,
  },
  {
    key: 'global-partners',
    label: 'Global Partners',
    value: '20+',
    displayOrder: 3,
  },
];

export async function ensureHeadlineStats() {
  const existing = await prisma.headlineStat.findMany({
    select: { key: true },
  });
  const existingKeys = new Set(existing.map((stat) => stat.key));
  const missing = DEFAULT_HEADLINE_STATS.filter((seed) => !existingKeys.has(seed.key));

  if (missing.length) {
    await prisma.headlineStat.createMany({
      data: missing.map((seed) => ({
        key: seed.key,
        label: seed.label,
        value: seed.value,
        displayOrder: seed.displayOrder,
        isActive: true,
      })),
      skipDuplicates: true,
    });
  }

  return prisma.headlineStat.findMany({
    orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
  });
}
