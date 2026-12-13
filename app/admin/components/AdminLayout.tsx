"use client"

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, Users, Shield, Settings, FileText,
  LogOut, Menu, X, ChevronDown,
  Bell, Search, User, UserPlus, BookOpen, GraduationCap, Newspaper, UserCircle, ClipboardList, Share, Youtube, Key, Mail, Blocks, Image as ImageIcon, Wallet, ArrowRightLeft
} from 'lucide-react';
import { useRoleNavigation, type RoleNavItem } from '@/app/hooks/useRoleNavigation';
import { useDashboardSidebar } from '@/app/hooks/useDashboardSidebar';
import SidebarNavSkeleton from '@/app/components/shared/SidebarNavSkeleton';
import DashboardSidebarNav from '@/app/components/shared/DashboardSidebarNav';

const ACADEMICS_NAV: RoleNavItem = {
  name: 'Academics',
  href: '/admin/services',
  icon: GraduationCap,
  children: [
    { name: 'Manage Services', href: '/admin/services', icon: BookOpen },
    { name: 'Manage Session', href: '/admin/services/manage-session', icon: ArrowRightLeft },
    { name: 'Manage Programs', href: '/admin/programs', icon: GraduationCap },
    { name: 'Manage Courses', href: '/admin/courses', icon: BookOpen },
  ],
};

const ALL_SETTINGS_NAV: RoleNavItem = {
  name: 'All Settings',
  href: '/admin/news',
  icon: Settings,
  children: [
    { name: 'Profile', href: '/admin/profile', icon: User },
    { name: 'Publications', href: '/admin/publications', icon: FileText },
    { name: 'News Settings', href: '/admin/news', icon: Newspaper },
    { name: 'Fees Settings', href: '/admin/news/fees-settings', icon: Wallet },
    { name: 'Hero Settings', href: '/admin/hero', icon: ImageIcon },
    { name: 'Auto email Responses', href: '/admin/email-messages', icon: Mail },
    { name: 'YouTube Settings', href: '/admin/youtube', icon: Youtube },
    { name: 'Access Codes', href: '/admin/access-codes', icon: Key },
  ],
};

const FALLBACK_NAVIGATION: RoleNavItem[] = [
  { name: 'Dashboard', href: '/admin', icon: LayoutDashboard },
  {
    name: 'Administration',
    href: '/admin/users',
    icon: Shield,
    children: [
      { name: 'Users', href: '/admin/users', icon: Users },
      { name: 'Manage Team', href: '/admin/team', icon: UserCircle },
      { name: 'Lecturers', href: '/admin/lecturers', icon: Users },
    ],
  },
  {
    name: 'Admissions',
    href: '/admin/applicants',
    icon: ClipboardList,
    children: [
      { name: 'Applicants', href: '/admin/applicants', icon: UserPlus },
      { name: 'IVET Applicants', href: '/admin/skill-applicants', icon: ClipboardList },
      { name: 'Admission Exercise', href: '/admin/admission-exercise', icon: FileText },
    ],
  },
  ACADEMICS_NAV,
  {
    name: 'App Features',
    href: '/admin/app-features',
    icon: Blocks,
    children: [
      { name: 'App Features', href: '/admin/app-features', icon: Blocks },
      { name: 'App Roles', href: '/admin/app-roles', icon: Shield },
    ],
  },
  ALL_SETTINGS_NAV,
  { name: 'Share Docs', href: '/admin/share-docs', icon: Share },
  { name: 'Reports', href: '/admin/reports', icon: FileText },
];

/** Standalone top-level items hidden from the admin sidebar. */
const HIDDEN_TOP_LEVEL_NAV = new Set([
  'Manage Services',
  'Manage Programs',
  'Manage Courses',
  'Manage News',
  'Manage Youtube',
  'Manage Roles',
  'Manage Email Messages',
  'Access Codes',
  'Activity Logs',
  'System Settings',
  'Database',
  'Profile',
]);

function ensureMenuAfter(
  items: RoleNavItem[],
  menuDef: RoleNavItem,
  afterNames: string[]
): RoleNavItem[] {
  const without = items.filter((item) => item.name !== menuDef.name);
  const existing = items.find((item) => item.name === menuDef.name);
  const menu: RoleNavItem = existing
    ? {
        ...existing,
        // Keep flyout items canonical from AdminLayout definitions.
        children: menuDef.children?.length ? menuDef.children : existing.children,
        icon: existing.icon || menuDef.icon,
      }
    : menuDef;

  const afterIdx = without.findIndex((item) => afterNames.includes(item.name));
  if (afterIdx === -1) return [...without, menu];
  const next = [...without];
  next.splice(afterIdx + 1, 0, menu);
  return next;
}

