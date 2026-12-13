'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Navbar from '../../components/navbar/page';
import Footer from '../../components/footer/page';
import {
  ArrowRight,
  BatteryCharging,
  BookOpen,
  Building2,
  CircuitBoard,
  Factory,
  Home,
  Leaf,
  Lightbulb,
  Search,
  Sparkles,
  Sun,
  Wind,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { Publication } from '@/lib/publications-shared';

type CategoryCard = {
  title: string;
  description: string;
  icon: LucideIcon;
  iconClass: string;
};

const CATEGORY_CARDS: CategoryCard[] = [
  {
    title: 'Electric Power Systems Development',
    description:
      'Generation, transmission, distribution, grid stability, and modernization of power systems across Nigeria and Sub-Saharan Africa.',
    icon: Zap,
    iconClass: 'bg-amber-500/10 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400',
  },
  {
    title: 'Renewable Energy Systems',
    description:
      'Solar, wind, hydro, biomass, and hybrid renewable technologies for clean power generation and sustainable energy supply.',
    icon: Sun,
    iconClass: 'bg-orange-500/10 text-orange-700 dark:bg-orange-500/20 dark:text-orange-400',
  },
  {
    title: 'Energy Resources Assessment',
    description:
      'Resource mapping, demand forecasting, energy modelling, and planning tools that support evidence-based power sector decisions.',
    icon: Wind,
    iconClass: 'bg-sky-500/10 text-sky-700 dark:bg-sky-500/20 dark:text-sky-400',
  },
  {
    title: 'Sustainable Energy Materials',
    description:
      'Advanced materials for energy conversion and storage, including batteries, solar cells, fuel cells, and related innovations.',
    icon: BatteryCharging,
    iconClass: 'bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400',
  },
  {
    title: 'Energy Policy & Management',
    description:
      'Policy design, regulation, tariffs, institutional frameworks, and strategic management for sustainable energy transitions.',
    icon: Building2,
    iconClass: 'bg-indigo-500/10 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-400',
  },
  {
    title: 'Climate Change & Energy Transition',
    description:
      'Decarbonization pathways, carbon markets, climate finance, and low-carbon strategies for power and energy systems.',
    icon: Leaf,
    iconClass: 'bg-teal-500/10 text-teal-700 dark:bg-teal-500/20 dark:text-teal-400',
  },
  {
    title: 'Energy Access & Rural Electrification',
    description:
      'Mini-grids, off-grid solutions, last-mile electrification, and inclusive energy access for underserved communities.',
    icon: Lightbulb,
    iconClass: 'bg-yellow-500/10 text-yellow-700 dark:bg-yellow-500/20 dark:text-yellow-400',
  },
  {
    title: 'Smart Grids & Storage',
    description:
      'Intelligent grid technologies, demand response, digital control systems, and storage integration for reliable power delivery.',
    icon: CircuitBoard,
    iconClass: 'bg-violet-500/10 text-violet-700 dark:bg-violet-500/20 dark:text-violet-400',
  },
  {
    title: 'Industrial Energy Efficiency',
    description:
      'Process optimization, industrial electrification, and efficiency interventions that reduce energy intensity in manufacturing.',
    icon: Factory,
    iconClass: 'bg-rose-500/10 text-rose-700 dark:bg-rose-500/20 dark:text-rose-400',
  },
];

export default function ResearchCategoriesPage() {
  const [search, setSearch] = useState('');
  const [publications, setPublications] = useState<Publication[]>([]);

  useEffect(() => {
    const fetchPublications = async () => {
      try {
        const response = await fetch('/api/publications');
        const data = await response.json();
        if (data.success && Array.isArray(data.publications)) {
          setPublications(data.publications);
        }
      } catch (error) {
        console.error('Error fetching publications:', error);
      }
    };

    void fetchPublications();
  }, []);

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const pub of publications) {
      for (const category of pub.categories) {
        map.set(category, (map.get(category) || 0) + 1);
      }
    }
    return map;
  }, [publications]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return CATEGORY_CARDS;
    return CATEGORY_CARDS.filter(
      (category) =>
        category.title.toLowerCase().includes(q) ||
        category.description.toLowerCase().includes(q)
    );
  }, [search]);

  const totalPublications = publications.length;
  const totalCategories = CATEGORY_CARDS.length;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
      <Navbar />

      <div className="border-b border-slate-200/80 bg-white/80 dark:border-slate-800 dark:bg-slate-900/80">
        <div className="page-shell py-3">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300">
            <Link
              href="/"
              className="hover:text-emerald-700 flex items-center gap-1 transition-colors text-slate-800 dark:text-slate-200"
            >
              <Home className="h-3.5 w-3.5" />
              Home
            </Link>
            <span className="text-slate-500">/</span>
            <span className="font-semibold text-slate-900 dark:text-white">Research Categories</span>
          </nav>
        </div>
      </div>

      <main className="flex-grow page-shell py-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between pb-8 mb-10 border-b border-slate-300 dark:border-slate-800 gap-6">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-400 mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              ACE-SPED • UNN
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-black dark:text-white tracking-tight">
              Categories of Research & Publications
            </h1>
            <p className="text-sm sm:text-base text-slate-800 dark:text-slate-200 mt-3 leading-relaxed font-medium">
              Explore peer-reviewed research, working papers, policy briefs, and applied projects
              organized across ACE-SPED’s core thematic areas in sustainable power and energy
              development.
            </p>
          </div>

          <div className="w-full md:w-80 shrink-0">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search categories..."
                className="w-full rounded-2xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 pl-10 pr-4 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
              />
            </div>
            <div className="flex items-center gap-4 text-[11px] text-slate-700 dark:text-slate-300 mt-2 px-1 font-medium">
              <span>
                <strong className="text-slate-900 dark:text-white">{totalCategories}</strong> Thematic
                Areas
              </span>
              <span>•</span>
              <span>
                <strong className="text-slate-900 dark:text-white">{totalPublications}</strong>{' '}
                Publications
              </span>
              <span>•</span>
              <span>
                <strong className="text-slate-900 dark:text-white">{filtered.length}</strong> Shown
              </span>
            </div>
          </div>
        </div>

        {filtered.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((category) => {
              const Icon = category.icon;
              const pubs = counts.get(category.title) || 0;
              return (
                <div
                  key={category.title}
                  className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800/80 shadow-sm hover:shadow-xl hover:border-emerald-500/50 transition-all flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-4">
                      <div
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform ${category.iconClass}`}
                      >
                        <Icon className="w-6 h-6" />
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px]">
                        <span className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 font-bold text-slate-800 dark:text-slate-200">
                          {pubs} Pub{pubs === 1 ? '' : 's'}
                        </span>
                      </div>
                    </div>

                    <h3 className="text-lg font-extrabold text-black dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors mb-2.5 leading-snug">
                      {category.title}
                    </h3>
                    <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed mb-6 font-medium">
                      {category.description}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between text-xs gap-2">
                    <Link
                      href={`/publications?topic=${encodeURIComponent(category.title)}`}
                      className="font-bold text-emerald-800 dark:text-emerald-400 hover:text-emerald-900 flex items-center gap-1 group-hover:translate-x-0.5 transition"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>View Publications</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-800 dark:bg-slate-900">
            <Search className="mx-auto mb-3 h-8 w-8 text-slate-500" />
            <h3 className="text-lg font-extrabold text-black dark:text-white">No categories found</h3>
            <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
              Try a different search term.
            </p>
            <button
              type="button"
              onClick={() => setSearch('')}
              className="mt-4 text-sm font-bold text-emerald-800 hover:text-emerald-900"
            >
              Clear search
            </button>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
