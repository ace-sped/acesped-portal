"use client";

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import PageLoader from '@/app/components/shared/PageLoader';
import CenterLeaderLayout from '../components/CenterLeaderLayout';

interface ProgramOption {
  id: string;
  title: string;
  slug: string;
}

interface Course {
  id: string;
  title: string;
  slug: string;
  programId: string;
  overview: string;
  isActive: boolean;
  displayOrder: number;
  courseCode?: string | null;
  courseType?: string | null;
  programType?: string | null;
  semester?: string | null;
  creditHours?: number | null;
  program: ProgramOption;
}

type CourseForm = {
  title: string;
  slug: string;
  programId: string;
  overview: string;
  isActive: boolean;
  displayOrder: number;
  courseCode: string;
  courseType: string;
  programType: string;
  semester: string;
  creditHours: string;
};

const EMPTY_FORM: CourseForm = {
  title: '',
  slug: '',
  programId: '',
  overview: '',
  isActive: true,
  displayOrder: 0,
  courseCode: '',
  courseType: '',
  programType: 'MASTERS',
  semester: '',
  creditHours: '',
};

const fieldClass =
  'mt-1 h-11 w-full rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100';

function generateSlug(title: string) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function programTypeLabel(value: string | null | undefined) {
  const map: Record<string, string> = {
    CERTIFICATE: 'Certificate',
    DIPLOMA: 'Diploma',
    BACHELORS: 'Bachelors',
    MASTERS: 'MSc / MEng',
    MSC: 'MSc',
    PGD: 'PGD',
    PHD: 'PhD',
    MASTERS_AND_PHD: 'PhD / MSc / MEng',
  };
  if (!value) return '—';
  return map[value] || value.replace(/_/g, ' ');
}

