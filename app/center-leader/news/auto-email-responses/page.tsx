'use client';

import React, { useMemo, useState } from 'react';
import { EMAIL_TEMPLATES, type EmailTemplate } from '@/lib/email-templates';
import {
  AlertCircle,
  Check,
  Eye,
  Mail,
  Pencil,
  Plus,
  Search,
  X,
  Zap,
} from 'lucide-react';
import CenterLeaderLayout from '../../components/CenterLeaderLayout';

const fieldClass =
  'mt-1 h-11 w-full rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100';

const textareaClass =
  'mt-1 w-full resize-y rounded-lg border border-[#cfe8d8] bg-white px-3 py-2.5 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100';

function slugifyTemplateId(name: string): string {
  const base = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || `custom-${Date.now()}`;
}

function extractVariables(body: string) {
  return Array.from(
    new Set(
      Array.from(body.matchAll(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g)).map((match) => match[1])
    )
  );
}

export default function CenterLeaderAutoEmailResponsesPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [templatesList, setTemplatesList] = useState<EmailTemplate[]>(EMAIL_TEMPLATES);
  const [viewing, setViewing] = useState<EmailTemplate | null>(null);
  const [editing, setEditing] = useState<EmailTemplate | null>(null);
  const [creating, setCreating] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 4000);
  };

  const templates = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return templatesList;
    return templatesList.filter(
      (template) =>
        template.name.toLowerCase().includes(q) ||
        template.subject.toLowerCase().includes(q) ||
        template.trigger.toLowerCase().includes(q) ||
        template.source.toLowerCase().includes(q)
    );
  }, [searchTerm, templatesList]);

  const stats = useMemo(
    () => [
      { label: 'Total templates', value: templatesList.length },
      {
        label: 'Built-in',
        value: templatesList.filter((item) => !item.source.includes('Custom')).length,
      },
      {
        label: 'Custom',
        value: templatesList.filter((item) => item.source.includes('Custom')).length,
      },
    ],
    [templatesList]
  );

  const handleSaveEdit = (updated: EmailTemplate) => {
    setTemplatesList((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    setEditing(null);
    showMessage('success', 'Email template updated');
  };

  const handleCreate = (draft: {
    name: string;
    subject: string;
    trigger: string;
    previewBody: string;
    fromDefault: string;
  }) => {
    let id = slugifyTemplateId(draft.name);
    const existingIds = new Set(templatesList.map((item) => item.id));
    if (existingIds.has(id)) {
      id = `${id}-${Date.now()}`;
    }

    const created: EmailTemplate = {
      id,
      name: draft.name.trim(),
      subject: draft.subject.trim(),
      trigger: draft.trigger.trim(),
      previewBody: draft.previewBody,
      fromDefault: draft.fromDefault.trim() || 'ACE-SPED <onboarding@resend.dev>',
      source: 'Custom template (center leader)',
      variables: extractVariables(draft.previewBody),
    };

    setTemplatesList((prev) => [...prev, created]);
    setCreating(false);
    showMessage('success', 'Email template created');
  };

  return (
    <CenterLeaderLayout>
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Auto Email Responses</h1>
            <p className="mt-1 text-sm text-gray-500">
              Review and refine automated Resend message templates used across the portal
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="inline-flex h-11 items-center justify-center rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="mr-2 h-4 w-4" />
            Create message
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

        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search templates by name, subject, or trigger..."
            className="h-11 w-full rounded-lg border border-[#cfe8d8] bg-white pl-10 pr-3 text-sm outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
          />
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#e5f3ea] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          {templates.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50">
                <Mail className="h-7 w-7 text-emerald-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900">No templates found</h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
                Try a different search, or create a new auto-response message.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left">
                <thead>
                  <tr className="border-b border-[#e5f3ea] bg-[#f7fbf8]">
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Template
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Subject
                    </th>
                    <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Trigger
                    </th>
                    <th className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef6f1]">
                  {templates.map((template) => (
                    <tr key={template.id} className="hover:bg-[#f7fbf8]/70">
                      <td className="px-5 py-4 align-top">
                        <div className="font-medium text-gray-900">{template.name}</div>
                        <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
                          <Zap className="h-3 w-3" />
                          Auto-send
                        </span>
                      </td>
                      <td className="px-5 py-4 align-top">
                        <p className="max-w-[260px] truncate text-sm text-gray-800" title={template.subject}>
                          {template.subject}
                        </p>
                      </td>
                      <td className="px-5 py-4 align-top">
                        <p
                          className="max-w-[320px] text-sm text-gray-600 line-clamp-2"
                          title={template.trigger}
                        >
                          {template.trigger}
                        </p>
                      </td>
                      <td className="px-5 py-4 align-top">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setViewing(template)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sky-200 text-sky-600 hover:bg-sky-50"
                            aria-label={`View ${template.name}`}
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditing(template)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-200 text-emerald-600 hover:bg-emerald-50"
                            aria-label={`Edit ${template.name}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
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

      {viewing ? (
        <EmailTemplateViewModal template={viewing} onClose={() => setViewing(null)} />
      ) : null}

      {editing ? (
        <EmailTemplateEditModal
          template={editing}
          onClose={() => setEditing(null)}
          onSave={handleSaveEdit}
        />
      ) : null}

      {creating ? (
        <EmailTemplateCreateModal
          onClose={() => setCreating(false)}
          onCreate={handleCreate}
        />
      ) : null}
    </CenterLeaderLayout>
  );
}

function EmailTemplateViewModal({
  template,
  onClose,
}: {
  template: EmailTemplate;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#e5f3ea] px-6 py-5">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Mail className="h-5 w-5 shrink-0 text-emerald-600" />
              <h2 className="truncate text-xl font-bold text-gray-900">{template.name}</h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
                <Zap className="h-3 w-3" />
                Auto-send
              </span>
            </div>
            <p className="truncate text-sm text-gray-500">{template.subject}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto bg-[#f7fbf8] p-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-[#e5f3ea] bg-white p-4">
              <p className="mb-1 text-xs font-medium text-gray-500">Trigger</p>
              <p className="text-sm text-gray-800">{template.trigger}</p>
            </div>
            <div className="rounded-xl border border-[#e5f3ea] bg-white p-4">
              <p className="mb-1 text-xs font-medium text-gray-500">Default From</p>
              <p className="break-all font-mono text-xs text-gray-800">{template.fromDefault}</p>
              <p className="mt-1 text-[11px] text-gray-500">
                Overridden by <code className="font-mono">EMAIL_FROM</code> when set.
              </p>
            </div>
            <div className="rounded-xl border border-[#e5f3ea] bg-white p-4 sm:col-span-2">
              <p className="mb-1 text-xs font-medium text-gray-500">Source</p>
              <p className="break-all font-mono text-xs text-gray-800">{template.source}</p>
            </div>
          </div>

          <div className="rounded-xl border border-[#e5f3ea] bg-white p-4">
            <p className="mb-2 text-xs font-medium text-gray-500">Variables</p>
            <div className="flex flex-wrap gap-1.5">
              {template.variables.length === 0 ? (
                <span className="text-sm text-gray-500">No placeholders detected</span>
              ) : (
                template.variables.map((variable) => (
                  <span
                    key={variable}
                    className="rounded-md border border-[#cfe8d8] bg-[#f7fbf8] px-2 py-0.5 font-mono text-xs text-gray-700"
                  >
                    {`{{${variable}}}`}
                  </span>
                ))
              )}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-medium text-gray-500">Message preview</p>
            <div className="overflow-hidden rounded-xl border border-[#e5f3ea] bg-white shadow-sm">
              <div className="bg-gradient-to-r from-emerald-700 to-emerald-600 px-5 py-4 text-white">
                <p className="mb-1 text-[11px] uppercase tracking-wider text-emerald-100">
                  ACE-SPED Email
                </p>
                <p className="text-sm font-semibold leading-snug sm:text-base">{template.subject}</p>
              </div>
              <div className="px-5 py-5 sm:px-6 sm:py-6">
                <div className="whitespace-pre-wrap font-sans text-[13px] leading-relaxed text-gray-800 sm:text-sm">
                  {template.previewBody}
                </div>
              </div>
              <div className="border-t border-[#eef6f1] bg-[#f7fbf8] px-5 py-3 text-[11px] text-gray-500">
                Sent via Resend · From {template.fromDefault}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function EmailTemplateEditModal({
  template,
  onClose,
  onSave,
}: {
  template: EmailTemplate;
  onClose: () => void;
  onSave: (updated: EmailTemplate) => void;
}) {
  const [name, setName] = useState(template.name);
  const [subject, setSubject] = useState(template.subject);
  const [trigger, setTrigger] = useState(template.trigger);
  const [previewBody, setPreviewBody] = useState(template.previewBody);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    onSave({
      ...template,
      name: name.trim() || template.name,
      subject: subject.trim() || template.subject,
      trigger: trigger.trim() || template.trigger,
      previewBody,
      variables: extractVariables(previewBody),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#e5f3ea] px-6 py-5">
          <div className="min-w-0 space-y-1">
            <h2 className="text-xl font-bold text-gray-900">Edit email template</h2>
            <p className="truncate font-mono text-xs text-gray-500">{template.id}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5">
          <label className="block text-sm font-semibold text-gray-900">
            Template name
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className={fieldClass}
            />
          </label>
          <label className="block text-sm font-semibold text-gray-900">
            Subject
            <input
              type="text"
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
              className={fieldClass}
            />
          </label>
          <label className="block text-sm font-semibold text-gray-900">
            Trigger description
            <textarea
              value={trigger}
              onChange={(event) => setTrigger(event.target.value)}
              rows={2}
              className={textareaClass}
            />
          </label>
          <label className="block text-sm font-semibold text-gray-900">
            Message body
            <textarea
              value={previewBody}
              onChange={(event) => setPreviewBody(event.target.value)}
              rows={12}
              className={`${textareaClass} font-mono leading-relaxed`}
            />
            <p className="mt-1.5 text-[11px] font-normal text-gray-500">
              Use placeholders like <code className="font-mono">{'{{firstname}}'}</code>. Catalog
              edits update this view; live Resend sends still use server email helpers until wired
              here.
            </p>
          </label>
        </div>

        <div className="flex shrink-0 justify-end gap-2 border-t border-[#e5f3ea] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-lg border border-gray-200 px-4 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="h-10 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Save changes
          </button>
        </div>
      </form>
    </div>
  );
}

function EmailTemplateCreateModal({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (draft: {
    name: string;
    subject: string;
    trigger: string;
    previewBody: string;
    fromDefault: string;
  }) => void;
}) {
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [trigger, setTrigger] = useState('');
  const [fromDefault, setFromDefault] = useState(
    'ACE-SPED Admissions <onboarding@resend.dev>'
  );
  const [previewBody, setPreviewBody] = useState(
    'Dear {{firstname}},\n\n\n\nBest regards,\nACE-SPED Admissions Office'
  );
  const [error, setError] = useState('');

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !subject.trim() || !previewBody.trim()) {
      setError('Name, subject, and message body are required.');
      return;
    }
    onCreate({
      name: name.trim(),
      subject: subject.trim(),
      trigger: trigger.trim() || 'Custom message template',
      previewBody,
      fromDefault: fromDefault.trim(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#e5f3ea] px-6 py-5">
          <div className="min-w-0 space-y-1">
            <h2 className="text-xl font-bold text-gray-900">Create new message</h2>
            <p className="text-sm text-gray-500">Add a template to the auto-response catalog</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {error ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </div>
          ) : null}
          <label className="block text-sm font-semibold text-gray-900">
            Template name
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Interview Reminder"
              className={fieldClass}
            />
          </label>
          <label className="block text-sm font-semibold text-gray-900">
            Subject
            <input
              type="text"
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
              placeholder="Email subject line"
              className={fieldClass}
            />
          </label>
          <label className="block text-sm font-semibold text-gray-900">
            From (default)
            <input
              type="text"
              value={fromDefault}
              onChange={(event) => setFromDefault(event.target.value)}
              className={`${fieldClass} font-mono`}
            />
          </label>
          <label className="block text-sm font-semibold text-gray-900">
            Trigger description
            <textarea
              value={trigger}
              onChange={(event) => setTrigger(event.target.value)}
              rows={2}
              placeholder="When should this message be sent?"
              className={textareaClass}
            />
          </label>
          <label className="block text-sm font-semibold text-gray-900">
            Message body
            <textarea
              value={previewBody}
              onChange={(event) => setPreviewBody(event.target.value)}
              rows={10}
              className={`${textareaClass} font-mono leading-relaxed`}
            />
            <p className="mt-1.5 text-[11px] font-normal text-gray-500">
              Use placeholders like <code className="font-mono">{'{{firstname}}'}</code>. Variables
              are detected automatically from the body.
            </p>
          </label>
        </div>

        <div className="flex shrink-0 justify-end gap-2 border-t border-[#e5f3ea] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-lg border border-gray-200 px-4 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            Create message
          </button>
        </div>
      </form>
    </div>
  );
}
