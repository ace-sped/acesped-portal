'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  ExternalLink,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
  Youtube,
} from 'lucide-react';
import PageLoader from '@/app/components/shared/PageLoader';
import CenterLeaderLayout from '../components/CenterLeaderLayout';

type YouTubeVideo = {
  id: string;
  title: string;
  description: string | null;
  videoId: string;
  category: string;
  isPublished: boolean;
  isFeatured: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
};

type VideoForm = {
  title: string;
  description: string;
  videoId: string;
  category: string;
  isPublished: boolean;
  isFeatured: boolean;
  displayOrder: number;
};

const VIDEO_CATEGORIES = [
  'WELCOME',
  'RESEARCH',
  'ACHIEVEMENT',
  'EVENT',
  'ANNOUNCEMENT',
  'STUDENT_STORIES',
  'TUTORIAL',
] as const;

const EMPTY_FORM: VideoForm = {
  title: '',
  description: '',
  videoId: '',
  category: 'WELCOME',
  isPublished: false,
  isFeatured: false,
  displayOrder: 0,
};

const fieldClass =
  'mt-1 h-11 w-full rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100';

function formatCategory(category: string) {
  return category.replace(/_/g, ' ');
}

function extractVideoId(url: string): string {
  if (!url || !url.trim()) return '';
  const trimmedUrl = url.trim();
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
    /^([a-zA-Z0-9_-]{11})$/,
  ];

  for (const pattern of patterns) {
    const match = trimmedUrl.match(pattern);
    if (match?.[1]) return match[1];
  }

  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmedUrl)) return trimmedUrl;
  return '';
}

