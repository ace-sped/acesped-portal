"use client"

import React, { useState, useEffect } from 'react';
import DeputyCenterLeaderLayout from '../components/DeputyCenterLeaderLayout';
import { FileText, Search, UserPlus } from 'lucide-react';
import { toast } from 'react-hot-toast';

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

export default function AdmissionExerciseDeputy() {
    const [exercises, setExercises] = useState<AdmissionExercise[]>([]);
    const [loading, setLoading] = useState(true);
    const [years, setYears] = useState<string[]>([]);
    const [selectedYear, setSelectedYear] = useState('ALL');
    const [searchTerm, setSearchTerm] = useState('');
    const [savingId, setSavingId] = useState<string | null>(null);
    const [actioningId, setActioningId] = useState<string | null>(null);
    const [migratingId, setMigratingId] = useState<string | null>(null);

    useEffect(() => {
        fetchExercises();
    }, [selectedYear]);

    const fetchExercises = async () => {
        try {
            setLoading(true);
            const queryParams = new URLSearchParams();
            if (selectedYear !== 'ALL') queryParams.append('academicYear', selectedYear);

            const response = await fetch(`/api/admin/admission-exercise?${queryParams.toString()}`);
            if (response.ok) {
                const data = await response.json();
                setExercises(data.exercises);
                if (data.years && data.years.length > 0) {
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
        const numValue = Math.max(0, parseInt(value) || 0);

        setExercises(prev => prev.map(ex => {
            if (ex.id === id) {
                const updated = { ...ex, [field]: numValue };
                updated.total = (
                    (field === 'testScore' ? numValue : ex.testScore) +
                    (field === 'comportment' ? numValue : ex.comportment) +
                    (field === 'answer' ? numValue : ex.answer) +
                    (field === 'proposal' ? numValue : ex.proposal)
                );
                return updated;
            }
            return ex;
        }));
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
                    academicYear: exercise.academicYear
                })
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
            const response = await fetch('/api/deputy-center-leader/admission-exercise/status', {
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
            setExercises(prev => prev.map(ex =>
                ex.applicationNumber === applicationNumber ? { ...ex, status } : ex
            ));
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

    const migrateToStudent = async (exercise: AdmissionExercise) => {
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

        try {
            setMigratingId(exercise.applicationNumber);
            const response = await fetch('/api/deputy-center-leader/applicants/migrate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ applicationId: exercise.applicationId }),
            });
            const data = await response.json();
            if (!response.ok || !data.success) {
                throw new Error(data.message || 'Failed to migrate applicant to student');
            }

            setExercises((prev) =>
                prev.map((ex) =>
                    ex.applicationNumber === exercise.applicationNumber
                        ? {
                            ...ex,
                            migrated: true,
                            studentId: data.student?.id ?? null,
                            matricNumber: data.student?.matricNumber ?? null,
                          }
                        : ex
                )
            );

            toast.success(
                `Migrated successfully${data.student?.matricNumber ? ` (${data.student.matricNumber})` : ''}. Confirmation email sent.`
            );
        } catch (error) {
            console.error('Migrate error:', error);
            toast.error(error instanceof Error ? error.message : 'Failed to migrate applicant');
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
        <DeputyCenterLeaderLayout noPageScroll>
            <div className="flex flex-col h-full min-h-0">
                <div className="shrink-0 flex flex-col md:flex-row justify-between items-start md:items-center mb-3 gap-2">
                    <div className="flex items-center gap-2">
                        <div className="p-1.5 bg-purple-100 dark:bg-purple-900/30 rounded-md">
                            <FileText className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                        </div>
                        <div>
                            <h1 className="text-lg font-bold text-gray-900 dark:text-white leading-tight">
                                Admission Exercise
                            </h1>
                            <p className="text-xs text-gray-500 dark:text-gray-400 leading-tight">
                                Grade and review admission candidates
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 w-full md:w-auto">
                        <div className="relative flex-1 md:w-56">
                            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Search name, S/N, program..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 text-xs"
                            />
                        </div>

                        <select
                            value={selectedYear}
                            onChange={(e) => setSelectedYear(e.target.value)}
                            className="px-3 py-1.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 text-xs"
                        >
                            <option value="ALL">All Sessions</option>
                            {years.map(year => (
                                <option key={year} value={year}>{year}</option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="flex-1 min-h-0 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden">
                    {loading ? (
                        <div className="p-12 text-center">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500 mx-auto mb-4"></div>
                            <p className="text-gray-500">Loading exercises...</p>
                        </div>
                    ) : filteredExercises.length === 0 ? (
                        <div className="p-12 text-center">
                            <div className="bg-gray-100 dark:bg-gray-700 rounded-full h-16 w-16 flex items-center justify-center mx-auto mb-4">
                                <Search className="h-8 w-8 text-gray-400" />
                            </div>
                            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No exercises found</h3>
                            <p className="text-gray-500 dark:text-gray-400 max-w-sm mx-auto">
                                No admission exercises match your criteria. Try adjusting your search or filters.
                            </p>
                        </div>
                    ) : (
                        <div className="h-full overflow-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-gray-50 dark:bg-gray-700/50 border-b border-gray-200 dark:border-gray-700">
                                        <th className="px-6 py-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">S/N</th>
                                        <th className="px-6 py-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Name</th>
                                        <th className="px-6 py-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Gender</th>
                                        <th className="px-6 py-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Program</th>
                                        <th className="px-6 py-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Level</th>
                                        <th className="px-4 py-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-center w-20">Test</th>
                                        <th className="px-4 py-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-center w-32">Comportment</th>
                                        <th className="px-4 py-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-center w-24">Answer</th>
                                        <th className="px-4 py-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-center w-24">Proposal</th>
                                        <th className="px-6 py-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-center">Total</th>
                                        <th className="px-6 py-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-center">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                                    {filteredExercises.map((exercise) => (
                                        <tr key={exercise.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                                            <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-300 font-mono">
                                                {exercise.applicationNumber}
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="text-sm font-medium text-gray-900 dark:text-white">{exercise.name}</div>
                                                <div className="text-xs text-gray-500">{exercise.academicYear}</div>
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-300">
                                                {exercise.gender}
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-300">
                                                {exercise.program}
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-300">
                                                <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${exercise.level === 'PhD' ? 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400' :
                                                    exercise.level === 'MSc' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400' :
                                                        'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                                                    }`}>
                                                    {exercise.level}
                                                </span>
                                            </td>

                                            {(['testScore', 'comportment', 'answer', 'proposal'] as const).map((field) => {
                                                const scoreValue = exercise[field];
                                                return (
                                                <td key={field} className="px-2 py-4">
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        placeholder="0"
                                                        value={scoreValue === 0 ? '' : scoreValue}
                                                        onChange={(e) => handleScoreChange(exercise.id, field, e.target.value)}
                                                        onBlur={() => saveScore(exercise)}
                                                        className="w-16 h-8 text-center text-sm border border-gray-200 dark:border-gray-600 rounded bg-white dark:bg-gray-800 placeholder:text-gray-400 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                                    />
                                                </td>
                                                );
                                            })}

                                            <td className="px-6 py-4 text-center">
                                                <div className="flex items-center justify-center gap-2">
                                                    <span className="text-sm font-bold text-gray-900 dark:text-white">
                                                        {exercise.total}
                                                    </span>
                                                    {savingId === exercise.id && (
                                                        <div className="h-3 w-3 rounded-full border-2 border-purple-500 border-t-transparent animate-spin"></div>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex flex-nowrap items-center justify-center gap-1.5 whitespace-nowrap">
                                                    {actioningId === exercise.applicationNumber || migratingId === exercise.applicationNumber ? (
                                                        <div className="h-8 w-8 rounded-full border-2 border-purple-500 border-t-transparent animate-spin" />
                                                    ) : (
                                                        <>
                                                            <select
                                                                value={decisionValue(exercise.status)}
                                                                onChange={(e) => handleDecisionChange(exercise, e.target.value)}
                                                                disabled={Boolean(exercise.migrated)}
                                                                title={
                                                                    exercise.migrated
                                                                        ? 'Decision locked after migration'
                                                                        : exercise.total < MIN_SCORE_TO_APPROVE
                                                                          ? `Minimum score of ${MIN_SCORE_TO_APPROVE} required to approve`
                                                                          : undefined
                                                                }
                                                                className={`h-8 min-w-[8.5rem] px-2 text-xs rounded-lg border focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed ${
                                                                    exercise.status === 'APPROVED'
                                                                        ? 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800'
                                                                        : exercise.status === 'REJECTED'
                                                                          ? 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800'
                                                                          : 'bg-white text-gray-700 border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600'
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
                                                                onClick={() => void migrateToStudent(exercise)}
                                                                disabled={
                                                                    exercise.status !== 'APPROVED' ||
                                                                    Boolean(exercise.migrated) ||
                                                                    !exercise.applicationId
                                                                }
                                                                title={
                                                                    exercise.migrated
                                                                        ? `Already migrated${exercise.matricNumber ? ` (${exercise.matricNumber})` : ''}`
                                                                        : exercise.status !== 'APPROVED'
                                                                          ? 'Approve the applicant before migrating'
                                                                          : 'Migrate applicant to student and send confirmation email'
                                                                }
                                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 hover:bg-blue-200 dark:hover:bg-blue-900/50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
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
        </DeputyCenterLeaderLayout>
    );
}
