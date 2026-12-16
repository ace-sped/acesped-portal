'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  Settings,
  FileText,
  Activity,
  LogOut,
  Menu,
  X,
  Bell,
  Search,
  User,
  BookOpen,
  GraduationCap,
  Newspaper,
  ClipboardList,
  ArrowRightLeft,
  Youtube,
} from 'lucide-react';
import { useRoleNavigation, type RoleNavItem } from '@/app/hooks/useRoleNavigation';
import SidebarNavSkeleton from '@/app/components/shared/SidebarNavSkeleton';
import DashboardSidebarNav from '@/app/components/shared/DashboardSidebarNav';
import { useDashboardSidebar } from '@/app/hooks/useDashboardSidebar';

interface RoleLayoutProps {
  children: React.ReactNode;
  rolePath: string;
  roleDisplayName: string;
  roleColor: string;
}

interface CurrentUser {
  id: string;
  email: string;
  firstname?: string;
  surname?: string;
  avatar?: string;
  role: string;
}

function buildFallbackNavigation(rolePath: string): RoleNavItem[] {
  if (rolePath === 'academic-program-coordinator') {
    return [
      { name: 'Dashboard', href: `/${rolePath}`, icon: LayoutDashboard },
      { name: 'Programs', href: `/${rolePath}/programs`, icon: BookOpen },
      { name: 'Courses', href: `/${rolePath}/courses`, icon: BookOpen },
      { name: 'Students', href: `/${rolePath}/students`, icon: Users },
      { name: 'Lecturers', href: `/${rolePath}/lecturers`, icon: Users },
      { name: 'Thesis', href: `/${rolePath}/thesis`, icon: GraduationCap },
      { name: 'Results', href: `/${rolePath}/results`, icon: Activity },
      { name: 'Financials', href: `/${rolePath}/financials`, icon: ClipboardList },
      { name: 'Manage Session', href: `/${rolePath}/sessions`, icon: ArrowRightLeft },
      { name: 'Settings', href: `/${rolePath}/settings`, icon: Settings },
    ];
  }

  const items: RoleNavItem[] = [
    { name: 'Dashboard', href: `/${rolePath}`, icon: LayoutDashboard },
    { name: 'Profile', href: `/${rolePath}/profile`, icon: User },
  ];

  if (rolePath === 'lecturer') {
    items.splice(1, 0, { name: 'My Courses', href: `/${rolePath}/courses`, icon: BookOpen });
  }
  if (rolePath === 'head-of-innovation') {
    items.splice(1, 0, {
      name: 'Manage Projects',
      href: `/${rolePath}/projects`,
      icon: BookOpen,
    });
  }
  if (rolePath === 'ict') {
    items.splice(
      1,
      0,
      { name: 'DLIs', href: `/${rolePath}/dlis`, icon: FileText },
      { name: 'Manage News', href: `/${rolePath}/news`, icon: Newspaper },
      { name: 'Manage Youtube', href: `/${rolePath}/youtube`, icon: Youtube },
      { name: 'Manage Hero', href: `/${rolePath}/hero`, icon: BookOpen }
    );
  }
  if (rolePath === 'head-of-program') {
    items.splice(
      1,
      0,
      { name: 'Lecturers', href: `/${rolePath}/lecturers`, icon: Users },
      { name: 'Courses', href: `/${rolePath}/courses`, icon: BookOpen },
      { name: 'Students', href: `/${rolePath}/students`, icon: Users },
      { name: 'Results', href: `/${rolePath}/results`, icon: Activity },
      {
        name: 'Allocate Courses',
        href: `/${rolePath}/allocate-courses`,
        icon: BookOpen,
      }
    );
  }

  return items;
}

