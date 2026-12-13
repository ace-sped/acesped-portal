"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Check,
  Image as ImageIcon,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import CenterLeaderLayout from "../components/CenterLeaderLayout";

type HeroTextAlign = "left" | "center" | "right";

type HeroSlide = {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  image: string;
  ctaPrimaryText?: string;
  ctaPrimaryHref?: string;
  ctaSecondaryText?: string;
  ctaSecondaryHref?: string;
  textAlign?: HeroTextAlign | string;
  titleFontSize?: string;
  titleColor?: string;
  titleFontWeight?: string;
  descriptionFontSize?: string;
  descriptionColor?: string;
  descriptionFontWeight?: string;
  displayOrder: number;
  isActive: boolean;
};

const FONT_SIZE_OPTIONS = [
  "12px",
  "14px",
  "16px",
  "18px",
  "20px",
  "24px",
  "28px",
  "32px",
  "36px",
  "40px",
  "48px",
] as const;

const FONT_WEIGHT_OPTIONS = [
  { value: "300", label: "Light (300)" },
  { value: "400", label: "Regular (400)" },
  { value: "500", label: "Medium (500)" },
  { value: "600", label: "Semibold (600)" },
  { value: "700", label: "Bold (700)" },
  { value: "800", label: "Extra Bold (800)" },
  { value: "900", label: "Black (900)" },
] as const;

const emptyForm = {
  title: "",
  subtitle: "",
  description: "",
  image: "",
  ctaPrimaryText: "",
  ctaPrimaryHref: "",
  ctaSecondaryText: "",
  ctaSecondaryHref: "",
  textAlign: "center" as HeroTextAlign,
  titleFontSize: "24px",
  titleColor: "#ffffff",
  titleFontWeight: "700",
  descriptionFontSize: "14px",
  descriptionColor: "#e5e7eb",
  descriptionFontWeight: "400",
  displayOrder: 0,
  isActive: true,
};

const fieldClass =
  "mt-1 h-11 w-full rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100";

