import type { Publication as DbPublication, PublicationContentType } from '@prisma/client';
import { prisma } from '@/lib/prisma';

export type ContentType =
  | 'Discussion Paper'
  | 'Peer Review'
  | 'Policy Brief'
  | 'External Media / Newspaper'
  | 'Book / Chapter'
  | 'Thesis'
  | 'Other Publications';

export type PublicationAuthor = {
  name: string;
  role?: string;
};

export type Publication = {
  id: string;
  title: string;
  slug: string;
  authors: PublicationAuthor[];
  year: number;
  type: ContentType;
  center: string;
  categories: string[];
  journal?: string;
  doi?: string;
  sourceUrl?: string;
  abstract: string;
  isPublished?: boolean;
  isFeatured?: boolean;
  views?: number;
};

export const CONTENT_TYPES: ContentType[] = [
  'Discussion Paper',
  'Peer Review',
  'Policy Brief',
  'External Media / Newspaper',
  'Book / Chapter',
  'Thesis',
  'Other Publications',
];

export const RESEARCH_CATEGORIES = [
  'Electric Power Systems Development',
  'Renewable Energy Systems',
  'Energy Resources Assessment',
  'Sustainable Energy Materials',
  'Energy Policy & Management',
  'Climate Change & Energy Transition',
  'Energy Access & Rural Electrification',
  'Smart Grids & Storage',
  'Industrial Energy Efficiency',
];

export const TYPE_BADGE: Record<ContentType, string> = {
  'Discussion Paper':
    'bg-violet-100 text-violet-800 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800',
  'Peer Review':
    'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
  'Policy Brief':
    'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
  'External Media / Newspaper':
    'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
  'Book / Chapter':
    'bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
  Thesis:
    'bg-teal-100 text-teal-800 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800',
  'Other Publications':
    'bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
};

const CONTENT_TYPE_TO_ENUM: Record<ContentType, PublicationContentType> = {
  'Discussion Paper': 'DISCUSSION_PAPER',
  'Peer Review': 'PEER_REVIEW',
  'Policy Brief': 'POLICY_BRIEF',
  'External Media / Newspaper': 'EXTERNAL_MEDIA',
  'Book / Chapter': 'BOOK_CHAPTER',
  Thesis: 'THESIS',
  'Other Publications': 'OTHER',
};

const ENUM_TO_CONTENT_TYPE: Record<PublicationContentType, ContentType> = {
  DISCUSSION_PAPER: 'Discussion Paper',
  PEER_REVIEW: 'Peer Review',
  POLICY_BRIEF: 'Policy Brief',
  EXTERNAL_MEDIA: 'External Media / Newspaper',
  BOOK_CHAPTER: 'Book / Chapter',
  THESIS: 'Thesis',
  OTHER: 'Other Publications',
};

export type PublicationSeed = Omit<Publication, 'id'> & { displayOrder?: number };

