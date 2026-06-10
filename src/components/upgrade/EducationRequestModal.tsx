import React, { useState } from "react";
import { toast } from "sonner";
import { UploadCloud, X, GraduationCap, Check } from "lucide-react";
import { themeColors, brandColors, withThemeOpacity, withBrandOpacity } from "@/styles/colors";

interface EducationRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function EducationRequestModal({ isOpen, onClose }: EducationRequestModalProps) {
  const [universityName, setUniversityName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!universityName.trim() || !file) {
      toast.error("Please provide both your university name and student ID.");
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

      toast.success("Education request submitted! We will review it shortly.");
      onClose();
    } catch {
      toast.error("Error submitting education request.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div 
        className="w-full max-w-md rounded-2xl border shadow-2xl relative overflow-hidden animate-in fade-in zoom-in duration-200"
        style={{
          background: themeColors.surfaceStrong,
          borderColor: withBrandOpacity("primary", 0.3),
        }}
      >
        <div 
          className="px-6 py-5 border-b flex items-center justify-between"
          style={{ borderColor: themeColors.border }}
        >
          <div className="flex items-center gap-3">
            <div 
              className="p-2 rounded-xl text-primary"
              style={{ background: withBrandOpacity("primary", 0.14) }}
            >
              <GraduationCap size={24} />
            </div>
            <h2 className="text-xl font-bold text-content">Education Request</h2>
          </div>
          <button 
            type="button"
            onClick={onClose}
            className="p-2 text-muted hover:text-content rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          <p className="text-base text-muted mb-6">
            Get the <strong className="text-content">Plus Plan</strong> free for 1 year by verifying your student status. Please upload a clear photo of your Student ID card.
          </p>

          <div className="mb-5">
            <label className="block text-base font-semibold text-content mb-2">University / School Name</label>
            <input 
              type="text" 
              required
              value={universityName}
              onChange={(e) => setUniversityName(e.target.value)}
              placeholder="e.g. Royal University of Phnom Penh"
              className="w-full px-4 py-2.5 rounded-xl border text-content focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all placeholder:text-muted/50"
              style={{
                background: themeColors.background,
                borderColor: themeColors.borderStrong,
              }}
            />
          </div>

          <div className="mb-8">
            <label className="block text-base font-semibold text-content mb-2">Student ID Photo</label>
            <div className="relative group">
              <input 
                type="file" 
                accept="image/*"
                required
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
              <div 
                className={`w-full border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center transition-colors`}
                style={{
                  borderColor: file ? brandColors.primary : themeColors.borderStrong,
                  background: file ? withBrandOpacity("primary", 0.05) : themeColors.background,
                }}
              >
                {file ? (
                  <div className="text-center">
                    <div 
                      className="w-12 h-12 text-primary rounded-full flex items-center justify-center mx-auto mb-2"
                      style={{ background: withBrandOpacity("primary", 0.1) }}
                    >
                      <Check size={24} />
                    </div>
                    <p className="text-base font-semibold text-content truncate max-w-[200px]">{file.name}</p>
                    <p className="text-base text-muted">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                  </div>
                ) : (
                  <div className="text-center text-muted">
                    <UploadCloud size={32} className="mx-auto mb-2 opacity-50 group-hover:text-primary transition-colors" />
                    <p className="text-base font-medium text-content">Click or drag file to upload</p>
                    <p className="text-base mt-1">JPEG, PNG up to 5MB</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div 
            className="flex gap-3 pt-6 border-t"
            style={{ borderColor: themeColors.border }}
          >
            <button 
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-full font-medium text-content transition-colors border"
              style={{ 
                background: withThemeOpacity("surface", 0.74),
                borderColor: themeColors.border,
              }}
            >
              Cancel
            </button>
            <button 
              type="submit"
              disabled={isSubmitting || !file || !universityName.trim()}
              className="flex-1 py-2.5 rounded-full font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:scale-105 active:scale-95 shadow-[0_4px_14px_0_rgba(var(--primary-rgb),0.32)]"
              style={{ background: "linear-gradient(90deg, #ff6a18, #ff2055)" }}
            >
              {isSubmitting ? "Submitting..." : "Submit Request"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
