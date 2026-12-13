"use client";

import React, { useEffect, useState } from "react";
import { BarChart2 } from "lucide-react";
import PageLoader from "@/app/components/shared/PageLoader";

type ResultCourse = {
  id: string;
  courseCode: string;
  courseTitle: string;
  units: number;
  grade: string | null;
  score: number | null;
  status: string;
};

type ResultSummary = {
  session: string;
  semester: string;
  gpa: string;
  courseCount: number;
  releasedCount: number;
  status: string;
  courses: ResultCourse[];
};

type ResultsPayload = {
  success: boolean;
  message?: string;
  cgpa?: string;
  summaries?: ResultSummary[];
};

export default function ResultsPage() {
  const [data, setData] = useState<ResultsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openKey, setOpenKey] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    fetch("/api/students/results")
      .then(async (res) => {
        const payload = (await res.json()) as ResultsPayload;
        if (!res.ok || !payload.success) {
          throw new Error(payload.message || "Failed to load results");
        }
        if (!cancelled) {
          setData(payload);
          const first = payload.summaries?.[0];
          if (first) setOpenKey(`${first.session}::${first.semester}`);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load results");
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
        <PageLoader label="Loading results…" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-[1600px] rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
        {error || "Unable to load results."}
      </div>
    );
  }

  const summaries = data.summaries || [];

  return (
    <div className="w-full max-w-[1600px] mx-auto">
      <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Results
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Academic performance from your registered courses.
          </p>
        </div>
        <div className="flex items-center space-x-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-800 rounded-xl px-4 py-3">
          <BarChart2 className="h-6 w-6 text-amber-600 dark:text-amber-400" />
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-amber-700 dark:text-amber-300">
              CGPA
            </p>
            <p className="text-sm font-semibold text-amber-800 dark:text-amber-100">
              {data.cgpa}
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-6 mb-8">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Session Results Summary
        </h2>

        {summaries.length === 0 ? (
          <p className="text-sm text-gray-600 dark:text-gray-400">
            No registered courses yet. Results will appear here after you register and grades
            are published.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">
                    Session
                  </th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">
                    Semester
                  </th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">
                    GPA
                  </th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">
                    Status
                  </th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">
                    Courses
                  </th>
                </tr>
              </thead>
              <tbody>
                {summaries.map((result) => {
                  const key = `${result.session}::${result.semester}`;
                  const open = openKey === key;
                  return (
                    <React.Fragment key={key}>
                      <tr className="border-b border-gray-100 dark:border-gray-700/60 hover:bg-gray-50 dark:hover:bg-gray-800/60">
                        <td className="py-3 px-4 text-gray-900 dark:text-white font-medium">
                          {result.session}
                        </td>
                        <td className="py-3 px-4 text-gray-700 dark:text-gray-200">
                          {result.semester} Semester
                        </td>
                        <td className="py-3 px-4 text-gray-900 dark:text-white font-semibold">
                          {result.gpa}
                        </td>
                        <td className="py-3 px-4">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200">
                            {result.status}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => setOpenKey(open ? null : key)}
                            className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
                          >
                            {open ? "Hide courses" : `View ${result.courseCount} courses`}
                          </button>
                        </td>
                      </tr>
                      {open
                        ? result.courses.map((course) => (
                            <tr
                              key={course.id}
                              className="border-b border-gray-50 bg-gray-50/70 dark:border-gray-800 dark:bg-gray-900/40"
                            >
                              <td className="py-2 px-4 pl-8 text-gray-700 dark:text-gray-300" colSpan={2}>
                                <span className="font-medium">{course.courseCode}</span>
                                {" — "}
                                {course.courseTitle}
                              </td>
                              <td className="py-2 px-4 text-gray-700 dark:text-gray-300">
                                {course.units} units
                              </td>
                              <td className="py-2 px-4 text-gray-700 dark:text-gray-300">
                                {course.grade || "—"}
                                {course.score != null ? ` (${course.score})` : ""}
                              </td>
                              <td className="py-2 px-4 text-gray-500">{course.status}</td>
                            </tr>
                          ))
                        : null}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
