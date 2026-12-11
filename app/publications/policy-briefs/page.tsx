'use client';

import React from 'react';
import Link from 'next/link';
import Navbar from '../../components/navbar/page';
import Footer from '../../components/footer/page';
import { ArrowRight, FileText, ScrollText } from 'lucide-react';

const policyBriefs = [
  {
    title: 'Accelerating Grid Modernization in Nigeria',
    year: '2024',
    summary: 'Priority actions for strengthening transmission reliability and enabling renewable integration.',
  },
  {
    title: 'Financing Decentralized Renewable Energy',
    year: '2024',
    summary: 'Policy options to unlock private capital for mini-grids and community energy systems.',
  },
  {
    title: 'Energy Access for Underserved Communities',
    year: '2023',
    summary: 'Recommendations for expanding last-mile electricity access through targeted subsidies and regulation.',
  },
  {
    title: 'Building Local Capacity for Energy Innovation',
    year: '2023',
    summary: 'A brief on skills, research collaboration, and institutional frameworks for sustainable power development.',
  },
];

export default function PolicyBriefsPage() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
      <Navbar />

      <section className="relative bg-gradient-to-br from-green-800 via-emerald-800 to-teal-900 text-white min-h-[32vh] h-auto py-10 sm:min-h-[40vh] sm:h-[40vh] sm:py-4 flex flex-col justify-center items-center py-4 overflow-hidden">
        <div className="relative z-10 page-shell text-center">
          <div className="inline-flex items-center justify-center p-2 bg-emerald-800/50 rounded-full mb-4 backdrop-blur-sm border border-emerald-700/50">
            <ScrollText className="w-5 h-5 text-emerald-300 mr-2" />
            <span className="text-sm font-medium text-emerald-100">Publications</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-bold mb-4 tracking-tight">Policy Briefs</h1>
          <p className="text-base md:text-lg text-emerald-100 max-w-2xl mx-auto leading-relaxed">
            Short, actionable briefs translating ACE-SPED research into policy recommendations.
          </p>
        </div>
      </section>

      <main className="flex-grow page-shell py-12">
        <div className="space-y-4">
          {policyBriefs.map((brief) => (
            <article
              key={brief.title}
              className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex gap-4">
                  <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 h-fit">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                      {brief.year}
                    </p>
                    <h2 className="mt-1 text-lg font-semibold text-gray-900 dark:text-white">
                      {brief.title}
                    </h2>
                    <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">{brief.summary}</p>
                  </div>
                </div>
                <Link
                  href="/publications"
                  className="inline-flex items-center gap-1 self-start text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  Related archive
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </main>

      <Footer />
    </div>
  );
}
