'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  FileText,
  Loader2,
  Printer,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import PageLoader from '@/app/components/shared/PageLoader';
import { feeProgramTypeLabel } from '@/lib/program-fee-type';

type Course = {
  id: string;
  title: string;
  courseCode: string | null;
  creditHours: number | null;
  courseType: string | null;
  semester: string | null;
};

type Program = {
  title: string;
  level: string;
  studyMode: string | null;
};

type RegistrationResponse = {
  success: boolean;
  message?: string;
  code?: string;
  program?: Program;
  programType?: string;
  modeOfStudy?: string;
  session?: string;
  semester?: string;
  schoolFeePaid?: boolean;
  courses?: Course[];
  registeredCourseIds?: string[];
  registeredCourses?: Course[];
  registeredAt?: string | null;
  studentName?: string;
  matricNumber?: string | null;
};

const MAX_UNITS = 24;

function typeCode(type: string | null) {
  const key = (type || '').toLowerCase();
  if (key === 'core' || key === 'compulsory' || key === 'required' || key === 'c') return 'C';
  return 'E';
}

function typeLabel(type: string | null) {
  return typeCode(type) === 'C' ? 'Compulsory' : 'Elective';
}

function unitsOf(courses: Course[], ids: Set<string>) {
  return Array.from(ids).reduce((total, id) => {
    const course = courses.find((c) => c.id === id);
    return total + (course?.creditHours || 0);
  }, 0);
}

function setsEqual(a: Set<string>, b: Set<string>) {
  if (a.size !== b.size) return false;
  for (const id of a) {
    if (!b.has(id)) return false;
  }
  return true;
}

