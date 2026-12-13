'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle,
  Clock3,
  FilePlus2,
  Loader2,
  MessageSquare,
  Paperclip,
  Search,
  Send,
  Share2,
  Upload,
  Users,
} from 'lucide-react';
import PageLoader from '@/app/components/shared/PageLoader';

type TeamMember = {
  id: string;
  name: string;
  title?: string | null;
  email: string;
};

type DocComment = {
  id: string;
  author: string;
  content: string;
  createdAt: string;
};

type SharedDoc = {
  id: string;
  title: string;
  description: string;
  fileName?: string;
  recipients: string[];
  creatorEmail: string;
  status: 'Pending Review' | 'Reviewed';
  comments: DocComment[];
  createdAt: string;
};

const SUPPORT_CONTACTS: TeamMember[] = [
  {
    id: 'support-admissions',
    name: 'Admissions Office',
    title: 'ACE-SPED Admissions',
    email: 'admissions@acespedunn.edu.ng',
  },
  {
    id: 'support-registry',
    name: 'Student Registry',
    title: 'Registry & Records',
    email: 'registry@acespedunn.edu.ng',
  },
];

function storageKey(studentId: string) {
  return `student-share-docs:${studentId}`;
}

export default function StudentShareDocsPage() {
  const [studentId, setStudentId] = useState<string | null>(null);
  const [currentEmail, setCurrentEmail] = useState('');
  const [displayName, setDisplayName] = useState('Student');

  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [loadingTeam, setLoadingTeam] = useState(true);
  const [searchMember, setSearchMember] = useState('');

  const [docs, setDocs] = useState<SharedDoc[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocDesc, setNewDocDesc] = useState('');
  const [newDocFileName, setNewDocFileName] = useState<string | undefined>();
  const [selectedRecipients, setSelectedRecipients] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState<'myShares' | 'sharedWithMe'>('sharedWithMe');
  const [showCreateForm, setShowCreateForm] = useState(false);

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const meRes = await fetch('/api/auth/me');
        const meData = await meRes.json();
        if (meData.success && meData.user) {
          setStudentId(meData.user.id);
          setCurrentEmail(String(meData.user.email || '').toLowerCase());
          const name =
            meData.user.firstname && meData.user.surname
              ? `${meData.user.firstname} ${meData.user.surname}`
              : meData.user.firstname || 'Student';
          setDisplayName(name);
        }

        const teamRes = await fetch('/api/team');
        const teamData = await teamRes.json();
        const fromTeam: TeamMember[] =
          teamData.success && Array.isArray(teamData.team)
            ? teamData.team
                .filter((m: { email?: string }) => Boolean(m.email))
                .map((m: { id: string; name: string; title?: string; email: string }) => ({
                  id: m.id,
                  name: m.name,
                  title: m.title,
                  email: m.email,
                }))
            : [];

        const merged = [...SUPPORT_CONTACTS];
        for (const member of fromTeam) {
          if (!merged.some((item) => item.email.toLowerCase() === member.email.toLowerCase())) {
            merged.push(member);
          }
        }
        setTeamMembers(merged);
      } catch (error) {
        console.error('Failed to load share docs context', error);
        setTeamMembers(SUPPORT_CONTACTS);
      } finally {
        setLoadingTeam(false);
      }
    };

    void bootstrap();
  }, []);

  useEffect(() => {
    if (!studentId || typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(storageKey(studentId));
      if (raw) {
        const parsed = JSON.parse(raw) as SharedDoc[];
        if (Array.isArray(parsed)) setDocs(parsed);
      }
    } catch {
      setDocs([]);
    } finally {
      setHydrated(true);
    }
  }, [studentId]);

  useEffect(() => {
    if (!studentId || !hydrated || typeof window === 'undefined') return;
    window.localStorage.setItem(storageKey(studentId), JSON.stringify(docs));
  }, [docs, studentId, hydrated]);

  const recipientOptions = useMemo(() => {
    const term = searchMember.trim().toLowerCase();
    const list = !term
      ? teamMembers
      : teamMembers.filter((m) => {
          return (
            m.name.toLowerCase().includes(term) ||
            (m.title || '').toLowerCase().includes(term) ||
            m.email.toLowerCase().includes(term)
          );
        });
    return [...list].sort((a, b) => a.name.localeCompare(b.name));
  }, [teamMembers, searchMember]);

  const toggleRecipient = (email: string) => {
    setSelectedRecipients((prev) =>
      prev.includes(email) ? prev.filter((r) => r !== email) : [...prev, email]
    );
  };

  const toggleAllRecipients = () => {
    if (
      recipientOptions.length > 0 &&
      selectedRecipients.length === recipientOptions.length
    ) {
      setSelectedRecipients([]);
    } else {
      setSelectedRecipients(recipientOptions.map((m) => m.email));
    }
  };

  const handleFileChange = (file?: File | null) => {
    setNewDocFileName(file ? file.name : undefined);
  };

  const handleCreateShare = (event: React.FormEvent) => {
    event.preventDefault();
    if (!newDocTitle.trim() || selectedRecipients.length === 0 || !currentEmail) return;

    setSubmitting(true);
    const newDoc: SharedDoc = {
      id: crypto.randomUUID(),
      title: newDocTitle.trim(),
      description: newDocDesc.trim(),
      fileName: newDocFileName,
      recipients: selectedRecipients,
      creatorEmail: currentEmail,
      status: 'Pending Review',
      comments: [],
      createdAt: new Date().toISOString(),
    };

    setDocs((prev) => [newDoc, ...prev]);
    setNewDocTitle('');
    setNewDocDesc('');
    setNewDocFileName(undefined);
    setSelectedRecipients([]);
    setSubmitting(false);
    setShowCreateForm(false);
    setActiveTab('myShares');
  };

  const addComment = (docId: string) => {
    const text = (commentInputs[docId] || '').trim();
    if (!text) return;
    setDocs((prev) =>
      prev.map((doc) =>
        doc.id === docId
          ? {
              ...doc,
              comments: [
                ...doc.comments,
                {
                  id: crypto.randomUUID(),
                  author: displayName,
                  content: text,
                  createdAt: new Date().toISOString(),
                },
              ],
            }
          : doc
      )
    );
    setCommentInputs((prev) => ({ ...prev, [docId]: '' }));
  };

  const markReviewed = (docId: string) => {
    setDocs((prev) =>
      prev.map((doc) =>
        doc.id === docId ? { ...doc, status: 'Reviewed' as const } : doc
      )
    );
  };

  const myShares = docs.filter(
    (doc) => doc.creatorEmail.toLowerCase() === currentEmail.toLowerCase()
  );
  const sharedWithMe = docs.filter(
    (doc) =>
      doc.creatorEmail.toLowerCase() !== currentEmail.toLowerCase() &&
      doc.recipients.some((r) => r.toLowerCase() === currentEmail.toLowerCase())
  );

  // Demo: documents staff "shared" appear when student is in recipients — students mostly receive via staff creating shares in their portals; seed empty.
  const visibleDocs = activeTab === 'myShares' ? myShares : sharedWithMe;

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-5 sm:space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold tracking-wide text-emerald-700 uppercase">
              <Share2 className="h-3.5 w-3.5" />
              Collaboration
            </div>
            <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl dark:text-white">
              Share Docs
            </h1>
            <p className="mt-1 text-sm text-gray-600 sm:text-base dark:text-gray-400">
              Send documents to ACE-SPED staff for review, feedback, and comments.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCreateForm((open) => !open)}
            className="inline-flex h-11 shrink-0 items-center justify-center rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 lg:hidden"
          >
            <FilePlus2 className="mr-2 h-4 w-4" />
            {showCreateForm ? 'Close form' : 'New share'}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <ShareDocsCreatePanel
            className={`xl:col-span-1 ${showCreateForm ? 'block' : 'hidden'} xl:block`}
            newDocTitle={newDocTitle}
            setNewDocTitle={setNewDocTitle}
            newDocDesc={newDocDesc}
            setNewDocDesc={setNewDocDesc}
            newDocFileName={newDocFileName}
            handleFileChange={handleFileChange}
            searchMember={searchMember}
            setSearchMember={setSearchMember}
            loadingTeam={loadingTeam}
            recipientOptions={recipientOptions}
            selectedRecipients={selectedRecipients}
            toggleRecipient={toggleRecipient}
            toggleAllRecipients={toggleAllRecipients}
            submitting={submitting}
            onSubmit={handleCreateShare}
          />

          <div className="space-y-4 xl:col-span-2">
            <div className="flex gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setActiveTab('sharedWithMe')}
                className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${
                  activeTab === 'sharedWithMe'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                }`}
              >
                Shared with me ({sharedWithMe.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('myShares')}
                className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${
                  activeTab === 'myShares'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                }`}
              >
                My shares ({myShares.length})
              </button>
            </div>

            {!hydrated ? (
              <div className="flex items-center justify-center rounded-xl border border-gray-100 bg-white py-16 dark:border-gray-700 dark:bg-gray-800">
                <PageLoader />
              </div>
            ) : visibleDocs.length === 0 ? (
              <div className="flex min-h-[240px] flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 bg-white p-8 text-center dark:border-gray-700 dark:bg-gray-800">
                <Paperclip className="mb-3 h-10 w-10 text-gray-400" />
                <p className="font-semibold text-gray-800 dark:text-gray-200">
                  {activeTab === 'myShares'
                    ? 'No documents shared yet'
                    : 'Nothing shared with you yet'}
                </p>
                <p className="mt-1 max-w-md text-sm text-gray-500">
                  {activeTab === 'myShares'
                    ? 'Create a share and select staff recipients to start a review thread.'
                    : 'When staff share a document with your email, it will appear here.'}
                </p>
              </div>
            ) : (
              visibleDocs.map((doc) => (
                <article
                  key={doc.id}
                  className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5 dark:border-gray-700 dark:bg-gray-800"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold text-gray-900 sm:text-lg dark:text-white">
                          {doc.title}
                        </h3>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            doc.status === 'Pending Review'
                              ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-100'
                              : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100'
                          }`}
                        >
                          {doc.status}
                        </span>
                      </div>
                      {doc.fileName ? (
                        <p className="mt-1 flex items-center gap-1 text-sm text-gray-600 dark:text-gray-400">
                          <Paperclip className="h-4 w-4 shrink-0" />
                          {doc.fileName}
                        </p>
                      ) : null}
                      {doc.description ? (
                        <p className="mt-2 text-sm text-gray-700 dark:text-gray-300">
                          {doc.description}
                        </p>
                      ) : null}
                      <p className="mt-2 flex items-center gap-1 text-xs text-gray-500">
                        <Clock3 className="h-3.5 w-3.5" />
                        {new Date(doc.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="shrink-0 text-sm text-gray-600 dark:text-gray-400">
                      <p className="mb-1 flex items-center gap-1 font-medium text-gray-900 dark:text-white">
                        <Users className="h-4 w-4" />
                        Recipients
                      </p>
                      <p className="text-xs break-words">{doc.recipients.join(', ')}</p>
                      {activeTab === 'sharedWithMe' && doc.status === 'Pending Review' ? (
                        <button
                          type="button"
                          onClick={() => markReviewed(doc.id)}
                          className="mt-3 text-xs font-bold text-emerald-700 hover:underline"
                        >
                          Mark as reviewed
                        </button>
                      ) : null}
                    </div>
                  </div>

                  <div className="mt-4 border-t border-gray-100 pt-4 dark:border-gray-700">
                    <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-gray-200">
                      <MessageSquare className="h-4 w-4" />
                      Comments
                    </p>
                    <div className="space-y-2">
                      {doc.comments.length === 0 ? (
                        <p className="text-sm text-gray-500">No comments yet.</p>
                      ) : (
                        doc.comments.map((comment) => (
                          <div
                            key={comment.id}
                            className="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 dark:border-gray-700 dark:bg-gray-900/40"
                          >
                            <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
                              <CheckCircle className="h-3.5 w-3.5 text-emerald-600" />
                              <span className="font-semibold text-gray-800 dark:text-gray-200">
                                {comment.author}
                              </span>
                              <span>{new Date(comment.createdAt).toLocaleString()}</span>
                            </div>
                            <p className="mt-1 text-sm text-gray-800 dark:text-gray-100">
                              {comment.content}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                    <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                      <input
                        type="text"
                        value={commentInputs[doc.id] || ''}
                        onChange={(event) =>
                          setCommentInputs((prev) => ({
                            ...prev,
                            [doc.id]: event.target.value,
                          }))
                        }
                        className="h-10 flex-1 rounded-lg border border-gray-200 bg-white px-3 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 dark:border-gray-600 dark:bg-gray-900"
                        placeholder="Add a comment"
                      />
                      <button
                        type="button"
                        onClick={() => addComment(doc.id)}
                        className="inline-flex h-10 items-center justify-center rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>
        </div>
      </div>
  );
}

function ShareDocsCreatePanel({
  className,
  newDocTitle,
  setNewDocTitle,
  newDocDesc,
  setNewDocDesc,
  newDocFileName,
  handleFileChange,
  searchMember,
  setSearchMember,
  loadingTeam,
  recipientOptions,
  selectedRecipients,
  toggleRecipient,
  toggleAllRecipients,
  submitting,
  onSubmit,
}: {
  className: string;
  newDocTitle: string;
  setNewDocTitle: (value: string) => void;
  newDocDesc: string;
  setNewDocDesc: (value: string) => void;
  newDocFileName?: string;
  handleFileChange: (file?: File | null) => void;
  searchMember: string;
  setSearchMember: (value: string) => void;
  loadingTeam: boolean;
  recipientOptions: TeamMember[];
  selectedRecipients: string[];
  toggleRecipient: (email: string) => void;
  toggleAllRecipients: () => void;
  submitting: boolean;
  onSubmit: (event: React.FormEvent) => void;
}) {
  return (
    <div
      className={`rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6 dark:border-gray-700 dark:bg-gray-800 ${className}`}
    >
      <div className="mb-4 flex items-center gap-3">
        <div className="rounded-lg bg-emerald-50 p-2 dark:bg-emerald-900/30">
          <FilePlus2 className="h-5 w-5 text-emerald-600" />
        </div>
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">New document share</h2>
      </div>

      <form className="space-y-4" onSubmit={onSubmit}>
        <FormField label="Title" required>
          <input
            type="text"
            value={newDocTitle}
            onChange={(e) => setNewDocTitle(e.target.value)}
            className={fieldClass}
            placeholder="e.g. Updated research proposal"
            required
          />
        </FormField>

        <FormField label="Description">
          <textarea
            value={newDocDesc}
            onChange={(e) => setNewDocDesc(e.target.value)}
            rows={3}
            className={fieldClass}
            placeholder="What should the recipient review or approve?"
          />
        </FormField>

        <FormField label="Attach file (optional)">
          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-gray-200 px-3 py-2.5 text-sm hover:bg-gray-50 dark:border-gray-600 dark:hover:bg-gray-900/40">
            <Upload className="h-4 w-4 text-gray-500" />
            <span className="truncate text-gray-700 dark:text-gray-300">
              {newDocFileName || 'Choose file'}
            </span>
            <input
              type="file"
              className="hidden"
              onChange={(e) => handleFileChange(e.target.files?.[0])}
            />
          </label>
          {newDocFileName ? (
            <button
              type="button"
              onClick={() => handleFileChange(null)}
              className="mt-2 text-xs font-semibold text-rose-600 hover:underline"
            >
              Remove file
            </button>
          ) : null}
        </FormField>

        <FormField label="Share with staff" required>
          <div className="mb-2 flex items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 text-sm text-gray-800 dark:text-gray-200">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-gray-300 text-emerald-600"
                checked={
                  recipientOptions.length > 0 &&
                  selectedRecipients.length === recipientOptions.length
                }
                onChange={toggleAllRecipients}
              />
              Select all
            </label>
            <span className="text-xs text-gray-500">{selectedRecipients.length} selected</span>
          </div>
          <div className="relative mb-2">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchMember}
              onChange={(e) => setSearchMember(e.target.value)}
              placeholder="Search staff"
              className={`${fieldClass} pl-9`}
            />
          </div>
          <div className="max-h-48 space-y-2 overflow-y-auto pr-1">
            {loadingTeam ? (
              <p className="text-sm text-gray-500">Loading staff…</p>
            ) : recipientOptions.length === 0 ? (
              <p className="text-sm text-gray-500">No staff found.</p>
            ) : (
              recipientOptions.map((member) => {
                const checked = selectedRecipients.includes(member.email);
                return (
                  <label
                    key={member.id}
                    className="flex cursor-pointer items-start gap-3 rounded-lg border border-gray-100 p-2 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-900/40"
                  >
                    <input
                      type="checkbox"
                      className="mt-1 h-4 w-4 rounded border-gray-300 text-emerald-600"
                      checked={checked}
                      onChange={() => toggleRecipient(member.email)}
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-gray-900 dark:text-white">
                        {member.name}
                      </span>
                      <span className="block text-xs text-gray-500">
                        {member.title ? `${member.title} · ` : ''}
                        {member.email}
                      </span>
                    </span>
                  </label>
                );
              })
            )}
          </div>
        </FormField>

        <button
          type="submit"
          disabled={submitting || !newDocTitle.trim() || selectedRecipients.length === 0}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          Share document
        </button>
      </form>
    </div>
  );
}

const fieldClass =
  'w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 dark:border-gray-600 dark:bg-gray-900 dark:text-white';

function FormField({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
        {label}
        {required ? <span className="text-rose-500"> *</span> : null}
      </label>
      {children}
    </div>
  );
}