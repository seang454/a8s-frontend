"use client";

import { X, Server } from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { borderRadius } from "@/styles/border";
import useSWR from "swr";
import { fetchWorkspaceProfile } from "@/lib/workspace-namespace-client";
import { useWebSocketNotifications } from "@/hooks/useWebSocketNotifications";

type RequestQuotaIncreaseModalProps = {
  open: boolean;
  onClose: () => void;
};

export function RequestQuotaIncreaseModal({
  open,
  onClose,
}: RequestQuotaIncreaseModalProps) {
  const { data: profile, mutate: refreshProfile } = useSWR(open ? "workspaceProfile" : null, fetchWorkspaceProfile);

  useWebSocketNotifications((notification) => {
    if (notification.type === "QUOTA_APPROVED" || notification.type === "QUOTA_REJECTED") {
      refreshProfile();
    }
  });

  const currentCpu = (profile?.globalMaxCpu as string) || "8";
  const currentMemory = (profile?.globalMaxMemory as string) || "8Gi";
  const currentStorage = (profile?.globalMaxStorage as string) || "50Gi";

  const [cpu, setCpu] = useState(currentCpu);
  const [memory, setMemory] = useState(currentMemory);
  const [storage, setStorage] = useState(currentStorage);
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorField, setErrorField] = useState<"reason" | "resources" | null>(null);
  const [hasInitialized, setHasInitialized] = useState(false);

  useEffect(() => {
    if (open && profile && !hasInitialized) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCpu(currentCpu);
      setMemory(currentMemory);
      setStorage(currentStorage);
      setReason("");
      setErrorField(null);
      setHasInitialized(true);
    }
    if (!open) {
      setHasInitialized(false);
    }
  }, [open, profile, currentCpu, currentMemory, currentStorage, hasInitialized]);

  const parseResource = (val: string) => parseFloat(val.replace(/[^0-9.]/g, '')) || 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      setErrorField("reason");
      return;
    }
    
    if (!cpu.trim() && !memory.trim() && !storage.trim()) {
      setErrorField("resources");
      return;
    }

    if (parseResource(cpu) < parseResource(currentCpu)) {
      toast.error("Target CPU cannot be decreased below current limit");
      return;
    }
    if (parseResource(memory) < parseResource(currentMemory)) {
      toast.error("Target RAM cannot be decreased below current limit");
      return;
    }
    if (parseResource(storage) < parseResource(currentStorage)) {
      toast.error("Target PVC cannot be decreased below current limit");
      return;
    }

    setErrorField(null);

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/workspaces/quota-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestedCpu: cpu,
          requestedMemory: memory,
          requestedStorage: storage,
          reason,
        }),
      });

      if (!res.ok) throw new Error("Failed to submit request");

      toast.success("Quota request submitted successfully!");
      onClose();
    } catch {
      toast.error("An error occurred while submitting your request");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4 backdrop-blur-md transition-all">
      <div
        className="grid w-[min(100%,480px)] overflow-hidden bg-(--dashboard-panel) shadow-[0_20px_60px_-15px_rgba(0,0,0,0.3)] border border-(--dashboard-border-soft)"
        style={{
          borderRadius: borderRadius.xl,
          gridTemplateRows: "auto 1fr auto",
        }}
      >
        <div className="flex items-center justify-between p-6 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-(--dashboard-accent)/10 text-(--dashboard-accent)">
              <Server size={18} strokeWidth={2.5} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-(--dashboard-text) tracking-tight">Request Quota</h3>
              <p className="text-xs font-medium text-(--dashboard-muted)">Scale your workspace resources</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-transparent text-(--dashboard-muted) transition-colors hover:bg-(--dashboard-panel-soft) hover:text-(--dashboard-text)"
          >
            <X size={16} />
          </button>
        </div>

        <div className="px-6 pb-2">
          <div className="flex items-center gap-4 rounded-xl bg-(--dashboard-panel-soft) px-4 py-3 border border-(--dashboard-border-soft)">
            <span className="text-[11px] font-bold tracking-wider text-(--dashboard-muted) uppercase">Current</span>
            <div className="flex gap-4 text-sm font-semibold text-(--dashboard-text)">
              <span className="flex items-center gap-1.5"><div className="h-1.5 w-1.5 rounded-full bg-blue-500"></div>{currentCpu} CPU</span>
              <span className="flex items-center gap-1.5"><div className="h-1.5 w-1.5 rounded-full bg-green-500"></div>{currentMemory} Mem</span>
              <span className="flex items-center gap-1.5"><div className="h-1.5 w-1.5 rounded-full bg-orange-500"></div>{currentStorage} Vol</span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-4">
          <div className={`grid grid-cols-3 gap-3 ${errorField === "resources" ? "mb-1" : "mb-5"}`}>
            <label className="group flex flex-col gap-1.5">
              <span className={`text-xs font-semibold transition-colors ${errorField === "resources" ? "text-red-500" : "text-(--dashboard-muted) group-focus-within:text-(--dashboard-accent)"}`}>Target CPU</span>
              <input
                type="text"
                value={cpu}
                onChange={(e) => { setCpu(e.target.value); if (errorField === "resources") setErrorField(null); }}
                placeholder={currentCpu}
                className={`h-10 rounded-lg border-2 bg-transparent px-3 text-sm font-bold text-(--dashboard-text) transition-all focus:outline-none ${errorField === "resources" ? "border-red-500/50 focus:border-red-500" : "border-(--dashboard-border-soft) focus:border-(--dashboard-accent)"}`}
              />
            </label>
            <label className="group flex flex-col gap-1.5">
              <span className={`text-xs font-semibold transition-colors ${errorField === "resources" ? "text-red-500" : "text-(--dashboard-muted) group-focus-within:text-(--dashboard-accent)"}`}>Target RAM</span>
              <input
                type="text"
                value={memory}
                onChange={(e) => { setMemory(e.target.value); if (errorField === "resources") setErrorField(null); }}
                placeholder={currentMemory}
                className={`h-10 rounded-lg border-2 bg-transparent px-3 text-sm font-bold text-(--dashboard-text) transition-all focus:outline-none ${errorField === "resources" ? "border-red-500/50 focus:border-red-500" : "border-(--dashboard-border-soft) focus:border-(--dashboard-accent)"}`}
              />
            </label>
            <label className="group flex flex-col gap-1.5">
              <span className={`text-xs font-semibold transition-colors ${errorField === "resources" ? "text-red-500" : "text-(--dashboard-muted) group-focus-within:text-(--dashboard-accent)"}`}>Target PVC</span>
              <input
                type="text"
                value={storage}
                onChange={(e) => { setStorage(e.target.value); if (errorField === "resources") setErrorField(null); }}
                placeholder={currentStorage}
                className={`h-10 rounded-lg border-2 bg-transparent px-3 text-sm font-bold text-(--dashboard-text) transition-all focus:outline-none ${errorField === "resources" ? "border-red-500/50 focus:border-red-500" : "border-(--dashboard-border-soft) focus:border-(--dashboard-accent)"}`}
              />
            </label>
          </div>
          {errorField === "resources" && <div className="mb-4 text-[11px] font-bold text-red-500">Please specify at least one target resource limit</div>}

          <label className="group flex flex-col gap-1.5">
            <div className="flex justify-between items-center">
              <span className={`text-xs font-semibold transition-colors ${errorField === "reason" ? "text-red-500" : "text-(--dashboard-muted) group-focus-within:text-(--dashboard-accent)"}`}>Justification</span>
              {errorField === "reason" && <span className="text-[10px] font-bold text-red-500">Required field</span>}
            </div>
            <textarea
              value={reason}
              onChange={(e) => { setReason(e.target.value); if (errorField === "reason") setErrorField(null); }}
              placeholder="Why are these resources needed?"
              className={`min-h-[90px] resize-none rounded-xl border-2 bg-transparent p-3 text-sm font-medium text-(--dashboard-text) transition-all focus:outline-none ${errorField === "reason" ? "border-red-500/50 focus:border-red-500" : "border-(--dashboard-border-soft) focus:border-(--dashboard-accent)"}`}
            />
          </label>
        </form>

        <div className="flex items-center justify-end gap-2 p-5 pt-0">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-full px-5 text-sm font-bold text-(--dashboard-muted) hover:bg-(--dashboard-panel-soft) hover:text-(--dashboard-text) transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="h-9 rounded-full bg-(--dashboard-accent) px-6 text-sm font-bold text-white shadow-[0_4px_14px_0_rgba(var(--dashboard-accent-rgb),0.39)] transition-all hover:scale-105 active:scale-95 disabled:opacity-50 disabled:hover:scale-100"
          >
            {isSubmitting ? "Sending..." : "Submit"}
          </button>
        </div>
      </div>
    </div>
  );
}
