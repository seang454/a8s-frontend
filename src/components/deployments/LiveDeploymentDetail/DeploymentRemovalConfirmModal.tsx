"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, LoaderCircle } from "lucide-react";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

type DeploymentRemovalConfirmModalProps = {
  open: boolean;
  deploymentName: string;
  description: string;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function DeploymentRemovalConfirmModal({
  open,
  deploymentName,
  description,
  loading = false,
  onCancel,
  onConfirm,
}: DeploymentRemovalConfirmModalProps) {
  const [confirmationName, setConfirmationName] = useState("");
  const confirmationMatches = confirmationName.trim() === deploymentName.trim();

  useEffect(() => {
    if (!open) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !loading) {
        onCancel();
      }

      if (event.key === "Enter" && !loading && confirmationMatches && !event.repeat) {
        const target = event.target;
        if (
          target instanceof HTMLButtonElement ||
          (target instanceof HTMLInputElement && target.type !== "text")
        ) {
          return;
        }

        event.preventDefault();
        onConfirm();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [confirmationMatches, loading, onCancel, onConfirm, open]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-60 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="deployment-removal-title"
      onClick={() => {
        if (!loading) {
          onCancel();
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
              id="deployment-removal-title"
              style={{
                ...typography.bodyStrong,
                margin: 0,
                color: "var(--dashboard-text)",
                fontSize: 18,
              }}
            >
              Delete deployment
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
            <p
              style={{
                ...typography.bodySm,
                margin: 0,
                color: "var(--dashboard-muted)",
              }}
            >
              Type <strong style={{ color: "var(--dashboard-text)" }}>{deploymentName}</strong> to confirm deployment deletion.
            </p>
          </div>
        </div>

        <label className="grid gap-2">
          <span
            style={{
              ...typography.bodySm,
              color: "var(--dashboard-text)",
              fontWeight: 600,
            }}
          >
            Deployment name
          </span>
          <input
            type="text"
            value={confirmationName}
            onChange={(event) => setConfirmationName(event.target.value)}
            disabled={loading}
            autoFocus
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            placeholder={deploymentName}
            aria-label="Type the deployment name to confirm deletion"
            style={{
              minHeight: 46,
              padding: "0 14px",
              borderRadius: borderRadius.lg,
              border: `1px solid ${
                confirmationName.length === 0
                  ? "var(--dashboard-border)"
                  : confirmationMatches
                    ? "color-mix(in srgb, #22c55e 35%, var(--dashboard-border) 65%)"
                    : "color-mix(in srgb, #ef4444 35%, var(--dashboard-border) 65%)"
              }`,
              background: "var(--dashboard-panel)",
              color: "var(--dashboard-text)",
              outline: "none",
              ...typography.bodySm,
            }}
          />
          {confirmationName.length > 0 && !confirmationMatches ? (
            <span
              style={{
                ...typography.bodySm,
                color: "#f87171",
              }}
            >
              The typed name must match exactly before deletion is enabled.
            </span>
          ) : null}
        </label>

        <div className="flex items-center justify-end gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={onCancel}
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
              if (confirmationMatches) {
                onConfirm();
              }
            }}
            disabled={loading || !confirmationMatches}
            className="inline-flex items-center justify-center gap-2"
            style={{
              minHeight: 42,
              padding: "0 16px",
              borderRadius: borderRadius.lg,
              border: "1px solid color-mix(in srgb, #ef4444 26%, transparent)",
              background: "linear-gradient(180deg, #ef4444 0%, #dc2626 100%)",
              color: "#fff",
              cursor: loading || !confirmationMatches ? "not-allowed" : "pointer",
              opacity: loading || !confirmationMatches ? 0.8 : 1,
              ...typography.bodySm,
            }}
          >
            {loading ? <LoaderCircle size={16} className="animate-spin" /> : null}
            {loading ? "Deleting..." : "Delete deployment"}
          </button>
        </div>
      </div>
    </div>
  );
}
