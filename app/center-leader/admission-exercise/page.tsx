"use client";

import React, { useEffect, useState } from 'react';
import type { AdmissionLetterData } from '@/lib/admission-confirmation-letter-types';
import { ExternalLink, FileText, Loader2, Mail, Search, UserPlus, X } from 'lucide-react';
import PageLoader from '@/app/components/shared/PageLoader';
import { toast } from 'react-hot-toast';
import CenterLeaderLayout from '../components/CenterLeaderLayout';

/** Minimum total score required to allow approving an applicant. */
const MIN_SCORE_TO_APPROVE = 50;

interface AdmissionExercise {
  id: string;
  applicationId?: string;
  status?: string;
  migrated?: boolean;
  studentId?: string | null;
  matricNumber?: string | null;
  academicYear: string;
  applicationNumber: string;
  name: string;
  gender: string;
  program: string;
  level: string;
  testScore: number;
  comportment: number;
  answer: number;
  proposal: number;
  total: number;
}

export default function CenterLeaderAdmissionExercisePage() {
  const [exercises, setExercises] = useState<AdmissionExercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [years, setYears] = useState<string[]>([]);
  const [selectedYear, setSelectedYear] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [actioningId, setActioningId] = useState<string | null>(null);
  const [migratingId, setMigratingId] = useState<string | null>(null);
  const [showMigrateConfirmModal, setShowMigrateConfirmModal] = useState(false);
  const [exerciseToMigrate, setExerciseToMigrate] = useState<AdmissionExercise | null>(null);
  const [letterData, setLetterData] = useState<AdmissionLetterData | null>(null);
  const [loadingLetter, setLoadingLetter] = useState(false);
  const [pdfObjectUrl, setPdfObjectUrl] = useState<string | null>(null);

  useEffect(() => {
    void fetchExercises();
  }, [selectedYear]);

  const fetchExercises = async () => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams();
      if (selectedYear !== 'ALL') queryParams.append('academicYear', selectedYear);

      const response = await fetch(`/api/admin/admission-exercise?${queryParams.toString()}`);
      if (response.ok) {
        const data = await response.json();
        setExercises(data.exercises || []);
        if (data.years?.length) {
          setYears(data.years);
        }
      }
    } catch (error) {
      console.error('Error fetching exercises:', error);
      toast.error('Failed to load admission exercises');
    } finally {
      setLoading(false);
    }
  };

  const handleScoreChange = (id: string, field: keyof AdmissionExercise, value: string) => {
    const numValue = Math.max(0, parseInt(value, 10) || 0);

    setExercises((prev) =>
      prev.map((ex) => {
        if (ex.id !== id) return ex;
        const updated = { ...ex, [field]: numValue };
        updated.total =
          (field === 'testScore' ? numValue : ex.testScore) +
          (field === 'comportment' ? numValue : ex.comportment) +
          (field === 'answer' ? numValue : ex.answer) +
          (field === 'proposal' ? numValue : ex.proposal);
        return updated;
      })
    );
  };

  const saveScore = async (exercise: AdmissionExercise) => {
    try {
      setSavingId(exercise.id);
      const response = await fetch('/api/admin/admission-exercise', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicationNumber: exercise.applicationNumber,
          testScore: exercise.testScore,
          comportment: exercise.comportment,
          answer: exercise.answer,
          proposal: exercise.proposal,
          name: exercise.name,
          gender: exercise.gender,
          program: exercise.program,
          level: exercise.level,
          academicYear: exercise.academicYear,
        }),
      });

      if (!response.ok) throw new Error('Failed to update');
    } catch (error) {
      console.error('Update error:', error);
      toast.error('Failed to save score');
    } finally {
      setSavingId(null);
    }
  };

  const setApplicationStatus = async (
    applicationNumber: string,
    status: 'PENDING' | 'APPROVED' | 'REJECTED'
  ) => {
    try {
      setActioningId(applicationNumber);
      const response = await fetch('/api/center-leader/admission-exercise/status', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ applicationNumber, status }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to update status');
      toast.success(
        status === 'APPROVED'
          ? 'Application approved'
          : status === 'REJECTED'
            ? 'Application dis-approved'
            : 'Decision reset to default'
      );
      setExercises((prev) =>
        prev.map((ex) =>
          ex.applicationNumber === applicationNumber ? { ...ex, status } : ex
        )
      );
    } catch (error) {
      console.error('Status update error:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to update status');
      await fetchExercises();
    } finally {
      setActioningId(null);
    }
  };

  const decisionValue = (status?: string) =>
    status === 'APPROVED' || status === 'REJECTED' ? status : 'PENDING';

  const handleDecisionChange = (exercise: AdmissionExercise, value: string) => {
    if (value !== 'PENDING' && value !== 'APPROVED' && value !== 'REJECTED') return;
    if (value === decisionValue(exercise.status)) return;
    if (value === 'APPROVED' && exercise.total < MIN_SCORE_TO_APPROVE) {
      toast.error(`Minimum score of ${MIN_SCORE_TO_APPROVE} required to approve`);
      return;
    }
    if ((value === 'REJECTED' || value === 'PENDING') && exercise.migrated) {
      toast.error('Cannot change decision for an applicant who has already been migrated');
      return;
    }
    void setApplicationStatus(exercise.applicationNumber, value);
  };

  const openMigrateModal = async (exercise: AdmissionExercise) => {
    if (!exercise.applicationId) {
      toast.error('Missing application ID for this applicant');
      return;
    }
    if (exercise.status !== 'APPROVED') {
      toast.error('Approve the applicant before migrating to student');
      return;
    }
    if (exercise.migrated) {
      toast.error('This applicant has already been migrated');
      return;
    }

    setExerciseToMigrate(exercise);
    setShowMigrateConfirmModal(true);
    setLetterData(null);
    setLoadingLetter(true);
    if (pdfObjectUrl) {
      URL.revokeObjectURL(pdfObjectUrl);
      setPdfObjectUrl(null);
    }

    try {
      const response = await fetch(
        `/api/deputy-center-leader/applicants/confirmation-letter?applicationId=${encodeURIComponent(exercise.applicationId)}`
      );
      const data = await response.json();
      if (!response.ok || !data.success || !data.letter) {
        throw new Error(data.message || 'Failed to prepare confirmation letter');
      }
      setLetterData(data.letter);

      const pdfResponse = await fetch(
        '/api/deputy-center-leader/applicants/confirmation-letter',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            applicationId: exercise.applicationId,
            matricNumber: data.letter.matricNumber,
            temporalPassword: data.letter.temporalPassword,
            refNumber: data.letter.refNumber,
            letterDateIso: data.letter.letterDateIso,
          }),
        }
      );
      if (pdfResponse.ok) {
        const blob = await pdfResponse.blob();
        setPdfObjectUrl(URL.createObjectURL(blob));
      }
    } catch (error) {
      console.error('Error loading confirmation letter:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to load confirmation letter');
      setShowMigrateConfirmModal(false);
      setExerciseToMigrate(null);
    } finally {
      setLoadingLetter(false);
    }
  };

  const closeMigrateModal = () => {
    if (migratingId || loadingLetter) return;
    setShowMigrateConfirmModal(false);
    setExerciseToMigrate(null);
    setLetterData(null);
    if (pdfObjectUrl) {
      URL.revokeObjectURL(pdfObjectUrl);
      setPdfObjectUrl(null);
    }
  };

  const sendAndMigrateToStudent = async () => {
    if (!exerciseToMigrate?.applicationId || !letterData) {
      toast.error('Missing application ID for this applicant');
      return;
    }
    if (exerciseToMigrate.status !== 'APPROVED') {
      toast.error('Approve the applicant before migrating to student');
      return;
    }
    if (exerciseToMigrate.migrated) {
      toast.error('This applicant has already been migrated');
      return;
    }

    try {
      setMigratingId(exerciseToMigrate.applicationNumber);

      const response = await fetch('/api/deputy-center-leader/applicants/migrate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicationId: exerciseToMigrate.applicationId,
          matricNumber: letterData.matricNumber,
          temporalPassword: letterData.temporalPassword,
          skipWelcomeEmail: true,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to migrate applicant to student');
      }

      const sendResponse = await fetch(
        '/api/deputy-center-leader/applicants/send-confirmation-letter',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            applicationId: exerciseToMigrate.applicationId,
            matricNumber: data.student?.matricNumber || letterData.matricNumber,
            temporalPassword: data.temporalPassword || letterData.temporalPassword,
            refNumber: letterData.refNumber,
            letterDateIso: letterData.letterDateIso,
          }),
        }
      );
      const sendData = await sendResponse.json();
      if (!sendResponse.ok || !sendData.success) {
        throw new Error(
          sendData.message || 'Student migrated, but failed to send confirmation letter'
        );
      }

      setExercises((prev) =>
        prev.map((ex) =>
          ex.applicationNumber === exerciseToMigrate.applicationNumber
            ? {
                ...ex,
                migrated: true,
                studentId: data.student?.id ?? null,
                matricNumber: data.student?.matricNumber ?? null,
              }
            : ex
        )
      );

      setShowMigrateConfirmModal(false);
      setExerciseToMigrate(null);
      setLetterData(null);
      if (pdfObjectUrl) {
        URL.revokeObjectURL(pdfObjectUrl);
        setPdfObjectUrl(null);
      }

      toast.success(
        `Letter sent and migrated successfully${
          data.student?.matricNumber ? ` (${data.student.matricNumber})` : ''
        }.`
      );
    } catch (error) {
      console.error('Send & migrate error:', error);
      toast.error(
        error instanceof Error ? error.message : 'Failed to send letter and migrate applicant'
      );
    } finally {
      setMigratingId(null);
    }
  };

  const normalizedSearch = searchTerm.trim().toLowerCase();
  const filteredExercises = !normalizedSearch
    ? exercises
    : exercises.filter((ex) => {
        const name = (ex.name || '').toLowerCase();
        const applicationNumber = (ex.applicationNumber || '').toLowerCase();
        const program = (ex.program || '').toLowerCase();
        const level = (ex.level || '').toLowerCase();
        const gender = (ex.gender || '').toLowerCase();
        const matricNumber = (ex.matricNumber || '').toLowerCase();
        return (
          name.includes(normalizedSearch) ||
          applicationNumber.includes(normalizedSearch) ||
          program.includes(normalizedSearch) ||
          level.includes(normalizedSearch) ||
          gender.includes(normalizedSearch) ||
          matricNumber.includes(normalizedSearch)
        );
      });

  return (
    <CenterLeaderLayout noPageScroll>
      <div className="flex h-full min-h-0 flex-col">
        <div className="mb-3 flex shrink-0 flex-col items-start justify-between gap-2 md:flex-row md:items-center">
          <div className="flex items-center gap-2">
            <div className="rounded-md bg-emerald-50 p-1.5">
              <FileText className="h-4 w-4 text-emerald-700" />
            </div>
            <div>
              <h1 className="text-lg font-bold leading-tight text-gray-900">
                Admission Exercise
              </h1>
              <p className="text-xs leading-tight text-gray-500">
                Grade candidates, decide outcomes, and migrate approved applicants
              </p>
            </div>
          </div>

          <div className="flex w-full items-center gap-2 md:w-auto">
            <div className="relative flex-1 md:w-56">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search name, S/N, program..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className="w-full rounded-md border border-[#cfe8d8] bg-white py-1.5 pl-8 pr-3 text-xs text-gray-900 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <select
              value={selectedYear}
              onChange={(event) => setSelectedYear(event.target.value)}
              className="rounded-md border border-[#cfe8d8] bg-white px-3 py-1.5 text-xs text-gray-900 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
            >
              <option value="ALL">All Sessions</option>
              {years.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-hidden rounded-xl border border-[#e5f3ea] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          {loading ? (
            <div className="p-12 text-center">
              <PageLoader />
              <p className="text-gray-500">Loading exercises...</p>
            </div>
          ) : filteredExercises.length === 0 ? (
            <div className="p-12 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50">
                <Search className="h-8 w-8 text-emerald-300" />
              </div>
              <h3 className="mb-2 text-lg font-medium text-gray-900">No exercises found</h3>
              <p className="mx-auto max-w-sm text-gray-500">
                No admission exercises match your criteria. Try adjusting your search or filters.
              </p>
            </div>
          ) : (
            <div className="h-full overflow-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#eef6f1] bg-[#f6fbf8]">
                    <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                      S/N
                    </th>
                    <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                      Name
                    </th>
                    <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                      Gender
                    </th>
                    <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                      Program
                    </th>
                    <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                      Level
                    </th>
                    <th className="w-20 px-4 py-4 text-center text-xs font-semibold uppercase tracking-wider text-gray-500">
                      Test
                    </th>
                    <th className="w-32 px-4 py-4 text-center text-xs font-semibold uppercase tracking-wider text-gray-500">
                      Comportment
                    </th>
                    <th className="w-24 px-4 py-4 text-center text-xs font-semibold uppercase tracking-wider text-gray-500">
                      Answer
                    </th>
                    <th className="w-24 px-4 py-4 text-center text-xs font-semibold uppercase tracking-wider text-gray-500">
                      Proposal
                    </th>
                    <th className="px-6 py-4 text-center text-xs font-semibold uppercase tracking-wider text-gray-500">
                      Total
                    </th>
                    <th className="px-6 py-4 text-center text-xs font-semibold uppercase tracking-wider text-gray-500">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef6f1]">
                  {filteredExercises.map((exercise) => (
                    <tr key={exercise.id} className="transition-colors hover:bg-[#f8fcf9]">
                      <td className="px-6 py-4 font-mono text-sm text-gray-600">
                        {exercise.applicationNumber}
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm font-medium text-gray-900">{exercise.name}</div>
                        <div className="text-xs text-gray-500">{exercise.academicYear}</div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">{exercise.gender}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{exercise.program}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        <span
                          className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium ${
                            exercise.level === 'PhD'
                              ? 'bg-violet-100 text-violet-800'
                              : exercise.level === 'MSc'
                                ? 'bg-sky-100 text-sky-800'
                                : 'bg-gray-100 text-gray-800'
                          }`}
                        >
                          {exercise.level}
                        </span>
                      </td>

                      {(['testScore', 'comportment', 'answer', 'proposal'] as const).map(
                        (field) => {
                          const scoreValue = exercise[field];
                          return (
                            <td key={field} className="px-2 py-4">
                              <input
                                type="number"
                                min={0}
                                placeholder="0"
                                value={scoreValue === 0 ? '' : scoreValue}
                                onChange={(event) =>
                                  handleScoreChange(exercise.id, field, event.target.value)
                                }
                                onBlur={() => void saveScore(exercise)}
                                className="h-8 w-16 rounded border border-[#cfe8d8] bg-white text-center text-sm placeholder:text-gray-400 outline-none transition-all [appearance:textfield] focus:border-emerald-400 focus:ring-1 focus:ring-emerald-100 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                              />
                            </td>
                          );
                        }
                      )}

                      <td className="px-6 py-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <span className="text-sm font-bold text-gray-900">{exercise.total}</span>
                          {savingId === exercise.id && (
                            <div className="h-3 w-3 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-nowrap items-center justify-center gap-1.5 whitespace-nowrap">
                          {actioningId === exercise.applicationNumber ||
                          migratingId === exercise.applicationNumber ? (
                            <div className="h-8 w-8 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
                          ) : (
                            <>
                              <select
                                value={decisionValue(exercise.status)}
                                onChange={(event) =>
                                  handleDecisionChange(exercise, event.target.value)
                                }
                                disabled={Boolean(exercise.migrated)}
                                title={
                                  exercise.migrated
                                    ? 'Decision locked after migration'
                                    : exercise.total < MIN_SCORE_TO_APPROVE
                                      ? `Minimum score of ${MIN_SCORE_TO_APPROVE} required to approve`
                                      : undefined
                                }
                                className={`h-8 min-w-[8.5rem] rounded-lg border px-2 text-xs outline-none focus:ring-2 focus:ring-emerald-100 disabled:cursor-not-allowed disabled:opacity-50 ${
                                  exercise.status === 'APPROVED'
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                    : exercise.status === 'REJECTED'
                                      ? 'border-rose-200 bg-rose-50 text-rose-800'
                                      : 'border-gray-200 bg-white text-gray-700'
                                }`}
                              >
                                <option value="PENDING">Default</option>
                                <option
                                  value="APPROVED"
                                  disabled={exercise.total < MIN_SCORE_TO_APPROVE}
                                >
                                  Approve
                                </option>
                                <option value="REJECTED">Dis-Approve</option>
                              </select>
                              <button
                                type="button"
                                onClick={() => void openMigrateModal(exercise)}
                                disabled={
                                  exercise.status !== 'APPROVED' ||
                                  Boolean(exercise.migrated) ||
                                  !exercise.applicationId
                                }
                                title={
                                  exercise.migrated
                                    ? `Already migrated${
                                        exercise.matricNumber
                                          ? ` (${exercise.matricNumber})`
                                          : ''
                                      }`
                                    : exercise.status !== 'APPROVED'
                                      ? 'Approve the applicant before migrating'
                                      : 'Open confirmation letter and migrate to student'
                                }
                                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-100 px-3 py-1.5 text-xs font-medium text-sky-800 transition-colors hover:bg-sky-200 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                <UserPlus className="h-3.5 w-3.5" />
                                {exercise.migrated ? 'Migrated' : 'Migrate to Student'}
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {showMigrateConfirmModal && exerciseToMigrate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-gray-200 px-6 py-5">
              <div>
                <h3 className="text-xl font-bold text-gray-900">Migrate to Student</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Review the filled Admission Confirmation Letter for{' '}
                  <span className="font-semibold text-gray-800">{exerciseToMigrate.name}</span>.
                  Letter fields are auto-generated from the student/application record.
                </p>
              </div>
              <button
                type="button"
                onClick={closeMigrateModal}
                disabled={Boolean(migratingId) || loadingLetter}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-auto bg-gray-100 px-4 py-4 sm:px-6">
              {loadingLetter || !letterData || !pdfObjectUrl ? (
                <div className="flex h-[min(58vh,560px)] items-center justify-center rounded-xl border border-gray-200 bg-white">
                  <div className="text-center">
                    <PageLoader />
                    <p className="text-sm text-gray-500">Generating confirmation letter...</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="inline-flex items-center gap-2 text-sm font-medium text-gray-700">
                      <FileText className="h-4 w-4 text-emerald-600" />
                      Admission Confirmation Letter
                    </div>
                    <a
                      href={pdfObjectUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                    >
                      Open in new tab
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                  <div className="h-[min(58vh,620px)] overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                    <iframe
                      title="Admission Confirmation Letter"
                      src={`${pdfObjectUrl}#toolbar=1&navpanes=0`}
                      className="h-full w-full"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex shrink-0 flex-col gap-3 border-t border-gray-200 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={closeMigrateModal}
                disabled={Boolean(migratingId) || loadingLetter}
                className="h-11 rounded-lg border border-gray-300 px-4 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void sendAndMigrateToStudent()}
                disabled={
                  Boolean(migratingId) || loadingLetter || !letterData || !pdfObjectUrl
                }
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 text-sm font-semibold text-white hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {migratingId ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Mail className="h-4 w-4" />
                )}
                {migratingId ? 'Sending & Migrating...' : 'Send & Migrate to Student'}
              </button>
            </div>
          </div>
        </div>
      )}
    </CenterLeaderLayout>
  );
}
