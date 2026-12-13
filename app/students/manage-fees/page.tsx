'use client';

import Link from 'next/link';
import { ArrowRight, BadgeCheck, GraduationCap, Receipt, Wallet } from 'lucide-react';

const FEE_LINKS = [
  {
    title: 'Acceptance Fee',
    description: 'Pay and upload evidence for your acceptance fee.',
    href: '/students/manage-fees/acceptance-fee',
    icon: BadgeCheck,
  },
  {
    title: 'School Fees',
    description: 'View school fee invoices and complete payment.',
    href: '/students/manage-fees/school-fees',
    icon: GraduationCap,
  },
  {
    title: 'Other Fees',
    description: 'Additional programme-related fee charges.',
    href: '/students/manage-fees/other-fees',
    icon: Receipt,
  },
];

export default function StudentManageFeesHubPage() {
  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-6">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-emerald-700">
            <Wallet className="h-3.5 w-3.5" />
            Manage Fees
          </div>
          <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl dark:text-white">
            Manage Fees
          </h1>
          <p className="mt-1 text-sm text-gray-600 sm:text-base dark:text-gray-400">
            Choose a fee category to view invoices, pay, and upload evidence.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {FEE_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group rounded-xl border border-gray-100 bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md dark:border-gray-700 dark:bg-gray-800"
              >
                <div className="mb-3 inline-flex rounded-lg bg-emerald-50 p-2.5 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                  {item.title}
                </h2>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                  {item.description}
                </p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-emerald-700 group-hover:gap-2 dark:text-emerald-400">
                  Open
                  <ArrowRight className="h-4 w-4" />
                </span>
              </Link>
            );
          })}
        </div>
    </div>
  );
}
