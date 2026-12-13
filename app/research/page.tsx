'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Navbar from '../components/navbar/page';
import Footer from '../components/footer/page';
import {
  Microscope,
  Lightbulb,
  Award,
  Users,
  Target,
  Zap,
  Globe,
  FileText,
  ArrowRight,
  GraduationCap,
  Briefcase,
  CheckCircle,
  Mail,
} from 'lucide-react';
import labImage from '@/public/images/lab.jpg';

const STAT_ICON_BY_KEY: Record<string, typeof Microscope> = {
  'students-enrolled': GraduationCap,
  'resource-persons': Users,
  'research-projects': Microscope,
  'global-partners': Globe,
};

export default function ResearchPage() {
  const router = useRouter();
  const [headlineStats, setHeadlineStats] = useState<
    { key: string; metric: string; label: string }[]
  >([]);

  useEffect(() => {
    const fetchHeadlineStats = async () => {
      try {
        const response = await fetch('/api/headline-stats');
        const data = await response.json();
        if (data.success && Array.isArray(data.stats)) {
          setHeadlineStats(
            data.stats.map((stat: { key: string; label: string; value: string }) => ({
              key: stat.key,
              metric: stat.value,
              label: stat.label,
            }))
          );
        }
      } catch (error) {
        console.error('Error fetching headline stats:', error);
      }
    };

    void fetchHeadlineStats();
  }, []);

  const researchCenters = [
    {
      name: 'Electric Power Systems Development',
      description: 'Advanced research in power generation, transmission, and distribution systems',
      focus: ['Smart Grid Technologies', 'Power System Stability', 'Renewable Energy Integration', 'Grid Modernization'],
      icon: Zap,
    },
    {
      name: 'Renewable Energy Systems',
      description: 'Innovation in solar, wind, hydro, and emerging renewable energy technologies',
      focus: ['Solar Photovoltaics', 'Wind Energy Systems', 'Biomass Energy', 'Energy Storage'],
      icon: Lightbulb,
    },
    {
      name: 'Energy Resources Assessment',
      description: 'Comprehensive analysis and forecasting of energy resources and consumption',
      focus: ['Energy Modeling', 'Resource Mapping', 'Demand Forecasting', 'Policy Analysis'],
      icon: Target,
    },
    {
      name: 'Sustainable Energy Materials',
      description: 'Development of advanced materials for energy conversion and storage',
      focus: ['Battery Technologies', 'Fuel Cells', 'Solar Cell Materials', 'Nanomaterials'],
      icon: Microscope,
    },
    {
      name: 'Energy Policy & Management',
      description: 'Research in energy economics, policy formulation, and strategic management',
      focus: ['Energy Economics', 'Regulatory Frameworks', 'Strategic Planning', 'Sustainability'],
      icon: Briefcase,
    },
  ];

  const researchProjects = [
    {
      title: 'Smart Grid Implementation for Rural Electrification',
      description: 'Developing intelligent grid systems to improve electricity access in rural communities',
      status: 'Ongoing',
      funding: '$2.5M',
      duration: '2023-2026',
      researchers: 12,
    },
    {
      title: 'Solar-Powered Microgrids for Off-Grid Communities',
      description: 'Designing and deploying sustainable microgrid solutions for remote areas',
      status: 'Ongoing',
      funding: '$1.8M',
      duration: '2024-2027',
      researchers: 8,
    },
    {
      title: 'Advanced Battery Storage Systems',
      description: 'Research on next-generation battery technologies for renewable energy storage',
      status: 'Ongoing',
      funding: '$3.2M',
      duration: '2023-2026',
      researchers: 15,
    },
    {
      title: 'Energy Efficiency in Industrial Processes',
      description: 'Optimizing energy consumption in manufacturing and industrial operations',
      status: 'Completed',
      funding: '$1.2M',
      duration: '2021-2024',
      researchers: 10,
    },
    {
      title: 'Wind Energy Potential Assessment',
      description: 'Comprehensive study of wind energy resources across Nigeria',
      status: 'Ongoing',
      funding: '$950K',
      duration: '2024-2026',
      researchers: 6,
    },
    {
      title: 'Biomass to Energy Conversion',
      description: 'Developing efficient methods to convert agricultural waste to energy',
      status: 'Ongoing',
      funding: '$1.5M',
      duration: '2023-2025',
      researchers: 9,
    },
  ];

  const publications = [
    {
      title: 'Smart Grid Technologies for Sustainable Energy Distribution',
      authors: 'Dr. John Doe, Dr. Jane Smith, et al.',
      journal: 'IEEE Transactions on Power Systems',
      year: 2024,
      type: 'Journal Article',
    },
    {
      title: 'Renewable Energy Integration in Developing Economies',
      authors: 'Dr. Michael Johnson, Dr. Sarah Williams',
      journal: 'Energy Policy Journal',
      year: 2024,
      type: 'Journal Article',
    },
    {
      title: 'Advanced Materials for Next-Generation Solar Cells',
      authors: 'Dr. Robert Brown, Dr. Emily Davis',
      journal: 'Materials Science & Engineering',
      year: 2023,
      type: 'Journal Article',
    },
    {
      title: 'Energy Storage Solutions for Grid Stability',
      authors: 'Dr. David Wilson, Dr. Lisa Anderson',
      journal: 'Renewable Energy Review',
      year: 2023,
      type: 'Journal Article',
    },
  ];

  const fallbackAchievements = [
    {
      key: 'students-enrolled',
      metric: '401+',
      label: 'Students Enrolled',
      icon: GraduationCap,
    },
    {
      key: 'resource-persons',
      metric: '105+',
      label: 'Resource Persons',
      icon: Users,
    },
    {
      key: 'research-projects',
      metric: '200+',
      label: 'Research Projects',
      icon: Microscope,
    },
    {
      key: 'global-partners',
      metric: '20+',
      label: 'Global Partners',
      icon: Globe,
    },
  ];

  const achievements =
    headlineStats.length > 0
      ? headlineStats.map((stat) => ({
          key: stat.key,
          metric: stat.metric,
          label: stat.label,
          icon: STAT_ICON_BY_KEY[stat.key] || Award,
        }))
      : fallbackAchievements;

  return (
    <div className="min-h-screen bg-[#f6f8f6]">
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
              ACE-SPED Research
            </p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
              Research & Innovation
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base">
              Advancing sustainable power and energy development through applied research that
              addresses real-world energy challenges.
            </p>
          </div>
        </div>
      </section>

      {/* Stats — single compact row */}
      <section className="border-b border-black/[0.06] bg-white">
        <div className="page-shell py-5 sm:py-6">
          <div className="grid grid-cols-4 gap-2 sm:gap-4">
            {achievements.map((achievement) => {
              const Icon = achievement.icon;
              return (
                <div
                  key={achievement.key}
                  className="flex flex-col items-center text-center sm:flex-row sm:items-center sm:gap-3 sm:text-left"
                >
                  <span className="mb-1.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[rgb(3,158,29)]/10 text-[rgb(3,158,29)] sm:mb-0 sm:h-9 sm:w-9">
                    <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-base font-bold tracking-tight text-[#142034] sm:text-xl md:text-2xl">
                      {achievement.metric}
                    </div>
                    <div className="mt-0.5 line-clamp-2 text-[10px] leading-tight text-black/50 sm:text-xs">
                      {achievement.label}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Research Centers */}
      <section className="py-14 sm:py-16">
        <div className="page-shell">
          <div className="mb-8 max-w-2xl sm:mb-10">
            <h2 className="text-2xl font-bold tracking-tight text-[#142034] sm:text-3xl">
              Research Centers
            </h2>
            <p className="mt-2 text-sm text-black/55 sm:text-base">
              Specialized groups focused on key areas of sustainable energy development.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {researchCenters.map((center) => {
              const Icon = center.icon;
              return (
                <article
                  key={center.name}
                  className="border border-black/[0.07] bg-white p-5 transition hover:border-[rgb(3,158,29)]/30 hover:shadow-[0_10px_30px_-16px_rgba(3,158,29,0.35)] sm:p-6"
                >
                  <span className="inline-flex h-10 w-10 items-center justify-center bg-[rgb(3,158,29)] text-white">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 text-lg font-semibold text-[#142034]">{center.name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-black/55">{center.description}</p>
                  <ul className="mt-4 space-y-1.5 border-t border-black/[0.06] pt-4">
                    {center.focus.map((item) => (
                      <li key={item} className="flex items-start gap-2 text-sm text-black/60">
                        <CheckCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[rgb(3,158,29)]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Projects */}
      <section className="border-y border-black/[0.06] bg-white py-14 sm:py-16">
        <div className="page-shell">
          <div className="mb-8 max-w-2xl sm:mb-10">
            <h2 className="text-2xl font-bold tracking-tight text-[#142034] sm:text-3xl">
              Active Research Projects
            </h2>
            <p className="mt-2 text-sm text-black/55 sm:text-base">
              Ongoing and completed initiatives across the centre.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {researchProjects.map((project) => (
              <article
                key={project.title}
                className="flex flex-col border border-black/[0.07] bg-[#f8faf8] p-5 transition hover:border-[rgb(3,158,29)]/25 sm:p-5"
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span
                    className={`text-[11px] font-semibold uppercase tracking-wide ${
                      project.status === 'Ongoing'
                        ? 'text-[rgb(3,158,29)]'
                        : 'text-black/45'
                    }`}
                  >
                    {project.status}
                  </span>
                  <span className="text-xs text-black/40">{project.duration}</span>
                </div>
                <h3 className="text-base font-semibold leading-snug text-[#142034]">
                  {project.title}
                </h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-black/55">
                  {project.description}
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-black/[0.06] pt-3 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-black/50">
                    <Users className="h-3.5 w-3.5" />
                    {project.researchers} researchers
                  </span>
                  <span className="font-semibold text-[rgb(3,158,29)]">{project.funding}</span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Publications */}
      <section className="py-14 sm:py-16">
        <div className="page-shell">
          <div className="mb-8 flex flex-col gap-4 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight text-[#142034] sm:text-3xl">
                Recent Publications
              </h2>
              <p className="mt-2 text-sm text-black/55 sm:text-base">
                Contributions to the global scientific community.
              </p>
            </div>
            <button
              type="button"
              onClick={() => router.push('/publications/research-categories')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[rgb(3,158,29)] transition hover:text-[rgb(2,140,25)]"
            >
              View all
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="divide-y divide-black/[0.07] border-y border-black/[0.07] bg-white">
            {publications.map((publication) => (
              <article
                key={publication.title}
                className="flex flex-col gap-2 px-4 py-4 transition hover:bg-[rgb(3,158,29)]/[0.03] sm:flex-row sm:items-start sm:justify-between sm:gap-8 sm:px-6 sm:py-5"
              >
                <div className="min-w-0 flex-1">
                  <div className="mb-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="font-medium text-[rgb(3,158,29)]">{publication.type}</span>
                    <span className="text-black/25">·</span>
                    <span className="text-black/40">{publication.year}</span>
                  </div>
                  <h3 className="text-base font-semibold leading-snug text-[#142034]">
                    {publication.title}
                  </h3>
                  <p className="mt-1 text-sm text-black/50">{publication.authors}</p>
                </div>
                <p className="shrink-0 text-sm italic text-black/40 sm:max-w-[240px] sm:text-right">
                  {publication.journal}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="pb-16 sm:pb-20">
        <div className="page-shell">
          <div className="relative overflow-hidden bg-gradient-to-br from-[#012a08] via-[rgb(3,158,29)] to-[#013d0c] px-6 py-10 text-white sm:px-10 sm:py-12">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-[0.12]"
              style={{
                backgroundImage:
                  'linear-gradient(rgba(255,255,255,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.4) 1px, transparent 1px)',
                backgroundSize: '32px 32px',
              }}
            />
            <div className="relative z-10 mx-auto max-w-2xl text-center">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Join Our Research Team
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-white/80 sm:text-base">
                Collaborate with ACE-SPED researchers and contribute to sustainable energy discovery.
              </p>
              <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={() => router.push('/contact')}
                  className="inline-flex items-center justify-center gap-2 bg-white px-6 py-3 text-sm font-semibold text-[#013d0c] transition hover:bg-white/90"
                >
                  <Mail className="h-4 w-4" />
                  Contact Us
                </button>
                <button
                  type="button"
                  onClick={() => router.push('/publications/research-categories')}
                  className="inline-flex items-center justify-center gap-2 border border-white/35 bg-white/10 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/15"
                >
                  <FileText className="h-4 w-4" />
                  View Research Opportunities
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
