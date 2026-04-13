"use client";

import { useState } from "react";
import { LoaderCircle, Plus, X } from "lucide-react";
import type { ReactNode } from "react";
import type { CanvasImportResponse } from "@/types/project-canvas";

type CanvasAddServicesDialogProps = {
  onClose: () => void;
  onImportSuccess: (payload: CanvasImportResponse) => void;
  open: boolean;
};

const inputClassName =
  "min-h-11 w-full rounded-[14px] border border-(--dashboard-border) bg-[color-mix(in_srgb,var(--dashboard-panel-soft)_86%,transparent)] px-3 text-[14px] text-(--dashboard-text) outline-none";

function Field({
  children,
  helper,
  label,
}: {
  children: ReactNode;
  helper?: string;
  label: string;
}) {
  return (
    <label className="grid gap-2">
      <span className="text-[12px] font-bold uppercase tracking-[0.12em] text-(--dashboard-muted)">
        {label}
      </span>
      {children}
      {helper ? <span className="text-[12px] leading-5 text-(--dashboard-muted)">{helper}</span> : null}
    </label>
  );
}

export function CanvasAddServicesDialog({
  onClose,
  onImportSuccess,
  open,
}: CanvasAddServicesDialogProps) {
  const [repoUrl, setRepoUrl] = useState("");
  const [branch, setBranch] = useState("main");
  const [githubToken, setGithubToken] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);

  if (!open) {
    return null;
  }

  const handleImport = async () => {
    if (!repoUrl.trim()) {
      setStatus("error");
      setMessage("Add a repository URL before importing more services.");
      return;
    }

    setStatus("loading");
    setMessage(null);

    try {
      const response = await fetch("/api/project-canvas/import", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          branch,
          githubToken,
          repoUrl,
        }),
      });
      const payload = (await response.json().catch(() => null)) as
        | CanvasImportResponse
        | { message?: string }
        | null;

      if (!response.ok || !payload || !("services" in payload)) {
        setStatus("error");
        setMessage(
          payload && "message" in payload && typeof payload.message === "string"
            ? payload.message
            : "Could not import services from this repository.",
        );
        return;
      }

      onImportSuccess(payload);
      setRepoUrl("");
      setBranch("main");
      setGithubToken("");
      setStatus("idle");
      setMessage(null);
      onClose();
    } catch {
      setStatus("error");
      setMessage("The additional repository scan could not reach the backend.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/30 px-4 py-8 backdrop-blur-sm">
      <div className="grid w-full max-w-2xl gap-5 rounded-[28px] border border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel)_98%,white_2%)_0%,var(--dashboard-panel-soft)_100%)] p-6 shadow-[0_28px_54px_var(--dashboard-shadow)]">
        <div className="flex items-start justify-between gap-4">
          <div className="grid gap-2">
            <span className="text-[12px] font-bold uppercase tracking-[0.18em] text-(--dashboard-accent)">
              Add Services
            </span>
            <h2 className="text-[28px] font-extrabold tracking-[-0.04em] text-(--dashboard-text)">
              Import Another Repository
            </h2>
            <p className="text-[15px] leading-7 text-(--dashboard-muted)">
              Scan another repository through the backend detection flow and merge its detected services into this canvas.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[14px] border border-(--dashboard-border) bg-(--dashboard-panel) text-(--dashboard-muted-strong)"
          >
            <X size={16} />
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="grid gap-4 md:col-span-2">
            <Field label="Repository URL">
              <input
                value={repoUrl}
                onChange={(event) => setRepoUrl(event.target.value)}
                placeholder="https://github.com/owner/repo"
                className={inputClassName}
              />
            </Field>
          </div>

          <Field label="Branch">
            <input
              value={branch}
              onChange={(event) => setBranch(event.target.value)}
              placeholder="main"
              className={inputClassName}
            />
          </Field>

          <Field
            label="GitHub Token"
            helper="Optional for private repos or rate-limited scans."
          >
            <input
              type="password"
              value={githubToken}
              onChange={(event) => setGithubToken(event.target.value)}
              placeholder="ghp_..."
              className={inputClassName}
            />
          </Field>
        </div>

        {message ? (
          <div
            className={`rounded-[18px] border px-4 py-3 text-[14px] leading-6 ${
              status === "error"
                ? "border-[color-mix(in_srgb,#ff8a7a_34%,var(--dashboard-border)_66%)] bg-[color-mix(in_srgb,#fff0ed_84%,var(--dashboard-panel)_16%)] text-[#a54336]"
                : "border-(--dashboard-border) bg-(--dashboard-panel) text-(--dashboard-text)"
            }`}
          >
            {message}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 items-center justify-center rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) px-4 text-[15px] font-bold text-(--dashboard-text)"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleImport}
            disabled={status === "loading"}
            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl px-4 text-[15px] font-bold ${
              status === "loading"
                ? "cursor-not-allowed bg-[linear-gradient(135deg,color-mix(in_srgb,var(--dashboard-accent)_38%,white_62%),#f1c3ab)] text-white/80"
                : "bg-[linear-gradient(135deg,var(--dashboard-accent),#ff8b45)] text-[#fff7ed]"
            }`}
          >
            {status === "loading" ? <LoaderCircle size={16} className="animate-spin" /> : <Plus size={16} />}
            Add Services
          </button>
        </div>
      </div>
    </div>
  );
}