/** Seed records used to bootstrap the publications archive. */
export const DEFAULT_PUBLICATIONS: PublicationSeed[] = [
  {
    title: 'Smart Grid Implementation for Rural Electrification in Sub-Saharan Africa',
    slug: 'smart-grid-implementation-rural-electrification',
    authors: [
      { name: 'Nweke, Chioma', role: 'Lead Researcher' },
      { name: 'Sani, Ibrahim', role: 'Researcher' },
      { name: 'Okafor, David', role: 'Researcher' },
    ],
    year: 2025,
    type: 'Peer Review',
    center: 'ACE-SPED',
    categories: ['Smart Grids & Storage', 'Energy Access & Rural Electrification'],
    journal: 'IEEE Transactions on Power Systems Vol. 40 (3)',
    doi: 'https://doi.org/10.1109/TPWRS.2025.00001',
    sourceUrl: 'https://doi.org/10.1109/TPWRS.2025.00001',
    abstract:
      'This study presents a framework for deploying intelligent grid systems to improve electricity access in rural communities. Using field data from pilot microgrids, we evaluate reliability, load balancing, and cost trade-offs for sustainable last-mile electrification.',
    displayOrder: 0,
  },
  {
    title: 'Voluntary Carbon Markets and Renewable Energy Investment in Africa: Policy Synthesis',
    slug: 'voluntary-carbon-markets-renewable-energy-policy-synthesis',
    authors: [
      { name: 'Eze, Emmanuel', role: 'Researcher' },
      { name: 'Okonkwo, Chidimma', role: 'Researcher' },
    ],
    year: 2025,
    type: 'Policy Brief',
    center: 'ACE-SPED',
    categories: ['Climate Change & Energy Transition', 'Energy Policy & Management'],
    abstract:
      'Recent changes in global carbon markets are expected to reshape renewable energy finance across Africa. This brief outlines opportunities and safeguards for project developers, regulators, and communities engaging with voluntary carbon markets.',
    displayOrder: 1,
  },
  {
    title: 'Solar-Powered Microgrids for Off-Grid Communities: Design and Deployment Lessons',
    slug: 'solar-powered-microgrids-off-grid-communities',
    authors: [
      { name: 'Adebayo, Michael', role: 'Researcher' },
      { name: 'Johnson, Sarah', role: 'Researcher' },
    ],
    year: 2024,
    type: 'Discussion Paper',
    center: 'ACE-SPED',
    categories: ['Renewable Energy Systems', 'Energy Access & Rural Electrification'],
    journal: 'ACE-SPED Working Paper Series 2024-07',
    abstract:
      'We document design choices, governance models, and operational challenges from solar microgrid deployments, with recommendations for scaling sustainable off-grid energy services.',
    displayOrder: 2,
  },
  {
    title: 'Advanced Battery Storage Systems for Grid Stability in Emerging Economies',
    slug: 'advanced-battery-storage-systems-grid-stability',
    authors: [
      { name: 'Brown, Robert', role: 'Lead Researcher' },
      { name: 'Davis, Emily', role: 'Researcher' },
      { name: 'Musa, Ahmed', role: 'Researcher' },
    ],
    year: 2024,
    type: 'Peer Review',
    center: 'ACE-SPED',
    categories: ['Sustainable Energy Materials', 'Smart Grids & Storage'],
    journal: 'Renewable Energy Review Vol. 18 (2)',
    doi: 'https://doi.org/10.1016/j.renene.2024.00002',
    sourceUrl: 'https://doi.org/10.1016/j.renene.2024.00002',
    abstract:
      'This paper evaluates next-generation battery chemistries and control strategies for stabilizing grids with high renewable penetration, emphasizing cost, safety, and local manufacturing readiness.',
    displayOrder: 3,
  },
  {
    title: 'Energy Efficiency in Industrial Processes: Pathways for Nigerian Manufacturing',
    slug: 'energy-efficiency-industrial-processes-nigeria',
    authors: [
      { name: 'Wilson, David', role: 'Researcher' },
      { name: 'Anderson, Lisa', role: 'Researcher' },
    ],
    year: 2024,
    type: 'Book / Chapter',
    center: 'ACE-SPED',
    categories: ['Energy Policy & Management', 'Industrial Energy Efficiency'],
    journal: 'Sustainable Industry Transitions in Africa',
    abstract:
      'A chapter examining industrial energy use patterns and practical interventions that reduce consumption while protecting competitiveness in manufacturing value chains.',
    displayOrder: 4,
  },
  {
    title: 'Wind Energy Potential Assessment Across Selected Nigerian Corridors',
    slug: 'wind-energy-potential-assessment-nigeria',
    authors: [
      { name: 'Udoh, Grace', role: 'Researcher' },
      { name: 'Nweke, Chioma', role: 'Supervisor' },
    ],
    year: 2023,
    type: 'Thesis',
    center: 'ACE-SPED',
    categories: ['Energy Resources Assessment', 'Renewable Energy Systems'],
    abstract:
      'This thesis provides a geospatial assessment of wind resources, turbine suitability, and investment implications for selected corridors in Nigeria.',
    displayOrder: 5,
  },
  {
    title: 'Biofuel Production from Agricultural Waste: A Case Study of Cassava Peels',
    slug: 'biofuel-production-agricultural-waste-cassava-peels',
    authors: [
      { name: 'Musa, Ahmed', role: 'Lead Researcher' },
      { name: 'Olanrewaju, Bisi', role: 'Researcher' },
    ],
    year: 2023,
    type: 'Peer Review',
    center: 'ACE-SPED',
    categories: ['Renewable Energy Systems'],
    journal: 'International Journal of Biomass & Bioenergy',
    doi: 'https://doi.org/10.1016/j.biombioe.2023.00003',
    sourceUrl: 'https://doi.org/10.1016/j.biombioe.2023.00003',
    abstract:
      'The study investigates conversion efficiency and economic feasibility of transforming cassava peels into bio-ethanol as a pathway for waste-to-energy development.',
    displayOrder: 6,
  },
  {
    title: 'Building Local Capacity for Sustainable Power Innovation',
    slug: 'building-local-capacity-sustainable-power-innovation',
    authors: [
      { name: 'Bakare, Tunde', role: 'Researcher' },
      { name: 'Sani, Ibrahim', role: 'Researcher' },
    ],
    year: 2023,
    type: 'Policy Brief',
    center: 'ACE-SPED',
    categories: ['Energy Policy & Management'],
    abstract:
      'Recommendations on skills development, research collaboration, and institutional frameworks needed to accelerate indigenous innovation in power and energy systems.',
    displayOrder: 7,
  },
  {
    title: 'ACE-SPED in the Media: Expanding Access to Clean Energy Research',
    slug: 'acesped-in-the-media-clean-energy-research',
    authors: [{ name: 'ACE-SPED Communications', role: 'Communications' }],
    year: 2024,
    type: 'External Media / Newspaper',
    center: 'ACE-SPED',
    categories: ['Energy Access & Rural Electrification'],
    sourceUrl: '/news',
    abstract:
      'Coverage of ACE-SPED research dissemination efforts and partnerships supporting evidence-based clean energy development across the region.',
    displayOrder: 8,
  },
  {
    title: 'Demand Forecasting Models for National Power Planning',
    slug: 'demand-forecasting-models-national-power-planning',
    authors: [
      { name: 'Okafor, David', role: 'Researcher' },
      { name: 'Eze, Emmanuel', role: 'Researcher' },
    ],
    year: 2022,
    type: 'Other Publications',
    center: 'ACE-SPED',
    categories: ['Energy Resources Assessment'],
    abstract:
      'A technical note summarizing forecasting approaches for electricity demand planning under uncertainty, with applications for utility and policy decision-makers.',
    displayOrder: 9,
  },
  {
    title: 'Materials Innovation for Next-Generation Solar Cells',
    slug: 'materials-innovation-next-generation-solar-cells',
    authors: [
      { name: 'Davis, Emily', role: 'Lead Researcher' },
      { name: 'Brown, Robert', role: 'Researcher' },
    ],
    year: 2025,
    type: 'Peer Review',
    center: 'ACE-SPED',
    categories: ['Sustainable Energy Materials', 'Renewable Energy Systems'],
    journal: 'Materials Science & Engineering Vol. 912',
    doi: 'https://doi.org/10.1016/j.msea.2025.00004',
    sourceUrl: 'https://doi.org/10.1016/j.msea.2025.00004',
    abstract:
      'Advances in photovoltaic materials are critical to improving solar conversion efficiency under the high ambient temperatures common across West Africa. This paper reviews emerging absorber layers, interface engineering approaches, and thermal-management strategies for next-generation solar cells. Drawing on experimental and modelling evidence, we assess pathways for perovskite, thin-film, and hybrid architectures that can maintain performance stability while remaining compatible with regional manufacturing capacity. The findings highlight the importance of materials selection, encapsulation quality, and cooling strategies in reducing efficiency losses. We conclude with research and policy recommendations for accelerating local materials innovation, testing infrastructure, and technology transfer within the ACE-SPED research ecosystem.',
    displayOrder: 10,
  },
  {
    title: 'Regulatory Pathways for Distributed Renewable Energy in Nigeria',
    slug: 'regulatory-pathways-distributed-renewable-energy-nigeria',
    authors: [
      { name: 'Okonkwo, Chidimma', role: 'Researcher' },
      { name: 'Wilson, David', role: 'Researcher' },
    ],
    year: 2022,
    type: 'Discussion Paper',
    center: 'ACE-SPED',
    categories: ['Energy Policy & Management', 'Renewable Energy Systems'],
    abstract:
      'An assessment of licensing, tariff, and interconnection rules that shape distributed renewable energy markets, with reform options for regulators and investors.',
    displayOrder: 11,
  },
];

