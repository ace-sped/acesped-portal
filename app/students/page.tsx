"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Wallet,
  BookOpen,
  BarChart2,
  Calendar,
  Clock,
  GraduationCap,
} from "lucide-react";
import PageLoader from "@/app/components/shared/PageLoader";

type DashboardPayload = {
  success: boolean;
  message?: string;
  student?: {
    firstName: string;
    fullName: string;
    matricNumber: string | null;
    programme: { title: string; level: string; admissionSession: string } | null;
  };
  session?: {
    academicSession: string;
    semester: string;
    displayText: string;
  };
  stats?: {
    outstandingFees: { value: string; subtitle: string };
    registeredCourses: { value: number; subtitle: string };
    gpa: { value: string; subtitle: string };
    nextActivity: { value: string; subtitle: string };
  };
  glance?: string[];
};

const QUICK_LINKS = [
  {
    title: "Manage Fees",
    description: "View your invoices and complete payments online.",
    href: "/students/manage-fees",
    icon: Wallet,
  },
  {
    title: "Register Courses",
    description: "Select and confirm your courses for this semester.",
    href: "/students/course-registration",
    icon: BookOpen,
  },
  {
    title: "View Results",
    description: "Check your grades and academic performance.",
    href: "/students/results",
    icon: BarChart2,
  },
];

export default function StudentDashboard() {
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    fetch("/api/students/dashboard")
      .then(async (res) => {
        const payload = (await res.json()) as DashboardPayload;
        if (!res.ok || !payload.success) {
          throw new Error(payload.message || "Failed to load dashboard");
        }
        if (!cancelled) setData(payload);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load dashboard");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <PageLoader label="Loading dashboard…" />
      </div>
    );
  }

  if (error || !data?.stats || !data.session) {
    return (
      <div className="mx-auto max-w-[1600px] rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
        {error || "Unable to load dashboard information."}
      </div>
    );
  }

  const statCards = [
    {
      title: "Outstanding Fees",
      value: data.stats.outstandingFees.value,
      subtitle: data.stats.outstandingFees.subtitle,
      icon: Wallet,
      color: "from-emerald-500 to-emerald-600",
    },
    {
      title: "Registered Courses",
      value: data.stats.registeredCourses.value,
      subtitle: data.stats.registeredCourses.subtitle,
      icon: BookOpen,
      color: "from-blue-500 to-blue-600",
    },
    {
      title: "Current GPA",
      value: data.stats.gpa.value,
      subtitle: data.stats.gpa.subtitle,
      icon: BarChart2,
      color: "from-amber-500 to-amber-600",
    },
    {
      title: "Next Academic Activity",
      value: data.stats.nextActivity.value,
      subtitle: data.stats.nextActivity.subtitle,
      icon: Calendar,
      color: "from-purple-500 to-purple-600",
    },
  ];

  return (
    <div className="w-full max-w-[1600px] mx-auto">
      <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Welcome{data.student?.firstName ? `, ${data.student.firstName}` : ""}
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            {data.student?.programme
              ? `${data.student.programme.title}${
                  data.student.matricNumber ? ` · ${data.student.matricNumber}` : ""
                }`
              : "Track your fees, courses and results in one place."}
          </p>
        </div>
        <div className="flex items-center space-x-3 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800 rounded-xl px-4 py-3">
          <GraduationCap className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
              Current Session
            </p>
            <p className="text-sm text-emerald-800 dark:text-emerald-200">
              {data.session.displayText}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 mb-8">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.title}
              className="bg-white dark:bg-gray-800 rounded-xl shadow-sm hover:shadow-md transition-shadow p-5 border border-gray-100 dark:border-gray-700"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`p-3 rounded-lg bg-linear-to-br ${stat.color}`}>
                  <Icon className="h-6 w-6 text-white" />
                </div>
                <Clock className="h-4 w-4 text-gray-400" />
              </div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">
                {stat.title}
              </p>
              <p className="text-2xl font-semibold text-gray-900 dark:text-white mb-1 line-clamp-2">
                {typeof stat.value === "number" ? stat.value.toString() : stat.value}
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">{stat.subtitle}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Quick Actions
            </h2>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              Frequently used student services
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {QUICK_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.title}
                  href={item.href}
                  className="group rounded-xl border border-gray-100 dark:border-gray-700 bg-gray-50/60 dark:bg-gray-800/60 hover:border-emerald-200 dark:hover:border-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-900/10 transition-colors p-4 flex flex-col h-full"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="p-2 rounded-lg bg-white dark:bg-gray-900 shadow-sm">
                      <Icon className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                    </div>
                  </div>
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-1">
                    {item.title}
                  </h3>
                  <p className="text-xs text-gray-600 dark:text-gray-400 flex-1">
                    {item.description}
                  </p>
                  <span className="mt-3 text-xs font-medium text-emerald-600 dark:text-emerald-400 group-hover:underline">
                    Open
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            At a Glance
          </h2>
          <ul className="space-y-3 text-sm text-gray-700 dark:text-gray-300">
            {(data.glance || []).map((item, index) => (
              <li key={item} className="flex items-start">
                <span
                  className={`mt-1 h-2 w-2 rounded-full mr-2 ${
                    index === 0
                      ? "bg-emerald-500"
                      : index === 1
                        ? "bg-blue-500"
                        : "bg-amber-500"
                  }`}
                />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
