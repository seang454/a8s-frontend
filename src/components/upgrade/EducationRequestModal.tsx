"use client";

import React, { useState } from "react";
import { ViewportPortal } from "@/components/ui/viewport-portal";
import { FormGridBackdrop } from "@/components/ui/form-grid-backdrop";
import { toast } from "sonner";
import { UploadCloud, X, GraduationCap, Check } from "lucide-react";
import { themeColors, brandColors, withThemeOpacity, withBrandOpacity } from "@/styles/colors";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { translateNow } from "@/lib/i18n/dashboardCopy";

interface EducationRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function EducationRequestModal({ isOpen, onClose }: EducationRequestModalProps) {
  const { t } = useDashboardI18n();
  const [universityName, setUniversityName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!universityName.trim() || !file) {
      toast.error(translateNow("Please provide both your university name and student ID."));
      return;
    }

    setIsSubmitting(true);
    const formData = new FormData();
    formData.append(
      "request",
      new Blob(
        [
          JSON.stringify({
            requestedCpu: "6",
            requestedMemory: "6Gi",
            requestedStorage: "30Gi",
            reason: `Education Plan Request - ${universityName.trim()}`,
            isPaid: false,
          }),
        ],
        { type: "application/json" }
      )
    );
    formData.append("attachments", file);

    try {
      const res = await fetch("/api/workspaces/quota-requests", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) throw new Error("Failed to submit request");

      toast.success(translateNow("Education request submitted! We will review it shortly."));
      onClose();
    } catch {
      toast.error(translateNow("Error submitting education request."));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ViewportPortal>
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/20 dark:bg-black/55 p-4">
      <div
        className="w-full max-w-md rounded-2xl a8s-glass-panel relative overflow-hidden animate-in fade-in zoom-in duration-200"
      >
        <FormGridBackdrop />
        <div
          className="relative z-10 px-6 py-5 border-b border-[var(--dashboard-border-soft)] flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div
              className="a8s-glass-elevated p-2.5 rounded-xl text-primary"
            >
              <GraduationCap size={22} />
            </div>
            <h2 className="text-lg font-semibold text-content m-0">{t("Education Request")}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="a8s-form-close-btn"
            aria-label={t("Close modal")}
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="relative z-10 p-6 space-y-5">
          <p className="text-sm text-muted m-0 leading-relaxed">
            {t("Get the")}{" "}<strong className="text-content">{t("Plus Plan")}</strong>{" "}{t("free for 1 year by verifying your student status. Please upload a clear photo of your Student ID card.")}
          </p>

          <div className="a8s-form-section space-y-4">
          <div>
            <label className="block text-sm font-semibold text-content mb-2">{t("University / School Name")}</label>
            <input
              type="text"
              required
              value={universityName}
              onChange={(e) => setUniversityName(e.target.value)}
              placeholder={t("e.g. Royal University of Phnom Penh")}
              className="a8s-form-input"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-content mb-2">{t("Student ID Photo")}</label>
            <div className="relative group">
              <input
                type="file"
                accept="image/*"
                required
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
              <div
                className="w-full border-2 border-dashed rounded-2xl p-6 flex flex-col items-center justify-center transition-colors"
                style={{
                  borderColor: file ? brandColors.primary : "var(--form-input-border)",
                  background: file ? withBrandOpacity("primary", 0.06) : "var(--form-input-bg)",
                }}
              >
                {file ? (
                  <div className="text-center">
                    <div
                      className="w-12 h-12 text-primary rounded-xl flex items-center justify-center mx-auto mb-2"
                      style={{ background: withBrandOpacity("primary", 0.1) }}
                    >
                      <Check size={24} />
                    </div>
                    <p className="text-sm font-semibold text-content truncate max-w-[200px]">{file.name}</p>
                    <p className="text-xs text-muted">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                  </div>
                ) : (
                  <div className="text-center text-muted">
                    <UploadCloud size={30} className="mx-auto mb-2 opacity-60 group-hover:text-primary transition-colors" />
                    <p className="text-sm font-medium text-content">{t("Click or drag file to upload")}</p>
                    <p className="text-xs mt-1">{t("JPEG, PNG up to 5MB")}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
          </div>

          <div
            className="flex gap-3 pt-4 border-t border-[var(--dashboard-border-soft)]"
          >
            <button
              type="button"
              onClick={onClose}
              className="a8s-form-cancel-btn flex-1"
            >
              {t("Cancel")}
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !file || !universityName.trim()}
              className="a8s-form-submit-btn flex-1"
            >
              {isSubmitting ? t("Submitting...") : t("Submit Request")}
            </button>
          </div>
        </form>
      </div>
    </div>
    </ViewportPortal>
  );
}
