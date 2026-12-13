/** Client-safe publication types and constants (no Prisma). */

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

export function formatAuthorNames(authors: PublicationAuthor[]) {
  return authors.map((author) => author.name).join(', ');
}

export function authorInitial(name: string) {
  const cleaned = name.replace(/[^A-Za-z]/g, ' ').trim();
  return (cleaned[0] || 'A').toUpperCase();
}
