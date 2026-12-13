"use client"

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, Users, Shield, Settings, FileText,
  Activity, Database, LogOut, Menu, X, ChevronDown, ChevronRight,
  Bell, Search, User, UserPlus, BookOpen, GraduationCap, Newspaper, UserCircle, ClipboardList, Share, Youtube, Key, Mail, Blocks, Image as ImageIcon, Wallet, ArrowRightLeft
} from 'lucide-react';
import { useRoleNavigation, type RoleNavChild, type RoleNavItem } from '@/app/hooks/useRoleNavigation';
import SidebarNavSkeleton from '@/app/components/shared/SidebarNavSkeleton';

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
      const menuWidth = 224;
      const pad = 8;
      const left = Math.min(rect.right + 4, window.innerWidth - menuWidth - pad);
      const top = Math.min(Math.max(pad, rect.top), window.innerHeight - 240);
      setNestedPos({ top, left: Math.max(pad, left) });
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
            className="fixed z-[60] max-h-[min(60vh,24rem)] w-[min(14rem,calc(100vw-1rem))] min-w-52 overflow-y-auto rounded-lg border border-green-800 bg-green-900 py-2 shadow-xl"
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
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [openFlyout, setOpenFlyout] = useState<string | null>(null);
  const [flyoutPos, setFlyoutPos] = useState({ top: 0, left: 0 });
  const [mounted, setMounted] = useState(false);
  const flyoutItemRefs = useRef<Record<string, HTMLLIElement | null>>({});
  const flyoutCloseTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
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
      const menuWidth = 256;
      const viewportPad = 8;
      if (window.innerWidth < 768) {
        const left = Math.min(
          Math.max(viewportPad, rect.left),
          Math.max(viewportPad, window.innerWidth - menuWidth - viewportPad)
        );
        const top = Math.min(rect.bottom + 4, Math.max(viewportPad, window.innerHeight - 320));
        setFlyoutPos({ top, left });
      } else {
        const left = Math.min(rect.right + 4, window.innerWidth - menuWidth - viewportPad);
        setFlyoutPos({ top: Math.max(viewportPad, rect.top), left: Math.max(viewportPad, left) });
      }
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
    <div className={`${noPageScroll ? 'h-[100svh] overflow-hidden' : 'min-h-[100svh]'} bg-gray-50 dark:bg-gray-900`}>
      {/* Mobile Sidebar Backdrop */}
      {isMobile && sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-[1px]"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 z-40 h-[100svh] w-[min(16rem,85vw)] max-w-64 transition-transform duration-300 bg-linear-to-b from-green-900 to-emerald-900 border-r border-green-950 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'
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
            {isMobile && (
              <button
                onClick={() => setSidebarOpen(false)}
                className="shrink-0 rounded-md p-1.5 hover:bg-white/15 md:hidden"
                aria-label="Close sidebar"
              >
                <X className="h-5 w-5 text-white" />
              </button>
            )}
          </div>

          {/* Navigation */}
          <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2.5 sm:p-3 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {loadingNav ? (
              <SidebarNavSkeleton tone="dark" count={10} />
            ) : (
            <ul className="space-y-1">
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
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-lg transition-colors ${isActive
                          ? 'bg-white text-green-800 shadow-sm'
                          : 'text-white hover:bg-white/15'
                          }`}
                        aria-expanded={isFlyoutOpen}
                        aria-haspopup="menu"
                      >
                        <span className="flex items-center">
                          <Icon className={`h-4 w-4 mr-2.5 shrink-0 ${isActive ? 'text-green-700' : 'text-white'}`} />
                          <span className="text-sm font-semibold">{item.name}</span>
                        </span>
                        <ChevronRight className={`h-3.5 w-3.5 transition-transform ${isFlyoutOpen ? 'translate-x-0.5' : ''} ${isActive ? 'text-green-700' : 'text-white'}`} />
                      </button>

                      {mounted && isFlyoutOpen && createPortal(
                        <div
                          className="fixed z-50 max-h-[min(70vh,28rem)] w-[min(16rem,calc(100vw-1rem))] min-w-52 overflow-y-auto rounded-lg border border-green-800 bg-green-900 py-2 shadow-xl"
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
                      className={`flex items-center px-3 py-2 rounded-lg transition-colors ${isActive
                        ? 'bg-white text-green-800 shadow-sm'
                        : 'text-white hover:bg-white/15'
                        }`}
                    >
                      <Icon className={`h-4 w-4 mr-2.5 shrink-0 ${isActive ? 'text-green-700' : 'text-white'}`} />
                      <span className="text-sm font-semibold">{item.name}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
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
        className={`min-w-0 max-w-full overflow-x-hidden transition-all duration-300 ${sidebarOpen && !isMobile ? 'md:ml-64' : 'ml-0'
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
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="shrink-0 rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-gray-200"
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
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main
          className={`min-w-0 max-w-full px-3 sm:px-6 lg:px-8 xl:px-10 ${
            noPageScroll
              ? 'min-h-0 flex-1 overflow-hidden py-3'
              : 'min-h-[calc(100svh-3.5rem)] py-4 sm:py-6 lg:py-8 pb-[max(1.5rem,env(safe-area-inset-bottom))]'
          }`}
        >
          {children}
        </main>
      </div>
    </div>
  );
}

