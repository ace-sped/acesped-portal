"use client"

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, Users, Settings, FileText, Shield,
  LogOut, Menu, X, ChevronDown,
  Bell, User, UserPlus, GraduationCap, Newspaper, UserCircle, ClipboardList, Wallet, BarChart3, FlaskConical
} from 'lucide-react';
import { useRoleNavigation, type RoleNavItem } from '@/app/hooks/useRoleNavigation';
import { useDashboardSidebar } from '@/app/hooks/useDashboardSidebar';
import SidebarNavSkeleton from '@/app/components/shared/SidebarNavSkeleton';
import DashboardSidebarNav from '@/app/components/shared/DashboardSidebarNav';

const FALLBACK_NAVIGATION: RoleNavItem[] = [
  { name: 'Dashboard', href: '/deputy-center-leader', icon: LayoutDashboard },
  {
    name: 'Administration',
    href: '/deputy-center-leader/users',
    icon: Shield,
    children: [
      { name: 'Users', href: '/deputy-center-leader/users', icon: Users },
      { name: 'Manage Team', href: '/deputy-center-leader/team', icon: UserCircle },
      { name: 'Lecturers', href: '/deputy-center-leader/lecturers', icon: Users },
      {
        name: 'Manage Fees',
        href: '/deputy-center-leader/manage-fees',
        icon: Wallet,
        children: [
          { name: 'Acceptance Fee', href: '/deputy-center-leader/manage-fees/acceptance-fee', icon: Wallet },
          { name: 'School Fees', href: '/deputy-center-leader/manage-fees/school-fees', icon: Wallet },
          { name: 'Other Fees', href: '/deputy-center-leader/manage-fees/other-fees', icon: Wallet },
        ],
      },
    ],
  },
  {
    name: 'Admissions',
    href: '/deputy-center-leader/applicants',
    icon: ClipboardList,
    children: [
      { name: 'Applicants', href: '/deputy-center-leader/applicants', icon: UserPlus },
      { name: 'IVET Applicants', href: '/deputy-center-leader/skill-applicants', icon: ClipboardList },
      { name: 'Admission Exercise', href: '/deputy-center-leader/admission-exercise', icon: FileText },
    ],
  },
  { name: 'Students', href: '/deputy-center-leader/students', icon: GraduationCap },
  { name: 'All Students', href: '/deputy-center-leader/all-students', icon: GraduationCap },
  { name: 'Recommendations', href: '/deputy-center-leader/recommendation', icon: FileText },
  { name: 'Statement of Results', href: '/deputy-center-leader/statement-of-results', icon: FileText },
  { name: 'Manage News', href: '/deputy-center-leader/news', icon: Newspaper },
  { name: 'Laboratories', href: '/deputy-center-leader/news/laboratories', icon: FlaskConical },
  { name: 'Headline Stats', href: '/deputy-center-leader/headline-stats', icon: BarChart3 },
  { name: 'Profile', href: '/deputy-center-leader/profile', icon: User },
  { name: 'Settings', href: '/deputy-center-leader/settings', icon: Settings },
];

interface DeputyCenterLeaderLayoutProps {
  children: React.ReactNode;
  noPageScroll?: boolean;
}

interface CurrentUser {
  id: string;
  email: string;
  firstname?: string;
  surname?: string;
  avatar?: string;
  role: string;
}

