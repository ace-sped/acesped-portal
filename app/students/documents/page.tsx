"use client";

import React, { useEffect, useRef, useState } from "react";
import { Folder, UploadCloud, Eye, Download, Loader2, FileText } from "lucide-react";
import StudentLayout from "../components/StudentLayout";
import { toast } from "react-hot-toast";

type StudentDocumentItem = {
  id: string;
  name: string;
  type: string;
  fileType: string;
  filePath: string;
  uploadedAt: string;
  status: string;
};

const DOCUMENT_TYPE_OPTIONS = [
  { value: "ADMISSION_LETTER", label: "Admission Letter" },
  { value: "PASSPORT_PHOTO", label: "Passport Photo" },
  { value: "NATIONAL_ID", label: "National ID" },
  { value: "TRANSCRIPT", label: "Transcript" },
  { value: "CERTIFICATE", label: "Certificate" },
  { value: "MEDICAL_REPORT", label: "Medical Report" },
  { value: "OTHER", label: "Other" },
];

export default function StudentDocumentsPage() {
  const [documents, setDocuments] = useState<StudentDocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);
  const [documentType, setDocumentType] = useState("OTHER");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchDocuments = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/students/documents", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to load documents");
      }
      setDocuments(data.documents || []);
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : "Failed to load documents");
      setDocuments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchDocuments();
  }, []);

  const openDocument = async (doc: StudentDocumentItem, download = false) => {
    try {
      setActionId(`${doc.id}:${download ? "download" : "view"}`);
      const url = `/api/students/documents/${doc.id}${download ? "?download=1" : ""}`;
      const response = await fetch(url, { cache: "no-store" });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.message || `Unable to ${download ? "download" : "view"} document`);
      }

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);

      if (download) {
        const anchor = document.createElement("a");
        anchor.href = objectUrl;
        anchor.download = doc.name || `${doc.type.toLowerCase()}.${doc.fileType.toLowerCase()}`;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
      } else {
        window.open(objectUrl, "_blank", "noopener,noreferrer");
      }

      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : "Document action failed");
    } finally {
      setActionId(null);
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    try {
      setUploading(true);
      const formData = new FormData();
      formData.append("file", file);
      formData.append("type", documentType);
      formData.append("description", file.name);

      const response = await fetch("/api/students/documents", {
        method: "POST",
        body: formData,
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Upload failed");
      }

      toast.success("Document uploaded");
      await fetchDocuments();
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  return (
    <StudentLayout>
      <div className="w-full max-w-[1600px] mx-auto">
        <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-2">
              Documents
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Manage your academic documents such as admission letters, results,
              and identification.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <select
              value={documentType}
              onChange={(e) => setDocumentType(e.target.value)}
              className="px-3 py-2 rounded-md text-sm border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
            >
              {DOCUMENT_TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleUploadClick}
              disabled={uploading}
              className="inline-flex items-center justify-center px-4 py-2 rounded-md text-sm font-medium bg-emerald-600 text-white hover:bg-emerald-700 transition-colors disabled:opacity-60"
            >
              {uploading ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <UploadCloud className="h-4 w-4 mr-2" />
              )}
              {uploading ? "Uploading..." : "Upload Document"}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,image/*,application/pdf"
              onChange={handleFileSelected}
            />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-6">
          {loading ? (
            <div className="py-16 text-center text-gray-500 dark:text-gray-400">
              <Loader2 className="h-6 w-6 animate-spin mx-auto mb-3" />
              Loading documents...
            </div>
          ) : documents.length === 0 ? (
            <div className="py-16 text-center">
              <div className="mx-auto mb-4 h-14 w-14 rounded-full bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center">
                <FileText className="h-7 w-7 text-emerald-600 dark:text-emerald-400" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                No documents yet
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                Upload a transcript, certificate, or other academic document to get started.
              </p>
              <button
                type="button"
                onClick={handleUploadClick}
                className="inline-flex items-center px-4 py-2 rounded-md text-sm font-medium bg-emerald-600 text-white hover:bg-emerald-700"
              >
                <UploadCloud className="h-4 w-4 mr-2" />
                Upload Document
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700">
                    <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">
                      Document
                    </th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">
                      Type
                    </th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">
                      Uploaded
                    </th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">
                      Status
                    </th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-600 dark:text-gray-300">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {documents.map((doc) => {
                    const viewing = actionId === `${doc.id}:view`;
                    const downloading = actionId === `${doc.id}:download`;
                    return (
                      <tr
                        key={doc.id}
                        className="border-b border-gray-100 dark:border-gray-700/60 hover:bg-gray-50 dark:hover:bg-gray-800/60"
                      >
                        <td className="py-3 px-4 flex items-center text-gray-900 dark:text-white font-medium">
                          <Folder className="h-4 w-4 text-emerald-600 dark:text-emerald-400 mr-2 shrink-0" />
                          <span className="truncate max-w-[260px]">{doc.name}</span>
                        </td>
                        <td className="py-3 px-4 text-gray-700 dark:text-gray-200">
                          {doc.fileType}
                        </td>
                        <td className="py-3 px-4 text-gray-700 dark:text-gray-200">
                          {new Date(doc.uploadedAt).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200">
                            {doc.status}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => void openDocument(doc, false)}
                              disabled={Boolean(actionId)}
                              className="inline-flex items-center text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline disabled:opacity-50"
                            >
                              {viewing ? (
                                <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
                              ) : (
                                <Eye className="h-3.5 w-3.5 mr-1" />
                              )}
                              View
                            </button>
                            <button
                              type="button"
                              onClick={() => void openDocument(doc, true)}
                              disabled={Boolean(actionId)}
                              className="inline-flex items-center text-xs font-medium text-gray-600 dark:text-gray-300 hover:underline disabled:opacity-50"
                            >
                              {downloading ? (
                                <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
                              ) : (
                                <Download className="h-3.5 w-3.5 mr-1" />
                              )}
                              Download
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </StudentLayout>
  );
}