/** @deprecated Use listPublications() / API. Kept as empty fallback for client boot. */
export const publicationsData: Publication[] = [];

function parseAuthors(value: unknown): PublicationAuthor[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const record = item as Record<string, unknown>;
      const name = typeof record.name === 'string' ? record.name.trim() : '';
      if (!name) return null;
      const role = typeof record.role === 'string' ? record.role.trim() : undefined;
      return { name, ...(role ? { role } : {}) };
    })
    .filter((item): item is PublicationAuthor => Boolean(item));
}

export function contentTypeToEnum(type: ContentType): PublicationContentType {
  return CONTENT_TYPE_TO_ENUM[type];
}

export function enumToContentType(type: PublicationContentType): ContentType {
  return ENUM_TO_CONTENT_TYPE[type];
}

export function mapDbPublication(record: DbPublication): Publication {
  return {
    id: record.id,
    title: record.title,
    slug: record.slug,
    authors: parseAuthors(record.authors),
    year: record.year,
    type: enumToContentType(record.contentType),
    center: record.center,
    categories: record.categories || [],
    journal: record.journal || undefined,
    doi: record.doi || undefined,
    sourceUrl: record.sourceUrl || undefined,
    abstract: record.abstract,
    isPublished: record.isPublished,
    isFeatured: record.isFeatured,
    views: record.views,
  };
}

