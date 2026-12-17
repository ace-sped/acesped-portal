'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { ChevronDown, ChevronRight } from 'lucide-react';
import type { RoleNavChild, RoleNavItem } from '@/app/hooks/useRoleNavigation';

const VIEWPORT_PAD = 8;

/** Keep a right-hand flyout inside the viewport and scroll when it is taller than the screen. */
function placeFlyout(anchorTop: number) {
  const minHeight = 120;
  const top = Math.max(
    VIEWPORT_PAD,
    Math.min(anchorTop, window.innerHeight - VIEWPORT_PAD - minHeight)
  );
  const maxHeight = Math.max(minHeight, window.innerHeight - top - VIEWPORT_PAD);
  return { top, maxHeight };
}

function isNavTreeActive(item: RoleNavChild, pathname: string, rootHref?: string): boolean {
  if (pathname === item.href || pathname.startsWith(`${item.href}/`)) return true;
  if (rootHref && item.href === rootHref && pathname === rootHref) return true;
  return item.children?.some((child) => isNavTreeActive(child, pathname, rootHref)) ?? false;
}

function MobileNestedItem({
  item,
  pathname,
  depth,
  onNavigate,
  rootHref,
}: {
  item: RoleNavChild;
  pathname: string;
  depth: number;
  onNavigate?: () => void;
  rootHref?: string;
}) {
  const ChildIcon = item.icon;
  const hasChildren = Boolean(item.children?.length);
  const active = isNavTreeActive(item, pathname, rootHref);
  const [open, setOpen] = useState(active);

  useEffect(() => {
    if (active) setOpen(true);
  }, [active, pathname]);

  if (!hasChildren) {
    return (
      <Link
        href={item.href}
        onClick={onNavigate}
        className={`flex items-center rounded-lg px-3 py-2.5 text-sm transition-colors ${
          active ? 'bg-white text-green-800' : 'text-white/95 hover:bg-white/15'
        }`}
        style={{ paddingLeft: `${0.75 + depth * 0.75}rem` }}
      >
        <ChildIcon
          className={`mr-2.5 h-4 w-4 shrink-0 ${active ? 'text-green-700' : 'text-white'}`}
        />
        <span className="font-semibold">{item.name}</span>
      </Link>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm transition-colors ${
          active ? 'bg-white/15 text-white' : 'text-white/95 hover:bg-white/15'
        }`}
        style={{ paddingLeft: `${0.75 + depth * 0.75}rem` }}
      >
        <span className="flex min-w-0 items-center">
          <ChildIcon className="mr-2.5 h-4 w-4 shrink-0 text-white" />
          <span className="truncate font-semibold">{item.name}</span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open ? (
        <div className="mt-0.5 space-y-0.5 border-l border-white/15 ml-4">
          {item.children!.map((child) => (
            <MobileNestedItem
              key={`${child.name}-${child.href}`}
              item={child}
              pathname={pathname}
              depth={depth + 1}
              onNavigate={onNavigate}
              rootHref={rootHref}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function DesktopFlyoutItem({
  item,
  pathname,
  onNavigate,
  keepParentOpen,
  rootHref,
}: {
  item: RoleNavChild;
  pathname: string;
  onNavigate?: () => void;
  keepParentOpen?: () => void;
  rootHref?: string;
}) {
  const ChildIcon = item.icon;
  const hasChildren = Boolean(item.children?.length);
  const childActive = isNavTreeActive(item, pathname, rootHref);
  const [nestedOpen, setNestedOpen] = useState(false);
  const [nestedPos, setNestedPos] = useState({ top: 0, left: 0, maxHeight: 320 });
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
      const left = Math.min(rect.right + 4, window.innerWidth - menuWidth - VIEWPORT_PAD);
      const { top, maxHeight } = placeFlyout(rect.top);
      setNestedPos({ top, left: Math.max(VIEWPORT_PAD, left), maxHeight });
    }
    setNestedOpen(true);
  };

  const scheduleCloseNested = () => {
    clearNestedClose();
    nestedCloseTimeout.current = setTimeout(() => {
      setNestedOpen(false);
    }, 120);
  };

  useEffect(() => () => clearNestedClose(), []);

  if (!hasChildren) {
    return (
      <Link
        href={item.href}
        role="menuitem"
        onClick={onNavigate}
        className={`flex items-center px-3 py-2 text-sm transition-colors ${
          childActive ? 'bg-white text-green-800' : 'text-white hover:bg-white/15'
        }`}
      >
        <ChildIcon
          className={`mr-2.5 h-4 w-4 shrink-0 ${childActive ? 'text-green-700' : 'text-white'}`}
        />
        {item.name}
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
        className={`flex w-full items-center justify-between px-3 py-2 text-sm transition-colors ${
          childActive ? 'bg-white text-green-800' : 'text-white hover:bg-white/15'
        }`}
      >
        <span className="flex min-w-0 items-center">
          <ChildIcon
            className={`mr-2.5 h-4 w-4 shrink-0 ${childActive ? 'text-green-700' : 'text-white'}`}
          />
          <span className="truncate">{item.name}</span>
        </span>
        <ChevronRight
          className={`ml-2 h-3.5 w-3.5 shrink-0 ${childActive ? 'text-green-700' : 'text-white'}`}
        />
      </button>

      {nestedOpen
        ? createPortal(
            <div
              className="fixed z-[120] w-[min(14rem,calc(100vw-1rem))] min-w-52 overflow-y-auto overscroll-contain rounded-lg border border-green-800 bg-green-900 py-2 shadow-xl"
              style={{ left: nestedPos.left, top: nestedPos.top, maxHeight: nestedPos.maxHeight }}
              onMouseEnter={openNested}
              onMouseLeave={scheduleCloseNested}
              role="menu"
            >
              {item.children!.map((nested) => (
                <DesktopFlyoutItem
                  key={`${nested.name}-${nested.href}`}
                  item={nested}
                  pathname={pathname}
                  onNavigate={onNavigate}
                  keepParentOpen={() => {
                    keepParentOpen?.();
                    openNested();
                  }}
                  rootHref={rootHref}
                />
              ))}
            </div>,
            document.body
          )
        : null}
    </div>
  );
}

export default function DashboardSidebarNav({
  navigation,
  pathname,
  isMobile,
  onNavigate,
  rootHref,
  compact = false,
}: {
  navigation: RoleNavItem[];
  pathname: string;
  isMobile: boolean;
  onNavigate?: () => void;
  rootHref?: string;
  /** Slightly denser spacing for admin-style sidebars */
  compact?: boolean;
}) {
  const [openFlyout, setOpenFlyout] = useState<string | null>(null);
  const [openAccordion, setOpenAccordion] = useState<string | null>(null);
  const [flyoutPos, setFlyoutPos] = useState({ top: 0, left: 0, maxHeight: 480 });
  const [mounted, setMounted] = useState(false);
  const flyoutItemRefs = useRef<Record<string, HTMLLIElement | null>>({});
  const flyoutCloseTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setOpenFlyout(null);
  }, [pathname, isMobile]);

  useEffect(() => {
    if (!isMobile) return;
    const activeParent = navigation.find(
      (item) =>
        Boolean(item.children?.length) && isNavTreeActive(item, pathname, rootHref)
    );
    setOpenAccordion(activeParent?.name ?? null);
  }, [isMobile, navigation, pathname, rootHref]);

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
      const { top, maxHeight } = placeFlyout(rect.top);
      setFlyoutPos({ top, left: rect.right + 4, maxHeight });
    }
    setOpenFlyout(name);
  };

  const scheduleCloseNavFlyout = () => {
    clearFlyoutClose();
    flyoutCloseTimeout.current = setTimeout(() => {
      setOpenFlyout(null);
    }, 150);
  };

  useEffect(() => () => clearFlyoutClose(), []);

  useEffect(() => {
    if (!openFlyout || isMobile) return;
    const update = () => {
      const el = flyoutItemRefs.current[openFlyout];
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const { top, maxHeight } = placeFlyout(rect.top);
      setFlyoutPos({ top, left: rect.right + 4, maxHeight });
    };
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [openFlyout, isMobile]);

  const itemPad = compact ? 'px-3 py-2' : 'px-3 py-2.5 sm:px-4 sm:py-3';
  const iconSize = compact ? 'h-4 w-4 mr-2.5' : 'h-5 w-5 mr-3';
  const textSize = compact ? 'text-sm' : 'text-sm sm:text-[0.95rem]';

  return (
    <ul className={compact ? 'space-y-1' : 'space-y-1.5'}>
      {navigation.map((item) => {
        const Icon = item.icon;
        const hasChildren = Boolean(item.children?.length);
        const isChildActive =
          item.children?.some((child) => isNavTreeActive(child, pathname, rootHref)) ?? false;
        const isActive = hasChildren
          ? isChildActive
          : pathname === item.href ||
            (rootHref
              ? item.href === rootHref
                ? pathname === rootHref
                : pathname.startsWith(`${item.href}/`)
              : pathname.startsWith(`${item.href}/`));

        if (hasChildren && isMobile) {
          const open = openAccordion === item.name;
          return (
            <li key={`${item.name}-${item.href}`}>
              <button
                type="button"
                onClick={() => setOpenAccordion(open ? null : item.name)}
                aria-expanded={open}
                className={`flex w-full items-center justify-between rounded-lg transition-colors ${itemPad} ${
                  isActive
                    ? 'bg-white text-green-800 shadow-sm'
                    : 'text-white hover:bg-white/15'
                }`}
              >
                <span className="flex min-w-0 items-center">
                  <Icon
                    className={`${iconSize} shrink-0 ${
                      isActive ? 'text-green-700' : 'text-white'
                    }`}
                  />
                  <span className={`truncate font-semibold ${textSize}`}>{item.name}</span>
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 transition-transform ${
                    open ? 'rotate-180' : ''
                  } ${isActive ? 'text-green-700' : 'text-white'}`}
                />
              </button>
              {open ? (
                <div className="mt-1 space-y-0.5 rounded-lg bg-black/10 p-1.5">
                  {item.children!.map((child) => (
                    <MobileNestedItem
                      key={`${child.name}-${child.href}`}
                      item={child}
                      pathname={pathname}
                      depth={0}
                      onNavigate={onNavigate}
                      rootHref={rootHref}
                    />
                  ))}
                </div>
              ) : null}
            </li>
          );
        }

        if (hasChildren) {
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
                className={`flex w-full items-center justify-between rounded-lg transition-colors ${itemPad} ${
                  isActive
                    ? 'bg-white text-green-800 shadow-sm'
                    : 'text-white hover:bg-white/15'
                }`}
                aria-expanded={isFlyoutOpen}
                aria-haspopup="menu"
              >
                <span className="flex min-w-0 items-center">
                  <Icon
                    className={`${iconSize} shrink-0 ${
                      isActive ? 'text-green-700' : 'text-white'
                    }`}
                  />
                  <span className={`truncate font-semibold ${textSize}`}>{item.name}</span>
                </span>
                <ChevronRight
                  className={`h-3.5 w-3.5 shrink-0 transition-transform ${
                    isFlyoutOpen ? 'translate-x-0.5' : ''
                  } ${isActive ? 'text-green-700' : 'text-white'}`}
                />
              </button>

              {mounted && isFlyoutOpen
                ? createPortal(
                    <div
                      className="fixed z-50 w-[min(16rem,calc(100vw-1rem))] min-w-52 overflow-y-auto overscroll-contain rounded-lg border border-green-800 bg-green-900 py-2 shadow-xl"
                      style={{
                        left: flyoutPos.left,
                        top: flyoutPos.top,
                        maxHeight: flyoutPos.maxHeight,
                      }}
                      onMouseEnter={() => openNavFlyout(item.name)}
                      onMouseLeave={scheduleCloseNavFlyout}
                      role="menu"
                    >
                      {item.children!.map((child) => (
                        <DesktopFlyoutItem
                          key={`${child.name}-${child.href}`}
                          item={child}
                          pathname={pathname}
                          onNavigate={() => {
                            setOpenFlyout(null);
                            onNavigate?.();
                          }}
                          keepParentOpen={() => openNavFlyout(item.name)}
                          rootHref={rootHref}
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
              onClick={onNavigate}
              className={`flex items-center rounded-lg transition-colors ${itemPad} ${
                isActive
                  ? 'bg-white text-green-800 shadow-sm'
                  : 'text-white hover:bg-white/15'
              }`}
            >
              <Icon
                className={`${iconSize} shrink-0 ${
                  isActive ? 'text-green-700' : 'text-white'
                }`}
              />
              <span className={`font-semibold ${textSize}`}>{item.name}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
