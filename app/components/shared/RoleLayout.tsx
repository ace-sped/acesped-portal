"use client"

import React, { useMemo, useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, Users, Settings, FileText,
  Activity, LogOut, Menu, X,
  Bell, Search, User, BookOpen, GraduationCap, Newspaper, ClipboardList, ArrowRightLeft,
  Youtube
} from 'lucide-react';
import { useRoleNavigation, type RoleNavItem } from '@/app/hooks/useRoleNavigation';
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
    items.splice(1, 0, { name: 'Manage Projects', href: `/${rolePath}/projects`, icon: BookOpen });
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
      { name: 'Allocate Courses', href: `/${rolePath}/allocate-courses`, icon: BookOpen }
    );
  }

  return items;
}

function applyRoleExtras(rolePath: string, items: RoleNavItem[]): RoleNavItem[] {
  const navItems = [...items];
  const ensure = (name: string, href: string, icon: RoleNavItem['icon'], afterName?: string) => {
    if (navItems.some((item) => item.name === name)) return;
    const afterIndex = afterName ? navItems.findIndex((item) => item.name === afterName) : -1;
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

export default function RoleLayout({ children, rolePath, roleDisplayName, roleColor }: RoleLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const pathname = usePathname();
  const fallbackNavigation = useMemo(() => buildFallbackNavigation(rolePath), [rolePath]);
  const { navigation: dbNavigation, fromDatabase, loading: loadingNav } = useRoleNavigation({
    fallback: fallbackNavigation,
    flattenMenus: true,
  });
  const navigation = useMemo(
    () => applyRoleExtras(rolePath, fromDatabase ? dbNavigation : fallbackNavigation),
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
    if (!currentUser) return roleDisplayName.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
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
        className={`fixed top-0 left-0 z-40 h-screen transition-transform ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          } bg-linear-to-b from-green-900 to-emerald-900 border-r border-green-950 w-64`}
      >
        <div className="h-full flex flex-col">
          <div className="p-6 border-b border-white/20">
            <Link href="/" className="flex items-center">
              <div className="relative">
                <img src="/images/ace-logo.png" alt="ACE-SPED" className="h-10 w-10 rounded-full object-contain bg-white/10 ring-2 ring-white/40" />
              </div>
              <div className="ml-3">
                <h1 className="text-lg font-bold text-white">
                  ACE Portal
                </h1>
                <p className="text-xs text-green-100 font-medium">{roleDisplayName}</p>
              </div>
            </Link>
          </div>

          <nav className="flex-1 overflow-y-auto p-4">
            {loadingNav ? (
              <SidebarNavSkeleton tone="dark" count={7} />
            ) : (
              <ul className="space-y-2">
                {navigation.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href || (item.href === `/${rolePath}` && pathname === `/${rolePath}`);
                  return (
                    <li key={`${item.name}-${item.href}`}>
                      <Link
                        href={item.href}
                        className={`flex items-center px-4 py-3 rounded-lg transition-colors ${isActive
                          ? 'bg-white text-green-800 shadow-sm'
                          : 'text-white hover:bg-white/15'
                          }`}
                      >
                        <Icon className={`h-5 w-5 mr-3 ${isActive ? 'text-green-700' : 'text-white'}`} />
                        <span className="font-semibold">{item.name}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </nav>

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
                className="text-white/80 hover:text-white hover:bg-white/15 rounded-md p-1.5 transition-colors ml-2 shrink-0"
                title="Logout"
              >
                <LogOut className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      <div className={`${sidebarOpen ? 'ml-64' : 'ml-0'} transition-all duration-300`}>
        <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-30">
          <div className="flex items-center justify-between px-4 sm:px-6 lg:px-8 py-3 sm:py-4">
            <div className="flex items-center">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
              >
                {sidebarOpen ? (
                  <X className="h-6 w-6" />
                ) : (
                  <Menu className="h-6 w-6" />
                )}
              </button>

              <div className="ml-6 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search..."
                  className="pl-10 pr-4 py-2 w-64 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="flex items-center gap-4">
              <button className="relative p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
                <Bell className="h-5 w-5" />
                <span className="absolute top-1 right-1 h-2 w-2 bg-red-500 rounded-full"></span>
              </button>
            </div>
          </div>
        </header>

        <main className="px-4 sm:px-6 lg:px-8 xl:px-10 py-6 lg:py-8 pb-10">
          {children}
        </main>
      </div>
    </div>
  );
}