const REPORTS_NAV: RoleNavItem = {
  name: 'Reports',
  href: '/admin/reports',
  icon: FileText,
};

/** Fallback-only shaping when App Features are not loaded from the database. */
function withAdminFlyoutMenus(items: RoleNavItem[]): RoleNavItem[] {
  const cleaned = items.filter((item) => !HIDDEN_TOP_LEVEL_NAV.has(item.name));
  const withAcademics = ensureMenuAfter(cleaned, ACADEMICS_NAV, ['Admissions']);
  const withSettings = ensureMenuAfter(withAcademics, ALL_SETTINGS_NAV, [
    'App Features',
    'All Features',
  ]);
  return ensureMenuAfter(withSettings, REPORTS_NAV, ['Share Docs']);
}

interface AdminLayoutProps {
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

export default function AdminLayout({ children, noPageScroll = false }: AdminLayoutProps) {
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
  const {
    navigation: rawNavigation,
    fromDatabase,
    loading: loadingNav,
  } = useRoleNavigation({
    fallback: FALLBACK_NAVIGATION,
  });
  // When App Roles has checked features for SUPER_ADMIN/admin, render menus,
  // sub-menus, and menu items exactly as stored — do not hide or replace them.
  const navigation = useMemo(
    () => (fromDatabase ? rawNavigation : withAdminFlyoutMenus(FALLBACK_NAVIGATION)),
    [fromDatabase, rawNavigation]
  );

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
    if (!currentUser) return 'SA';
    const first = currentUser.firstname?.[0] || '';
    const last = currentUser.surname?.[0] || '';
    return (first + last).toUpperCase() || currentUser.email[0].toUpperCase();
  };

  // Get display name
  const getDisplayName = () => {
    if (!currentUser) return 'Super Admin';
    if (currentUser.firstname && currentUser.surname) {
      return `${currentUser.firstname} ${currentUser.surname}`;
    }
    if (currentUser.firstname) return currentUser.firstname;
    return currentUser.email.split('@')[0];
  };

