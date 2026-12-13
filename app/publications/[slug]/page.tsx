'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import Navbar from '../../components/navbar/page';
import Footer from '../../components/footer/page';
import {
  Calendar,
  ExternalLink,
  Globe,
  Home,
  Quote,
  User,
} from 'lucide-react';
import PageLoader from '@/app/components/shared/PageLoader';
import {
  TYPE_BADGE,
  authorInitial,
  formatAuthorNames,
  type Publication,
} from '@/lib/publications-shared';

export default function PublicationDetailPage() {
  const params = useParams();
  const slug = typeof params.slug === 'string' ? params.slug : '';
  const [publication, setPublication] = useState<Publication | null>(null);
  const [related, setRelated] = useState<Publication[]>([]);
  const [loading, setLoading] = useState(true);
  const [citeMessage, setCiteMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) {
      setLoading(false);
      return;
    }

    const fetchPublication = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/publications/${slug}`);
        const data = await response.json();
        if (data.success) {
          setPublication(data.publication || null);
          setRelated(Array.isArray(data.related) ? data.related : []);
        } else {
          setPublication(null);
          setRelated([]);
        }
      } catch (error) {
        console.error('Error fetching publication:', error);
        setPublication(null);
        setRelated([]);
      } finally {
        setLoading(false);
      }
    };

    void fetchPublication();
  }, [slug]);

  const handleCite = async () => {
    if (!publication) return;
    const citation = `${formatAuthorNames(publication.authors)} (${publication.year}). ${
      publication.title
    }. ${publication.journal || 'ACE-SPED Publications'}.${
      publication.doi ? ` ${publication.doi}` : ''
    }`;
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
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300">
            <Link href="/" className="hover:text-emerald-700 flex items-center gap-1 transition-colors text-slate-800 dark:text-slate-200">
              <Home className="h-3.5 w-3.5" />
              Home
            </Link>
            <span className="text-slate-500">/</span>
            <Link href="/publications" className="hover:text-emerald-700 transition-colors text-slate-800 dark:text-slate-200">
              Publications
            </Link>
            <span className="text-slate-500">/</span>
            <span className="font-semibold text-slate-900 dark:text-white truncate max-w-[14rem] sm:max-w-md">
              {publication?.title || slug || 'Detail'}
            </span>
          </nav>
        </div>
      </div>

      <main className="flex-grow">
        <div className="page-shell py-10">
          {loading ? (
            <div className="flex min-h-[40vh] items-center justify-center">
              <PageLoader />
            </div>
          ) : !publication ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
              <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                Publication not found
              </h1>
              <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
                The requested publication could not be located in the archive.
              </p>
              <Link
                href="/publications"
                className="mt-5 inline-flex text-sm font-semibold text-emerald-700 hover:text-emerald-800"
              >
                Back to Publications Archive
              </Link>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2 mb-4">
                <span className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-950 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-800">
                  {publication.type}
                </span>
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1 bg-white dark:bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-800">
                  <Calendar className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300" />
                  {publication.year}
                </span>
                <span className="text-xs font-semibold text-emerald-900 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-lg border border-emerald-300/80 flex items-center gap-1">
                  <Globe className="w-3.5 h-3.5" />
                  {publication.center}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-black dark:text-white leading-tight mb-6">
                {publication.title}
              </h1>

              <div className="flex flex-wrap items-center justify-between gap-4 py-4 mb-8 border-y border-slate-200 dark:border-slate-800">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => void handleCite()}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold shadow-md transition hover:bg-slate-800 dark:hover:bg-slate-100"
                  >
                    <Quote className="w-4 h-4" />
                    Cite Publication
                  </button>
                  {publication.sourceUrl ? (
                    <a
                      href={publication.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-slate-100 transition"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-emerald-700" />
                      View Publisher / DOI
                    </a>
                  ) : null}
                </div>
                {publication.journal || publication.doi ? (
                  <div className="text-xs text-slate-800 dark:text-slate-200 space-y-1 text-right">
                    {publication.journal ? <div className="italic font-medium">{publication.journal}</div> : null}
                    {publication.doi ? (
                      <div className="font-mono text-[11px] text-slate-700 dark:text-slate-300">{publication.doi}</div>
                    ) : null}
                  </div>
                ) : null}
              </div>

              <div className="prose dark:prose-invert max-w-none mb-12">
                <h3 className="text-base font-extrabold uppercase tracking-wider text-black dark:text-white border-b border-slate-300 dark:border-slate-800 pb-2 mb-4">
                  Abstract
                </h3>
                <div className="text-sm sm:text-[15px] leading-relaxed text-slate-900 dark:text-slate-100">
                  <p className="text-justify font-medium text-slate-900 dark:text-slate-100">{publication.abstract}</p>
                </div>
              </div>

              <div className="mb-12">
                <h3 className="text-base font-extrabold uppercase tracking-wider text-black dark:text-white border-b border-slate-300 dark:border-slate-800 pb-2 mb-4 flex items-center gap-2">
                  <User className="w-4 h-4 text-emerald-700" />
                  ACE-SPED Authors
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {publication.authors.map((author) => (
                    <div
                      key={author.name}
                      className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 hover:border-emerald-500 transition flex items-center gap-4 group"
                    >
                      <div className="w-12 h-12 rounded-xl bg-emerald-700 text-white flex items-center justify-center font-bold text-base shrink-0 shadow-md">
                        {authorInitial(author.name)}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-extrabold text-black dark:text-white group-hover:text-emerald-700 truncate">
                          {author.name}
                        </div>
                        <div className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate">
                          {author.role || 'Researcher'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 p-6 rounded-2xl bg-slate-100 dark:bg-slate-900/60 border border-slate-300 dark:border-slate-800 mb-12">
                <div>
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-200 mb-2">
                    Thematic Topics
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {publication.categories.map((category) => (
                      <Link
                        key={category}
                        href={`/publications?topic=${encodeURIComponent(category)}`}
                        className="text-xs font-bold px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 hover:border-emerald-600 transition"
                      >
                        {category}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-8 border-t border-slate-300 dark:border-slate-800">
                <h3 className="text-lg font-extrabold text-black dark:text-white mb-6">
                  Related Publications
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {related.map((pub) => (
                    <article
                      key={pub.id}
                      className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-2xl p-5 sm:p-6 hover:shadow-xl hover:border-emerald-500/50 transition-all flex flex-col justify-between group"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md border ${TYPE_BADGE[pub.type]}`}
                            >
                              {pub.type}
                            </span>
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300" />
                              {pub.year}
                            </span>
                          </div>
                          <span className="text-xs font-semibold text-emerald-900 dark:text-emerald-300 flex items-center gap-1 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded">
                            <Globe className="w-3 h-3" />
                            {pub.center}
                          </span>
                        </div>

                        <h3 className="text-base sm:text-lg font-extrabold text-black dark:text-white leading-snug group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors mb-2">
                          <Link href={`/publications/${pub.slug}`}>{pub.title}</Link>
                        </h3>

                        <div className="text-xs font-medium text-slate-800 dark:text-slate-200 mb-3 flex flex-wrap items-center gap-x-1 gap-y-0.5">
                          <span className="text-slate-700 dark:text-slate-300 font-semibold">Authors:</span>
                          <span className="text-emerald-900 dark:text-emerald-300 font-bold">
                            {formatAuthorNames(pub.authors)}
                          </span>
                        </div>

                        {pub.journal ? (
                          <div className="mb-3 text-xs text-slate-800 dark:text-slate-200 italic font-medium">
                            {pub.journal}
                          </div>
                        ) : null}

                        <p className="text-xs text-slate-800 dark:text-slate-200 line-clamp-3 mb-4 leading-relaxed font-medium">
                          {pub.abstract}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end text-xs">
                        <Link
                          href={`/publications/${pub.slug}`}
                          className="font-extrabold text-emerald-800 dark:text-emerald-300 hover:underline"
                        >
                          View Full →
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </>
          )}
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