export async function ensurePublications() {
  const existing = await prisma.publication.findMany({
    select: { slug: true },
  });
  const existingSlugs = new Set(existing.map((item) => item.slug));
  const missing = DEFAULT_PUBLICATIONS.filter((seed) => !existingSlugs.has(seed.slug));

  if (missing.length) {
    await prisma.publication.createMany({
      data: missing.map((seed) => ({
        title: seed.title,
        slug: seed.slug,
        abstract: seed.abstract,
        authors: seed.authors,
        year: seed.year,
        contentType: contentTypeToEnum(seed.type),
        center: seed.center,
        categories: seed.categories,
        journal: seed.journal || null,
        doi: seed.doi || null,
        sourceUrl: seed.sourceUrl || null,
        isPublished: true,
        isFeatured: false,
        displayOrder: seed.displayOrder ?? 0,
        publishedAt: new Date(`${seed.year}-01-01T00:00:00.000Z`),
      })),
      skipDuplicates: true,
    });
  }

  return listPublications({ publishedOnly: false });
}

export async function listPublications(options?: {
  publishedOnly?: boolean;
  contentType?: ContentType | 'All';
  category?: string;
  search?: string;
  sortBy?: 'newest' | 'oldest' | 'title_asc' | 'title_desc';
}) {
  const publishedOnly = options?.publishedOnly !== false;
  const records = await prisma.publication.findMany({
    where: publishedOnly ? { isPublished: true } : undefined,
    orderBy: [{ year: 'desc' }, { displayOrder: 'asc' }, { createdAt: 'desc' }],
  });

  let items = records.map(mapDbPublication);

  if (options?.contentType && options.contentType !== 'All') {
    items = items.filter((item) => item.type === options.contentType);
  }

  if (options?.category && options.category !== 'All') {
    items = items.filter((item) => item.categories.includes(options.category!));
  }

  if (options?.search?.trim()) {
    const q = options.search.trim().toLowerCase();
    items = items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.authors.some((author) => author.name.toLowerCase().includes(q)) ||
        item.doi?.toLowerCase().includes(q) ||
        item.abstract.toLowerCase().includes(q) ||
        item.categories.some((category) => category.toLowerCase().includes(q))
    );
  }

  const sortBy = options?.sortBy || 'newest';
  items.sort((a, b) => {
    if (sortBy === 'newest') return b.year - a.year || a.title.localeCompare(b.title);
    if (sortBy === 'oldest') return a.year - b.year || a.title.localeCompare(b.title);
    if (sortBy === 'title_asc') return a.title.localeCompare(b.title);
    return b.title.localeCompare(a.title);
  });

  return items;
}

export async function getPublicationBySlug(slug: string) {
  await ensurePublications();
  const record = await prisma.publication.findUnique({ where: { slug } });
  if (!record || !record.isPublished) return null;
  return mapDbPublication(record);
}

export async function getRelatedPublications(slug: string, limit = 3) {
  const current = await getPublicationBySlug(slug);
  const all = await listPublications({ publishedOnly: true });

  if (!current) {
    return all.filter((item) => item.slug !== slug).slice(0, limit);
  }

  return all
    .filter((item) => item.slug !== slug)
    .map((item) => {
      const sharedCategories = item.categories.filter((category) =>
        current.categories.includes(category)
      ).length;
      const sameType = item.type === current.type ? 1 : 0;
      return { item, score: sharedCategories * 2 + sameType };
    })
    .sort((a, b) => b.score - a.score || b.item.year - a.item.year)
    .slice(0, limit)
    .map((entry) => entry.item);
}

export function formatAuthorNames(authors: PublicationAuthor[]) {
  return authors.map((author) => author.name).join(', ');
}

export function authorInitial(name: string) {
  const cleaned = name.replace(/[^A-Za-z]/g, ' ').trim();
  return (cleaned[0] || 'A').toUpperCase();
}
