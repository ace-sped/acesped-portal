"use client"

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, Users, Shield, Settings, FileText,
  Activity, Database, LogOut, Menu, X, ChevronDown, ChevronRight,
  Bell, Search, User, UserPlus, BookOpen, GraduationCap, Newspaper, UserCircle, ClipboardList, Share, Youtube, Key, Mail, Blocks
} from 'lucide-react';
import { useRoleNavigation, type RoleNavChild, type RoleNavItem } from '@/app/hooks/useRoleNavigation';
import SidebarNavSkeleton from '@/app/components/shared/SidebarNavSkeleton';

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
  {
    name: 'App Features',
    href: '/admin/app-features',
    icon: Blocks,
    children: [
      { name: 'App Features', href: '/admin/app-features', icon: Blocks },
      { name: 'App Roles', href: '/admin/app-roles', icon: Shield },
    ],
  },
  { name: 'Profile', href: '/admin/profile', icon: User },
  { name: 'Manage Services', href: '/admin/services', icon: BookOpen },
  { name: 'Manage Courses', href: '/admin/courses', icon: BookOpen },
  { name: 'Manage Programs', href: '/admin/programs', icon: GraduationCap },
  { name: 'Manage News', href: '/admin/news', icon: Newspaper },
  { name: 'Manage Youtube', href: '/admin/youtube', icon: Youtube },
  { name: 'Manage Roles', href: '/admin/roles', icon: Shield },
  { name: 'Manage Email Messages', href: '/admin/email-messages', icon: Mail },
  { name: 'Access Codes', href: '/admin/access-codes', icon: Key },
  { name: 'Activity Logs', href: '/admin/logs', icon: Activity },
  { name: 'System Settings', href: '/admin/settings', icon: Settings },
  { name: 'Reports', href: '/admin/reports', icon: FileText },
  { name: 'Share Docs', href: '/admin/share-docs', icon: Share },
  { name: 'Database', href: '/admin/database', icon: Database },
];

function isNavTreeActive(item: RoleNavChild, pathname: string): boolean {
  if (pathname === item.href || pathname.startsWith(`${item.href}/`)) return true;
  return item.children?.some((child) => isNavTreeActive(child, pathname)) ?? false;
}

