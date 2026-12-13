'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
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
  ChevronRight,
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
import {
  useRoleNavigation,
  type RoleNavChild,
  type RoleNavItem,
} from '@/app/hooks/useRoleNavigation';
import SidebarNavSkeleton from '@/app/components/shared/SidebarNavSkeleton';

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

function isNavTreeActive(
  item: RoleNavChild | RoleNavItem,
  pathname: string,
  rolePath: string
): boolean {
  if (item.children?.length) {
    return item.children.some((child) => isNavTreeActive(child, pathname, rolePath));
  }
  if (pathname === item.href) return true;
  if (item.href === '/' || item.href === `/${rolePath}`) return false;
  return pathname.startsWith(`${item.href}/`);
}

function RoleNavFlyoutItem({
  item,
  pathname,
  rolePath,
  onNavigate,
  keepParentOpen,
}: {
  item: RoleNavChild;
  pathname: string;
  rolePath: string;
  onNavigate?: () => void;
  keepParentOpen?: () => void;
}) {
  const ChildIcon = item.icon;
  const hasChildren = Boolean(item.children?.length);
  const childActive = isNavTreeActive(item, pathname, rolePath);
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
        <ChildIcon
          className={`mr-3 h-4 w-4 shrink-0 ${
            childActive ? 'text-green-700' : 'text-white'
          }`}
        />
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
          <ChildIcon
            className={`mr-3 h-4 w-4 shrink-0 ${
              childActive ? 'text-green-700' : 'text-white'
            }`}
          />
          <span className="truncate font-semibold">{item.name}</span>
        </span>
        <ChevronRight
          className={`ml-2 h-3.5 w-3.5 shrink-0 ${
            childActive ? 'text-green-700' : 'text-white'
          }`}
        />
      </button>

      {nestedOpen
        ? createPortal(
            <div
              className="fixed z-[120] max-h-[min(60vh,24rem)] w-[min(14rem,calc(100vw-1rem))] min-w-52 overflow-y-auto rounded-lg border border-green-800 bg-green-900 py-2 shadow-xl"
              style={{ left: nestedPos.left, top: nestedPos.top }}
              onMouseEnter={openNested}
              onMouseLeave={scheduleCloseNested}
              role="menu"
            >
              {item.children!.map((nested) => (
                <RoleNavFlyoutItem
                  key={nested.name}
                  item={nested}
                  pathname={pathname}
                  rolePath={rolePath}
                  onNavigate={onNavigate}
                  keepParentOpen={() => {
                    keepParentOpen?.();
                    openNested();
                  }}
                />
              ))}
            </div>,
            document.body
          )
        : null}
    </div>
  );
}

