"use client";

import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRightLeft,
  BarChart2,
  BarChart3,
  Blocks,
  BookOpen,
  ClipboardList,
  Database,
  FileText,
  Folder,
  GraduationCap,
  Image as ImageIcon,
  Key,
  LayoutDashboard,
  LifeBuoy,
  Mail,
  Newspaper,
  Settings,
  Share,
  Shield,
  User,
  UserCircle,
  UserPlus,
  Users,
  Wallet,
  Youtube,
  type LucideIcon,
} from 'lucide-react';
import type { NavFeature, NavFeatureModule } from '@/lib/role-nav';

export type RoleNavChild = {
  name: string;
  href: string;
  icon: LucideIcon;
  children?: RoleNavChild[];
};

export type RoleNavItem = {
  name: string;
  href: string;
  icon: LucideIcon;
  children?: RoleNavChild[];
};

const ICON_BY_SLUG: Record<string, LucideIcon> = {
  dashboard: LayoutDashboard,
  administration: Shield,
  admissions: ClipboardList,
  'app-features': Blocks,
  'all-settings': Settings,
  academics: GraduationCap,
  profile: User,
  publications: FileText,
  hero: ImageIcon,
  services: BookOpen,
  programs: GraduationCap,
  courses: BookOpen,
  'manage-fees': Wallet,
  news: Newspaper,
  'headline-stats': BarChart3,
  youtube: Youtube,
  dlis: FileText,
  roles: Shield,
  email: Mail,
  'access-codes': Key,
  logs: Activity,
  settings: Settings,
  reports: FileText,
  'share-docs': Share,
  database: Database,
};

const ICON_BY_NAME: Record<string, LucideIcon> = {
  Dashboard: LayoutDashboard,
  Administration: Shield,
  Admissions: ClipboardList,
  'App Features': Blocks,
  'App Roles': Shield,
  'All Settings': Settings,
  Academics: GraduationCap,
  Publications: FileText,
  'News Settings': Newspaper,
  'Fees Settings': Wallet,
  'Hero Settings': ImageIcon,
  'Auto email Responses': Mail,
  'YouTube Settings': Youtube,
  Profile: User,
  'Manage Services': BookOpen,
  'Manage Session': ArrowRightLeft,
  'Manage Courses': BookOpen,
  'Manage Programs': GraduationCap,
  'Manage News': Newspaper,
  'Headline Stats': BarChart3,
  'Manage Youtube': Youtube,
  'Manage Hero': ImageIcon,
  DLIs: FileText,
  'Manage Roles': Shield,
  'Manage Email Messages': Mail,
  'Access Codes': Key,
  'Activity Logs': Activity,
  'System Settings': Settings,
  Settings: Settings,
  Reports: FileText,
  'Share Docs': Share,
  Database: Database,
  Users: Users,
  'Manage Team': UserCircle,
  Lecturers: Users,
  Applicants: UserPlus,
  'IVET Applicants': ClipboardList,
  'Admission Exercise': FileText,
  Students: GraduationCap,
  'All Students': GraduationCap,
  'Manage Fees': Wallet,
  'Academic Fees': Wallet,
  'Acceptance Fee': Wallet,
  'School Fees': GraduationCap,
  'Other Fees': FileText,
  'Course Registration': BookOpen,
  Results: BarChart2,
  Documents: Folder,
  Support: LifeBuoy,
};

function iconFor(name: string, slug?: string): LucideIcon {
  if (slug && ICON_BY_SLUG[slug]) return ICON_BY_SLUG[slug];
  return ICON_BY_NAME[name] || FileText;
}

function mapModules(modules: NavFeatureModule[]): RoleNavChild[] {
  return modules.map((module) => ({
    name: module.name,
    href: module.route,
    icon: iconFor(module.name),
    ...(module.children?.length ? { children: mapModules(module.children) } : {}),
  }));
}

export function featuresToNavItems(features: NavFeature[]): RoleNavItem[] {
  return features.map((feature) => {
    const children = feature.modules?.length ? mapModules(feature.modules) : undefined;
    return {
      name: feature.name,
      href: feature.route,
      icon: iconFor(feature.name, feature.slug),
      ...(children?.length ? { children } : {}),
    };
  });
}

/** Flatten MENU children for layouts that only render a flat list. */
export function flattenNavItems(items: RoleNavItem[]): RoleNavItem[] {
  const result: RoleNavItem[] = [];
  const walkChildren = (children: RoleNavChild[]) => {
    for (const child of children) {
      if (child.children?.length) {
        walkChildren(child.children);
      } else {
        result.push({ name: child.name, href: child.href, icon: child.icon });
      }
    }
  };
  for (const item of items) {
    if (item.children?.length) {
      walkChildren(item.children);
    } else {
      result.push(item);
    }
  }
  return result;
}

type UseRoleNavigationOptions = {
  fallback: RoleNavItem[];
  flattenMenus?: boolean;
};

export function useRoleNavigation({
  fallback,
  flattenMenus = false,
}: UseRoleNavigationOptions) {
  const [features, setFeatures] = useState<NavFeature[] | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        setLoading(true);
        const response = await fetch('/api/auth/nav');
        const data = await response.json();
        if (!cancelled && response.ok && data.success && Array.isArray(data.features)) {
          setFeatures(data.features);
        } else if (!cancelled) {
          setFeatures(null);
        }
      } catch (error) {
        console.error('Failed to load role navigation:', error);
        if (!cancelled) setFeatures(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const navigation = useMemo(() => {
    // Avoid flashing the full hardcoded fallback before DB features arrive.
    if (loading) return [];
    // null = request failed / unauthenticated → offline fallback.
    // [] = role has no checked features → empty nav (do not invent items).
    if (features === null) return fallback;
    const items = featuresToNavItems(features);
    return flattenMenus ? flattenNavItems(items) : items;
  }, [features, fallback, flattenMenus, loading]);

  return { navigation, loading, fromDatabase: features !== null };
}
