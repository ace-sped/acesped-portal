'use client'

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { 
  GraduationCap, Microscope, Lightbulb, Briefcase, ArrowRight,
  Users, Award, BookOpen, Globe
} from 'lucide-react';
import PageLoader from '@/app/components/shared/PageLoader';
import Navbar from '../components/navbar/page';
import Footer from '../components/footer/page';
import LoadErrorModal from '../components/LoadErrorModal';
import { getFriendlyErrorMessage } from '@/lib/friendly-error';
import labImage from '@/public/images/lab.jpg';

const STAT_ICON_BY_KEY: Record<string, typeof GraduationCap> = {
  'students-enrolled': GraduationCap,
  'resource-persons': Users,
  'research-projects': Microscope,
  'global-partners': Globe,
};

const FALLBACK_ACHIEVEMENTS = [
  { key: 'students-enrolled', metric: '401+', label: 'Students Enrolled', icon: GraduationCap },
  { key: 'resource-persons', metric: '105+', label: 'Resource Persons', icon: Users },
  { key: 'research-projects', metric: '200+', label: 'Research Projects', icon: Microscope },
  { key: 'global-partners', metric: '20+', label: 'Global Partners', icon: Globe },
];

// Icon mapping function
const getIconComponent = (iconName: string | null) => {
  const iconMap: { [key: string]: React.ComponentType<any> } = {
    'GraduationCap': GraduationCap,
    'Microscope': Microscope,
    'Briefcase': Briefcase,
    'Lightbulb': Lightbulb,
    'BookOpen': BookOpen,
  };
  return iconMap[iconName || ''] || GraduationCap;
};

