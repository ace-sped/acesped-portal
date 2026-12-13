"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Wallet,
  BookOpen,
  BarChart2,
  User,
  Folder,
  LifeBuoy,
  LogOut,
  Menu,
  X,
  Bell,
  Search,
  ChevronDown,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  BadgeCheck,
  GraduationCap,
  Receipt,
  Share,
} from "lucide-react";
import { useRoleNavigation, type RoleNavItem } from "@/app/hooks/useRoleNavigation";
import { useDashboardSidebar } from "@/app/hooks/useDashboardSidebar";
import SidebarNavSkeleton from "@/app/components/shared/SidebarNavSkeleton";
import DashboardSidebarNav from "@/app/components/shared/DashboardSidebarNav";

const FALLBACK_NAVIGATION: RoleNavItem[] = [
  { name: "Dashboard", href: "/students", icon: LayoutDashboard },
  {
    name: "Manage Fees",
    href: "/students/manage-fees",
    icon: Wallet,
    children: [
      { name: "Acceptance Fee", href: "/students/manage-fees/acceptance-fee", icon: BadgeCheck },
      { name: "School Fees", href: "/students/manage-fees/school-fees", icon: GraduationCap },
      { name: "Other Fees", href: "/students/manage-fees/other-fees", icon: Receipt },
    ],
  },
  {
    name: "Course Registration",
    href: "/students/course-registration",
    icon: BookOpen,
  },
  { name: "Results", href: "/students/results", icon: BarChart2 },
  { name: "My Profile", href: "/students/my-profile", icon: User },
  { name: "Documents", href: "/students/documents", icon: Folder },
  { name: "Share Docs", href: "/students/share-docs", icon: Share },
  { name: "Support", href: "/students/support", icon: LifeBuoy },
];

interface StudentLayoutProps {
  children: React.ReactNode;
}

interface CurrentUser {
  id: string;
  email: string;
  firstname?: string;
  surname?: string;
  avatar?: string;
  role: string;
}