function applyRoleExtras(rolePath: string, items: RoleNavItem[]): RoleNavItem[] {
  const navItems = [...items];
  const ensure = (
    name: string,
    href: string,
    icon: RoleNavItem['icon'],
    afterName?: string
  ) => {
    if (navItems.some((item) => item.name === name)) return;
    const afterIndex = afterName
      ? navItems.findIndex((item) => item.name === afterName)
      : -1;
    const insertIndex = afterIndex >= 0 ? afterIndex + 1 : Math.min(1, navItems.length);
    navItems.splice(insertIndex, 0, { name, href, icon });
  };

  if (rolePath === 'lecturer') {
    ensure('My Courses', `/${rolePath}/courses`, BookOpen, 'Dashboard');
  }
  if (rolePath === 'head-of-program') {
    ensure('Lecturers', `/${rolePath}/lecturers`, Users, 'Dashboard');
    ensure('Courses', `/${rolePath}/courses`, BookOpen, 'Lecturers');
    ensure('Students', `/${rolePath}/students`, Users, 'Courses');
    ensure('Results', `/${rolePath}/results`, Activity, 'Students');
    ensure('Allocate Courses', `/${rolePath}/allocate-courses`, BookOpen, 'Results');
  }
  if (rolePath === 'head-of-innovation') {
    ensure('Manage Projects', `/${rolePath}/projects`, BookOpen, 'Dashboard');
  }
  if (rolePath === 'ict') {
    ensure('DLIs', `/${rolePath}/dlis`, FileText, 'Dashboard');
    ensure('Manage News', `/${rolePath}/news`, Newspaper, 'DLIs');
    ensure('Manage Youtube', `/${rolePath}/youtube`, Youtube, 'Manage News');
    ensure('Manage Hero', `/${rolePath}/hero`, BookOpen, 'Manage Youtube');
  }
  return navItems;
}