export default function ServicesPage() {
  const router = useRouter();
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [headlineStats, setHeadlineStats] = useState<
    { key: string; metric: string; label: string }[]
  >([]);

  useEffect(() => {
    fetchServices();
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
      } catch (err) {
        console.error('Error fetching headline stats:', err);
      }
    };
    void fetchHeadlineStats();
  }, []);

  const fetchServices = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch('/api/services');
      
      if (!response.ok) {
        let errorMessage = `Failed to fetch services: ${response.status} ${response.statusText}`;
        try {
          const errorData = await response.json();
          errorMessage = errorData.message || errorMessage;
        } catch {
          // If response is not JSON, use the default error message
        }
        setError(getFriendlyErrorMessage(errorMessage, 'Unable to load services. Please try again.'));
        return;
      }
      
      const data = await response.json();
      
      if (data.success) {
        setServices(data.services || []);
      } else {
        setError(getFriendlyErrorMessage(data.message, 'Unable to load services. Please try again.'));
      }
    } catch (err) {
      console.error('Error fetching services:', err);
      setError(getFriendlyErrorMessage(err, 'Unable to load services. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const achievements =
    headlineStats.length > 0
      ? headlineStats.map((stat) => ({
          key: stat.key,
          metric: stat.metric,
          label: stat.label,
          icon: STAT_ICON_BY_KEY[stat.key] || Award,
        }))
      : FALLBACK_ACHIEVEMENTS;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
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
              ACE-SPED Services
            </p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
              Our Services
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base">
              Discover world-class services designed to prepare you for success in sustainable power
              and energy development.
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

      {/* Services Grid */}
      <section className="py-8 sm:py-12 lg:py-16 bg-gray-50 dark:bg-gray-900">
        <div className="page-shell">
          {loading ? (
            <div className="py-8 sm:py-12">
              <div className="flex flex-col items-center justify-center">
                <PageLoader />
                <p className="text-gray-600 dark:text-gray-400 text-base">Loading services...</p>
                <p className="text-gray-500 dark:text-gray-500 text-xs mt-1.5">Please wait while we fetch the latest services</p>
              </div>
              {/* Skeleton loaders */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 mt-8">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="bg-white dark:bg-gray-800 rounded-xl p-4 sm:p-5 border border-gray-200 dark:border-gray-700 animate-pulse">
                    <div className="flex items-center mb-4">
                      <div className="w-11 h-11 bg-gray-200 dark:bg-gray-700 rounded-lg mr-3 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded mb-2 w-3/4" />
                        <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded" />
                      <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-5/6" />
                      <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-4/6" />
                    </div>
                    <div className="flex items-center justify-between mt-4">
                      <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-20" />
                      <div className="h-7 bg-gray-200 dark:bg-gray-700 rounded w-16" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : error ? (
            <div className="text-center py-16">
              <p className="text-gray-600 dark:text-gray-400">Services are temporarily unavailable.</p>
            </div>
          ) : services.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-600 dark:text-gray-400">No services available at the moment.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
              {services.map((service) => {
                const Icon = getIconComponent(service.icon);
                const color = service.color || 'from-green-500 to-emerald-500';
                return (
                  <div
                    key={service.id}
                    className="group relative bg-white dark:bg-gray-800 rounded-xl p-4 sm:p-5 hover:shadow-lg transition-all duration-300 hover:-translate-y-1 overflow-hidden border border-gray-200 dark:border-gray-700"
                  >
                    <div className={`absolute top-0 right-0 w-20 h-20 sm:w-24 sm:h-24 bg-gradient-to-br ${color} rounded-full blur-2xl opacity-15 group-hover:opacity-25 transition-opacity`} />
                    
                    <div className="relative">
                      <div className={`inline-flex p-2 sm:p-2.5 bg-gradient-to-br ${color} rounded-lg mb-3 shadow-md`}>
                        <Icon className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                      </div>

                      <h3 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white mb-1.5 break-words leading-snug">
                        {service.title}
                      </h3>

                      {service.subtitle && (
                        <p className="text-xs sm:text-sm text-gray-700 dark:text-gray-300 mb-2 font-medium break-words leading-snug">
                          {service.subtitle}
                        </p>
                      )}

                      <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mb-3 line-clamp-2 sm:line-clamp-3 break-words leading-relaxed">
                        {service.description}
                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-gray-100 dark:border-gray-700/80">
                        <span className="text-[11px] sm:text-xs text-gray-500 dark:text-gray-500 break-words">
                          {service.totalCourses || 0} {service.totalCourses === 1 ? 'course' : 'courses'}
                        </span>
                        <button 
                          type="button"
                          onClick={() => router.push(`/services/${service.slug}`)}
                          className="text-green-600 dark:text-green-400 font-semibold inline-flex items-center gap-0.5 text-xs sm:text-sm hover:gap-1 transition-all"
                        >
                          Explore
                          <ArrowRight className="h-3 w-3 sm:h-3.5 sm:w-3.5 group-hover:translate-x-0.5 transition-transform" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Call to Action */}
      <section className="py-12 sm:py-16 lg:py-20 bg-gradient-to-r from-green-900 to-emerald-900 text-white">
        <div className="page-shell text-center">
          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold mb-4 sm:mb-6 break-words">
            Ready to Transform Your Future?
          </h2>
          <p className="text-base sm:text-lg lg:text-xl text-green-100 mb-8 sm:mb-12 leading-relaxed break-words">
            Join ACE-SPED and be part of sustainable solutions for Africa's developmental challenges
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
            <button 
              onClick={() => router.push('/application')}
              className="w-full sm:w-auto px-6 sm:px-8 py-3 sm:py-4 bg-white text-green-800 rounded-xl font-semibold text-base sm:text-lg hover:shadow-2xl hover:scale-105 transition-all duration-200 flex items-center justify-center group"
            >
              Apply for Admission
              <ArrowRight className="ml-2 h-4 w-4 sm:h-5 sm:w-5 group-hover:translate-x-1 transition-transform" />
            </button>
            <button 
              onClick={() => router.push('/')}
              className="w-full sm:w-auto px-6 sm:px-8 py-3 sm:py-4 bg-transparent border-2 border-white text-white rounded-xl font-semibold text-base sm:text-lg hover:bg-white hover:text-green-800 transition-all duration-200"
            >
              Back to Home
            </button>
          </div>
        </div>
      </section>

      <Footer />

      <LoadErrorModal
        open={!!error}
        title="Unable to Load Services"
        error={error}
        onClose={() => setError(null)}
        onRetry={() => {
          setError(null);
          fetchServices();
        }}
        secondaryLabel="Go to Home"
        onSecondary={() => router.push('/')}
      />
    </div>
  );
}