function NavFlyoutItem({
  item,
  pathname,
  onNavigate,
  keepParentOpen,
}: {
  item: RoleNavChild;
  pathname: string;
  onNavigate?: () => void;
  keepParentOpen?: () => void;
}) {
  const ChildIcon = item.icon;
  const hasChildren = Boolean(item.children?.length);
  const childActive = isNavTreeActive(item, pathname);
  const [nestedOpen, setNestedOpen] = useState(false);
  const [nestedPos, setNestedPos] = useState({ top: 0, left: 0 });
  const rowRef = useRef<HTMLDivElement | null>(null);
  const nestedCloseTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearNestedClose = () => {
    if (nestedCloseTimeout.current) {
      clearTimeout(nestedCloseTimeout.current);
      nestedCloseTimeout.current = null;
    }
  };

  const openNested = () => {
    clearNestedClose();
    keepParentOpen?.();
    const el = rowRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      setNestedPos({ top: rect.top, left: rect.right + 4 });
    }
    setNestedOpen(true);
  };

  const scheduleCloseNested = () => {
    clearNestedClose();
    nestedCloseTimeout.current = setTimeout(() => {
      setNestedOpen(false);
    }, 120);
  };

  useEffect(() => {
    return () => clearNestedClose();
  }, []);

  if (!hasChildren) {
    return (
      <Link
        href={item.href}
        role="menuitem"
        onClick={onNavigate}
        className={`flex items-center px-4 py-2.5 text-sm transition-colors ${
          childActive ? 'bg-white text-green-800' : 'text-white hover:bg-white/15'
        }`}
      >
        <ChildIcon className={`h-4 w-4 mr-3 shrink-0 ${childActive ? 'text-green-700' : 'text-white'}`} />
        <span className="font-semibold">{item.name}</span>
      </Link>
    );
  }

  return (
    <div
      ref={rowRef}
      className="relative"
      onMouseEnter={openNested}
      onMouseLeave={scheduleCloseNested}
    >
      <button
        type="button"
        role="menuitem"
        aria-haspopup="menu"
        aria-expanded={nestedOpen}
        onClick={openNested}
        className={`flex w-full items-center justify-between px-4 py-2.5 text-sm transition-colors ${
          childActive ? 'bg-white text-green-800' : 'text-white hover:bg-white/15'
        }`}
      >
        <span className="flex min-w-0 items-center">
          <ChildIcon className={`h-4 w-4 mr-3 shrink-0 ${childActive ? 'text-green-700' : 'text-white'}`} />
          <span className="truncate font-semibold">{item.name}</span>
        </span>
        <ChevronRight className={`ml-2 h-3.5 w-3.5 shrink-0 ${childActive ? 'text-green-700' : 'text-white'}`} />
      </button>

      {nestedOpen &&
        createPortal(
          <div
            className="fixed z-[60] min-w-52 w-56 rounded-lg border border-green-800 bg-green-900 py-2 shadow-xl"
            style={{ left: nestedPos.left, top: nestedPos.top }}
            onMouseEnter={openNested}
            onMouseLeave={scheduleCloseNested}
            role="menu"
          >
            {item.children!.map((nested) => (
              <NavFlyoutItem
                key={nested.name}
                item={nested}
                pathname={pathname}
                onNavigate={onNavigate}
                keepParentOpen={() => {
                  keepParentOpen?.();
                  openNested();
                }}
              />
            ))}
          </div>,
          document.body
        )}
    </div>
  );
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
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [openFlyout, setOpenFlyout] = useState<string | null>(null);
  const [flyoutPos, setFlyoutPos] = useState({ top: 0, left: 0 });
  const [mounted, setMounted] = useState(false);
  const flyoutItemRefs = useRef<Record<string, HTMLLIElement | null>>({});
  const flyoutCloseTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pathname = usePathname();
  const { navigation, loading: loadingNav } = useRoleNavigation({
    fallback: FALLBACK_NAVIGATION,
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile) {
        setSidebarOpen(false);
      } else {
        setSidebarOpen(true);
      }
    };

    // Initial check
    handleResize();

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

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

  const clearFlyoutClose = () => {
    if (flyoutCloseTimeout.current) {
      clearTimeout(flyoutCloseTimeout.current);
      flyoutCloseTimeout.current = null;
    }
  };

  const openNavFlyout = (name: string) => {
    clearFlyoutClose();
    const el = flyoutItemRefs.current[name];
    if (el) {
      const rect = el.getBoundingClientRect();
      setFlyoutPos({ top: rect.top, left: rect.right + 4 });
    }
    setOpenFlyout(name);
  };

  const scheduleCloseNavFlyout = () => {
    clearFlyoutClose();
    flyoutCloseTimeout.current = setTimeout(() => {
      setOpenFlyout(null);
    }, 150);
  };

  useEffect(() => {
    return () => clearFlyoutClose();
  }, []);

  useEffect(() => {
    setOpenFlyout(null);
  }, [pathname]);

  return (
    <div className={`${noPageScroll ? 'h-screen overflow-hidden' : 'min-h-screen'} bg-gray-50 dark:bg-gray-900`}>
      {/* Mobile Sidebar Backdrop */}
      {isMobile && sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 z-40 h-screen transition-transform duration-300 bg-linear-to-b from-green-900 to-emerald-900 border-r border-green-950 w-64 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
      >
        <div className="h-full flex flex-col">
          {/* Logo */}
          <div className="p-6 border-b border-white/20 flex justify-between items-center">
            <Link href="/" className="flex items-center">
              <div className="relative">
                <img src="/images/ace-logo.png" alt="ACE-SPED" className="h-10 w-10 rounded-full object-contain bg-white/10 ring-2 ring-white/40" />
              </div>
              <div className="ml-3">
                <h1 className="text-lg font-bold text-white">
                  ACE Portal
                </h1>
                <p className="text-xs text-green-100 font-medium">Super Admin</p>
              </div>
            </Link>
            {isMobile && (
              <button
                onClick={() => setSidebarOpen(false)}
                className="p-1 rounded-md hover:bg-white/15 md:hidden"
              >
                <X className="h-5 w-5 text-white" />
              </button>
            )}
          </div>

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto p-4">
            {loadingNav ? (
              <SidebarNavSkeleton tone="dark" count={10} />
            ) : (
            <ul className="space-y-2">
              {navigation.map((item) => {
                const Icon = item.icon;
                const hasChildren = Boolean(item.children?.length);
                const isChildActive =
                  item.children?.some((child) => isNavTreeActive(child, pathname)) ?? false;
                const isActive = hasChildren
                  ? isChildActive
                  : pathname === item.href || (item.href !== '/admin' && pathname.startsWith(`${item.href}/`));

                if (hasChildren) {
                  const isFlyoutOpen = openFlyout === item.name;
                  return (
                    <li
                      key={item.name}
                      ref={(el) => {
                        flyoutItemRefs.current[item.name] = el;
                      }}
                      className="relative"
                      onMouseEnter={() => openNavFlyout(item.name)}
                      onMouseLeave={scheduleCloseNavFlyout}
                    >
                      <button
                        type="button"
                        onClick={() => openNavFlyout(item.name)}
                        className={`w-full flex items-center justify-between px-4 py-3 rounded-lg transition-colors ${isActive
                          ? 'bg-white text-green-800 shadow-sm'
                          : 'text-white hover:bg-white/15'
                          }`}
                        aria-expanded={isFlyoutOpen}
                        aria-haspopup="menu"
                      >
                        <span className="flex items-center">
                          <Icon className={`h-5 w-5 mr-3 shrink-0 ${isActive ? 'text-green-700' : 'text-white'}`} />
                          <span className="font-semibold">{item.name}</span>
                        </span>
                        <ChevronRight className={`h-4 w-4 transition-transform ${isFlyoutOpen ? 'translate-x-0.5' : ''} ${isActive ? 'text-green-700' : 'text-white'}`} />
                      </button>

                      {mounted && isFlyoutOpen && createPortal(
                        <div
                          className="fixed z-50 min-w-56 w-64 rounded-lg border border-green-800 bg-green-900 shadow-xl py-2"
                          style={{ left: flyoutPos.left, top: flyoutPos.top }}
                          onMouseEnter={() => openNavFlyout(item.name)}
                          onMouseLeave={scheduleCloseNavFlyout}
                          role="menu"
                        >
                          {item.children!.map((child) => (
                            <NavFlyoutItem
                              key={child.name}
                              item={child}
                              pathname={pathname}
                              onNavigate={() => {
                                setOpenFlyout(null);
                                if (isMobile) setSidebarOpen(false);
                              }}
                              keepParentOpen={() => openNavFlyout(item.name)}
                            />
                          ))}
                        </div>,
                        document.body
                      )}
                    </li>
                  );
                }

                return (
                  <li key={item.name}>
                    <Link
                      href={item.href}
                      onClick={() => isMobile && setSidebarOpen(false)}
                      className={`flex items-center px-4 py-3 rounded-lg transition-colors ${isActive
                        ? 'bg-white text-green-800 shadow-sm'
                        : 'text-white hover:bg-white/15'
                        }`}
                    >
                      <Icon className={`h-5 w-5 mr-3 shrink-0 ${isActive ? 'text-green-700' : 'text-white'}`} />
                      <span className="font-semibold">{item.name}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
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
                    {loadingUser ? '...' : currentUser?.email || 'admin@aceportal.com'}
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
                className="text-white/80 hover:text-white hover:bg-white/15 rounded-md p-1.5 transition-colors ml-2 shrink-0"
                title="Logout"
              >
                <LogOut className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div
        className={`min-w-0 max-w-full overflow-x-hidden transition-all duration-300 ${sidebarOpen && !isMobile ? 'ml-64' : 'ml-0'
          } ${noPageScroll ? 'h-screen flex flex-col' : ''}`}
      >
        {/* Top Bar */}
        <header className={`bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 z-30 ${noPageScroll ? 'shrink-0' : 'sticky top-0'}`}>
          <div className="flex items-center justify-between px-4 sm:px-8 py-4">
            <div className="flex items-center flex-1">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg mr-4"
              >
                <Menu className="h-6 w-6" />
              </button>

              {/* Search Bar */}
              <div className="relative hidden sm:block max-w-md w-full">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search..."
                  className="pl-10 pr-4 py-2 w-full bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 text-sm text-gray-900 dark:text-white"
                />
              </div>
            </div>

            <div className="flex items-center space-x-2 sm:space-x-4">
              {/* Mobile Search Icon */}
              <button className="sm:hidden p-2 text-gray-500 hover:bg-gray-100 rounded-lg">
                <Search className="h-6 w-6" />
              </button>

              {/* Notifications */}
              <button className="relative p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
                <Bell className="h-6 w-6" />
                <span className="absolute top-1 right-1 h-2 w-2 bg-red-500 rounded-full"></span>
              </button>

              {/* User Menu */}
              <button className="flex items-center space-x-2 p-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
                <div className="h-8 w-8 bg-green-600 rounded-full flex items-center justify-center text-white font-medium text-sm sm:hidden">
                  {getInitials()}
                </div>
                <div className="hidden sm:block">
                  <User className="h-6 w-6" />
                </div>
                <ChevronDown className="h-4 w-4 hidden sm:block" />
              </button>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main
          className={`min-w-0 max-w-full px-4 sm:px-6 lg:px-8 xl:px-10 ${
            noPageScroll
              ? 'flex-1 min-h-0 overflow-hidden py-3'
              : 'min-h-screen py-6 sm:py-8 pb-12'
          }`}
        >
          {children}
        </main>
      </div>
    </div>
  );
}

