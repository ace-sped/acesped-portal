'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Navbar from '../../components/navbar/page';
import Footer from '../../components/footer/page';
import { 
  Microscope,
  Zap,
  Battery,
  Sun,
  Gauge,
  Cpu,
  Settings,
  FlaskConical,
  Award,
  Users,
  BookOpen,
  Target,
  CheckCircle,
  ArrowLeft,
  ArrowRight,
  MapPin,
  Phone,
  Mail,
  Calendar,
  Building2,
  Shield,
  GraduationCap,
  X,
  type LucideIcon,
} from 'lucide-react';

import PageLoader from '@/app/components/shared/PageLoader';
type HeadlineStat = {
  key: string;
  label: string;
  value: string;
};

type LaboratoryItem = {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string | null;
  color: string | null;
  image: string | null;
  equipment: string[];
  researchAreas: string[];
  capacity: string | null;
  location: string | null;
  displayOrder: number;
};

const ICON_BY_NAME: Record<string, LucideIcon> = {
  Zap,
  Sun,
  Battery,
  Gauge,
  Cpu,
  Settings,
  FlaskConical,
  Microscope,
  Building2,
};

const STAT_ICON_BY_KEY: Record<string, LucideIcon> = {
  laboratories: Building2,
  'equipment-units': Settings,
  'research-projects': Target,
  'students-enrolled': GraduationCap,
  'resource-persons': Users,
  'global-partners': Award,
};

const DEFAULT_LAB_STATS: HeadlineStat[] = [
  { key: 'laboratories', label: 'Laboratories', value: '6+' },
  { key: 'equipment-units', label: 'Equipment Units', value: '200+' },
  { key: 'research-projects', label: 'Research Projects', value: '150+' },
  { key: 'students-enrolled', label: 'Students Enrolled', value: '401+' },
];

function resolveIcon(name: string | null | undefined): LucideIcon {
  if (!name) return FlaskConical;
  return ICON_BY_NAME[name] || FlaskConical;
}

