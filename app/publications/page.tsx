'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import Navbar from '../components/navbar/page';
import Footer from '../components/footer/page';
import PageLoader from '@/app/components/shared/PageLoader';
import {
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Filter,
  Globe,
  Home,
  Quote,
  Search,
  X,
} from 'lucide-react';
import {
  CONTENT_TYPES,
  RESEARCH_CATEGORIES,
  TYPE_BADGE,
  type ContentType,
  type Publication,
  formatAuthorNames,
} from '@/lib/publications-shared';

const PAGE_SIZE = 10;

type SortOption = 'newest' | 'oldest' | 'title_asc' | 'title_desc';
type TabFilter = 'all' | 'Peer Review' | 'Policy Brief';

function PublicationsPageContent() {
  const searchParams = useSearchParams();
  const [publications, setPublications] = useState<Publication[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [submittedSearch, setSubmittedSearch] = useState('');
  const [contentType, setContentType] = useState<ContentType | 'All'>('All');
  const [category, setCategory] = useState<string>('All');
  const [tab, setTab] = useState<TabFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [page, setPage] = useState(1);
  const [openSections, setOpenSections] = useState({
    contentType: true,
    center: true,
    categories: true,
  });
  const [citeMessage, setCiteMessage] = useState<string | null>(null);

  useEffect(() => {
    const topic = searchParams.get('topic')?.trim();
    if (!topic) return;
    setCategory(topic);
    setOpenSections((current) => ({ ...current, categories: true }));
    setPage(1);
  }, [searchParams]);

  useEffect(() => {
    const fetchPublications = async () => {
      try {
        setLoading(true);
        const response = await fetch('/api/publications');
        const data = await response.json();
        if (data.success && Array.isArray(data.publications)) {
          setPublications(data.publications);
        }
      } catch (error) {
        console.error('Error fetching publications:', error);
      } finally {
        setLoading(false);
      }
    };

    void fetchPublications();
  }, []);

  const filtered = useMemo(() => {
    let items = [...publications];

    if (tab === 'Peer Review') {
      items = items.filter((item) => item.type === 'Peer Review');
    } else if (tab === 'Policy Brief') {
      items = items.filter((item) => item.type === 'Policy Brief');
    }

    if (contentType !== 'All') {
      items = items.filter((item) => item.type === contentType);
    }

    if (category !== 'All') {
      items = items.filter((item) => item.categories.includes(category));
    }

    if (submittedSearch.trim()) {
      const q = submittedSearch.trim().toLowerCase();
      items = items.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.authors.some((author) => author.name.toLowerCase().includes(q)) ||
          item.doi?.toLowerCase().includes(q) ||
          item.abstract.toLowerCase().includes(q)
      );
    }

    items.sort((a, b) => {
      if (sortBy === 'newest') return b.year - a.year || a.title.localeCompare(b.title);
      if (sortBy === 'oldest') return a.year - b.year || a.title.localeCompare(b.title);
      if (sortBy === 'title_asc') return a.title.localeCompare(b.title);
      return b.title.localeCompare(a.title);
    });

    return items;
  }, [publications, tab, contentType, category, submittedSearch, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const peerCount = publications.filter((item) => item.type === 'Peer Review').length;
  const policyCount = publications.filter((item) => item.type === 'Policy Brief').length;

  const handleSearch = (event: React.FormEvent) => {
    event.preventDefault();
    setSubmittedSearch(searchTerm);
    setPage(1);
  };

  const clearFilters = () => {
    setSearchTerm('');
    setSubmittedSearch('');
    setContentType('All');
    setCategory('All');
    setTab('all');
    setSortBy('newest');
    setPage(1);
  };

  const handleCite = async (pub: Publication) => {
    const citation = `${formatAuthorNames(pub.authors)} (${pub.year}). ${pub.title}. ${
      pub.journal || 'ACE-SPED Publications'
    }.${pub.doi ? ` ${pub.doi}` : ''}`;
    try {
      await navigator.clipboard.writeText(citation);
      setCiteMessage('Citation copied');
    } catch {
      setCiteMessage(citation);
    }
    setTimeout(() => setCiteMessage(null), 2500);
  };

    return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
            <Navbar />

      <div className="border-b border-slate-200/80 bg-white/80 dark:border-slate-800 dark:bg-slate-900/80">
        <div className="page-shell py-3">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-500">
            <Link href="/" className="hover:text-emerald-600 flex items-center gap-1 transition-colors">
              <Home className="h-3.5 w-3.5" />
              Home
            </Link>
            <span className="text-slate-300">/</span>
            <span className="font-medium text-slate-700 dark:text-slate-300">Publications</span>
          </nav>
        </div>
                </div>

      <main className="flex-grow page-shell py-8 sm:py-10">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between mb-6">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-1">
              <BookOpen className="h-3.5 w-3.5" />
              Research Repository
                    </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
              Publications Archive
                    </h1>
            <p className="text-sm text-slate-500 mt-1">
              Showing {filtered.length} research publication
              {filtered.length === 1 ? '' : 's'} from ACE-SPED.
            </p>
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
            <span className="font-medium">Sort by:</span>
            <select
              value={sortBy}
              onChange={(event) => {
                setSortBy(event.target.value as SortOption);
                setPage(1);
              }}
              className="text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-emerald-500"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="title_asc">Title (A - Z)</option>
              <option value="title_desc">Title (Z - A)</option>
            </select>
          </label>
        </div>

        <div className="flex flex-wrap gap-2 mb-8">
          <button
            type="button"
            onClick={() => {
              setTab('all');
              setContentType('All');
              setPage(1);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              tab === 'all'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50'
            }`}
          >
            All Archive ({publications.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('Peer Review');
              setContentType('Peer Review');
              setPage(1);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              tab === 'Peer Review'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50'
            }`}
          >
            Peer Review ({peerCount})
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('Policy Brief');
              setContentType('Policy Brief');
              setPage(1);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              tab === 'Policy Brief'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50'
            }`}
          >
            Policy Briefs ({policyCount})
          </button>
        </div>

        <div className="flex flex-col lg:flex-row gap-8 items-start">
          <aside className="w-full lg:w-72 shrink-0 space-y-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white text-sm">
                  <Filter className="h-4 w-4 text-emerald-600" />
                  Filter Catalog
                </div>
                {(submittedSearch || contentType !== 'All' || category !== 'All' || tab !== 'all') && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="text-[11px] font-semibold text-slate-500 hover:text-emerald-600 inline-flex items-center gap-1"
                  >
                    <X className="h-3 w-3" />
                    Clear
                  </button>
                )}
            </div>

              <form className="space-y-2" onSubmit={handleSearch}>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                            <input
                                type="text"
                                value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    placeholder="Search title, author, DOI..."
                    className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
                            />
                        </div>
                <button
                  type="submit"
                  className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <Search className="h-3.5 w-3.5" />
                  Search Publications
                </button>
              </form>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
                <button
                  type="button"
                  onClick={() =>
                    setOpenSections((current) => ({
                      ...current,
                      contentType: !current.contentType,
                    }))
                  }
                  className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white"
                >
                  Content Type
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${openSections.contentType ? 'rotate-180' : ''}`}
                  />
                </button>
                {openSections.contentType && (
                  <div className="mt-3 space-y-2.5">
                    {CONTENT_TYPES.map((type) => (
                      <label
                        key={type}
                        className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer"
                      >
                        <input
                          type="radio"
                          name="contentType"
                          checked={contentType === type}
                          onChange={() => {
                            setContentType(type);
                            setTab(
                              type === 'Peer Review'
                                ? 'Peer Review'
                                : type === 'Policy Brief'
                                  ? 'Policy Brief'
                                  : 'all'
                            );
                            setPage(1);
                          }}
                          className="accent-emerald-600"
                        />
                        {type}
                      </label>
                    ))}
                                </div>
                )}
                        </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
                <button
                  type="button"
                  onClick={() =>
                    setOpenSections((current) => ({
                      ...current,
                      center: !current.center,
                    }))
                  }
                  className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white"
                >
                  Research Centre
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${openSections.center ? 'rotate-180' : ''}`}
                  />
                </button>
                {openSections.center && (
                  <div className="mt-3 space-y-2.5">
                    <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input type="radio" name="center" defaultChecked className="accent-emerald-600" />
                      ACE-SPED
                    </label>
                                </div>
                )}
                </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
                <button
                  type="button"
                  onClick={() =>
                    setOpenSections((current) => ({
                      ...current,
                      categories: !current.categories,
                    }))
                  }
                  className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white"
                >
                  Research Categories
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${openSections.categories ? 'rotate-180' : ''}`}
                  />
                </button>
                {openSections.categories && (
                  <div className="mt-3 space-y-2.5 max-h-64 overflow-y-auto pr-1">
                    <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="radio"
                        name="category"
                        checked={category === 'All'}
                        onChange={() => {
                          setCategory('All');
                          setPage(1);
                        }}
                        className="accent-emerald-600"
                      />
                      All Categories
                    </label>
                    {RESEARCH_CATEGORIES.map((item) => (
                      <label
                        key={item}
                        className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer"
                      >
                        <input
                          type="radio"
                          name="category"
                          checked={category === item}
                          onChange={() => {
                            setCategory(item);
                            setPage(1);
                          }}
                          className="mt-0.5 accent-emerald-600"
                        />
                        <span>{item}</span>
                      </label>
                    ))}
                </div>
                )}
                                        </div>
                                    </div>
          </aside>

          <section className="flex-1 min-w-0 w-full space-y-6">
            {pageItems.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {pageItems.map((pub) => (
                  <article
                    key={pub.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 sm:p-6 hover:shadow-xl hover:border-emerald-500/50 transition-all flex flex-col justify-between group"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md border ${TYPE_BADGE[pub.type]}`}
                          >
                                                {pub.type}
                                            </span>
                          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                                                {pub.year}
                                            </span>
                        </div>
                        <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded">
                          <Globe className="w-3 h-3" />
                          {pub.center}
                                            </span>
                                        </div>

                      <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors mb-2">
                        <Link href={`/publications/${pub.slug}`}>{pub.title}</Link>
                                        </h3>

                      <div className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-3 flex flex-wrap items-center gap-x-1 gap-y-0.5">
                        <span className="text-slate-400 font-normal">Authors:</span>
                        {pub.authors.map((author, index) => (
                          <React.Fragment key={author.name}>
                            <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                              {author.name}
                            </span>
                            {index < pub.authors.length - 1 ? <span>,</span> : null}
                          </React.Fragment>
                        ))}
                                        </div>

                      {(pub.journal || pub.doi) && (
                        <div className="flex flex-wrap items-center gap-2 mb-3 text-xs text-slate-500 dark:text-slate-400">
                          {pub.journal ? <span className="italic">{pub.journal}</span> : null}
                          {pub.doi ? (
                            <span className="font-mono text-[11px] text-slate-400">DOI: {pub.doi}</span>
                          ) : null}
                        </div>
                      )}

                      <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-3 mb-4 leading-relaxed">
                                            {pub.abstract}
                                        </p>
                    </div>

                    <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleCite(pub)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 font-semibold text-slate-700 dark:text-slate-300 transition"
                        >
                          <Quote className="w-3.5 h-3.5 text-emerald-600" />
                          Cite
                        </button>
                        {pub.sourceUrl ? (
                          <a
                            href={pub.sourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-slate-500 hover:text-emerald-600 px-2 py-1"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            Source
                          </a>
                        ) : null}
                      </div>
                                            <Link
                        href={`/publications/${pub.slug}`}
                        className="font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
                                            >
                        View Full →
                                            </Link>
                                        </div>
                  </article>
                ))}
                            </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-12 text-center dark:border-slate-800 dark:bg-slate-900">
                <Search className="mx-auto mb-3 h-8 w-8 text-slate-400" />
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">No publications found</h3>
                <p className="mt-1 text-sm text-slate-500">Try adjusting your search or filters.</p>
                            <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-4 text-sm font-semibold text-emerald-600 hover:text-emerald-700"
                            >
                                Clear all filters
                            </button>
                        </div>
                    )}

            {filtered.length > PAGE_SIZE && (
              <nav aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Previous
                </button>
                {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNumber) => (
                  <button
                    key={pageNumber}
                    type="button"
                    onClick={() => setPage(pageNumber)}
                    className={`min-w-9 rounded-xl px-3 py-2 text-xs font-bold transition ${
                      pageNumber === currentPage
                        ? 'bg-emerald-600 text-white'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {pageNumber}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={currentPage === totalPages}
                  onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </nav>
            )}
          </section>
                </div>
            </main>

      {citeMessage && (
        <div className="fixed bottom-6 left-1/2 z-50 max-w-lg -translate-x-1/2 rounded-xl bg-slate-900 px-4 py-3 text-sm text-white shadow-lg">
          {citeMessage}
        </div>
      )}

            <Footer />
        </div>
  );
}

export default function PublicationsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50">
          <PageLoader label="Loading publications…" />
        </div>
      }
    >
      <PublicationsPageContent />
    </Suspense>
    );
}
