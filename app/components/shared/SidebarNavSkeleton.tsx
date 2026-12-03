"use client";

import React from 'react';

type SidebarNavSkeletonProps = {
  /** Number of placeholder rows */
  count?: number;
  /** Match dark/green sidebars (deputy) vs light sidebars */
  tone?: 'light' | 'dark';
};

export default function SidebarNavSkeleton({
  count = 7,
  tone = 'light',
}: SidebarNavSkeletonProps) {
  const widths = ['72%', '86%', '64%', '78%', '58%', '82%', '70%', '75%'];
  const isDark = tone === 'dark';

  return (
    <ul className="space-y-2" aria-busy="true" aria-label="Loading navigation">
      {Array.from({ length: count }).map((_, index) => (
        <li key={index}>
          <div
            className={`flex items-center gap-3 rounded-lg px-4 py-3 ${
              isDark ? 'bg-white/5' : 'bg-gray-50 dark:bg-gray-700/40'
            }`}
          >
            <span
              className={`h-5 w-5 shrink-0 animate-pulse rounded-md ${
                isDark ? 'bg-white/25' : 'bg-gray-200 dark:bg-gray-600'
              }`}
            />
            <span
              className={`h-3.5 animate-pulse rounded-full ${
                isDark ? 'bg-white/20' : 'bg-gray-200 dark:bg-gray-600'
              }`}
              style={{ width: widths[index % widths.length] }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