export default function CenterLeaderCoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [programs, setPrograms] = useState<ProgramOption[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [programFilter, setProgramFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [form, setForm] = useState<CourseForm>(EMPTY_FORM);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const filteredCourses = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return courses.filter((course) => {
      const matchesProgram = programFilter === 'ALL' || course.programId === programFilter;
      if (!matchesProgram) return false;
      if (!q) return true;
      const haystack = [
        course.title,
        course.slug,
        course.courseCode || '',
        course.program?.title || '',
        course.overview,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [courses, searchTerm, programFilter]);

  const stats = useMemo(
    () => [
      { label: 'Total courses', value: courses.length },
      { label: 'Active', value: courses.filter((course) => course.isActive).length },
      {
        label: 'Programmes covered',
        value: new Set(courses.map((course) => course.programId)).size,
      },
    ],
    [courses]
  );

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 5000);
  };

  const fetchPrograms = async () => {
    try {
      const response = await fetch('/api/center-leader/programs');
      const data = await response.json();
      if (response.ok && data.success) {
        setPrograms(
          (data.programs || []).map((program: ProgramOption) => ({
            id: program.id,
            title: program.title,
            slug: program.slug,
          }))
        );
      }
    } catch (error) {
      console.error('Failed to load programs:', error);
    }
  };

  const fetchCourses = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/center-leader/courses');
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to fetch courses');
      }
      setCourses(data.courses || []);
    } catch (error) {
      console.error(error);
      showMessage('error', error instanceof Error ? error.message : 'Failed to fetch courses');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void Promise.all([fetchPrograms(), fetchCourses()]);
  }, []);

  const openCreate = () => {
    if (programs.length === 0) {
      showMessage('error', 'Create a programme first before adding courses');
      return;
    }
    setEditingId(null);
    setSelectedCourse(null);
    setForm({
      ...EMPTY_FORM,
      programId: programs[0]?.id || '',
    });
    setFormOpen(true);
  };

  const openEdit = (course: Course) => {
    setEditingId(course.id);
    setSelectedCourse(course);
    setForm({
      title: course.title,
      slug: course.slug,
      programId: course.programId,
      overview: course.overview,
      isActive: course.isActive,
      displayOrder: course.displayOrder || 0,
      courseCode: course.courseCode || '',
      courseType: course.courseType || '',
      programType: course.programType || 'MASTERS',
      semester: course.semester || '',
      creditHours: course.creditHours != null ? String(course.creditHours) : '',
    });
    setFormOpen(true);
  };

  const openDelete = (course: Course) => {
    setSelectedCourse(course);
    setDeleteOpen(true);
  };

  const handleTitleChange = (title: string) => {
    setForm((current) => {
      const autoSlug =
        !editingId || current.slug === generateSlug(current.title) || !current.slug;
      return {
        ...current,
        title,
        slug: autoSlug ? generateSlug(title) : current.slug,
      };
    });
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    const title = form.title.trim();
    const overview = form.overview.trim();
    const slug = (form.slug.trim() || generateSlug(title)).toLowerCase();
    if (!title || !overview || !form.programId || !slug) {
      showMessage('error', 'Title, programme, slug, and description are required');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title,
        slug,
        programId: form.programId,
        overview,
        isActive: form.isActive,
        displayOrder: form.displayOrder,
        courseCode: form.courseCode.trim(),
        courseType: form.courseType,
        programType: form.programType,
        semester: form.semester,
        creditHours: form.creditHours,
      };

      const response = await fetch(
        editingId ? `/api/center-leader/courses/${editingId}` : '/api/center-leader/courses',
        {
          method: editingId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to save course');
      }

      showMessage('success', editingId ? 'Course updated' : 'Course created');
      setFormOpen(false);
      setForm(EMPTY_FORM);
      setEditingId(null);
      await fetchCourses();
    } catch (error) {
      console.error(error);
      showMessage('error', error instanceof Error ? error.message : 'Failed to save course');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedCourse) return;
    setSaving(true);
    try {
      const response = await fetch(`/api/center-leader/courses/${selectedCourse.id}`, {
        method: 'DELETE',
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to delete course');
      }
      showMessage('success', 'Course deleted');
      setDeleteOpen(false);
      setSelectedCourse(null);
      await fetchCourses();
    } catch (error) {
      console.error(error);
      showMessage('error', error instanceof Error ? error.message : 'Failed to delete course');
    } finally {
      setSaving(false);
    }
  };

  return (
    <CenterLeaderLayout>
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Manage Courses</h1>
            <p className="mt-1 text-sm text-gray-500">
              Course catalogue used for registration, results, and programme pages
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex h-11 items-center justify-center rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add course
          </button>
        </div>

        {message && (
          <div
            className={`flex items-center rounded-xl px-4 py-3 text-sm ${
              message.type === 'success'
                ? 'bg-emerald-50 text-emerald-800'
                : 'bg-rose-50 text-rose-800'
            }`}
          >
            {message.type === 'success' ? (
              <Check className="mr-2 h-5 w-5 shrink-0" />
            ) : (
              <AlertCircle className="mr-2 h-5 w-5 shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-[#e5f3ea] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                {stat.label}
              </p>
              <p className="mt-1 text-2xl font-bold text-gray-900">{stat.value}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search by title, code, or programme..."
              className="h-11 w-full rounded-lg border border-[#cfe8d8] bg-white pl-10 pr-4 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
            />
          </div>
          <select
            value={programFilter}
            onChange={(event) => setProgramFilter(event.target.value)}
            className="h-11 rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm text-gray-900 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 sm:min-w-[220px]"
          >
            <option value="ALL">All programmes</option>
            {programs.map((program) => (
              <option key={program.id} value={program.id}>
                {program.title}
              </option>
            ))}
          </select>
        </div>

        <section className="overflow-hidden rounded-2xl border border-[#e5f3ea] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px]">
              <thead className="bg-[#f6fbf8]">
                <tr className="text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                  <th className="px-5 py-3">Code</th>
                  <th className="px-5 py-3">Course</th>
                  <th className="px-5 py-3">Programme</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3">Credits</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-16 text-center text-sm text-gray-500">
                      <PageLoader />
                    </td>
                  </tr>
                ) : filteredCourses.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-16 text-center">
                      <BookOpen className="mx-auto h-8 w-8 text-emerald-300" />
                      <p className="mt-2 text-sm font-medium text-gray-700">No courses found</p>
                      <p className="mt-1 text-xs text-gray-500">
                        Add a course and link it to a programme
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredCourses.map((course) => {
                    const isElective = course.courseType === 'Elective';
                    return (
                      <tr
                        key={course.id}
                        className="border-t border-[#eef6f1] text-sm hover:bg-[#f8fcf9]"
                      >
                        <td
                          className={`px-5 py-4 font-semibold ${
                            isElective ? 'text-rose-600' : 'text-gray-900'
                          }`}
                        >
                          {course.courseCode || '—'}
                        </td>
                        <td className="px-5 py-4">
                          <div
                            className={`font-semibold ${
                              isElective ? 'text-rose-600' : 'text-gray-900'
                            }`}
                          >
                            {course.title}
                          </div>
                          <div className="mt-0.5 font-mono text-xs text-gray-500">{course.slug}</div>
                        </td>
                        <td className="px-5 py-4 text-gray-700">{course.program?.title || '—'}</td>
                        <td className="px-5 py-4 text-gray-700">
                          <div>{programTypeLabel(course.programType)}</div>
                          {course.courseType ? (
                            <div className="mt-0.5 text-xs text-gray-500">{course.courseType}</div>
                          ) : null}
                        </td>
                        <td className="px-5 py-4 text-gray-700">
                          {course.creditHours != null ? course.creditHours : '—'}
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
                              course.isActive
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {course.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => openEdit(course)}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-emerald-700 hover:bg-emerald-50"
                              title="Edit"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openDelete(course)}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-rose-600 hover:bg-rose-50"
                              title="Delete"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 sm:items-center">
          <form
            onSubmit={handleSave}
            className="my-6 flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
          >
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-gray-100 px-6 py-5">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">
                  {editingId ? 'Edit Course' : 'Add Course'}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Courses belong to a programme and appear in the academic catalogue
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="inline-flex h-9 items-center rounded-lg border border-gray-200 bg-white px-3 text-sm font-medium text-gray-800 hover:bg-gray-50"
              >
                Close
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold text-gray-900">
                  Course code
                  <input
                    value={form.courseCode}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, courseCode: event.target.value }))
                    }
                    className={fieldClass}
                    placeholder="e.g. ACE 701"
                  />
                </label>
                <label className="block text-sm font-semibold text-gray-900">
                  Course title *
                  <input
                    required
                    value={form.title}
                    onChange={(event) => handleTitleChange(event.target.value)}
                    className={fieldClass}
                    placeholder="e.g. Research Methods"
                  />
                </label>
                <label className="block text-sm font-semibold text-gray-900">
                  Programme *
                  <select
                    required
                    value={form.programId}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, programId: event.target.value }))
                    }
                    className={fieldClass}
                  >
                    <option value="">Select programme</option>
                    {programs.map((program) => (
                      <option key={program.id} value={program.id}>
                        {program.title}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm font-semibold text-gray-900">
                  Programme type
                  <select
                    value={form.programType}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, programType: event.target.value }))
                    }
                    className={fieldClass}
                  >
                    <option value="MASTERS">MSc / MEng</option>
                    <option value="MSC">MSc</option>
                    <option value="PGD">PGD</option>
                    <option value="PHD">PhD</option>
                  </select>
                </label>
                <label className="block text-sm font-semibold text-gray-900">
                  Course type
                  <select
                    value={form.courseType}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, courseType: event.target.value }))
                    }
                    className={fieldClass}
                  >
                    <option value="">Select type</option>
                    <option value="Core">Core</option>
                    <option value="Elective">Elective</option>
                    <option value="Ancillary">Ancillary</option>
                  </select>
                </label>
                <label className="block text-sm font-semibold text-gray-900">
                  Semester
                  <select
                    value={form.semester}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, semester: event.target.value }))
                    }
                    className={fieldClass}
                  >
                    <option value="">Select semester</option>
                    <option value="First">First Semester</option>
                    <option value="Second">Second Semester</option>
                  </select>
                </label>
                <label className="block text-sm font-semibold text-gray-900">
                  Credit hours
                  <input
                    type="number"
                    min={0}
                    value={form.creditHours}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, creditHours: event.target.value }))
                    }
                    className={fieldClass}
                    placeholder="e.g. 3"
                  />
                </label>
                <label className="block text-sm font-semibold text-gray-900">
                  Slug *
                  <input
                    required
                    value={form.slug}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, slug: event.target.value }))
                    }
                    className={`${fieldClass} font-mono`}
                    placeholder="research-methods"
                  />
                </label>
                <label className="block text-sm font-semibold text-gray-900">
                  Display order
                  <input
                    type="number"
                    min={0}
                    value={form.displayOrder}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        displayOrder: parseInt(event.target.value, 10) || 0,
                      }))
                    }
                    className={fieldClass}
                  />
                </label>
              </div>

              <label className="block text-sm font-semibold text-gray-900">
                Course description *
                <textarea
                  required
                  rows={4}
                  value={form.overview}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, overview: event.target.value }))
                  }
                  className="mt-1 w-full resize-y rounded-lg border border-[#cfe8d8] bg-white px-3 py-2.5 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
                  placeholder="Short overview of what students will learn"
                />
              </label>

              <label className="inline-flex items-center gap-2 text-sm font-semibold text-gray-900">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, isActive: event.target.checked }))
                  }
                  className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                />
                Active in the catalogue
              </label>
            </div>

            <div className="flex shrink-0 justify-end gap-2 border-t border-gray-100 px-6 py-4">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="h-10 rounded-lg border border-gray-200 px-4 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-10 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {saving ? 'Saving...' : editingId ? 'Save changes' : 'Create course'}
              </button>
            </div>
          </form>
        </div>
      )}

      {deleteOpen && selectedCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Delete course</h2>
                <p className="mt-2 text-sm text-gray-600">
                  Delete <span className="font-semibold">{selectedCourse.title}</span>
                  {selectedCourse.courseCode ? ` (${selectedCourse.courseCode})` : ''}? This cannot
                  be undone.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDeleteOpen(false)}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-50 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteOpen(false)}
                className="h-10 rounded-lg border border-gray-200 px-4 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleDelete()}
                disabled={saving}
                className="h-10 rounded-lg bg-rose-600 px-4 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {saving ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </CenterLeaderLayout>
  );
}
