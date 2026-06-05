import React, { useState } from "react";
import { toast } from "sonner";
import { UploadCloud, X, GraduationCap } from "lucide-react";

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
      <div className="w-full max-w-md rounded-2xl bg-(--dashboard-panel) border border-(--dashboard-border-soft) shadow-2xl relative overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="px-6 py-5 border-b border-(--dashboard-border-soft) flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-(--dashboard-accent)/10 p-2 rounded-xl text-(--dashboard-accent)">
              <GraduationCap size={24} />
            </div>
            <h2 className="text-xl font-bold text-(--dashboard-text)">Education Request</h2>
          </div>
          <button 
            onClick={onClose}
            className="p-2 text-(--dashboard-muted) hover:text-(--dashboard-text) hover:bg-(--dashboard-panel-soft) rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          <p className="text-sm text-(--dashboard-muted) mb-6">
            Get the <strong className="text-(--dashboard-text)">Plus Plan</strong> free for 1 year by verifying your student status. Please upload a clear photo of your Student ID card.
          </p>

          <div className="mb-5">
            <label className="block text-sm font-semibold text-(--dashboard-text) mb-2">University / School Name</label>
            <input 
              type="text" 
              required
              value={universityName}
              onChange={(e) => setUniversityName(e.target.value)}
              placeholder="e.g. Royal University of Phnom Penh"
              className="w-full px-4 py-2.5 rounded-xl border border-(--dashboard-border-soft) bg-(--dashboard-background) text-(--dashboard-text) focus:ring-2 focus:ring-(--dashboard-accent) focus:border-transparent outline-none transition-all placeholder:text-(--dashboard-muted)/50"
            />
          </div>

          <div className="mb-8">
            <label className="block text-sm font-semibold text-(--dashboard-text) mb-2">Student ID Photo</label>
            <div className="relative group">
              <input 
                type="file" 
                accept="image/*"
                required
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
              <div className={`w-full border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center transition-colors ${file ? 'border-(--dashboard-accent) bg-(--dashboard-accent)/5' : 'border-(--dashboard-border-soft) bg-(--dashboard-background) group-hover:border-(--dashboard-muted)'}`}>
                {file ? (
                  <div className="text-center">
                    <div className="w-12 h-12 bg-(--dashboard-accent)/10 text-(--dashboard-accent) rounded-full flex items-center justify-center mx-auto mb-2">
                      <Check size={24} />
                    </div>
                    <p className="text-sm font-semibold text-(--dashboard-text) truncate max-w-[200px]">{file.name}</p>
                    <p className="text-xs text-(--dashboard-muted)">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                  </div>
                ) : (
                  <div className="text-center text-(--dashboard-muted)">
                    <UploadCloud size={32} className="mx-auto mb-2 opacity-50" />
                    <p className="text-sm font-medium">Click or drag file to upload</p>
                    <p className="text-xs mt-1">JPEG, PNG up to 5MB</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex gap-3 pt-2 border-t border-(--dashboard-border-soft)">
            <button 
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl font-medium text-(--dashboard-text) bg-(--dashboard-panel-soft) hover:bg-(--dashboard-border-soft) transition-colors"
            >
              Cancel
            </button>
            <button 
              type="submit"
              disabled={isSubmitting || !file || !universityName.trim()}
              className="flex-1 py-2.5 rounded-xl font-medium text-white bg-(--dashboard-accent) hover:bg-(--dashboard-accent)/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-[0_4px_14px_0_rgba(var(--dashboard-accent-rgb),0.39)]"
            >
              {isSubmitting ? "Submitting..." : "Submit Request"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Need to import Check since it's used
import { Check } from "lucide-react";