export default function StudentLayout({ children }: StudentLayoutProps) {
  const {
    sidebarOpen,
    isMobile,
    closeSidebar,
    toggleSidebar,
    onNavigate,
  } = useDashboardSidebar();
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const { navigation, loading: loadingNav } = useRoleNavigation({
    fallback: FALLBACK_NAVIGATION,
  });
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement | null>(null);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const fetchCurrentUser = async () => {
      try {
        const response = await fetch("/api/auth/me");
        if (response.ok) {
          const data = await response.json();
          if (data.success && data.user) {
            setCurrentUser(data.user);
            // Check if this is first login by checking if password needs to be changed
            // We can add a flag in the JWT or check user metadata
          } else {
            // Not authenticated, redirect to login
            router.push("/students/login");
          }
        } else {
          // Not authenticated, redirect to login
          router.push("/students/login");
        }
      } catch (error) {
        console.error("Failed to fetch current user:", error);
        router.push("/students/login");
      } finally {
        setLoadingUser(false);
      }
    };

    fetchCurrentUser();
  }, [router]);

  // Allow child pages (e.g. /students/profile) to open the change-password modal
  useEffect(() => {
    const onOpen = () => setShowPasswordModal(true);
    window.addEventListener("student:open-change-password", onOpen);
    return () => window.removeEventListener("student:open-change-password", onOpen);
  }, []);

  const getInitials = () => {
    if (!currentUser) return "ST";
    const first = currentUser.firstname?.[0] || "";
    const last = currentUser.surname?.[0] || "";
    return (first + last).toUpperCase() || currentUser.email[0].toUpperCase();
  };

  const getDisplayName = () => {
    if (!currentUser) return "Student";
    if (currentUser.firstname && currentUser.surname) {
      return `${currentUser.firstname} ${currentUser.surname}`;
    }
    if (currentUser.firstname) return currentUser.firstname;
    return currentUser.email.split("@")[0];
  };

  useEffect(() => {
    setUserMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!userMenuOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!userMenuRef.current?.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [userMenuOpen]);

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      router.push("/students/login");
    }
  };

  const handlePasswordChange = async () => {
    setPasswordError("");

    if (!newPassword || !confirmPassword) {
      setPasswordError("Please fill in all fields");
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError("Password must be at least 8 characters long");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("Passwords do not match");
      return;
    }

    setUpdatingPassword(true);
    try {
      const response = await fetch("/api/students/change-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ newPassword }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update password");
      }

      setShowPasswordModal(false);
      setNewPassword("");
      setConfirmPassword("");
      alert("Password updated successfully! Please use your new password for future logins.");
    } catch (error: any) {
      setPasswordError(error.message || "Failed to update password");
    } finally {
      setUpdatingPassword(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Password Change Modal */}
      {showPasswordModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-md w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-amber-100 dark:bg-amber-900/20 rounded-lg">
                <Lock className="h-6 w-6 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                  Change Password
                </h2>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Please set a new password for your account
                </p>
              </div>
            </div>

            {passwordError && (
              <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex items-start gap-2">
                <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                <p className="text-sm text-red-800 dark:text-red-200">{passwordError}</p>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    type={showNewPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full pl-10 pr-12 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    placeholder="Enter new password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showNewPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full pl-10 pr-12 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    placeholder="Confirm new password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => setShowPasswordModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  disabled={updatingPassword}
                >
                  Later
                </button>
                <button
                  onClick={handlePasswordChange}
                  disabled={updatingPassword}
                  className="flex-1 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {updatingPassword ? "Updating..." : "Update Password"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isMobile && sidebarOpen ? (
        <div
          className="print:hidden fixed inset-0 z-30 bg-black/50 backdrop-blur-[1px] md:hidden"
          onClick={closeSidebar}
          aria-hidden="true"
        />
      ) : null}

      {/* Sidebar */}
      <aside
        className={`print:hidden fixed top-0 left-0 z-40 h-[100svh] w-[min(16rem,85vw)] max-w-64 transition-transform duration-300 md:w-64 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } bg-linear-to-b from-green-900 to-emerald-900 border-r border-green-950`}
      >
        <div className="h-full flex flex-col">
          {/* Logo */}
          <div className="flex items-center justify-between gap-2 border-b border-white/20 p-4 sm:p-6">
            <Link href="/" className="flex min-w-0 items-center">
              <div className="relative shrink-0">
                <img
                  src="/images/ace-logo.png"
                  alt="ACE-SPED"
                  className="h-10 w-10 rounded-full object-contain bg-white/10 ring-2 ring-white/40"
                />
              </div>
              <div className="ml-3 min-w-0">
                <h1 className="truncate text-lg font-bold text-white">
                  ACE Portal
                </h1>
                <p className="truncate text-xs text-green-100 font-medium">
                  Student Portal
                </p>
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
          <nav className="flex-1 overflow-y-auto p-4">
            {loadingNav ? (
              <SidebarNavSkeleton tone="dark" count={7} />
            ) : (
              <DashboardSidebarNav
                navigation={navigation}
                pathname={pathname}
                isMobile={isMobile}
                onNavigate={onNavigate}
                rootHref="/students"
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
                    {loadingUser ? "..." : getDisplayName()}
                  </p>
                  <p className="text-xs text-green-100 truncate">
                    {loadingUser
                      ? "..."
                      : currentUser?.email || "student@aceportal.com"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="text-white/80 hover:text-white hover:bg-white/15 rounded-md p-1.5 transition-colors ml-2 shrink-0"
                title="Log out"
              >
                <LogOut className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div
        className={`${
          sidebarOpen && !isMobile ? "md:ml-64" : "ml-0"
        } print:ml-0 transition-all duration-300`}
      >
        {/* Top Bar */}
        <header className="print:hidden bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-30">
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

              {/* Search Bar */}
              <div className="relative hidden min-w-0 max-w-md flex-1 md:block">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search courses, results, fees..."
                  className="w-full max-w-sm rounded-lg border border-gray-200 bg-gray-50 py-2 pr-4 pl-10 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-emerald-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                />
              </div>
              <p className="truncate text-sm font-semibold text-gray-800 md:hidden dark:text-gray-100">
                ACE Portal
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              {/* Notifications */}
              <button className="relative rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-gray-200">
                <Bell className="h-5 w-5 sm:h-6 sm:w-6" />
                <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-red-500"></span>
              </button>

              <div className="relative" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((open) => !open)}
                  className="flex items-center gap-1.5 rounded-lg p-1.5 text-gray-700 hover:bg-gray-100 sm:p-2 dark:text-gray-300 dark:hover:bg-gray-700"
                  aria-haspopup="menu"
                  aria-expanded={userMenuOpen}
                  aria-label="User menu"
                >
                  {currentUser?.avatar ? (
                    <img
                      src={currentUser.avatar}
                      alt={getDisplayName()}
                      className="h-8 w-8 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-700 text-sm font-medium text-white">
                      {getInitials()}
                    </div>
                  )}
                  <ChevronDown
                    className={`hidden h-4 w-4 sm:block transition-transform ${
                      userMenuOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {userMenuOpen ? (
                  <div
                    role="menu"
                    className="absolute right-0 z-50 mt-2 w-48 overflow-hidden rounded-xl border border-gray-200 bg-white py-1 shadow-lg dark:border-gray-700 dark:bg-gray-800"
                  >
                    <Link
                      href="/students/my-profile"
                      role="menuitem"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700"
                    >
                      <User className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                      Profile
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => void handleLogout()}
                      className="flex w-full items-center gap-2 px-3 py-2.5 text-sm font-medium text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                    >
                      <LogOut className="h-4 w-4" />
                      Log out
                    </button>
                  </div>
                ) : null}
              </div>

              <button
                type="button"
                onClick={toggleSidebar}
                className="inline-flex rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 md:hidden dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-gray-200"
                aria-label={sidebarOpen ? "Close menu" : "Open menu"}
                aria-expanded={sidebarOpen}
              >
                {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="min-h-screen bg-gray-50 p-4 pb-12 sm:px-6 sm:py-6 lg:px-8 lg:py-8 xl:px-10 dark:bg-gray-900 print:min-h-0 print:bg-white print:p-0">
          {children}
        </main>
      </div>
    </div>
  );
}