export default function LaboratoriesPage() {
  const router = useRouter();
  const [headlineStats, setHeadlineStats] = useState<HeadlineStat[]>([]);
  const [laboratories, setLaboratories] = useState<LaboratoryItem[]>([]);
  const [labsLoading, setLabsLoading] = useState(true);
  const [labsError, setLabsError] = useState<string | null>(null);
  const [selectedLab, setSelectedLab] = useState<LaboratoryItem | null>(null);

  useEffect(() => {
    const fetchHeadlineStats = async () => {
      try {
        const response = await fetch('/api/headline-stats');
        const data = await response.json();
        if (data.success && Array.isArray(data.stats)) {
          setHeadlineStats(
            data.stats.map((stat: { key: string; label: string; value: string }) => ({
              key: stat.key,
              label: stat.label,
              value: stat.value,
            }))
          );
        }
      } catch (error) {
        console.error('Error fetching headline stats:', error);
      }
    };

    const fetchLaboratories = async () => {
      setLabsLoading(true);
      setLabsError(null);
      try {
        const response = await fetch('/api/laboratories');
        const data = await response.json();
        if (!response.ok || !data.success) {
          throw new Error(data.message || 'Failed to load laboratories');
        }
        setLaboratories(Array.isArray(data.laboratories) ? data.laboratories : []);
      } catch (error) {
        console.error('Error fetching laboratories:', error);
        setLaboratories([]);
        setLabsError(
          error instanceof Error ? error.message : 'Failed to load laboratories'
        );
      } finally {
        setLabsLoading(false);
      }
    };

    void fetchHeadlineStats();
    void fetchLaboratories();
  }, []);

  const facilities = [
    {
      title: 'Safety & Security',
      description:
        'All laboratories are equipped with modern safety systems, emergency protocols, and 24/7 security monitoring.',
      icon: Shield,
      color: 'from-red-500 to-pink-500',
    },
    {
      title: 'Accessibility',
      description:
        'Laboratories are accessible to students, researchers, and faculty with flexible scheduling and booking systems.',
      icon: Users,
      color: 'from-blue-500 to-cyan-500',
    },
    {
      title: 'Modern Equipment',
      description:
        'State-of-the-art equipment and instruments maintained to international standards for accurate research.',
      icon: Award,
      color: 'from-green-500 to-emerald-500',
    },
    {
      title: 'Expert Support',
      description:
        'Dedicated technical staff and faculty members available to assist with experiments and research projects.',
      icon: BookOpen,
      color: 'from-purple-500 to-pink-500',
    },
  ];

  const stats = useMemo(() => {
    const byKey = new Map(headlineStats.map((stat) => [stat.key, stat]));

    return DEFAULT_LAB_STATS.map((fallback) => {
      const fromDb = byKey.get(fallback.key);
      const value =
        fallback.key === 'laboratories' && laboratories.length > 0
          ? `${laboratories.length}+`
          : fromDb?.value || fallback.value;

      return {
        key: fallback.key,
        label: fromDb?.label || fallback.label,
        value: fromDb?.value && fallback.key !== 'laboratories' ? fromDb.value : value,
        icon: STAT_ICON_BY_KEY[fallback.key] || Users,
      };
    });
  }, [headlineStats, laboratories.length]);

  return (
    <>
      <Navbar />
      
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <section className="relative flex min-h-[50vh] flex-col items-center justify-center bg-gradient-to-br from-green-900 to-emerald-900 py-16 text-white">
          <div className="page-shell w-full">
            <div className="mx-auto max-w-4xl text-center">
              <button
                type="button"
                onClick={() => router.push('/about')}
                className="mb-6 inline-flex items-center text-sm text-white/80 transition-colors hover:text-white sm:mb-8 sm:text-base"
              >
                <ArrowLeft className="mr-2 h-4 w-4 sm:h-5 sm:w-5" />
                Back to About
              </button>
              <h1 className="mb-4 text-3xl font-bold break-words sm:mb-6 sm:text-4xl md:text-5xl lg:text-6xl">
                Our Laboratories
              </h1>
              <p className="mx-auto max-w-3xl px-2 text-base text-green-100 sm:text-lg lg:text-xl">
                World-class research facilities equipped for sustainable power and energy innovation
              </p>
            </div>
          </div>
        </section>

        <section className="relative z-10 -mt-6 py-0 sm:-mt-8">
          <div className="page-shell">
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {stats.map((stat) => {
                const Icon = stat.icon;
                return (
                  <div
                    key={stat.key}
                    className="rounded-lg border border-gray-200 bg-white p-3 text-center shadow-lg sm:p-4 dark:border-gray-700 dark:bg-gray-800"
                  >
                    <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-green-100 sm:h-10 sm:w-10 dark:bg-green-900">
                      <Icon className="h-4 w-4 text-green-600 sm:h-5 sm:w-5 dark:text-green-400" />
                    </div>
                    <p className="mb-0.5 text-lg font-bold text-gray-900 sm:text-xl dark:text-white">
                      {stat.value}
                    </p>
                    <p className="text-[10px] leading-tight break-words text-gray-600 sm:text-xs dark:text-gray-400">
                      {stat.label}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="bg-gray-50 pt-12 pb-8 dark:bg-gray-900">
          <div className="page-shell">
            <div className="text-center">
              <h2 className="mb-4 text-3xl font-bold text-gray-900 md:text-4xl dark:text-white">
                Our Laboratory Facilities
              </h2>
              <p className="mx-auto max-w-3xl text-lg text-gray-600 dark:text-gray-400">
                ACE-SPED houses world-class laboratories designed to support cutting-edge research 
                and development across all thematic areas of sustainable power and energy. Our
                facilities are equipped with modern equipment and staffed by experienced researchers
                and technicians.
              </p>
            </div>
          </div>
        </section>

        <section className="bg-white py-12 sm:py-16 dark:bg-gray-800">
          <div className="page-shell">
            {labsLoading ? (
              <div className="flex items-center justify-center py-16">
                <PageLoader label="Loading laboratories…" />
              </div>
            ) : labsError ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-6 py-10 text-center text-rose-700 dark:border-rose-900/40 dark:bg-rose-900/20 dark:text-rose-300">
                {labsError}
              </div>
            ) : laboratories.length === 0 ? (
              <div className="rounded-xl border border-gray-200 bg-gray-50 px-6 py-16 text-center text-gray-500 dark:border-gray-700 dark:bg-gray-900">
                <FlaskConical className="mx-auto mb-3 h-8 w-8 text-green-600" />
                No laboratories are published yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                {laboratories.map((lab) => {
                  const Icon = resolveIcon(lab.icon);
                  const color = lab.color || 'from-green-500 to-emerald-500';
                  const imageSrc = lab.image || '/images/lab.jpg';

                return (
                    <article
                      key={lab.id}
                      className="group flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:border-gray-700 dark:bg-gray-900"
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-gray-100 dark:bg-gray-800">
                            <Image
                          src={imageSrc}
                              alt={lab.name}
                              fill
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                          sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
                          unoptimized={imageSrc.startsWith('data:')}
                        />
                        <div className={`absolute top-3 left-3 inline-flex rounded-lg bg-gradient-to-br p-2 shadow-md ${color}`}>
                          <Icon className="h-4 w-4 text-white" />
                        </div>
                              </div>

                      <div className="flex flex-1 flex-col p-5">
                        <h3 className="mb-3 text-lg font-bold leading-snug text-gray-900 dark:text-white">
                                {lab.name}
                              </h3>

                        <div className="mb-4 space-y-2 text-sm text-gray-600 dark:text-gray-400">
                          <div className="flex items-start gap-2">
                            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />
                            <span>{lab.location || 'Location TBA'}</span>
                            </div>
                          <div className="flex items-start gap-2">
                            <Users className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />
                            <span>
                              {lab.capacity
                                ? `Capacity: ${lab.capacity}`
                                : 'Capacity TBA'}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setSelectedLab(lab)}
                          className="mt-auto inline-flex w-full items-center justify-center gap-1.5 px-1 py-2 text-sm font-bold text-green-700 transition-all hover:gap-2 hover:text-green-800 dark:text-green-400 dark:hover:text-green-300"
                        >
                          View Details
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
                              </div>
        </section>

        {selectedLab ? (
          <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 p-4">
            <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl dark:bg-gray-800">
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-gray-100">
                <Image
                  src={selectedLab.image || '/images/lab.jpg'}
                  alt={selectedLab.name}
                  fill
                  className="object-cover"
                  sizes="672px"
                  unoptimized={(selectedLab.image || '').startsWith('data:')}
                />
                <button
                  type="button"
                  onClick={() => setSelectedLab(null)}
                  className="absolute top-3 right-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/70"
                  aria-label="Close"
                >
                  <X className="h-5 w-5" />
                </button>
                              </div>

              <div className="space-y-5 p-6">
                <div>
                  <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
                    {selectedLab.name}
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-4 text-sm text-gray-600 dark:text-gray-400">
                    {selectedLab.location ? (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-green-600" />
                        {selectedLab.location}
                      </span>
                    ) : null}
                    {selectedLab.capacity ? (
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="h-4 w-4 text-green-600" />
                        Capacity: {selectedLab.capacity}
                      </span>
                    ) : null}
                            </div>
                          </div>

                {selectedLab.description ? (
                  <p className="text-sm leading-relaxed text-gray-600 dark:text-gray-300">
                    {selectedLab.description}
                  </p>
                ) : null}

                <div>
                  <h4 className="mb-3 flex items-center text-base font-semibold text-gray-900 dark:text-white">
                    <Settings className="mr-2 h-5 w-5 text-green-600" />
                    Laboratory Equipment
                            </h4>
                  {selectedLab.equipment.length > 0 ? (
                    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {selectedLab.equipment.map((item) => (
                        <li
                          key={item}
                          className="flex items-start rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 text-sm text-gray-700 dark:border-gray-700 dark:bg-gray-900/40 dark:text-gray-300"
                        >
                          <CheckCircle className="mt-0.5 mr-2 h-4 w-4 shrink-0 text-green-600" />
                                  {item}
                        </li>
                              ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-gray-500">No equipment listed yet.</p>
                  )}
                          </div>

                {selectedLab.researchAreas.length > 0 ? (
                          <div>
                    <h4 className="mb-3 flex items-center text-base font-semibold text-gray-900 dark:text-white">
                      <Target className="mr-2 h-5 w-5 text-green-600" />
                              Research Areas
                            </h4>
                            <div className="flex flex-wrap gap-2">
                      {selectedLab.researchAreas.map((area) => (
                                <span
                          key={area}
                          className="rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700 dark:bg-green-900/20 dark:text-green-300"
                                >
                                  {area}
                                </span>
                              ))}
                            </div>
                          </div>
                ) : null}

                <div className="flex justify-end border-t border-gray-100 pt-4 dark:border-gray-700">
                  <button
                    type="button"
                    onClick={() => setSelectedLab(null)}
                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
                  >
                    Close
                  </button>
                    </div>
                  </div>
            </div>
          </div>
        ) : null}

        <section className="bg-gradient-to-br from-green-50 to-emerald-50 py-16 dark:from-green-900/20 dark:to-emerald-900/20">
          <div className="page-shell">
            <div className="mb-12 text-center">
              <h2 className="mb-4 text-3xl font-bold text-gray-900 md:text-4xl dark:text-white">
                Laboratory Features & Services
              </h2>
              <p className="mx-auto max-w-3xl text-lg text-gray-600 dark:text-gray-400">
                Our laboratories are designed to provide the best possible environment for research, 
                learning, and innovation.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
              {facilities.map((facility) => {
                const Icon = facility.icon;
                return (
                  <div
                    key={facility.title}
                    className="rounded-xl bg-white p-6 shadow-lg transition-all duration-300 hover:shadow-xl dark:bg-gray-800"
                  >
                    <div
                      className={`mb-4 inline-flex rounded-lg bg-gradient-to-br p-3 ${facility.color}`}
                    >
                      <Icon className="h-6 w-6 text-white" />
                    </div>
                    <h3 className="mb-2 text-xl font-bold text-gray-900 dark:text-white">
                      {facility.title}
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {facility.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="bg-white py-16 dark:bg-gray-800">
          <div className="page-shell">
            <div className="rounded-2xl bg-gradient-to-br from-green-900 to-emerald-900 p-8 text-white md:p-12">
              <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-2">
                <div>
                  <h2 className="mb-4 text-3xl font-bold md:text-4xl">
                    Laboratory Access & Booking
                  </h2>
                  <p className="mb-6 text-lg text-green-100">
                    Our laboratories are available for use by students, researchers, and faculty
                    members. Book your slot in advance to ensure availability.
                  </p>
                  <div className="space-y-4">
                    <div className="flex items-start gap-3">
                      <Calendar className="mt-1 h-5 w-5 shrink-0 text-green-300" />
                      <div>
                        <h4 className="mb-1 font-semibold">Operating Hours</h4>
                        <p className="text-sm text-green-100">Monday - Friday: 8:00 AM - 6:00 PM</p>
                        <p className="text-sm text-green-100">Saturday: 9:00 AM - 2:00 PM</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Users className="mt-1 h-5 w-5 shrink-0 text-green-300" />
                      <div>
                        <h4 className="mb-1 font-semibold">Access Requirements</h4>
                        <p className="text-sm text-green-100">
                          Valid student ID or staff identification required
                        </p>
                        <p className="text-sm text-green-100">
                          Safety training certification for certain laboratories
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="rounded-xl bg-white/10 p-6 backdrop-blur-sm">
                  <h3 className="mb-4 text-xl font-bold">Contact Laboratory Services</h3>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <Phone className="h-5 w-5 shrink-0 text-green-300" />
                      <span>+234 803 923 3432</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Mail className="h-5 w-5 shrink-0 text-green-300" />
                      <span>labs@acespedunn.edu.ng</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <MapPin className="h-5 w-5 shrink-0 text-green-300" />
                      <span>ACE-SPED Building, UNN Campus</span>
                    </div>
                  </div>
                  <button
                    onClick={() => router.push('/application')}
                    className="mt-6 inline-flex w-full items-center justify-center rounded-lg bg-white px-6 py-3 font-semibold text-green-600 transition-colors hover:bg-gray-100"
                  >
                    Request Laboratory Access
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-gray-50 py-16 dark:bg-gray-900">
          <div className="page-shell text-center">
            <h2 className="mb-4 text-3xl font-bold text-gray-900 md:text-4xl dark:text-white">
              Ready to Conduct Research?
            </h2>
            <p className="mb-8 text-xl text-gray-600 dark:text-gray-400">
              Join our research community and leverage our world-class laboratory facilities for
              your innovative projects.
            </p>
            <div className="flex flex-col justify-center gap-4 sm:flex-row">
              <button
                onClick={() => router.push('/application')}
                className="inline-flex items-center justify-center rounded-lg bg-green-600 px-8 py-3 font-semibold text-white transition-colors hover:bg-green-700"
              >
                Apply for Admission
                <ArrowRight className="ml-2 h-5 w-5" />
              </button>
              <button
                onClick={() => router.push('/research')}
                className="inline-flex items-center justify-center rounded-lg border-2 border-green-600 px-8 py-3 font-semibold text-green-600 transition-colors hover:bg-green-50 dark:hover:bg-green-900/20"
              >
                Explore Research
                <Microscope className="ml-2 h-5 w-5" />
              </button>
            </div>
          </div>
        </section>
      </div>

      <Footer />
    </>
  );
}
