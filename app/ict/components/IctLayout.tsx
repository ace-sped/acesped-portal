'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bell,
  ChevronDown,
  FileText,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  Newspaper,
  Search,
  User,
  X,
  Youtube,
} from 'lucide-react';
import { useRoleNavigation, type RoleNavItem } from '@/app/hooks/useRoleNavigation';
import { useDashboardSidebar } from '@/app/hooks/useDashboardSidebar';
import SidebarNavSkeleton from '@/app/components/shared/SidebarNavSkeleton';
import DashboardSidebarNav from '@/app/components/shared/DashboardSidebarNav';

const FALLBACK_NAVIGATION: RoleNavItem[] = [
  { name: 'Dashboard', href: '/ict', icon: LayoutDashboard },
  { name: 'DLIs', href: '/ict/dlis', icon: FileText },
  { name: 'Manage News', href: '/ict/news', icon: Newspaper },
  { name: 'Manage Youtube', href: '/ict/youtube', icon: Youtube },
  { name: 'Manage Hero', href: '/ict/hero', icon: ImageIcon },
  { name: 'Profile', href: '/ict/profile', icon: User },
];

interface IctLayoutProps {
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

export default function IctLayout({ children, noPageScroll = false }: IctLayoutProps) {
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

    void fetchCurrentUser();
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

  const getInitials = () => {
    if (!currentUser) return 'ICT';
    const first = currentUser.firstname?.[0] || '';
    const last = currentUser.surname?.[0] || '';
    return (first + last).toUpperCase() || currentUser.email[0].toUpperCase();
  };

  const getDisplayName = () => {
    if (!currentUser) return 'ICT';
    if (currentUser.firstname && currentUser.surname) {
      return `${currentUser.firstname} ${currentUser.surname}`;
    }
    if (currentUser.firstname) return currentUser.firstname;
    return currentUser.email.split('@')[0];
  };

  return (
    <div
      className={`${
        noPageScroll ? 'h-screen overflow-hidden' : 'min-h-screen'
      } bg-gray-50 dark:bg-gray-900`}
    >
      {isMobile && sidebarOpen ? (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-[1px] md:hidden"
          onClick={closeSidebar}
          aria-hidden="true"
        />
      ) : null}

      <aside
        className={`fixed top-0 left-0 z-40 h-[100svh] w-[min(16rem,85vw)] max-w-64 border-r border-green-950 bg-linear-to-b from-green-900 to-emerald-900 transition-transform duration-300 md:w-64 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between gap-2 border-b border-white/20 p-4 sm:p-6">
            <Link href="/" className="flex min-w-0 items-center">
              <img
                src="/images/ace-logo.png"
                alt="ACE-SPED"
                className="h-10 w-10 shrink-0 rounded-full bg-white/10 object-contain ring-2 ring-white/40"
              />
              <div className="ml-3 min-w-0">
                <h1 className="truncate text-lg font-bold text-white">ACE Portal</h1>
                <p className="truncate text-xs font-medium text-green-100">ICT</p>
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

          <nav className="flex-1 overflow-y-auto p-3">
            {loadingNav ? (
              <SidebarNavSkeleton tone="dark" count={7} />
            ) : (
              <DashboardSidebarNav
                navigation={navigation}
                pathname={pathname}
                isMobile={isMobile}
                onNavigate={onNavigate}
                rootHref="/ict"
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
                type="button"
                onClick={() => void handleLogout()}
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
        className={`max-w-full min-w-0 overflow-x-hidden transition-all duration-300 ${
          sidebarOpen && !isMobile ? 'md:ml-64' : 'ml-0'
        } ${noPageScroll ? 'flex h-screen flex-col' : ''}`}
      >
        <header
          className={`z-30 border-b border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800 ${
            noPageScroll ? 'shrink-0' : 'sticky top-0'
          }`}
        >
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
                  className="w-full max-w-xs rounded-lg border border-gray-200 bg-gray-50 py-2 pr-4 pl-10 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-emerald-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                />
              </div>
              <p className="truncate text-sm font-semibold text-gray-800 md:hidden dark:text-gray-100">
                ACE Portal
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              <button
                type="button"
                className="relative rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-gray-200"
              >
                <Bell className="h-5 w-5 sm:h-6 sm:w-6" />
                <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-red-500" />
              </button>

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
                      href="/ict/profile"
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

        <main
          className={`min-w-0 max-w-full p-4 sm:px-6 sm:py-6 lg:px-8 lg:py-8 xl:px-10 ${
            noPageScroll
              ? 'min-h-0 flex-1 overflow-hidden !py-4 sm:!py-4'
              : 'min-h-screen pb-12'
          }`}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
