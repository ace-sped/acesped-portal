"use client";

import React, { useEffect, useState } from "react";
import AdminLayout from "../components/AdminLayout";
import { Image as ImageIcon, Plus, Edit, Trash2, X, Check, AlertCircle, Upload } from "lucide-react";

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

export default function HeroManagementPage() {
  const [slides, setSlides] = useState<HeroSlide[]>([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<HeroSlide | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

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
    fetchSlides();
  }, []);

  const resetForm = () => {
    setForm(emptyForm);
    setEditing(null);
  };

  const openCreate = () => {
    resetForm();
    setShowModal(true);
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
      titleFontSize: FONT_SIZE_OPTIONS.includes(slide.titleFontSize as (typeof FONT_SIZE_OPTIONS)[number])
        ? (slide.titleFontSize as string)
        : "24px",
      titleColor: /^#[0-9a-fA-F]{6}$/.test(slide.titleColor || "")
        ? (slide.titleColor as string)
        : "#ffffff",
      titleFontWeight: FONT_WEIGHT_OPTIONS.some((option) => option.value === slide.titleFontWeight)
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
    setShowModal(true);
  };

  const handleImageUpload = async (file: File) => {
    const data = new FormData();
    data.append("file", file);
    setLoading(true);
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
        // uploadFile() returns { success, path, message }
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
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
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
        setShowModal(false);
        resetForm();
      } else {
        showMessage("error", data.message || "Failed to save hero slide");
      }
    } catch (error) {
      console.error(error);
      showMessage("error", "Failed to save hero slide");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (slide: HeroSlide) => {
    if (!confirm(`Delete "${slide.title}"?`)) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/ict/hero?id=${slide.id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        setSlides(data.slides || []);
        showMessage("success", "Hero slide deleted");
      } else {
        showMessage("error", data.message || "Failed to delete hero slide");
      }
    } catch (error) {
      console.error(error);
      showMessage("error", "Failed to delete hero slide");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminLayout>
      <div className="p-8">
        <div className="mb-6 sm:mb-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Hero Settings</h1>
            <p className="text-gray-600 dark:text-gray-400">Create, edit and order homepage hero slides</p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Slide
          </button>
        </div>

        {message && (
          <div className={`mb-6 p-4 rounded-lg flex items-center ${message.type === "success" ? "bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-300" : "bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-300"}`}>
            {message.type === "success" ? <Check className="h-5 w-5 mr-2" /> : <AlertCircle className="h-5 w-5 mr-2" />}
            {message.text}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {loading && slides.length === 0 ? (
            <div className="col-span-full text-center py-12 text-gray-500">Loading hero slides...</div>
          ) : slides.length === 0 ? (
            <div className="col-span-full text-center py-12 text-gray-500">No hero slides yet.</div>
          ) : (
            slides.map((slide) => (
              <div key={slide.id} className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                <div className="aspect-video bg-gray-100 dark:bg-gray-900">
                  {slide.image ? (
                    <img src={slide.image} alt={slide.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center text-gray-400">
                      <ImageIcon className="h-8 w-8" />
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold text-gray-900 dark:text-white line-clamp-1">{slide.title}</h3>
                    <span className={`text-xs px-2 py-1 rounded ${slide.isActive ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300" : "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300"}`}>
                      {slide.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2 mb-3">{slide.description}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-500">
                      Order: {slide.displayOrder ?? 0} · Align: {slide.textAlign || "center"}
                    </span>
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => openEdit(slide)} className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg dark:hover:bg-emerald-900/20">
                        <Edit className="h-4 w-4" />
                      </button>
                      <button type="button" onClick={() => handleDelete(slide)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg dark:hover:bg-red-900/20">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {showModal && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">{editing ? "Edit Hero Slide" : "Add Hero Slide"}</h2>
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="p-2 text-gray-500 hover:text-gray-800 dark:hover:text-gray-200"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-5">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Hero Image *</label>
                  <div className="flex items-center gap-4">
                    <div className="w-40 h-24 rounded-lg overflow-hidden border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900">
                      {form.image ? (
                        <img src={form.image} alt="Hero preview" className="w-full h-full object-cover" />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center text-gray-400">
                          <ImageIcon className="h-6 w-6" />
                        </div>
                      )}
                    </div>
                    <div>
                      <input
                        id="hero-image-upload"
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => e.target.files?.[0] && handleImageUpload(e.target.files[0])}
                      />
                      <label htmlFor="hero-image-upload" className="cursor-pointer inline-flex items-center px-4 py-2 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-100 hover:bg-gray-200 dark:hover:bg-gray-600">
                        <Upload className="h-4 w-4 mr-2" />
                        Upload Image
                      </label>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm mb-1 text-gray-700 dark:text-gray-300">Title *</label>
                    <input className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700" value={form.title} onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))} required />
                  </div>
                  <div>
                    <label className="block text-sm mb-1 text-gray-700 dark:text-gray-300">Subtitle</label>
                    <input className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700" value={form.subtitle} onChange={(e) => setForm((prev) => ({ ...prev, subtitle: e.target.value }))} />
                  </div>
                </div>

                <div className="rounded-xl border border-gray-200 dark:border-gray-700 p-4 space-y-3">
                  <p className="text-sm font-medium text-gray-900 dark:text-white">Title Typography</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-sm mb-1 text-gray-700 dark:text-gray-300">Font Size</label>
                      <select
                        className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700"
                        value={form.titleFontSize}
                        onChange={(e) => setForm((prev) => ({ ...prev, titleFontSize: e.target.value }))}
                      >
                        {FONT_SIZE_OPTIONS.map((size) => (
                          <option key={size} value={size}>
                            {size}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm mb-1 text-gray-700 dark:text-gray-300">Color</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          className="h-10 w-12 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 p-1"
                          value={form.titleColor}
                          onChange={(e) => setForm((prev) => ({ ...prev, titleColor: e.target.value }))}
                        />
                        <input
                          type="text"
                          className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 font-mono text-sm"
                          value={form.titleColor}
                          onChange={(e) => setForm((prev) => ({ ...prev, titleColor: e.target.value }))}
                          pattern="^#[0-9A-Fa-f]{6}$"
                          placeholder="#ffffff"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm mb-1 text-gray-700 dark:text-gray-300">Font Weight</label>
                      <select
                        className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700"
                        value={form.titleFontWeight}
                        onChange={(e) => setForm((prev) => ({ ...prev, titleFontWeight: e.target.value }))}
                      >
                        {FONT_WEIGHT_OPTIONS.map((weight) => (
                          <option key={weight.value} value={weight.value}>
                            {weight.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm mb-1 text-gray-700 dark:text-gray-300">Description *</label>
                  <textarea className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700" rows={4} value={form.description} onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))} required />
                </div>

                <div className="rounded-xl border border-gray-200 dark:border-gray-700 p-4 space-y-3">
                  <p className="text-sm font-medium text-gray-900 dark:text-white">Description Typography</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-sm mb-1 text-gray-700 dark:text-gray-300">Font Size</label>
                      <select
                        className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700"
                        value={form.descriptionFontSize}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, descriptionFontSize: e.target.value }))
                        }
                      >
                        {FONT_SIZE_OPTIONS.map((size) => (
                          <option key={size} value={size}>
                            {size}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm mb-1 text-gray-700 dark:text-gray-300">Color</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          className="h-10 w-12 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 p-1"
                          value={form.descriptionColor}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, descriptionColor: e.target.value }))
                          }
                        />
                        <input
                          type="text"
                          className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 font-mono text-sm"
                          value={form.descriptionColor}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, descriptionColor: e.target.value }))
                          }
                          pattern="^#[0-9A-Fa-f]{6}$"
                          placeholder="#e5e7eb"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm mb-1 text-gray-700 dark:text-gray-300">Font Weight</label>
                      <select
                        className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700"
                        value={form.descriptionFontWeight}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, descriptionFontWeight: e.target.value }))
                        }
                      >
                        {FONT_WEIGHT_OPTIONS.map((weight) => (
                          <option key={weight.value} value={weight.value}>
                            {weight.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm mb-1 text-gray-700 dark:text-gray-300">Content Text Alignment</label>
                  <select
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700"
                    value={form.textAlign}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        textAlign: e.target.value as HeroTextAlign,
                      }))
                    }
                  >
                    <option value="left">Left</option>
                    <option value="center">Center</option>
                    <option value="right">Right</option>
                  </select>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Controls how title, subtitle, description, and CTAs align on the homepage hero.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm mb-1 text-gray-700 dark:text-gray-300">Primary CTA Text</label>
                    <input className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700" value={form.ctaPrimaryText} onChange={(e) => setForm((prev) => ({ ...prev, ctaPrimaryText: e.target.value }))} />
                  </div>
                  <div>
                    <label className="block text-sm mb-1 text-gray-700 dark:text-gray-300">Primary CTA Link</label>
                    <input className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700" value={form.ctaPrimaryHref} onChange={(e) => setForm((prev) => ({ ...prev, ctaPrimaryHref: e.target.value }))} />
                  </div>
                  <div>
                    <label className="block text-sm mb-1 text-gray-700 dark:text-gray-300">Secondary CTA Text</label>
                    <input className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700" value={form.ctaSecondaryText} onChange={(e) => setForm((prev) => ({ ...prev, ctaSecondaryText: e.target.value }))} />
                  </div>
                  <div>
                    <label className="block text-sm mb-1 text-gray-700 dark:text-gray-300">Secondary CTA Link</label>
                    <input className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700" value={form.ctaSecondaryHref} onChange={(e) => setForm((prev) => ({ ...prev, ctaSecondaryHref: e.target.value }))} />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm mb-1 text-gray-700 dark:text-gray-300">Display Order</label>
                    <input type="number" min={0} className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700" value={form.displayOrder} onChange={(e) => setForm((prev) => ({ ...prev, displayOrder: parseInt(e.target.value, 10) || 0 }))} />
                  </div>
                  <div className="flex items-center pt-6">
                    <input id="isActive" type="checkbox" checked={form.isActive} onChange={(e) => setForm((prev) => ({ ...prev, isActive: e.target.checked }))} className="h-4 w-4" />
                    <label htmlFor="isActive" className="ml-2 text-sm text-gray-700 dark:text-gray-300">Active slide</label>
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                  <button type="button" onClick={() => { setShowModal(false); resetForm(); }} className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600">
                    Cancel
                  </button>
                  <button type="submit" disabled={loading} className="px-4 py-2 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50">
                    {loading ? "Saving..." : editing ? "Update Slide" : "Create Slide"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
