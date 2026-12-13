'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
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
  X,
} from 'lucide-react';
import DeputyCenterLeaderLayout from '../components/DeputyCenterLeaderLayout';
import {
  commentOnSharedDocument,
  createSharedDocument,
  loadSharedDocuments,
} from '@/lib/share-docs-api';

const CURRENT_USER_EMAIL = 'admin@aceportal.com'; // TODO: replace with authenticated user email

type User = {
  id: string;
  firstname?: string | null;
  surname?: string | null;
  email: string;
  title?: string | null;
};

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
  status: 'Pending Approval' | 'Approved';
  comments: DocComment[];
  createdAt: string;
};

const fieldClass =
  'mt-1 h-11 w-full rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100';

const textareaClass =
  'mt-1 w-full resize-y rounded-lg border border-[#cfe8d8] bg-white px-3 py-2.5 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100';

export default function DeputyCenterLeaderShareDocsPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [loadingTeam, setLoadingTeam] = useState(false);
  const [searchUser, setSearchUser] = useState('');
  const [docs, setDocs] = useState<SharedDoc[]>([]);
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocDesc, setNewDocDesc] = useState('');
  const [newDocFileName, setNewDocFileName] = useState<string | undefined>();
  const [selectedRecipients, setSelectedRecipients] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState<'myShares' | 'sharedWithMe'>('myShares');
  const [shareSource, setShareSource] = useState<'team' | 'users'>('team');
  const [formOpen, setFormOpen] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 4000);
  };

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setLoadingUsers(true);
        const res = await fetch('/api/admin/users');
        const data = await res.json();
        if (data.success && Array.isArray(data.users)) {
          setUsers(data.users);
        }
      } catch (error) {
        console.error('Failed to load users for sharing docs', error);
      } finally {
        setLoadingUsers(false);
      }
    };

    const fetchTeam = async () => {
      try {
        setLoadingTeam(true);
        const res = await fetch('/api/admin/team?isActive=true');
        const data = await res.json();
        if (data.success && Array.isArray(data.team)) {
          setTeamMembers(data.team);
        }
      } catch (error) {
        console.error('Failed to load team members for sharing docs', error);
      } finally {
        setLoadingTeam(false);
      }
    };

    const fetchDocs = async () => {
      try {
        const records = await loadSharedDocuments();
        setDocs(
          records.map((doc) => ({
            ...doc,
            status: doc.status === 'Approved' ? 'Approved' : 'Pending Approval',
          }))
        );
      } catch (error) {
        console.error('Failed to load shared documents', error);
      }
    };

    void fetchUsers();
    void fetchTeam();
    void fetchDocs();
  }, []);

  const filteredUsers = useMemo(() => {
    const term = searchUser.toLowerCase();
    if (!term) return users;
    return users.filter((user) => {
      const name = `${user.firstname || ''} ${user.surname || ''}`.toLowerCase();
      return name.includes(term) || user.email.toLowerCase().includes(term);
    });
  }, [users, searchUser]);

  const filteredTeam = useMemo(() => {
    const term = searchUser.toLowerCase();
    if (!term) return teamMembers;
    return teamMembers.filter((member) => {
      const name = (member.name || '').toLowerCase();
      const title = (member.title || '').toLowerCase();
      return (
        name.includes(term) || title.includes(term) || member.email.toLowerCase().includes(term)
      );
    });
  }, [teamMembers, searchUser]);

  const sortedFiltered = useMemo(() => {
    const list =
      shareSource === 'team'
        ? filteredTeam.map((member) => ({
            id: member.id,
            email: member.email,
            name: member.name,
            title: member.title || '',
          }))
        : filteredUsers.map((user) => ({
            id: user.id,
            email: user.email,
            name: `${user.firstname || ''} ${user.surname || ''}`.trim(),
            title: user.title || '',
          }));

    return list.sort((a, b) => {
      const nameA = a.name || '';
      const nameB = b.name || '';
      const titleA = a.title || '';
      const titleB = b.title || '';

      if (nameA && nameB) {
        const cmp = nameA.localeCompare(nameB, undefined, { sensitivity: 'base' });
        if (cmp !== 0) return cmp;
      } else if (nameA || nameB) {
        return nameA ? -1 : 1;
      }

      if (titleA || titleB) {
        const cmpTitle = titleA.localeCompare(titleB, undefined, { sensitivity: 'base' });
        if (cmpTitle !== 0) return cmpTitle;
      }

      return a.email.localeCompare(b.email, undefined, { sensitivity: 'base' });
    });
  }, [filteredTeam, filteredUsers, shareSource]);

  const myShares = useMemo(
    () => docs.filter((doc) => doc.creatorEmail === CURRENT_USER_EMAIL),
    [docs]
  );
  const sharedWithMe = useMemo(
    () =>
      docs.filter(
        (doc) =>
          doc.creatorEmail !== CURRENT_USER_EMAIL &&
          doc.recipients.includes(CURRENT_USER_EMAIL)
      ),
    [docs]
  );
  const visibleDocs = activeTab === 'myShares' ? myShares : sharedWithMe;

  const stats = useMemo(
    () => [
      { label: 'My shares', value: myShares.length },
      { label: 'Shared with me', value: sharedWithMe.length },
      {
        label: 'Pending',
        value: docs.filter((doc) => doc.status === 'Pending Approval').length,
      },
    ],
    [myShares.length, sharedWithMe.length, docs]
  );

  const toggleRecipient = (email: string) => {
    setSelectedRecipients((prev) =>
      prev.includes(email) ? prev.filter((item) => item !== email) : [...prev, email]
    );
  };

  const toggleAllRecipients = () => {
    if (selectedRecipients.length === sortedFiltered.length && sortedFiltered.length > 0) {
      setSelectedRecipients([]);
    } else {
      setSelectedRecipients(sortedFiltered.map((item) => item.email));
    }
  };

  const resetForm = () => {
    setNewDocTitle('');
    setNewDocDesc('');
    setNewDocFileName(undefined);
    setSelectedRecipients([]);
    setSearchUser('');
    setShareSource('team');
  };

  const handleCreateShare = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!newDocTitle.trim()) {
      showMessage('error', 'Title is required');
      return;
    }
    if (selectedRecipients.length === 0) {
      showMessage('error', 'Select at least one recipient');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createSharedDocument({
        title: newDocTitle.trim(),
        description: newDocDesc.trim(),
        fileName: newDocFileName,
        recipients: selectedRecipients,
        creatorEmail: CURRENT_USER_EMAIL,
        status: 'Pending Approval',
      });
      setDocs((prev) => [
        {
          ...created,
          status: created.status === 'Approved' ? 'Approved' : 'Pending Approval',
          comments: created.comments || [],
        },
        ...prev,
      ]);
      resetForm();
      setFormOpen(false);
      setActiveTab('myShares');
      showMessage('success', 'Document shared');
    } catch (error) {
      showMessage('error', error instanceof Error ? error.message : 'Failed to share document');
    } finally {
      setSubmitting(false);
    }
  };

  const addComment = async (docId: string) => {
    const text = (commentInputs[docId] || '').trim();
    if (!text) return;
    try {
      const updated = await commentOnSharedDocument(docId, text);
      setDocs((prev) =>
        prev.map((doc) =>
          doc.id === docId
            ? {
                ...doc,
                comments: Array.isArray(updated.comments) ? updated.comments : doc.comments,
              }
            : doc
        )
      );
      setCommentInputs((prev) => ({ ...prev, [docId]: '' }));
    } catch (error) {
      showMessage('error', error instanceof Error ? error.message : 'Failed to add comment');
    }
  };

  const approveDoc = (docId: string) => {
    setDocs((prev) =>
      prev.map((doc) =>
        doc.id === docId ? { ...doc, status: 'Approved' as const } : doc
      )
    );
    showMessage('success', 'Document approved');
  };

  return (
    <DeputyCenterLeaderLayout>
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Share Docs</h1>
            <p className="mt-1 text-sm text-gray-500">
              Share documents with team members or users and collect review comments
            </p>
          </div>
          <button
            type="button"
            onClick={() => setFormOpen(true)}
            className="inline-flex h-11 items-center justify-center rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <FilePlus2 className="mr-2 h-4 w-4" />
            New share
          </button>
        </div>

        {message ? (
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
        ) : null}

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

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('myShares')}
            className={`h-10 rounded-lg px-4 text-sm font-semibold ${
              activeTab === 'myShares'
                ? 'bg-emerald-600 text-white'
                : 'border border-[#cfe8d8] bg-white text-gray-700 hover:bg-[#f7fbf8]'
            }`}
          >
            My shares ({myShares.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('sharedWithMe')}
            className={`h-10 rounded-lg px-4 text-sm font-semibold ${
              activeTab === 'sharedWithMe'
                ? 'bg-emerald-600 text-white'
                : 'border border-[#cfe8d8] bg-white text-gray-700 hover:bg-[#f7fbf8]'
            }`}
          >
            Shared with me ({sharedWithMe.length})
          </button>
        </div>

        {visibleDocs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#cfe8d8] bg-white px-6 py-16 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50">
              <Share2 className="h-7 w-7 text-emerald-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900">
              {activeTab === 'myShares'
                ? 'No shared documents yet'
                : 'No documents have been shared with you'}
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
              {activeTab === 'myShares'
                ? 'Create a share and add recipients to start a review thread.'
                : 'When a teammate shares a document with you, it will appear here.'}
            </p>
            {activeTab === 'myShares' ? (
              <button
                type="button"
                onClick={() => setFormOpen(true)}
                className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                <FilePlus2 className="h-4 w-4" />
                New share
              </button>
            ) : null}
          </div>
        ) : (
          <div className="space-y-4">
            {visibleDocs.map((doc) => (
              <article
                key={doc.id}
                className="rounded-2xl border border-[#e5f3ea] bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-semibold text-gray-900">{doc.title}</h3>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          doc.status === 'Pending Approval'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {doc.status}
                      </span>
                    </div>
                    {doc.fileName ? (
                      <p className="mt-1 flex items-center gap-1 text-sm text-gray-600">
                        <Paperclip className="h-4 w-4" />
                        {doc.fileName}
                      </p>
                    ) : null}
                    {doc.description ? (
                      <p className="mt-2 text-sm text-gray-700">{doc.description}</p>
                    ) : null}
                    <p className="mt-2 flex items-center gap-1 text-xs text-gray-500">
                      <Clock3 className="h-3 w-3" />
                      Shared {new Date(doc.createdAt).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="text-sm text-gray-600">
                      <div className="mb-1 flex items-center gap-1 font-medium text-gray-900">
                        <Users className="h-4 w-4" />
                        Recipients
                      </div>
                      <div className="flex max-w-xs flex-wrap gap-1.5">
                        {doc.recipients.map((email) => (
                          <span
                            key={email}
                            className="rounded-md border border-[#cfe8d8] bg-[#f7fbf8] px-2 py-0.5 text-xs text-gray-700"
                          >
                            {email}
                          </span>
                        ))}
                      </div>
                    </div>
                    {doc.status === 'Pending Approval' && activeTab === 'sharedWithMe' ? (
                      <button
                        type="button"
                        onClick={() => approveDoc(doc.id)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-emerald-200 px-3 text-sm font-medium text-emerald-700 hover:bg-emerald-50"
                      >
                        <CheckCircle className="h-3.5 w-3.5" />
                        Approve
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="mt-4 border-t border-[#eef6f1] pt-4">
                  <div className="mb-3 flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-gray-500" />
                    <p className="text-sm font-semibold text-gray-800">Comments</p>
                  </div>
                  <div className="space-y-3">
                    {doc.comments.length === 0 ? (
                      <p className="text-sm text-gray-500">No comments yet.</p>
                    ) : (
                      doc.comments.map((comment) => (
                        <div
                          key={comment.id}
                          className="rounded-xl border border-[#e5f3ea] bg-[#f7fbf8] p-3"
                        >
                          <div className="flex flex-wrap items-center gap-2 text-sm text-gray-700">
                            <CheckCircle className="h-4 w-4 text-emerald-500" />
                            <span className="font-semibold">{comment.author}</span>
                            <span className="text-xs text-gray-500">
                              {new Date(comment.createdAt).toLocaleString()}
                            </span>
                          </div>
                          <p className="mt-1 text-sm text-gray-800">{comment.content}</p>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="mt-3 flex gap-2">
                    <input
                      type="text"
                      value={commentInputs[doc.id] || ''}
                      onChange={(event) =>
                        setCommentInputs((prev) => ({
                          ...prev,
                          [doc.id]: event.target.value,
                        }))
                      }
                      className="h-10 flex-1 rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
                      placeholder="Add a comment for the recipients"
                    />
                    <button
                      type="button"
                      onClick={() => addComment(doc.id)}
                      className="h-10 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {formOpen ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 sm:items-center">
          <form
            onSubmit={handleCreateShare}
            className="my-6 flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
          >
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[#e5f3ea] px-6 py-5">
              <div>
                <h2 className="text-xl font-bold text-gray-900">New document share</h2>
                <p className="mt-1 text-sm text-gray-500">
                  Attach context and choose who should review this document.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFormOpen(false);
                  resetForm();
                }}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5">
              <label className="block text-sm font-semibold text-gray-900">
                Title
                <input
                  required
                  value={newDocTitle}
                  onChange={(event) => setNewDocTitle(event.target.value)}
                  placeholder="e.g. Procurement Approval - Q1 Budget"
                  className={fieldClass}
                />
              </label>

              <label className="block text-sm font-semibold text-gray-900">
                Description
                <textarea
                  rows={3}
                  value={newDocDesc}
                  onChange={(event) => setNewDocDesc(event.target.value)}
                  placeholder="Context, what approval is needed, due dates, etc."
                  className={textareaClass}
                />
              </label>

              <div>
                <p className="text-sm font-semibold text-gray-900">Attach file (optional)</p>
                <div className="mt-1 flex items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center rounded-lg border border-dashed border-[#cfe8d8] px-3 py-2 text-sm text-gray-700 hover:bg-[#f7fbf8]">
                    <Upload className="mr-2 h-4 w-4 text-gray-500" />
                    {newDocFileName || 'Choose file'}
                    <input
                      type="file"
                      className="hidden"
                      onChange={(event) =>
                        setNewDocFileName(event.target.files?.[0]?.name)
                      }
                    />
                  </label>
                  {newDocFileName ? (
                    <button
                      type="button"
                      onClick={() => setNewDocFileName(undefined)}
                      className="text-xs font-medium text-rose-600 hover:underline"
                    >
                      Clear
                    </button>
                  ) : null}
                </div>
              </div>

              <div>
                <p className="text-sm font-semibold text-gray-900">Share with</p>
                <div className="mt-2 flex flex-wrap gap-4">
                  <label className="inline-flex items-center gap-2 text-sm text-gray-800">
                    <input
                      type="radio"
                      name="shareSource"
                      checked={shareSource === 'team'}
                      onChange={() => {
                        setShareSource('team');
                        setSelectedRecipients([]);
                      }}
                      className="h-4 w-4 border-gray-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    Team members
                  </label>
                  <label className="inline-flex items-center gap-2 text-sm text-gray-800">
                    <input
                      type="radio"
                      name="shareSource"
                      checked={shareSource === 'users'}
                      onChange={() => {
                        setShareSource('users');
                        setSelectedRecipients([]);
                      }}
                      className="h-4 w-4 border-gray-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    Users
                  </label>
                </div>

                <div className="mt-3 flex items-center justify-between">
                  <label className="inline-flex items-center gap-2 text-sm text-gray-800">
                    <input
                      type="checkbox"
                      checked={
                        sortedFiltered.length > 0 &&
                        selectedRecipients.length === sortedFiltered.length
                      }
                      onChange={toggleAllRecipients}
                      className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    {shareSource === 'team' ? 'All team' : 'All users'}
                  </label>
                  <p className="text-xs text-gray-500">{selectedRecipients.length} selected</p>
                </div>

                <div className="relative mt-3">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    value={searchUser}
                    onChange={(event) => setSearchUser(event.target.value)}
                    placeholder={
                      shareSource === 'team' ? 'Search team members' : 'Search users'
                    }
                    className="h-10 w-full rounded-lg border border-[#cfe8d8] bg-white pl-9 pr-3 text-sm outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>

                <div className="mt-3 max-h-48 space-y-2 overflow-y-auto pr-1">
                  {loadingUsers || loadingTeam ? (
                    <div className="flex items-center justify-center py-6">
                      <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
                    </div>
                  ) : sortedFiltered.length === 0 ? (
                    <p className="py-4 text-sm text-gray-500">No members found.</p>
                  ) : (
                    sortedFiltered.map((person) => {
                      const label = person.name || person.title || person.email;
                      const checked = selectedRecipients.includes(person.email);
                      return (
                        <label
                          key={person.id}
                          className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#e5f3ea] p-2.5 hover:bg-[#f7fbf8]"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleRecipient(person.email)}
                            className="mt-1 h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                          />
                          <div>
                            <p className="text-sm font-medium text-gray-900">{label}</p>
                            <p className="text-xs text-gray-500">{person.email}</p>
                          </div>
                        </label>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 justify-end gap-2 border-t border-[#e5f3ea] px-6 py-4">
              <button
                type="button"
                onClick={() => {
                  setFormOpen(false);
                  resetForm();
                }}
                className="h-10 rounded-lg border border-gray-200 px-4 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={
                  submitting || !newDocTitle.trim() || selectedRecipients.length === 0
                }
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Share document
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </DeputyCenterLeaderLayout>
  );
}
