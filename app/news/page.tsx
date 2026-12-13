'use client'

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Navbar from '@/app/components/navbar/page';
import Footer from '@/app/components/footer/page';
import LoadErrorModal from '@/app/components/LoadErrorModal';
import { getFriendlyErrorMessage } from '@/lib/friendly-error';
import {
  ArrowRight,
  Clock,
  Home,
  Search,
} from 'lucide-react';

import PageLoader from '@/app/components/shared/PageLoader';
import labImage from '@/public/images/lab.jpg';

const defaultNewsImages = ['/images/news/1.jpg', '/images/news/2.jpg', '/images/news/3.jpg'];
const PAGE_SIZE = 12;

const typeFilters = [
  'All',
  'Research',
  'Achievement',
  'Event',
  'Announcement',
  'Collaboration',
] as const;

interface NewsItem {
  id: string;
  category: string;
  title: string;
  excerpt: string;
  date: string;
  author: string;
  image: string | any;
  content: string;
  tags: string[];
  slug: string;
  isFeatured?: boolean;
}

const formatCategory = (category: string): string =>
  category.charAt(0) + category.slice(1).toLowerCase();

const formatDate = (date: Date | null | undefined): string => {
  if (!date) return '';
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

const getImage = (imagePath: string | null | undefined, index: number = 0) => {
  const fallback = defaultNewsImages[index % defaultNewsImages.length];
  if (!imagePath) return fallback;
  if (typeof imagePath === 'object') return imagePath;
  if (typeof imagePath === 'string') {
    if (
      imagePath.startsWith('data:image/') ||
      imagePath.startsWith('/') ||
      imagePath.startsWith('http://') ||
      imagePath.startsWith('https://')
    ) {
      return imagePath;
    }
    return imagePath.trim() || fallback;
  }
  return fallback;
};

const isUnoptimizedImage = (imageSrc: string | any): boolean => {
  if (typeof imageSrc === 'object') return false;
  if (typeof imageSrc === 'string') {
    return (
      imageSrc.startsWith('data:') ||
      imageSrc.startsWith('http://') ||
      imageSrc.startsWith('https://')
    );
  }
  return false;
};

const estimateReadMinutes = (content: string, excerpt: string): number => {
  const text = `${excerpt || ''} ${content || ''}`.trim();
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
};

export default function NewsPage() {
  const router = useRouter();
  const [sourceFilter, setSourceFilter] = useState<'all' | 'featured'>('all');
  const [selectedType, setSelectedType] = useState<string>('All');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [categorySelect, setCategorySelect] = useState('All');
  const [page, setPage] = useState(1);
  const [newsData, setNewsData] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorModal, setErrorModal] = useState<{ title: string; message: string } | null>(null);

  useEffect(() => {
    fetchNews();
  }, []);

  const fetchNews = async () => {
    try {
      setLoading(true);
      setErrorModal(null);
      const response = await fetch('/api/news');
      let data: { success?: boolean; news?: any[]; message?: string } = {};
      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (!response.ok || !data.success) {
        setNewsData([]);
        setErrorModal({
          title: 'Unable to Load News',
          message: getFriendlyErrorMessage(
            data.message || `HTTP error! status: ${response.status}`,
            "We couldn't connect to the server right now. Please check your connection and try again."
          ),
        });
        return;
      }

      if (data.news) {
        const news = Array.isArray(data.news)
          ? data.news.map((item: any, index: number) => ({
              id: item.id,
              slug: item.slug,
              category: formatCategory(item.category),
              title: item.title,
              excerpt: item.excerpt,
              date: formatDate(item.publishedAt || item.createdAt),
              author: item.author,
              image: getImage(item.image, index),
              content: item.content,
              isFeatured: Boolean(item.isFeatured),
              tags: Array.isArray(item.tags)
                ? item.tags
                : typeof item.tags === 'string'
                  ? JSON.parse(item.tags)
                  : [],
            }))
          : [];
        setNewsData(news);
      } else {
        setNewsData([]);
      }
    } catch (error: unknown) {
      console.error('Error fetching news:', error);
      setNewsData([]);
      setErrorModal({
        title: 'Unable to Load News',
        message: getFriendlyErrorMessage(
          error,
          "We couldn't connect to the server right now. Please check your connection and try again."
        ),
      });
    } finally {
      setLoading(false);
    }
  };

  const typeCounts = useMemo(() => {
    const counts: Record<string, number> = { All: newsData.length };
    for (const type of typeFilters) {
      if (type === 'All') continue;
      counts[type] = newsData.filter((item) => item.category === type).length;
    }
    return counts;
  }, [newsData]);

  const filteredNews = useMemo(() => {
    return newsData.filter((item) => {
      const matchesSource =
        sourceFilter === 'all' ? true : Boolean(item.isFeatured);
      const activeType = selectedType !== 'All' ? selectedType : categorySelect;
      const matchesType = activeType === 'All' || item.category === activeType;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.excerpt.toLowerCase().includes(q) ||
        item.tags.some((tag) => tag.toLowerCase().includes(q)) ||
        item.author.toLowerCase().includes(q);
      return matchesSource && matchesType && matchesSearch;
    });
  }, [newsData, sourceFilter, selectedType, categorySelect, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredNews.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filteredNews.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const submitSearch = (event?: React.FormEvent) => {
    event?.preventDefault();
    setSearchQuery(searchInput.trim());
    setPage(1);
  };

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950">
      <LoadErrorModal
        open={Boolean(errorModal)}
        title={errorModal?.title || 'Unable to Load News'}
        message={errorModal?.message}
        onClose={() => setErrorModal(null)}
        onRetry={() => {
          void fetchNews();
        }}
        retryLabel="Try Again"
        retrying={loading}
        secondaryLabel="Close"
        onSecondary={() => setErrorModal(null)}
      />

      <Navbar />

      {/* Hero */}
      <section className="relative isolate min-h-[42vh] overflow-hidden text-white sm:min-h-[48vh]">
        <Image
          src={labImage}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#012a08]/92 via-[rgb(3,158,29)]/78 to-[#013d0c]/90" />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.1]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.4) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
        <div className="page-shell relative z-10 flex min-h-[42vh] flex-col justify-center py-14 sm:min-h-[48vh] sm:py-16">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/70">
              ACE-SPED News
            </p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
              News &amp; Events
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base">
              Updates on research milestones, centre activities, and community engagement.
            </p>
          </div>
        </div>
      </section>

      <main className="page-shell py-8 sm:py-10">
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex items-center gap-1.5 text-xs text-slate-500"
        >
          <Link
            href="/"
            className="inline-flex items-center gap-1 transition hover:text-emerald-600"
          >
            <Home className="h-3.5 w-3.5" />
            Home
          </Link>
          <span className="text-slate-300">/</span>
          <span className="font-medium text-slate-700 dark:text-slate-300">
            News &amp; Events
          </span>
        </nav>

        {/* Search / filters bar */}
        <div className="mb-6 flex flex-col items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:flex-row">
          <form
            onSubmit={submitSearch}
            className="flex w-full max-w-md flex-1 items-center gap-2 md:w-auto"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search news by keyword..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-4 pl-9 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <button
              type="submit"
              className="flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700"
            >
              <Search className="h-3.5 w-3.5" />
              Search
            </button>
          </form>

          <div className="flex w-full flex-wrap items-center gap-2 md:w-auto">
            <select
              value={categorySelect}
              onChange={(e) => {
                setCategorySelect(e.target.value);
                setSelectedType('All');
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="All">All Categories</option>
              {typeFilters
                .filter((t) => t !== 'All')
                .map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
            </select>
          </div>
        </div>

        {/* Source pills */}
        <div className="mb-4 flex w-fit flex-wrap items-center gap-2 rounded-2xl bg-slate-100 p-1.5 dark:bg-slate-800/60">
          <button
            type="button"
            onClick={() => {
              setSourceFilter('all');
              setPage(1);
            }}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              sourceFilter === 'all'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            All News
          </button>
          <button
            type="button"
            onClick={() => {
              setSourceFilter('featured');
              setPage(1);
            }}
            className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              sourceFilter === 'featured'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Featured
          </button>
        </div>

        {/* Type pills */}
        <div className="mb-8 flex flex-wrap items-center gap-2">
          {typeFilters.map((type) => {
            const count = typeCounts[type] ?? 0;
            const isActive = selectedType === type;
            const label =
              type === 'All' ? `All Types (${typeCounts.All ?? 0})` : type;
            return (
              <button
                key={type}
                type="button"
                onClick={() => {
                  setSelectedType(type);
                  setCategorySelect('All');
                  setPage(1);
                }}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                {label}
                {type !== 'All' && count > 0 ? (
                  <span className="ml-1 opacity-70">({count})</span>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Grid */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <PageLoader />
            <p className="text-sm text-slate-500">Loading news...</p>
          </div>
        ) : pageItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 py-16 text-center dark:border-slate-800">
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
              {newsData.length === 0
                ? 'No news found yet. Published articles will appear here.'
                : 'No news found matching your criteria.'}
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {pageItems.map((item) => {
                const minutes = estimateReadMinutes(item.content, item.excerpt);
                return (
                  <article
                    key={item.id}
                    className="group flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white transition-all duration-300 hover:border-emerald-500/40 hover:shadow-2xl hover:shadow-emerald-500/10 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-500/40"
                  >
                    <div>
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                        <Image
                          src={item.image}
                          alt={item.title}
                          fill
                          className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                          unoptimized={isUnoptimizedImage(item.image)}
                          sizes="(max-width: 768px) 100vw, 33vw"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-black/30" />
                        <div className="absolute top-3 right-3 left-3 z-10 flex items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {item.category ? (
                              <span className="inline-flex items-center rounded-lg border border-white/10 bg-slate-900/80 px-2.5 py-1 text-[10px] font-bold tracking-wide text-white shadow-sm backdrop-blur-md">
                                {item.category}
                              </span>
                            ) : null}
                          </div>
                          <span className="inline-flex items-center rounded-lg bg-slate-900/70 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-slate-200 uppercase backdrop-blur-md">
                            news
                          </span>
                        </div>
                        <div className="absolute right-3 bottom-2.5 left-3 z-10 flex items-center justify-between text-[11px] font-medium text-white/90">
                          <span className="ml-auto flex items-center gap-1 rounded-md bg-black/40 px-2 py-0.5 text-[10px] text-slate-300 backdrop-blur-sm">
                            <Clock className="h-3 w-3 text-emerald-400" />
                            {minutes} min read
                          </span>
                        </div>
                      </div>

                      <div className="space-y-3 p-5">
                        <h3 className="line-clamp-2 text-base leading-snug font-bold text-slate-900 transition-colors group-hover:text-emerald-600 dark:text-white dark:group-hover:text-emerald-400">
                          <Link href={`/news/${item.slug}`}>{item.title}</Link>
                        </h3>
                        <p className="line-clamp-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                          {item.excerpt}
                        </p>
                      </div>
                    </div>

                    <div className="mt-auto flex items-center justify-between border-t border-slate-100 bg-slate-50/80 px-5 py-3.5 text-xs dark:border-slate-800/80 dark:bg-slate-950/60">
                      <span className="max-w-[55%] truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {item.author || item.date || 'ACE-SPED'}
                      </span>
                      <button
                        type="button"
                        onClick={() => item.slug && router.push(`/news/${item.slug}`)}
                        className="group/link inline-flex shrink-0 items-center gap-1.5 text-xs font-bold text-emerald-600 transition hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300"
                      >
                        Read Article
                        <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover/link:translate-x-1" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            {totalPages > 1 ? (
              <nav
                aria-label="Pagination"
                className="mt-10 flex items-center justify-center gap-1.5"
              >
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
                    currentPage <= 1
                      ? 'cursor-not-allowed bg-slate-100 text-slate-400 dark:bg-slate-800'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
                  }`}
                >
                  « Previous
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((n) => {
                    if (totalPages <= 7) return true;
                    return (
                      n === 1 ||
                      n === totalPages ||
                      Math.abs(n - currentPage) <= 1
                    );
                  })
                  .map((n, idx, arr) => {
                    const prev = arr[idx - 1];
                    const showEllipsis = prev != null && n - prev > 1;
                    return (
                      <React.Fragment key={n}>
                        {showEllipsis ? (
                          <span className="px-1 text-xs text-slate-400">…</span>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => setPage(n)}
                          className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                            n === currentPage
                              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
                          }`}
                        >
                          {n}
                        </button>
                      </React.Fragment>
                    );
                  })}
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
                    currentPage >= totalPages
                      ? 'cursor-not-allowed bg-slate-100 text-slate-400 dark:bg-slate-800'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
                  }`}
                >
                  Next »
                </button>
              </nav>
            ) : null}
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}