  return (
    <div className={`${noPageScroll ? 'h-[100svh] overflow-hidden' : 'min-h-[100svh]'} bg-gray-50 dark:bg-gray-900`}>
      {/* Mobile Sidebar Backdrop */}
      {isMobile && sidebarOpen ? (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-[1px] md:hidden"
          onClick={closeSidebar}
          aria-hidden="true"
        />
      ) : null}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 z-40 h-[100svh] w-[min(16rem,85vw)] max-w-64 transition-transform duration-300 bg-linear-to-b from-green-900 to-emerald-900 border-r border-green-950 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } md:w-64`}
      >
        <div className="flex h-full flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
          {/* Logo */}
          <div className="shrink-0 p-3 sm:p-4 border-b border-white/20 flex justify-between items-center gap-2">
            <Link href="/" className="flex min-w-0 items-center">
              <div className="relative shrink-0">
                <img src="/images/ace-logo.png" alt="ACE-SPED" className="h-9 w-9 rounded-full object-contain bg-white/10 ring-2 ring-white/40" />
              </div>
              <div className="ml-2.5 min-w-0 sm:ml-3">
                <h1 className="truncate text-base font-bold text-white">
                  ACE Portal
                </h1>
                <p className="truncate text-xs text-green-100 font-medium">Super Admin</p>
              </div>
            </Link>
            <button
              type="button"
              onClick={closeSidebar}
              className="shrink-0 rounded-md p-1.5 hover:bg-white/15 md:hidden"
              aria-label="Close sidebar"
            >
              <X className="h-5 w-5 text-white" />
            </button>
          </div>

          {/* Navigation */}
          <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2.5 sm:p-3 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {loadingNav ? (
              <SidebarNavSkeleton tone="dark" count={10} />
            ) : (
              <DashboardSidebarNav
                navigation={navigation}
                pathname={pathname}
                isMobile={isMobile}
                onNavigate={onNavigate}
                rootHref="/admin"
                compact
              />
            )}
          </nav>

          {/* User Profile */}
          <div className="shrink-0 p-3 border-t border-white/20">
            <div className="flex items-center justify-between p-2.5 bg-white/10 rounded-lg ring-1 ring-white/20">
              <div className="flex items-center min-w-0 flex-1">
                {loadingUser ? (
                  <div className="h-7 w-7 bg-white/30 rounded-full animate-pulse" />
                ) : currentUser?.avatar ? (
                  <img
                    src={currentUser.avatar}
                    alt={getDisplayName()}
                    className="h-7 w-7 rounded-full object-cover ring-2 ring-white/50"
                  />
                ) : (
                  <div className="h-7 w-7 bg-white text-green-800 rounded-full flex items-center justify-center font-bold text-xs">
                    {getInitials()}
                  </div>
                )}
                <div className="ml-2.5 min-w-0 flex-1">
                  <p className="text-xs font-semibold text-white truncate">
                    {loadingUser ? '...' : getDisplayName()}
                  </p>
                  <p className="text-[10px] text-green-100 truncate">
                    {loadingUser ? '...' : currentUser?.email || 'admin@aceportal.com'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="text-white/80 hover:text-white hover:bg-white/15 rounded-md p-1.5 transition-colors ml-2 shrink-0"
                title="Logout"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div
        className={`min-w-0 max-w-full overflow-x-hidden transition-all duration-300 ${
          sidebarOpen && !isMobile ? 'md:ml-64' : 'ml-0'
        } ${noPageScroll ? 'flex h-[100svh] flex-col' : ''}`}
      >
        {/* Top Bar */}
        <header
          className={`z-30 border-b border-gray-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80 dark:border-gray-700 dark:bg-gray-800/95 ${
            noPageScroll ? 'shrink-0' : 'sticky top-0'
          }`}
        >
          <div className="flex items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3 lg:px-8">
            <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={toggleSidebar}
                className="hidden shrink-0 rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 md:inline-flex dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-gray-200"
                aria-label="Toggle sidebar"
              >
                <Menu className="h-5 w-5 sm:h-6 sm:w-6" />
              </button>

              {/* Search Bar */}
              <div className="relative hidden min-w-0 max-w-md flex-1 md:block">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400 sm:h-5 sm:w-5" />
                <input
                  type="text"
                  placeholder="Search..."
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2 pr-4 pl-9 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-green-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                />
              </div>
              <p className="truncate text-sm font-semibold text-gray-800 md:hidden dark:text-gray-100">
                ACE Portal
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              <button
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 md:hidden dark:hover:bg-gray-700"
                aria-label="Search"
              >
                <Search className="h-5 w-5" />
              </button>

              <button
                className="relative rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-gray-200"
                aria-label="Notifications"
              >
                <Bell className="h-5 w-5" />
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-red-500" />
              </button>

              <div className="relative" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((open) => !open)}
                  className="flex items-center gap-1.5 rounded-lg p-1.5 text-gray-700 hover:bg-gray-100 sm:p-2 dark:text-gray-300 dark:hover:bg-gray-700"
                  aria-haspopup="menu"
                  aria-expanded={userMenuOpen}
                >
                  {currentUser?.avatar ? (
                    <img
                      src={currentUser.avatar}
                      alt={getDisplayName()}
                      className="h-8 w-8 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-green-600 text-sm font-medium text-white">
                      {getInitials()}
                    </div>
                  )}
                  <ChevronDown
                    className={`hidden h-4 w-4 sm:block transition-transform ${
                      userMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {userMenuOpen ? (
                  <div
                    role="menu"
                    className="absolute right-0 z-50 mt-2 w-48 overflow-hidden rounded-xl border border-gray-200 bg-white py-1 shadow-lg dark:border-gray-700 dark:bg-gray-800"
                  >
                    <Link
                      href="/admin/profile"
                      role="menuitem"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700"
                    >
                      <User className="h-4 w-4 text-green-700 dark:text-green-400" />
                      Profile
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => void handleLogout()}
                      className="flex w-full items-center gap-2 px-3 py-2.5 text-sm font-medium text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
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
                className="inline-flex shrink-0 rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 md:hidden dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-gray-200"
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
              ? 'min-h-0 flex-1 overflow-hidden'
              : 'min-h-[calc(100svh-3.5rem)] pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-[max(1.5rem,env(safe-area-inset-bottom))]'
          }`}
        >
          {children}
        </main>
      </div>
    </div>
  );
}