export default function DeputyCenterLeaderLayout({ children, noPageScroll = false }: DeputyCenterLeaderLayoutProps) {
  const {
    sidebarOpen,
    isMobile,
    closeSidebar,
    toggleSidebar,
    onNavigate,
  } = useDashboardSidebar();
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement | null>(null);
  const pathname = usePathname();
  const { navigation, loading: loadingNav } = useRoleNavigation({
    fallback: FALLBACK_NAVIGATION,
  });

  // Fetch current user on mount
  useEffect(() => {
    const fetchCurrentUser = async () => {
      try {
        const response = await fetch('/api/auth/me');
        if (response.ok) {
          const data = await response.json();
          if (data.success && data.user) {
            setCurrentUser(data.user);
          }
        }
      } catch (error) {
        console.error('Failed to fetch current user:', error);
      } finally {
        setLoadingUser(false);
      }
    };

    fetchCurrentUser();
  }, []);

  useEffect(() => {
    setUserMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!userMenuOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (!userMenuRef.current?.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [userMenuOpen]);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      window.location.href = '/login';
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  // Generate initials from name
  const getInitials = () => {
    if (!currentUser) return 'DL';
    const first = currentUser.firstname?.[0] || '';
    const last = currentUser.surname?.[0] || '';
    return (first + last).toUpperCase() || currentUser.email[0].toUpperCase();
  };

  // Get display name
  const getDisplayName = () => {
    if (!currentUser) return 'Deputy Center Leader';
    if (currentUser.firstname && currentUser.surname) {
      return `${currentUser.firstname} ${currentUser.surname}`;
    }
    if (currentUser.firstname) return currentUser.firstname;
    return currentUser.email.split('@')[0];
  };

  return (
    <div className={`${noPageScroll ? 'h-screen overflow-hidden' : 'min-h-screen'} bg-gray-50 dark:bg-gray-900`}>
      {isMobile && sidebarOpen ? (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-[1px] md:hidden"
          onClick={closeSidebar}
          aria-hidden="true"
        />
      ) : null}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 z-40 h-[100svh] w-[min(16rem,85vw)] max-w-64 transition-transform duration-300 md:w-64 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } bg-linear-to-b from-green-900 to-emerald-900 border-r border-green-950`}
      >
        <div className="h-full flex flex-col">
          {/* Logo */}
          <div className="flex items-center justify-between gap-2 border-b border-white/20 p-4 sm:p-6">
            <Link href="/" className="flex min-w-0 items-center">
              <div className="relative shrink-0">
                <img src="/images/ace-logo.png" alt="ACE-SPED" className="h-10 w-10 rounded-full object-contain bg-white/10 ring-2 ring-white/40" />
              </div>
              <div className="ml-3 min-w-0">
                <h1 className="truncate text-lg font-bold text-white">
                  ACE Portal
                </h1>
                <p className="truncate text-xs text-green-100 font-medium">Deputy Leader</p>
              </div>
            </Link>
            <button
              type="button"
              onClick={closeSidebar}
              className="shrink-0 rounded-md p-1.5 text-white hover:bg-white/15 md:hidden"
              aria-label="Close sidebar"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto p-3">
            {loadingNav ? (
              <SidebarNavSkeleton tone="dark" count={8} />
            ) : (
              <DashboardSidebarNav
                navigation={navigation}
                pathname={pathname}
                isMobile={isMobile}
                onNavigate={onNavigate}
                rootHref="/deputy-center-leader"
              />
            )}
          </nav>

          {/* User Profile */}
          <div className="p-4 border-t border-white/20">
            <div className="flex items-center justify-between p-3 bg-white/10 rounded-lg ring-1 ring-white/20">
              <div className="flex items-center min-w-0 flex-1">
                {loadingUser ? (
                  <div className="h-8 w-8 bg-white/30 rounded-full animate-pulse" />
                ) : currentUser?.avatar ? (
                  <img
                    src={currentUser.avatar}
                    alt={getDisplayName()}
                    className="h-8 w-8 rounded-full object-cover ring-2 ring-white/50"
                  />
                ) : (
                  <div className="h-8 w-8 bg-white text-green-800 rounded-full flex items-center justify-center font-bold text-sm">
                    {getInitials()}
                  </div>
                )}
                <div className="ml-3 min-w-0 flex-1">
                  <p className="text-sm font-semibold text-white truncate">
                    {loadingUser ? '...' : getDisplayName()}
                  </p>
                  <p className="text-xs text-green-100 truncate">
                    {loadingUser ? '...' : currentUser?.email || 'deputy@aceportal.com'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="text-white/80 hover:text-white hover:bg-white/15 rounded-md p-1.5 transition-colors ml-2 flex-shrink-0"
                title="Logout"
              >
                <LogOut className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className={`min-w-0 max-w-full overflow-x-hidden transition-all duration-300 ${
        sidebarOpen && !isMobile ? 'md:ml-64' : 'ml-0'
      } ${noPageScroll ? 'h-screen flex flex-col' : ''}`}>
        {/* Top Bar */}
        <header className={`bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 z-30 ${noPageScroll ? 'shrink-0' : 'sticky top-0'}`}>
          <div className="flex items-center justify-between gap-2 px-4 sm:px-6 lg:px-8 py-3 sm:py-4">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <button
                type="button"
                onClick={toggleSidebar}
                className="hidden rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 md:inline-flex dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-gray-200"
                aria-label="Toggle sidebar"
              >
                <Menu className="h-6 w-6" />
              </button>
              <p className="truncate text-sm font-semibold text-gray-800 md:hidden dark:text-gray-100">
                ACE Portal
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              {/* Notifications */}
              <button
                type="button"
                className="relative rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-gray-200"
              >
                <Bell className="h-5 w-5 sm:h-6 sm:w-6" />
                <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-red-500" />
              </button>

              {/* User Menu */}
              <div className="relative" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((open) => !open)}
                  className="flex items-center space-x-2 rounded-lg p-2 text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
                  aria-haspopup="menu"
                  aria-expanded={userMenuOpen}
                >
                  {currentUser?.avatar ? (
                    <img
                      src={currentUser.avatar}
                      alt={getDisplayName()}
                      className="h-7 w-7 rounded-full object-cover"
                    />
                  ) : (
                    <User className="h-6 w-6" />
                  )}
                  <ChevronDown
                    className={`hidden h-4 w-4 sm:block transition-transform ${userMenuOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {userMenuOpen ? (
                  <div
                    role="menu"
                    className="absolute right-0 z-50 mt-2 w-48 overflow-hidden rounded-xl border border-[#e5f3ea] bg-white py-1 shadow-lg"
                  >
                    <Link
                      href="/deputy-center-leader/profile"
                      role="menuitem"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-[#f7fbf8]"
                    >
                      <User className="h-4 w-4 text-emerald-700" />
                      Profile
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => void handleLogout()}
                      className="flex w-full items-center gap-2 px-3 py-2.5 text-sm font-medium text-rose-700 hover:bg-rose-50"
                    >
                      <LogOut className="h-4 w-4" />
                      Logout
                    </button>
                  </div>
                ) : null}
              </div>

              <button
                type="button"
                onClick={toggleSidebar}
                className="inline-flex rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 md:hidden dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-gray-200"
                aria-label={sidebarOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={sidebarOpen}
              >
                {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main
          className={`min-w-0 max-w-full p-4 sm:px-6 sm:py-6 lg:px-8 lg:py-8 xl:px-10 ${
            noPageScroll
              ? 'flex-1 min-h-0 overflow-hidden !py-4 sm:!py-4'
              : 'min-h-screen pb-12'
          }`}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