export default function RoleLayout({
  children,
  rolePath,
  roleDisplayName,
}: RoleLayoutProps) {
  const {
    sidebarOpen,
    isMobile,
    closeSidebar,
    toggleSidebar,
    onNavigate: closeNavOnNavigate,
  } = useDashboardSidebar();
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const pathname = usePathname();
  const keepMenuHierarchy = rolePath === 'data-scientist';
  const fallbackNavigation = useMemo(() => buildFallbackNavigation(rolePath), [rolePath]);
  const { navigation: dbNavigation, fromDatabase, loading: loadingNav } = useRoleNavigation({
    fallback: fallbackNavigation,
    // Data Scientist keeps App Roles MENU → submenu structure.
    flattenMenus: !keepMenuHierarchy,
  });
  const navigation = useMemo(
    () => (fromDatabase ? dbNavigation : applyRoleExtras(rolePath, fallbackNavigation)),
    [rolePath, fromDatabase, dbNavigation, fallbackNavigation]
  );

  useEffect(() => {
    const fetchCurrentUser = async () => {
      try {
        const userResponse = await fetch('/api/auth/me');
        if (userResponse.ok) {
          const userData = await userResponse.json();
          if (userData.success && userData.user) {
            setCurrentUser(userData.user);
          }
        }
      } catch (error) {
        console.error('Failed to fetch current user:', error);
      } finally {
        setLoadingUser(false);
      }
    };

    void fetchCurrentUser();
  }, []);

  const getInitials = () => {
    if (!currentUser) {
      return roleDisplayName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
    }
    const first = currentUser.firstname?.[0] || '';
    const last = currentUser.surname?.[0] || '';
    return (first + last).toUpperCase() || currentUser.email[0].toUpperCase();
  };

  const getDisplayName = () => {
    if (!currentUser) return roleDisplayName;
    if (currentUser.firstname && currentUser.surname) {
      return `${currentUser.firstname} ${currentUser.surname}`;
    }
    if (currentUser.firstname) return currentUser.firstname;
    return currentUser.email.split('@')[0];
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {isMobile && sidebarOpen ? (
        <div
          className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-[1px] md:hidden"
          onClick={closeSidebar}
          aria-hidden="true"
        />
      ) : null}

      <aside
        className={`fixed top-0 left-0 z-[80] h-[100svh] w-[min(16rem,85vw)] max-w-64 transition-transform duration-300 md:w-64 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } border-r border-green-950 bg-linear-to-b from-green-900 to-emerald-900`}
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between gap-2 border-b border-white/20 p-4 sm:p-6">
            <Link href="/" className="flex min-w-0 items-center">
              <div className="relative shrink-0">
                <img
                  src="/images/ace-logo.png"
                  alt="ACE-SPED"
                  className="h-10 w-10 rounded-full bg-white/10 object-contain ring-2 ring-white/40"
                />
              </div>
              <div className="ml-3 min-w-0">
                <h1 className="truncate text-lg font-bold text-white">ACE Portal</h1>
                <p className="truncate text-xs font-medium text-green-100">{roleDisplayName}</p>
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

          <nav className="flex-1 overflow-y-auto p-4">
            {loadingNav ? (
              <SidebarNavSkeleton tone="dark" count={7} />
            ) : (
              <DashboardSidebarNav
                navigation={navigation}
                pathname={pathname}
                isMobile={isMobile}
                onNavigate={closeNavOnNavigate}
                rootHref={`/${rolePath}`}
              />
            )}
          </nav>

          <div className="border-t border-white/20 p-4">
            <div className="flex items-center justify-between rounded-lg bg-white/10 p-3 ring-1 ring-white/20">
              <div className="flex min-w-0 flex-1 items-center">
                {loadingUser ? (
                  <div className="h-8 w-8 animate-pulse rounded-full bg-white/30" />
                ) : currentUser?.avatar ? (
                  <img
                    src={currentUser.avatar}
                    alt={getDisplayName()}
                    className="h-8 w-8 rounded-full object-cover ring-2 ring-white/50"
                  />
                ) : (
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-sm font-bold text-green-800">
                    {getInitials()}
                  </div>
                )}
                <div className="ml-3 min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-white">
                    {loadingUser ? '...' : getDisplayName()}
                  </p>
                  <p className="truncate text-xs text-green-100">
                    {loadingUser ? '...' : currentUser?.email || ''}
                  </p>
                </div>
              </div>
              <button
                onClick={async () => {
                  try {
                    await fetch('/api/auth/logout', { method: 'POST' });
                    window.location.href = '/login';
                  } catch (error) {
                    console.error('Logout failed:', error);
                  }
                }}
                className="ml-2 shrink-0 rounded-md p-1.5 text-white/80 transition-colors hover:bg-white/15 hover:text-white"
                title="Logout"
              >
                <LogOut className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      <div
        className={`relative z-0 min-w-0 max-w-full overflow-x-hidden transition-all duration-300 ${
          sidebarOpen && !isMobile ? 'md:ml-64' : 'ml-0'
        }`}
      >
        <header className="sticky top-0 z-10 border-b border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800">
          <div className="flex items-center justify-between gap-2 px-4 py-3 sm:px-6 sm:py-4 lg:px-8">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <button
                type="button"
                onClick={toggleSidebar}
                className="hidden rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 md:inline-flex dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-gray-200"
                aria-label="Toggle sidebar"
              >
                  <Menu className="h-6 w-6" />
              </button>

              <div className="relative hidden min-w-0 max-w-md flex-1 md:block">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search..."
                  className="w-full max-w-xs rounded-lg border border-gray-200 bg-gray-50 py-2 pr-4 pl-10 text-sm text-gray-900 placeholder-gray-400 outline-none focus:ring-2 focus:ring-emerald-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                />
              </div>
              <p className="truncate text-sm font-semibold text-gray-800 md:hidden dark:text-gray-100">
                ACE Portal
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              <button className="relative rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-gray-200">
                <Bell className="h-5 w-5" />
                <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-red-500"></span>
              </button>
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

        <main className="min-w-0 max-w-full p-4 pb-10 sm:px-6 sm:py-6 lg:px-8 lg:py-8 xl:px-10">
          {children}
        </main>
      </div>
    </div>
  );
}