export default function StudentCourseRegistration() {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isAuthError, setIsAuthError] = useState(false);
  const [isNotFound, setIsNotFound] = useState(false);

  const [program, setProgram] = useState<Program | null>(null);
  const [programType, setProgramType] = useState('');
  const [modeOfStudy, setModeOfStudy] = useState('');
  const [courses, setCourses] = useState<Course[]>([]);
  const [session, setSession] = useState('');
  const [semester, setSemester] = useState('');
  const [schoolFeePaid, setSchoolFeePaid] = useState(false);
  const [studentName, setStudentName] = useState('Student');
  const [matricNumber, setMatricNumber] = useState<string | null>(null);
  const [registeredAt, setRegisteredAt] = useState<string | null>(null);

  const [selectedCourses, setSelectedCourses] = useState<Set<string>>(new Set());
  const [savedSelection, setSavedSelection] = useState<Set<string>>(new Set());
  const [tab, setTab] = useState<'register' | 'form'>('register');

  const fetchRegistrationData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setIsAuthError(false);
      setIsNotFound(false);

      const response = await fetch('/api/students/course-registration');
      const data = (await response.json()) as RegistrationResponse;

      if (response.status === 401) {
        setIsAuthError(true);
        return;
      }
      if (response.status === 404) {
        setIsNotFound(true);
        return;
      }
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to fetch registration data');
      }

      setProgram(data.program || null);
      setProgramType(data.programType || data.program?.level || '');
      setModeOfStudy(data.modeOfStudy || data.program?.studyMode || 'Full-time');
      setCourses(data.courses || []);
      setSession(data.session || '');
      setSemester(data.semester || '');
      setSchoolFeePaid(Boolean(data.schoolFeePaid));
      setStudentName(data.studentName || 'Student');
      setMatricNumber(data.matricNumber || null);
      setRegisteredAt(data.registeredAt || null);

      const registered = new Set(data.registeredCourseIds || []);
      setSelectedCourses(new Set(registered));
      setSavedSelection(new Set(registered));
      if (registered.size > 0) setTab('register');
    } catch (err) {
      console.error('Error fetching course registration:', err);
      setError(err instanceof Error ? err.message : 'Failed to load course registration');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchRegistrationData();
  }, [fetchRegistrationData]);

  const toggleCourse = (courseId: string) => {
    if (!schoolFeePaid) return;
    setSelectedCourses((prev) => {
      const next = new Set(prev);
      if (next.has(courseId)) next.delete(courseId);
      else next.add(courseId);
      const nextUnits = unitsOf(courses, next);
      if (nextUnits > MAX_UNITS) {
        toast.error(`Maximum course load is ${MAX_UNITS} units per semester`);
        return prev;
      }
      return next;
    });
  };

  const handleRegistration = async () => {
    if (!schoolFeePaid) {
      toast.error('Pay school fees before registering courses');
      return;
    }
    if (selectedCourses.size === 0) {
      toast.error('Select at least one course');
      return;
    }

    try {
      setSubmitting(true);
      const response = await fetch('/api/students/course-registration', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ courseIds: Array.from(selectedCourses) }),
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        toast.error(data.message || 'Failed to submit registration');
        return;
      }

      toast.success('Courses registered successfully. Print your course form.');
      await fetchRegistrationData();
      setTab('form');
    } catch (err) {
      console.error('Registration error:', err);
      toast.error('An error occurred while saving registration');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePrint = () => {
    if (savedSelection.size === 0) {
      toast.error('Register courses before printing the course form');
      return;
    }
    setTab('form');
    window.setTimeout(() => window.print(), 80);
  };

  const totalUnits = unitsOf(courses, selectedCourses);
  const savedUnits = unitsOf(courses, savedSelection);
  const hasChanges = !setsEqual(selectedCourses, savedSelection);
  const programmeTypeLabel = programType ? feeProgramTypeLabel(programType) : '—';
  const registeredCourses = courses.filter((c) => savedSelection.has(c.id));

  if (isAuthError) {
    return (
      <GateCard
        title="Sign in required"
        description="Your session has expired. Sign in with your matriculation number to register courses."
        action={
          <Link
            href="/students/login"
            className="inline-flex h-11 items-center justify-center rounded bg-emerald-700 px-5 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            Go to login
          </Link>
        }
      />
    );
  }

  if (isNotFound) {
    return (
      <GateCard
        title="Registration not available"
        description="No active programme was found for your account. Contact the academic office."
        action={
          <button
            type="button"
            onClick={() => void fetchRegistrationData()}
            className="inline-flex h-11 items-center gap-2 rounded border border-gray-300 bg-white px-5 text-sm font-semibold text-gray-800 hover:bg-gray-50"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        }
      />
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-4 print:max-w-none print:space-y-0">
        <div className="print:hidden">
          <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl dark:text-white">
            Course Registration
          </h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            Select session and semester, tick the courses you will offer, then register and print
            your course form.
          </p>
        </div>

        {error ? (
          <div className="print:hidden rounded border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {error}
          </div>
        ) : null}

        {!loading && !schoolFeePaid ? (
          <div className="print:hidden flex flex-col gap-3 rounded border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>
                School fees must be paid and confirmed before you can register courses.
              </p>
            </div>
            <Link
              href="/students/manage-fees/school-fees"
              className="inline-flex h-10 shrink-0 items-center justify-center rounded bg-amber-700 px-4 text-xs font-bold text-white hover:bg-amber-800"
            >
              Pay school fees
            </Link>
          </div>
        ) : null}

        <div className="print:hidden overflow-hidden rounded border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800">
          <div className="flex flex-wrap gap-1 border-b border-gray-200 bg-gray-50 px-2 py-2 dark:border-gray-700 dark:bg-gray-900/50">
            <TabButton
              active={tab === 'register'}
              onClick={() => setTab('register')}
              icon={BookOpen}
              label="Register Course"
            />
            <TabButton
              active={tab === 'form'}
              onClick={() => setTab('form')}
              icon={FileText}
              label="Course Form"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 border-b border-gray-100 px-4 py-4 sm:grid-cols-3 sm:px-6 dark:border-gray-700">
            <FilterField label="Session">
              <select
                value={session}
                disabled
                className="h-10 w-full rounded border border-gray-300 bg-gray-50 px-3 text-sm text-gray-900 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
              >
                <option value={session}>{session || '—'}</option>
              </select>
            </FilterField>
            <FilterField label="Semester">
              <select
                value={semester}
                disabled
                className="h-10 w-full rounded border border-gray-300 bg-gray-50 px-3 text-sm text-gray-900 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
              >
                <option value={semester}>
                  {semester ? `${semester} Semester` : '—'}
                </option>
              </select>
            </FilterField>
            <FilterField label="Programme type">
              <input
                readOnly
                value={programmeTypeLabel}
                className="h-10 w-full rounded border border-gray-300 bg-gray-50 px-3 text-sm text-gray-900 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
              />
            </FilterField>
          </div>

          <StudentBiodata
            studentName={studentName}
            matricNumber={matricNumber}
            programTitle={program?.title}
            programmeTypeLabel={programmeTypeLabel}
            modeOfStudy={modeOfStudy}
            session={session}
            semester={semester}
            compact
          />

          {loading ? (
            <div className="flex items-center justify-center py-16">
              <PageLoader label="Loading courses…" />
            </div>
          ) : tab === 'register' ? (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-sm">
                  <thead>
                    <tr className="bg-emerald-800 text-left text-xs font-semibold tracking-wide text-white uppercase">
                      <th className="px-3 py-3">S/N</th>
                      <th className="px-3 py-3">Course Code</th>
                      <th className="px-3 py-3">Course Title</th>
                      <th className="px-3 py-3">Unit</th>
                      <th className="px-3 py-3">Type</th>
                      <th className="px-3 py-3 text-center">Select</th>
                    </tr>
                  </thead>
                  <tbody>
                    {courses.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-10 text-center text-gray-500">
                          No courses are available for this session and semester.
                        </td>
                      </tr>
                    ) : (
                      courses.map((course, index) => {
                        const checked = selectedCourses.has(course.id);
                        return (
                          <tr
                            key={course.id}
                            className={`border-b border-gray-100 dark:border-gray-700 ${
                              index % 2 === 0
                                ? 'bg-white dark:bg-gray-800'
                                : 'bg-gray-50 dark:bg-gray-900/40'
                            } ${checked ? 'bg-emerald-50/70 dark:bg-emerald-950/20' : ''}`}
                          >
                            <td className="px-3 py-2.5 text-gray-600">{index + 1}</td>
                            <td className="px-3 py-2.5 font-mono text-xs font-bold text-gray-800 dark:text-gray-200">
                              {course.courseCode || '—'}
                            </td>
                            <td className="px-3 py-2.5 font-medium text-gray-900 dark:text-white">
                              {course.title}
                            </td>
                            <td className="px-3 py-2.5 text-gray-800 dark:text-gray-200">
                              {course.creditHours || 0}
                            </td>
                            <td className="px-3 py-2.5">
                              <span
                                className={`inline-flex min-w-[1.5rem] justify-center rounded px-2 py-0.5 text-xs font-bold ${
                                  typeCode(course.courseType) === 'C'
                                    ? 'bg-emerald-100 text-emerald-900'
                                    : 'bg-slate-100 text-slate-800'
                                }`}
                                title={typeLabel(course.courseType)}
                              >
                                {typeCode(course.courseType)}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 text-center">
                              <input
                                type="checkbox"
                                checked={checked}
                                disabled={!schoolFeePaid}
                                onChange={() => toggleCourse(course.id)}
                                className="h-4 w-4 rounded border-gray-300 text-emerald-700 focus:ring-emerald-600 disabled:opacity-40"
                                aria-label={`Select ${course.title}`}
                              />
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                  <tfoot>
                    <tr className="bg-emerald-50 font-semibold text-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-100">
                      <td colSpan={3} className="px-3 py-3">
                        Total units
                      </td>
                      <td className="px-3 py-3">{totalUnits}</td>
                      <td colSpan={2} className="px-3 py-3 text-xs font-normal">
                        Max load {MAX_UNITS} units · Type C = Compulsory, E = Elective
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              <div className="flex flex-col gap-3 border-t border-gray-200 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 dark:border-gray-700">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {selectedCourses.size} course{selectedCourses.size === 1 ? '' : 's'} selected
                  {hasChanges ? (
                    <span className="ml-2 font-semibold text-amber-700">· Not submitted</span>
                  ) : savedSelection.size > 0 ? (
                    <span className="ml-2 font-semibold text-emerald-700">· Registered</span>
                  ) : null}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handlePrint}
                    disabled={savedSelection.size === 0}
                    className="inline-flex h-10 items-center gap-2 rounded border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-100"
                  >
                    <Printer className="h-4 w-4" />
                    Print Course Form
                  </button>
                  <button
                    type="button"
                    disabled={
                      submitting ||
                      !schoolFeePaid ||
                      selectedCourses.size === 0 ||
                      !hasChanges
                    }
                    onClick={() => void handleRegistration()}
                    className="inline-flex h-10 items-center gap-2 rounded bg-emerald-800 px-5 text-sm font-semibold text-white hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4" />
                    )}
                    Register Course
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="p-4 sm:p-6">
              {savedSelection.size === 0 ? (
                <p className="py-10 text-center text-sm text-gray-500">
                  Register courses first, then print the course form.
                </p>
              ) : (
                <CourseFormSheet
                  studentName={studentName}
                  matricNumber={matricNumber}
                  programTitle={program?.title}
                  programmeTypeLabel={programmeTypeLabel}
                  modeOfStudy={modeOfStudy}
                  session={session}
                  semester={semester}
                  courses={registeredCourses}
                  totalUnits={savedUnits}
                  registeredAt={registeredAt}
                />
              )}
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={handlePrint}
                  disabled={savedSelection.size === 0}
                  className="inline-flex h-10 items-center gap-2 rounded bg-emerald-800 px-5 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-50"
                >
                  <Printer className="h-4 w-4" />
                  Print
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="hidden print:block">
          <CourseFormSheet
            studentName={studentName}
            matricNumber={matricNumber}
            programTitle={program?.title}
            programmeTypeLabel={programmeTypeLabel}
            modeOfStudy={modeOfStudy}
            session={session}
            semester={semester}
            courses={registeredCourses}
            totalUnits={savedUnits}
            registeredAt={registeredAt}
          />
        </div>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon: Icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded px-3 py-2 text-sm font-semibold ${
        active
          ? 'bg-emerald-800 text-white'
          : 'text-gray-700 hover:bg-white dark:text-gray-300 dark:hover:bg-gray-800'
      }`}
    >
      <Icon className="h-4 w-4" />
      {label}
    </button>
  );
}

function FilterField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-xs font-semibold tracking-wide text-gray-500 uppercase">
      {label}
      <div className="mt-1">{children}</div>
    </label>
  );
}

function StudentBiodata({
  studentName,
  matricNumber,
  programTitle,
  programmeTypeLabel,
  modeOfStudy,
  session,
  semester,
  compact,
}: {
  studentName: string;
  matricNumber: string | null;
  programTitle?: string;
  programmeTypeLabel: string;
  modeOfStudy: string;
  session: string;
  semester: string;
  compact?: boolean;
}) {
  const rows = [
    ['Name', studentName],
    ['Matric No.', matricNumber || '—'],
    ['Programme', programTitle || '—'],
    ['Programme Type', programmeTypeLabel],
    ['Mode of Study', modeOfStudy || '—'],
    ['Session', session || '—'],
    ['Semester', semester ? `${semester} Semester` : '—'],
  ];

  return (
    <div
      className={`grid grid-cols-1 border-b border-gray-200 sm:grid-cols-2 dark:border-gray-700 ${
        compact ? '' : ''
      }`}
    >
      {rows.map(([label, value]) => (
        <div
          key={label}
          className="flex border-b border-gray-100 px-4 py-2 text-sm last:border-b-0 sm:even:border-l sm:even:border-gray-100 dark:border-gray-700 dark:sm:even:border-gray-700"
        >
          <span className="w-36 shrink-0 font-semibold text-gray-600 dark:text-gray-400">
            {label}
          </span>
          <span className="font-medium text-gray-900 dark:text-white">{value}</span>
        </div>
      ))}
    </div>
  );
}

function CourseFormSheet({
  studentName,
  matricNumber,
  programTitle,
  programmeTypeLabel,
  modeOfStudy,
  session,
  semester,
  courses,
  totalUnits,
  registeredAt,
}: {
  studentName: string;
  matricNumber: string | null;
  programTitle?: string;
  programmeTypeLabel: string;
  modeOfStudy: string;
  session: string;
  semester: string;
  courses: Course[];
  totalUnits: number;
  registeredAt: string | null;
}) {
  return (
    <div className="mx-auto max-w-[800px] bg-white p-4 text-black sm:p-6 print:max-w-none print:p-0">
      <div className="flex items-center justify-between gap-4 border-b-2 border-emerald-800 pb-3">
        <img src="/images/ace-logo.png" alt="ACE-SPED" className="h-14 w-auto object-contain" />
        <div className="text-center">
          <p className="text-xs font-semibold tracking-widest text-emerald-800 uppercase">
            University of Nigeria, Nsukka
          </p>
          <h2 className="text-lg font-bold leading-tight">
            Africa Centre of Excellence for Sustainable Power and Energy Development
          </h2>
          <p className="mt-1 text-sm font-semibold">COURSE REGISTRATION FORM</p>
        </div>
        <img
          src="/documents/letter-assets/unn-crest.jpg"
          alt="UNN"
          className="h-14 w-auto object-contain"
        />
      </div>

      <p className="mt-3 text-center text-xs text-gray-600">
        {session} Academic Session · {semester} Semester
        {registeredAt ? ` · Registered ${new Date(registeredAt).toLocaleDateString()}` : ''}
      </p>

      <div className="mt-4 overflow-hidden border border-gray-300">
        <StudentBiodata
          studentName={studentName}
          matricNumber={matricNumber}
          programTitle={programTitle}
          programmeTypeLabel={programmeTypeLabel}
          modeOfStudy={modeOfStudy}
          session={session}
          semester={semester}
        />
      </div>

      <table className="mt-4 w-full border-collapse text-sm">
        <thead>
          <tr className="bg-emerald-800 text-left text-xs font-semibold tracking-wide text-white uppercase">
            <th className="border border-emerald-900 px-2 py-2">S/N</th>
            <th className="border border-emerald-900 px-2 py-2">Course Code</th>
            <th className="border border-emerald-900 px-2 py-2">Course Title</th>
            <th className="border border-emerald-900 px-2 py-2">Unit</th>
            <th className="border border-emerald-900 px-2 py-2">Type</th>
          </tr>
        </thead>
        <tbody>
          {courses.map((course, index) => (
            <tr key={course.id}>
              <td className="border border-gray-300 px-2 py-1.5">{index + 1}</td>
              <td className="border border-gray-300 px-2 py-1.5 font-mono text-xs font-bold">
                {course.courseCode || '—'}
              </td>
              <td className="border border-gray-300 px-2 py-1.5">{course.title}</td>
              <td className="border border-gray-300 px-2 py-1.5">{course.creditHours || 0}</td>
              <td className="border border-gray-300 px-2 py-1.5">
                {typeCode(course.courseType)}
              </td>
            </tr>
          ))}
          <tr className="font-semibold">
            <td colSpan={3} className="border border-gray-300 px-2 py-2 text-right">
              Total Units
            </td>
            <td className="border border-gray-300 px-2 py-2">{totalUnits}</td>
            <td className="border border-gray-300 px-2 py-2" />
          </tr>
        </tbody>
      </table>

      <p className="mt-4 text-xs text-gray-700">
        I hereby certify that the courses listed above are those I intend to offer this semester. I
        understand that I am responsible for ensuring they match my programme structure.
      </p>

      <div className="mt-10 grid grid-cols-2 gap-8 text-xs">
        <div>
          <div className="h-10 border-b border-gray-400" />
          <p className="mt-1">Student signature / date</p>
        </div>
        <div>
          <div className="h-10 border-b border-gray-400" />
          <p className="mt-1">Programme coordinator / adviser</p>
        </div>
      </div>
    </div>
  );
}

function GateCard({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action: React.ReactNode;
}) {
  return (
    <div className="mx-auto flex min-h-[50vh] max-w-[1600px] items-center justify-center p-6">
      <div className="w-full max-w-md rounded-lg border border-gray-200 bg-white p-8 text-center dark:border-gray-700 dark:bg-gray-800">
        <AlertCircle className="mx-auto mb-4 h-10 w-10 text-emerald-700" />
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">{title}</h2>
        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">{description}</p>
        <div className="mt-6">{action}</div>
      </div>
    </div>
  );
}