function getThumbnailUrl(videoId: string) {
  return `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
}

export default function CenterLeaderYouTubePage() {
  const [videos, setVideos] = useState<YouTubeVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editing, setEditing] = useState<YouTubeVideo | null>(null);
  const [selected, setSelected] = useState<YouTubeVideo | null>(null);
  const [form, setForm] = useState<VideoForm>(EMPTY_FORM);
  const [previewId, setPreviewId] = useState('');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 4000);
  };

  const fetchVideos = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/admin/youtube');
      const data = await response.json();
      if (data.success) setVideos(data.videos || []);
      else showMessage('error', data.message || 'Failed to load videos');
    } catch (error) {
      console.error(error);
      showMessage('error', 'Failed to load videos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchVideos();
  }, []);

  const filteredVideos = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return videos.filter((video) => {
      if (categoryFilter !== 'ALL' && video.category !== categoryFilter) return false;
      if (statusFilter === 'PUBLISHED' && !video.isPublished) return false;
      if (statusFilter === 'UNPUBLISHED' && video.isPublished) return false;
      if (statusFilter === 'FEATURED' && !video.isFeatured) return false;
      if (!q) return true;
      return (
        video.title.toLowerCase().includes(q) ||
        (video.description || '').toLowerCase().includes(q) ||
        video.videoId.toLowerCase().includes(q)
      );
    });
  }, [videos, searchTerm, categoryFilter, statusFilter]);

  const stats = useMemo(
    () => [
      { label: 'Total videos', value: videos.length },
      { label: 'Published', value: videos.filter((video) => video.isPublished).length },
      { label: 'Featured', value: videos.filter((video) => video.isFeatured).length },
    ],
    [videos]
  );

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditing(null);
    setPreviewId('');
  };

  const openCreate = () => {
    resetForm();
    setFormOpen(true);
  };

  const openEdit = (video: YouTubeVideo) => {
    setEditing(video);
    setForm({
      title: video.title,
      description: video.description || '',
      videoId: video.videoId,
      category: video.category,
      isPublished: video.isPublished,
      isFeatured: video.isFeatured,
      displayOrder: video.displayOrder,
    });
    setPreviewId(video.videoId);
    setFormOpen(true);
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    const videoId = extractVideoId(form.videoId);
    if (!videoId) {
      showMessage('error', 'Enter a valid YouTube URL or video ID');
      return;
    }
    if (!form.title.trim()) {
      showMessage('error', 'Title is required');
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(
        editing ? `/api/admin/youtube/${editing.id}` : '/api/admin/youtube',
        {
          method: editing ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: form.title.trim(),
            description: form.description.trim() || null,
            videoId,
            category: form.category,
            isPublished: form.isPublished,
            isFeatured: form.isFeatured,
            displayOrder: form.displayOrder,
          }),
        }
      );
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to save video');
      }
      showMessage('success', editing ? 'Video updated' : 'Video added');
      setFormOpen(false);
      resetForm();
      await fetchVideos();
    } catch (error) {
      console.error(error);
      showMessage('error', error instanceof Error ? error.message : 'Failed to save video');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const response = await fetch(`/api/admin/youtube/${selected.id}`, { method: 'DELETE' });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to delete video');
      }
      showMessage('success', 'Video deleted');
      setDeleteOpen(false);
      setSelected(null);
      await fetchVideos();
    } catch (error) {
      console.error(error);
      showMessage('error', error instanceof Error ? error.message : 'Failed to delete video');
    } finally {
      setSaving(false);
    }
  };

  return (
    <CenterLeaderLayout>
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">YouTube Settings</h1>
            <p className="mt-1 text-sm text-gray-500">
              Manage homepage and media videos shown across the public site
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex h-11 items-center justify-center rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add video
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

        <div className="flex flex-col gap-3 rounded-2xl border border-[#e5f3ea] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search title, description, or video ID..."
              className="h-11 w-full rounded-lg border border-[#cfe8d8] bg-white pl-10 pr-3 text-sm outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            className="h-11 rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
          >
            <option value="ALL">All categories</option>
            {VIDEO_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {formatCategory(category)}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="h-11 rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
          >
            <option value="ALL">All status</option>
            <option value="PUBLISHED">Published</option>
            <option value="UNPUBLISHED">Draft</option>
            <option value="FEATURED">Featured</option>
          </select>
        </div>

        {loading ? (
          <div className="flex items-center justify-center rounded-2xl border border-dashed border-[#cfe8d8] bg-white py-20">
            <PageLoader />
          </div>
        ) : filteredVideos.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#cfe8d8] bg-white px-6 py-16 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50">
              <Youtube className="h-7 w-7 text-emerald-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900">No videos found</h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
              Add a YouTube video to feature research, events, or centre highlights on the homepage.
            </p>
            <button
              type="button"
              onClick={openCreate}
              className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              Add video
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredVideos.map((video) => (
              <article
                key={video.id}
                className="overflow-hidden rounded-2xl border border-[#e5f3ea] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
              >
                <div className="relative aspect-video bg-gray-900">
                  <img
                    src={getThumbnailUrl(video.videoId)}
                    alt={video.title}
                    className="h-full w-full object-cover"
                    onError={(event) => {
                      (event.target as HTMLImageElement).src =
                        `https://img.youtube.com/vi/${video.videoId}/hqdefault.jpg`;
                    }}
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                    <Youtube className="h-10 w-10 text-white/90" />
                  </div>
                  {video.isFeatured ? (
                    <span className="absolute right-2 top-2 rounded-md bg-amber-500 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                      Featured
                    </span>
                  ) : null}
                </div>

                <div className="space-y-3 p-5">
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                      {formatCategory(video.category)}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                        video.isPublished
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      {video.isPublished ? 'Published' : 'Draft'}
                    </span>
                  </div>

                  <div>
                    <h3 className="line-clamp-2 text-base font-semibold text-gray-900">
                      {video.title}
                    </h3>
                    {video.description ? (
                      <p className="mt-1 line-clamp-2 text-sm text-gray-500">{video.description}</p>
                    ) : null}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <a
                      href={`https://www.youtube.com/watch?v=${video.videoId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-sm font-medium text-rose-600 hover:text-rose-700"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Watch
                    </a>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(video)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-200 text-emerald-600 hover:bg-emerald-50"
                        aria-label={`Edit ${video.title}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelected(video);
                          setDeleteOpen(true);
                        }}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 text-rose-500 hover:bg-rose-50"
                        aria-label={`Delete ${video.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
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
            onSubmit={(event) => void handleSave(event)}
            className="my-6 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
          >
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[#e5f3ea] px-6 py-5">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  {editing ? 'Edit video' : 'Add video'}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Paste a YouTube URL or ID and configure how it appears on the site.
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
                YouTube URL or ID
                <input
                  required
                  value={form.videoId}
                  onChange={(event) => {
                    const value = event.target.value;
                    setForm((current) => ({ ...current, videoId: value }));
                    setPreviewId(extractVideoId(value));
                  }}
                  placeholder="https://www.youtube.com/watch?v=... or VIDEO_ID"
                  className={fieldClass}
                />
              </label>

              {previewId ? (
                <div className="overflow-hidden rounded-xl border border-[#e5f3ea]">
                  <div className="relative aspect-video bg-gray-900">
                    <img
                      src={getThumbnailUrl(previewId)}
                      alt="Video preview"
                      className="h-full w-full object-cover"
                      onError={(event) => {
                        (event.target as HTMLImageElement).src =
                          `https://img.youtube.com/vi/${previewId}/hqdefault.jpg`;
                      }}
                    />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                      <div className="rounded-full bg-rose-600 p-3">
                        <Youtube className="h-6 w-6 text-white" />
                      </div>
                    </div>
                  </div>
                  <p className="bg-[#f7fbf8] px-3 py-2 font-mono text-xs text-gray-600">
                    Video ID: {previewId}
                  </p>
                </div>
              ) : form.videoId.trim() ? (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                  Could not extract a valid YouTube video ID from that value.
                </div>
              ) : null}

              <label className="block text-sm font-semibold text-gray-900">
                Title
                <input
                  required
                  value={form.title}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, title: event.target.value }))
                  }
                  className={fieldClass}
                />
              </label>

              <label className="block text-sm font-semibold text-gray-900">
                Description
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, description: event.target.value }))
                  }
                  placeholder="Brief description of the video..."
                  className="mt-1 w-full resize-y rounded-lg border border-[#cfe8d8] bg-white px-3 py-2.5 text-sm outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
                />
              </label>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold text-gray-900">
                  Category
                  <select
                    required
                    value={form.category}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, category: event.target.value }))
                    }
                    className={fieldClass}
                  >
                    {VIDEO_CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {formatCategory(category)}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-sm font-semibold text-gray-900">
                  Display order
                  <input
                    type="number"
                    min="0"
                    value={form.displayOrder}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        displayOrder: Number.parseInt(event.target.value, 10) || 0,
                      }))
                    }
                    className={fieldClass}
                  />
                </label>
              </div>

              <div className="flex flex-wrap gap-6">
                <label className="inline-flex items-center gap-2 text-sm font-medium text-gray-800">
                  <input
                    type="checkbox"
                    checked={form.isPublished}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        isPublished: event.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  Published
                </label>
                <label className="inline-flex items-center gap-2 text-sm font-medium text-gray-800">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        isFeatured: event.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  Featured
                </label>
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
                disabled={saving}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {saving ? 'Saving...' : editing ? 'Save changes' : 'Add video'}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {deleteOpen && selected ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-gray-900">Delete video?</h2>
            <p className="mt-2 text-sm text-gray-500">
              This will remove{' '}
              <span className="font-medium text-gray-800">{selected.title}</span> from the portal.
              This action cannot be undone.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setDeleteOpen(false);
                  setSelected(null);
                }}
                className="h-10 rounded-lg border border-gray-200 px-4 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleDelete()}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-rose-600 px-4 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Delete
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </CenterLeaderLayout>
  );
}