export default function RoleLayout({
  children,
  rolePath,
  roleDisplayName,
}: RoleLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [openFlyout, setOpenFlyout] = useState<string | null>(null);
  const [flyoutPos, setFlyoutPos] = useState({ top: 0, left: 0 });
  const [mounted, setMounted] = useState(false);
  const flyoutItemRefs = useRef<Record<string, HTMLLIElement | null>>({});
  const flyoutCloseTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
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
    setMounted(true);
  }, []);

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
        setFlyoutPos({
          top: Math.max(viewportPad, rect.top),
          left: Math.max(viewportPad, left),
        });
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
      <aside
        className={`fixed top-0 left-0 z-[80] h-screen transition-transform ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } w-64 border-r border-green-950 bg-linear-to-b from-green-900 to-emerald-900`}
      >
        <div className="flex h-full flex-col">
          <div className="border-b border-white/20 p-6">
            <Link href="/" className="flex items-center">
              <div className="relative">
                <img
                  src="/images/ace-logo.png"
                  alt="ACE-SPED"
                  className="h-10 w-10 rounded-full bg-white/10 object-contain ring-2 ring-white/40"
                />
              </div>
              <div className="ml-3">
                <h1 className="text-lg font-bold text-white">ACE Portal</h1>
                <p className="text-xs font-medium text-green-100">{roleDisplayName}</p>
              </div>
            </Link>
          </div>

          <nav className="flex-1 overflow-y-auto p-4">
            {loadingNav ? (
              <SidebarNavSkeleton tone="dark" count={7} />
            ) : (
              <ul className="space-y-1.5">
                {navigation.map((item) => {
                  const Icon = item.icon;
                  const hasChildren = Boolean(item.children?.length);
                  const childActive =
                    hasChildren && isNavTreeActive(item, pathname, rolePath);
                  const isExactActive =
                    pathname === item.href ||
                    (item.href === `/${rolePath}` && pathname === `/${rolePath}`);
                  const isActive = hasChildren ? childActive : isExactActive;

                  if (hasChildren && keepMenuHierarchy) {
                    const isFlyoutOpen = openFlyout === item.name;
                    return (
                      <li
                        key={`${item.name}-${item.href}`}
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
                          className={`flex w-full items-center justify-between rounded-lg px-4 py-3 transition-colors ${
                            isActive
                              ? 'bg-white text-green-800 shadow-sm'
                              : 'text-white hover:bg-white/15'
                          }`}
                          aria-expanded={isFlyoutOpen}
                          aria-haspopup="menu"
                        >
                          <span className="flex min-w-0 items-center">
                            <Icon
                              className={`mr-3 h-5 w-5 shrink-0 ${
                                isActive ? 'text-green-700' : 'text-white'
                              }`}
                            />
                            <span className="truncate font-semibold">{item.name}</span>
                          </span>
                          <ChevronRight
                            className={`h-4 w-4 shrink-0 transition-transform ${
                              isFlyoutOpen ? 'translate-x-0.5' : ''
                            } ${isActive ? 'text-green-700' : 'text-white/80'}`}
                          />
                        </button>

                        {mounted && isFlyoutOpen
                          ? createPortal(
                              <div
                                className="fixed z-[110] max-h-[min(70vh,28rem)] w-[min(16rem,calc(100vw-1rem))] min-w-52 overflow-y-auto rounded-lg border border-green-800 bg-green-900 py-2 shadow-xl"
                                style={{ left: flyoutPos.left, top: flyoutPos.top }}
                                onMouseEnter={() => openNavFlyout(item.name)}
                                onMouseLeave={scheduleCloseNavFlyout}
                                role="menu"
                              >
                                {item.children!.map((child) => (
                                  <RoleNavFlyoutItem
                                    key={child.name}
                                    item={child}
                                    pathname={pathname}
                                    rolePath={rolePath}
                                    onNavigate={() => setOpenFlyout(null)}
                                    keepParentOpen={() => openNavFlyout(item.name)}
                                  />
                                ))}
                              </div>,
                              document.body
                            )
                          : null}
                      </li>
                    );
                  }

                  return (
                    <li key={`${item.name}-${item.href}`}>
                      <Link
                        href={item.href}
                        className={`flex items-center rounded-lg px-4 py-3 transition-colors ${
                          isActive
                            ? 'bg-white text-green-800 shadow-sm'
                            : 'text-white hover:bg-white/15'
                        }`}
                      >
                        <Icon
                          className={`mr-3 h-5 w-5 ${
                            isActive ? 'text-green-700' : 'text-white'
                          }`}
                        />
                        <span className="font-semibold">{item.name}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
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
          sidebarOpen ? 'ml-64' : 'ml-0'
        }`}
      >
        <header className="sticky top-0 z-10 border-b border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800">
          <div className="flex items-center justify-between px-4 py-3 sm:px-6 sm:py-4 lg:px-8">
            <div className="flex items-center">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-gray-200"
              >
                {sidebarOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
              </button>

              <div className="relative ml-6">
                <Search className="absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search..."
                  className="w-64 rounded-lg border border-gray-200 bg-gray-50 py-2 pr-4 pl-10 text-sm text-gray-900 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                />
              </div>
            </div>

            <div className="flex items-center gap-4">
              <button className="relative rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-gray-200">
                <Bell className="h-5 w-5" />
                <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-red-500"></span>
              </button>
            </div>
          </div>
        </header>

        <main className="px-4 py-6 pb-10 sm:px-6 lg:px-8 lg:py-8 xl:px-10">
          {children}
        </main>
      </div>
    </div>
  );
}
