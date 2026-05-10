"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, LoaderCircle } from "lucide-react";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

type ProjectRemovalConfirmModalProps = {
  open: boolean;
  projectName: string;
  description: string;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function ProjectRemovalConfirmModal({
  open,
  projectName,
  description,
  loading = false,
  onCancel,
  onConfirm,
}: ProjectRemovalConfirmModalProps) {
  const [confirmationText, setConfirmationText] = useState("");
  const projectNameMatches = confirmationText === projectName;
  const handleCancel = useCallback(() => {
    setConfirmationText("");
    onCancel();
  }, [onCancel]);

  useEffect(() => {
    if (!open) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !loading) {
        handleCancel();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [handleCancel, loading, open]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-60 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-removal-title"
      onClick={() => {
        if (!loading) {
          handleCancel();
        }
      }}
      style={{
        background: "color-mix(in srgb, #0f0a05 72%, transparent)",
        backdropFilter: "blur(8px)",
      }}
    >
      <div
        className="grid gap-4 w-full"
        onClick={(event) => event.stopPropagation()}
        style={{
          width: "min(100%, 460px)",
          padding: "22px",
          borderRadius: borderRadius.xl,
          border: "1px solid color-mix(in srgb, #ef4444 18%, var(--dashboard-border) 82%)",
          background:
            "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 97%, white 3%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 100%, transparent) 100%)",
          boxShadow: "0 24px 64px color-mix(in srgb, var(--dashboard-shadow) 58%, transparent)",
        }}
      >
        <div className="flex items-start gap-3">
          <span
            className="inline-flex items-center justify-center shrink-0"
            style={{
              width: 42,
              height: 42,
              borderRadius: borderRadius.lg,
              background: "color-mix(in srgb, #ef4444 14%, var(--dashboard-panel) 86%)",
              color: "#f87171",
            }}
          >
            <AlertTriangle size={20} />
          </span>

          <div className="grid gap-1.5 min-w-0">
            <h2
              id="project-removal-title"
              style={{
                ...typography.bodyStrong,
                margin: 0,
                color: "var(--dashboard-text)",
                fontSize: 18,
              }}
            >
              Remove project
            </h2>
            <p
              style={{
                ...typography.bodySm,
                margin: 0,
                color: "var(--dashboard-muted)",
              }}
            >
              {description}
            </p>
          </div>
        </div>

        <label className="grid gap-2" htmlFor="project-removal-confirm-name">
          <span
            style={{
              ...typography.bodySm,
              color: "var(--dashboard-muted)",
            }}
          >
            Please insert the project name{" "}
            <strong style={{ color: "var(--dashboard-text)", fontWeight: 700 }}>
              {projectName}
            </strong>{" "}
            to remove this project.
          </span>
          <span
            style={{
              ...typography.caption,
              color: "color-mix(in srgb, #fca5a5 72%, var(--dashboard-muted) 28%)",
            }}
          >
            {description}
          </span>
          <input
            id="project-removal-confirm-name"
            type="text"
            value={confirmationText}
            onChange={(event) => setConfirmationText(event.target.value)}
            disabled={loading}
            autoComplete="off"
            autoFocus
            placeholder="Project name"
            style={{
              minHeight: 42,
              width: "100%",
              padding: "0 12px",
              borderRadius: borderRadius.lg,
              border: projectNameMatches
                ? "1px solid color-mix(in srgb, #22c55e 34%, var(--dashboard-border) 66%)"
                : "1px solid var(--dashboard-border)",
              outline: "none",
              background: "var(--dashboard-panel)",
              color: "var(--dashboard-text)",
              opacity: loading ? 0.65 : 1,
              ...typography.bodySm,
            }}
          />
        </label>

        <div className="flex items-center justify-end gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={handleCancel}
            disabled={loading}
            className="inline-flex items-center justify-center"
            style={{
              minHeight: 42,
              padding: "0 14px",
              borderRadius: borderRadius.lg,
              border: "1px solid var(--dashboard-border)",
              background: "var(--dashboard-panel)",
              color: "var(--dashboard-text)",
              cursor: loading ? "not-allowed" : "pointer",
              opacity: loading ? 0.65 : 1,
              ...typography.bodySm,
            }}
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={() => {
              if (projectNameMatches && !loading) {
                onConfirm();
              }
            }}
            disabled={loading || !projectNameMatches}
            className="inline-flex items-center justify-center gap-2"
            style={{
              minHeight: 42,
              padding: "0 16px",
              borderRadius: borderRadius.lg,
              border: "1px solid color-mix(in srgb, #ef4444 26%, transparent)",
              background: "linear-gradient(180deg, #ef4444 0%, #dc2626 100%)",
              color: "#fff",
              cursor: loading || !projectNameMatches ? "not-allowed" : "pointer",
              opacity: loading || !projectNameMatches ? 0.55 : 1,
              ...typography.bodySm,
            }}
          >
            {loading ? <LoaderCircle size={16} className="animate-spin" /> : null}
            {loading ? "Removing..." : "Remove project"}
          </button>
        </div>
      </div>
    </div>
  );
}