export default function CenterLeaderHeroPage() {
  const [slides, setSlides] = useState<HeroSlide[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editing, setEditing] = useState<HeroSlide | null>(null);
  const [selected, setSelected] = useState<HeroSlide | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const stats = useMemo(
    () => [
      { label: "Total slides", value: slides.length },
      { label: "Active", value: slides.filter((slide) => slide.isActive).length },
      {
        label: "Inactive",
        value: slides.filter((slide) => !slide.isActive).length,
      },
    ],
    [slides]
  );

  const showMessage = (type: "success" | "error", text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 5000);
  };

  const fetchSlides = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/ict/hero");
      const data = await res.json();
      if (data.success) setSlides(data.slides || []);
      else showMessage("error", data.message || "Failed to fetch hero slides");
    } catch (error) {
      console.error(error);
      showMessage("error", "Failed to fetch hero slides");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchSlides();
  }, []);

  const resetForm = () => {
    setForm(emptyForm);
    setEditing(null);
  };

  const openCreate = () => {
    resetForm();
    setFormOpen(true);
  };

  const openEdit = (slide: HeroSlide) => {
    setEditing(slide);
    setForm({
      title: slide.title,
      subtitle: slide.subtitle || "",
      description: slide.description,
      image: slide.image,
      ctaPrimaryText: slide.ctaPrimaryText || "",
      ctaPrimaryHref: slide.ctaPrimaryHref || "",
      ctaSecondaryText: slide.ctaSecondaryText || "",
      ctaSecondaryHref: slide.ctaSecondaryHref || "",
      textAlign: (["left", "center", "right"].includes(slide.textAlign || "")
        ? slide.textAlign
        : "center") as HeroTextAlign,
      titleFontSize: FONT_SIZE_OPTIONS.includes(
        slide.titleFontSize as (typeof FONT_SIZE_OPTIONS)[number]
      )
        ? (slide.titleFontSize as string)
        : "24px",
      titleColor: /^#[0-9a-fA-F]{6}$/.test(slide.titleColor || "")
        ? (slide.titleColor as string)
        : "#ffffff",
      titleFontWeight: FONT_WEIGHT_OPTIONS.some(
        (option) => option.value === slide.titleFontWeight
      )
        ? (slide.titleFontWeight as string)
        : "700",
      descriptionFontSize: FONT_SIZE_OPTIONS.includes(
        slide.descriptionFontSize as (typeof FONT_SIZE_OPTIONS)[number]
      )
        ? (slide.descriptionFontSize as string)
        : "14px",
      descriptionColor: /^#[0-9a-fA-F]{6}$/.test(slide.descriptionColor || "")
        ? (slide.descriptionColor as string)
        : "#e5e7eb",
      descriptionFontWeight: FONT_WEIGHT_OPTIONS.some(
        (option) => option.value === slide.descriptionFontWeight
      )
        ? (slide.descriptionFontWeight as string)
        : "400",
      displayOrder: slide.displayOrder || 0,
      isActive: slide.isActive,
    });
    setFormOpen(true);
  };

  const openDelete = (slide: HeroSlide) => {
    setSelected(slide);
    setDeleteOpen(true);
  };

  const handleImageUpload = async (file: File) => {
    const data = new FormData();
    data.append("file", file);
    setUploading(true);
    try {
      const res = await fetch("/api/upload/service-hero", {
        method: "POST",
        body: data,
      });
      const contentType = res.headers.get("content-type") || "";
      const payload = contentType.includes("application/json")
        ? await res.json()
        : { success: false, message: await res.text() };

      if (payload.success) {
        const imageUrl = payload.path || payload.file?.url || payload.url || "";
        if (!imageUrl) {
          showMessage("error", "Upload succeeded but no image URL was returned");
          return;
        }
        setForm((prev) => ({ ...prev, image: imageUrl }));
        showMessage("success", "Image uploaded");
      } else {
        showMessage("error", payload.message || "Failed to upload image");
      }
    } catch (error) {
      console.error(error);
      showMessage("error", "Failed to upload image");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.image.trim()) {
      showMessage("error", "Please upload a hero image");
      return;
    }

    setSaving(true);
    try {
      const method = editing ? "PUT" : "POST";
      const body = editing ? { id: editing.id, ...form } : form;
      const res = await fetch("/api/ict/hero", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.success) {
        showMessage("success", editing ? "Hero slide updated" : "Hero slide created");
        setSlides(data.slides || []);
        setFormOpen(false);
        resetForm();
      } else {
        showMessage("error", data.message || "Failed to save hero slide");
      }
    } catch (error) {
      console.error(error);
      showMessage("error", "Failed to save hero slide");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/ict/hero?id=${selected.id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        setSlides(data.slides || []);
        showMessage("success", "Hero slide deleted");
        setDeleteOpen(false);
        setSelected(null);
      } else {
        showMessage("error", data.message || "Failed to delete hero slide");
      }
    } catch (error) {
      console.error(error);
      showMessage("error", "Failed to delete hero slide");
    } finally {
      setSaving(false);
    }
  };

  return (
    <CenterLeaderLayout>
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Hero Settings</h1>
            <p className="mt-1 text-sm text-gray-500">
              Create, edit, and order homepage hero slides
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex h-11 items-center justify-center rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add slide
          </button>
        </div>

        {message && (
          <div
            className={`flex items-center rounded-xl px-4 py-3 text-sm ${
              message.type === "success"
                ? "bg-emerald-50 text-emerald-800"
                : "bg-rose-50 text-rose-800"
            }`}
          >
            {message.type === "success" ? (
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

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {loading && slides.length === 0 ? (
            <div className="col-span-full flex items-center justify-center py-16 text-sm text-gray-500">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-emerald-600" />
              Loading hero slides...
            </div>
          ) : slides.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-dashed border-[#cfe8d8] bg-[#f8fcf9] px-6 py-16 text-center">
              <ImageIcon className="mx-auto h-8 w-8 text-emerald-300" />
              <p className="mt-2 text-sm font-medium text-gray-700">No hero slides yet</p>
              <p className="mt-1 text-xs text-gray-500">
                Add a slide to control the homepage banner
              </p>
            </div>
          ) : (
            slides.map((slide) => (
              <article
                key={slide.id}
                className="overflow-hidden rounded-2xl border border-[#e5f3ea] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
              >
                <div className="aspect-video bg-gray-100">
                  {slide.image ? (
                    <img
                      src={slide.image}
                      alt={slide.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-gray-400">
                      <ImageIcon className="h-8 w-8" />
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <h3 className="line-clamp-1 font-semibold text-gray-900">{slide.title}</h3>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
                        slide.isActive
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {slide.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <p className="mb-3 line-clamp-2 text-sm text-gray-600">{slide.description}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-500">
                      Order: {slide.displayOrder ?? 0} · Align: {slide.textAlign || "center"}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(slide)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-emerald-700 hover:bg-emerald-50"
                        title="Edit"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openDelete(slide)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-rose-600 hover:bg-rose-50"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      </div>

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 sm:items-center">
          <form
            onSubmit={handleSubmit}
            className="my-6 flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
          >
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-gray-100 px-6 py-5">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">
                  {editing ? "Edit Hero Slide" : "Add Hero Slide"}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Controls the homepage banner image, copy, and CTAs
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFormOpen(false);
                  resetForm();
                }}
                className="inline-flex h-9 items-center rounded-lg border border-gray-200 bg-white px-3 text-sm font-medium text-gray-800 hover:bg-gray-50"
              >
                Close
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5">
              <div>
                <p className="mb-2 text-sm font-semibold text-gray-900">Hero image *</p>
                <div className="flex flex-wrap items-center gap-4">
                  <div className="h-24 w-40 overflow-hidden rounded-lg border border-[#cfe8d8] bg-[#f8fcf9]">
                    {form.image ? (
                      <img
                        src={form.image}
                        alt="Hero preview"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-emerald-300">
                        <ImageIcon className="h-6 w-6" />
                      </div>
                    )}
                  </div>
                  <div>
                    <input
                      id="center-leader-hero-image-upload"
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(event) =>
                        event.target.files?.[0] && void handleImageUpload(event.target.files[0])
                      }
                    />
                    <label
                      htmlFor="center-leader-hero-image-upload"
                      className="inline-flex cursor-pointer items-center rounded-lg border border-[#cfe8d8] bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 hover:bg-emerald-50"
                    >
                      {uploading ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin text-emerald-600" />
                      ) : (
                        <Upload className="mr-2 h-4 w-4 text-emerald-600" />
                      )}
                      {uploading ? "Uploading..." : "Upload image"}
                    </label>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <label className="block text-sm font-semibold text-gray-900">
                  Title *
                  <input
                    required
                    className={fieldClass}
                    value={form.title}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, title: event.target.value }))
                    }
                  />
                </label>
                <label className="block text-sm font-semibold text-gray-900">
                  Subtitle
                  <input
                    className={fieldClass}
                    value={form.subtitle}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, subtitle: event.target.value }))
                    }
                  />
                </label>
              </div>

              <div className="space-y-3 rounded-xl border border-[#e5f3ea] bg-[#f8fcf9] p-4">
                <p className="text-sm font-semibold text-gray-900">Title typography</p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <label className="block text-sm font-semibold text-gray-900">
                    Font size
                    <select
                      className={fieldClass}
                      value={form.titleFontSize}
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, titleFontSize: event.target.value }))
                      }
                    >
                      {FONT_SIZE_OPTIONS.map((size) => (
                        <option key={size} value={size}>
                          {size}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm font-semibold text-gray-900">
                    Color
                    <div className="mt-1 flex items-center gap-2">
                      <input
                        type="color"
                        className="h-11 w-12 rounded-lg border border-[#cfe8d8] bg-white p-1"
                        value={form.titleColor}
                        onChange={(event) =>
                          setForm((prev) => ({ ...prev, titleColor: event.target.value }))
                        }
                      />
                      <input
                        type="text"
                        className={`${fieldClass} mt-0 font-mono`}
                        value={form.titleColor}
                        onChange={(event) =>
                          setForm((prev) => ({ ...prev, titleColor: event.target.value }))
                        }
                        pattern="^#[0-9A-Fa-f]{6}$"
                        placeholder="#ffffff"
                      />
                    </div>
                  </label>
                  <label className="block text-sm font-semibold text-gray-900">
                    Font weight
                    <select
                      className={fieldClass}
                      value={form.titleFontWeight}
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, titleFontWeight: event.target.value }))
                      }
                    >
                      {FONT_WEIGHT_OPTIONS.map((weight) => (
                        <option key={weight.value} value={weight.value}>
                          {weight.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>

              <label className="block text-sm font-semibold text-gray-900">
                Description *
                <textarea
                  required
                  rows={4}
                  className="mt-1 w-full resize-y rounded-lg border border-[#cfe8d8] bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
                  value={form.description}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, description: event.target.value }))
                  }
                />
              </label>

              <div className="space-y-3 rounded-xl border border-[#e5f3ea] bg-[#f8fcf9] p-4">
                <p className="text-sm font-semibold text-gray-900">Description typography</p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <label className="block text-sm font-semibold text-gray-900">
                    Font size
                    <select
                      className={fieldClass}
                      value={form.descriptionFontSize}
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          descriptionFontSize: event.target.value,
                        }))
                      }
                    >
                      {FONT_SIZE_OPTIONS.map((size) => (
                        <option key={size} value={size}>
                          {size}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm font-semibold text-gray-900">
                    Color
                    <div className="mt-1 flex items-center gap-2">
                      <input
                        type="color"
                        className="h-11 w-12 rounded-lg border border-[#cfe8d8] bg-white p-1"
                        value={form.descriptionColor}
                        onChange={(event) =>
                          setForm((prev) => ({
                            ...prev,
                            descriptionColor: event.target.value,
                          }))
                        }
                      />
                      <input
                        type="text"
                        className={`${fieldClass} mt-0 font-mono`}
                        value={form.descriptionColor}
                        onChange={(event) =>
                          setForm((prev) => ({
                            ...prev,
                            descriptionColor: event.target.value,
                          }))
                        }
                        pattern="^#[0-9A-Fa-f]{6}$"
                        placeholder="#e5e7eb"
                      />
                    </div>
                  </label>
                  <label className="block text-sm font-semibold text-gray-900">
                    Font weight
                    <select
                      className={fieldClass}
                      value={form.descriptionFontWeight}
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          descriptionFontWeight: event.target.value,
                        }))
                      }
                    >
                      {FONT_WEIGHT_OPTIONS.map((weight) => (
                        <option key={weight.value} value={weight.value}>
                          {weight.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>

              <label className="block text-sm font-semibold text-gray-900">
                Content text alignment
                <select
                  className={fieldClass}
                  value={form.textAlign}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      textAlign: event.target.value as HeroTextAlign,
                    }))
                  }
                >
                  <option value="left">Left</option>
                  <option value="center">Center</option>
                  <option value="right">Right</option>
                </select>
                <span className="mt-1 block text-xs font-normal text-gray-500">
                  Controls how title, subtitle, description, and CTAs align on the homepage hero.
                </span>
              </label>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <label className="block text-sm font-semibold text-gray-900">
                  Primary CTA text
                  <input
                    className={fieldClass}
                    value={form.ctaPrimaryText}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, ctaPrimaryText: event.target.value }))
                    }
                  />
                </label>
                <label className="block text-sm font-semibold text-gray-900">
                  Primary CTA link
                  <input
                    className={fieldClass}
                    value={form.ctaPrimaryHref}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, ctaPrimaryHref: event.target.value }))
                    }
                  />
                </label>
                <label className="block text-sm font-semibold text-gray-900">
                  Secondary CTA text
                  <input
                    className={fieldClass}
                    value={form.ctaSecondaryText}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, ctaSecondaryText: event.target.value }))
                    }
                  />
                </label>
                <label className="block text-sm font-semibold text-gray-900">
                  Secondary CTA link
                  <input
                    className={fieldClass}
                    value={form.ctaSecondaryHref}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, ctaSecondaryHref: event.target.value }))
                    }
                  />
                </label>
                <label className="block text-sm font-semibold text-gray-900">
                  Display order
                  <input
                    type="number"
                    min={0}
                    className={fieldClass}
                    value={form.displayOrder}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        displayOrder: parseInt(event.target.value, 10) || 0,
                      }))
                    }
                  />
                </label>
                <label className="inline-flex items-center gap-2 self-end pb-2 text-sm font-semibold text-gray-900">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, isActive: event.target.checked }))
                    }
                    className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  Active slide
                </label>
              </div>
            </div>

            <div className="flex shrink-0 justify-end gap-2 border-t border-gray-100 px-6 py-4">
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
                disabled={saving || uploading}
                className="h-10 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {saving ? "Saving..." : editing ? "Save changes" : "Create slide"}
              </button>
            </div>
          </form>
        </div>
      )}

      {deleteOpen && selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Delete hero slide</h2>
                <p className="mt-2 text-sm text-gray-600">
                  Delete <span className="font-semibold">{selected.title}</span>? This cannot be
                  undone.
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
                {saving ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </CenterLeaderLayout>
  );
}
