"use client"

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, Users, Settings, FileText, Shield,
  LogOut, Menu, X, ChevronDown, ChevronRight,
  Bell, Search, User, UserPlus, GraduationCap, Newspaper, UserCircle, ClipboardList
} from 'lucide-react';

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

type NavChild = {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
};

type NavItem = {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  children?: NavChild[];
};

export default function DeputyCenterLeaderLayout({ children, noPageScroll = false }: DeputyCenterLeaderLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [openFlyout, setOpenFlyout] = useState<string | null>(null);
  const [flyoutPos, setFlyoutPos] = useState({ top: 0, left: 0 });
  const [mounted, setMounted] = useState(false);
  const flyoutItemRefs = useRef<Record<string, HTMLLIElement | null>>({});
  const flyoutCloseTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    setMounted(true);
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

  const navigation: NavItem[] = [
    { name: 'Dashboard', href: '/deputy-center-leader', icon: LayoutDashboard },
    {
      name: 'Administration',
      href: '/deputy-center-leader/users',
      icon: Shield,
      children: [
        { name: 'Users', href: '/deputy-center-leader/users', icon: Users },
        { name: 'Manage Team', href: '/deputy-center-leader/team', icon: UserCircle },
        { name: 'Lecturers', href: '/deputy-center-leader/lecturers', icon: Users },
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
    { name: 'Recommendations', href: '/deputy-center-leader/recommendation', icon: FileText },
    { name: 'Statement of Results', href: '/deputy-center-leader/statement-of-results', icon: FileText },
    { name: 'Manage News', href: '/deputy-center-leader/news', icon: Newspaper },
    { name: 'Settings', href: '/deputy-center-leader/settings', icon: Settings },
  ];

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
      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 z-40 h-screen transition-transform ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          } bg-linear-to-b from-green-900 to-emerald-900 border-r border-green-950 w-64`}
      >
        <div className="h-full flex flex-col">
          {/* Logo */}
          <div className="p-6 border-b border-white/20">
            <Link href="/" className="flex items-center">
              <div className="relative">
                <img src="/images/ace-logo.png" alt="ACE-SPED" className="h-10 w-10 rounded-full object-contain bg-white/10 ring-2 ring-white/40" />
              </div>
              <div className="ml-3">
                <h1 className="text-lg font-bold text-white">
                  ACE Portal
                </h1>
                <p className="text-xs text-green-100 font-medium">Deputy Leader</p>
              </div>
            </Link>
          </div>

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto p-4">
            <ul className="space-y-2">
              {navigation.map((item) => {
                const Icon = item.icon;
                const hasChildren = Boolean(item.children?.length);
                const isChildActive = item.children?.some((child) => pathname === child.href || pathname.startsWith(`${child.href}/`)) ?? false;
                const isActive = hasChildren
                  ? isChildActive
                  : pathname === item.href || (item.href !== '/deputy-center-leader' && pathname.startsWith(`${item.href}/`));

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
                          <Icon className={`h-5 w-5 mr-3 ${isActive ? 'text-green-700' : 'text-white'}`} />
                          <span className="font-semibold">{item.name}</span>
                        </span>
                        <ChevronRight className={`h-4 w-4 transition-transform ${isFlyoutOpen ? 'translate-x-0.5' : ''} ${isActive ? 'text-green-700' : 'text-white'}`} />
                      </button>

                      {mounted && isFlyoutOpen && createPortal(
                        <div
                          className="fixed z-50 w-56 rounded-lg border border-green-800 bg-green-900 shadow-xl py-2"
                          style={{ left: flyoutPos.left, top: flyoutPos.top }}
                          onMouseEnter={() => openNavFlyout(item.name)}
                          onMouseLeave={scheduleCloseNavFlyout}
                          role="menu"
                        >
                          {item.children!.map((child) => {
                            const ChildIcon = child.icon;
                            const childActive = pathname === child.href || pathname.startsWith(`${child.href}/`);
                            return (
                              <Link
                                key={child.name}
                                href={child.href}
                                role="menuitem"
                                className={`flex items-center px-4 py-2.5 text-sm transition-colors ${childActive
                                  ? 'bg-white text-green-800'
                                  : 'text-white hover:bg-white/15'
                                  }`}
                              >
                                <ChildIcon className={`h-4 w-4 mr-3 ${childActive ? 'text-green-700' : 'text-white'}`} />
                                <span className="font-semibold">{child.name}</span>
                              </Link>
                            );
                          })}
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
                onClick={async () => {
                  try {
                    await fetch('/api/auth/logout', { method: 'POST' });
                    window.location.href = '/login';
                  } catch (error) {
                    console.error('Logout failed:', error);
                  }
                }}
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
      <div className={`min-w-0 max-w-full overflow-x-hidden ${sidebarOpen ? 'ml-64' : 'ml-0'} transition-all duration-300 ${noPageScroll ? 'h-screen flex flex-col' : ''}`}>
        {/* Top Bar */}
        <header className={`bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 z-30 ${noPageScroll ? 'shrink-0' : 'sticky top-0'}`}>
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

              {/* Search Bar */}
              <div className="ml-6 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search..."
                  className="pl-10 pr-4 py-2 w-80 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm text-gray-900 dark:text-white"
                />
              </div>
            </div>

            <div className="flex items-center space-x-4">
              {/* Notifications */}
              <button className="relative p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
                <Bell className="h-6 w-6" />
                <span className="absolute top-1 right-1 h-2 w-2 bg-red-500 rounded-full"></span>
              </button>

              {/* User Menu */}
              <button className="flex items-center space-x-2 p-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
                <User className="h-6 w-6" />
                <ChevronDown className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main
          className={`min-w-0 max-w-full px-4 sm:px-6 lg:px-8 xl:px-10 ${
            noPageScroll
              ? 'flex-1 min-h-0 overflow-hidden py-3'
              : 'min-h-screen py-6 lg:py-8 pb-12'
          }`}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
