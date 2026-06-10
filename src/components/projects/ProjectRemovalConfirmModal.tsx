"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, LoaderCircle } from "lucide-react";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

type ProjectRemovalConfirmModalProps = {
  open: boolean;
  projectName: string;
  description?: string;
  actionLabel?: string;
  subjectLabel?: string;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  protectFromDelete?: boolean;
};

export function ProjectRemovalConfirmModal({
  open,
  projectName,
  description,
  actionLabel = "Remove project",
  subjectLabel = "project",
  loading = false,
  onCancel,
  onConfirm,
  protectFromDelete = false,
}: ProjectRemovalConfirmModalProps) {
  const [confirmationName, setConfirmationName] = useState("");
  const [bypassProtection, setBypassProtection] = useState(false);

  const confirmationMatches = confirmationName.trim() === projectName.trim();
  const showNameMismatch = confirmationName.length > 0 && !confirmationMatches;

  const resetForm = useCallback(() => {
    setConfirmationName("");
    setBypassProtection(false);
  }, []);

  const handleCancel = useCallback(() => {
    resetForm();
    onCancel();
  }, [resetForm, onCancel]);

  const handleConfirm = useCallback(() => {
    if (confirmationMatches && (!protectFromDelete || bypassProtection)) {
      resetForm();
      onConfirm();
    }
  }, [
    confirmationMatches,
    protectFromDelete,
    bypassProtection,
    resetForm,
    onConfirm,
  ]);

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !loading) {
        handleCancel();
      }

      if (event.key === "Enter" && !loading && !event.repeat) {
        const target = event.target;
        if (
          target instanceof HTMLButtonElement ||
          (target instanceof HTMLInputElement && target.type !== "text")
        ) {
          return;
        }

        event.preventDefault();
        handleConfirm();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [handleCancel, handleConfirm, loading, open]);

  if (!open) {
    return null;
  }

  const confirmDisabled =
    loading || !confirmationMatches || (protectFromDelete && !bypassProtection);

  return (
    <div
      className="fixed inset-0 z-60 flex items-center justify-center p-4 animate-in fade-in duration-200"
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
        className="grid gap-4 w-full animate-in fade-in zoom-in-95 slide-in-from-bottom-2 duration-300"
        onClick={(event) => event.stopPropagation()}
        style={{
          width: "min(100%, 460px)",
          padding: "22px",
          borderRadius: borderRadius.xl,
          border:
            "1px solid color-mix(in srgb, #ef4444 18%, var(--dashboard-border) 82%)",
          background:
            "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 97%, white 3%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 100%, transparent) 100%)",
          boxShadow:
            "0 24px 64px color-mix(in srgb, var(--dashboard-shadow) 58%, transparent)",
        }}
      >
        <div className="flex items-start gap-3">
          <span
            className="inline-flex items-center justify-center shrink-0"
            style={{
              width: 42,
              height: 42,
              borderRadius: borderRadius.lg,
              background:
                "color-mix(in srgb, #ef4444 14%, var(--dashboard-panel) 86%)",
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
              {actionLabel}
            </h2>

            {description ? (
              <p
                style={{
                  ...typography.bodySm,
                  margin: 0,
                  color: "var(--dashboard-muted)",
                }}
              >
                {description}
              </p>
            ) : null}

            <p
              style={{
                ...typography.bodySm,
                margin: 0,
                color: "var(--dashboard-muted)",
              }}
            >
              Type{" "}
              <strong style={{ color: "var(--dashboard-text)" }}>
                {projectName}
              </strong>{" "}
              to confirm {subjectLabel} removal.
            </p>
          </div>
        </div>

        {protectFromDelete && (
          <div
            className="flex flex-col gap-3 p-3.5 rounded-lg border text-base"
            style={{
              borderColor:
                "color-mix(in srgb, #f59e0b 24%, var(--dashboard-border) 76%)",
              background:
                "color-mix(in srgb, #f59e0b 6%, var(--dashboard-panel-soft) 94%)",
              color: "var(--dashboard-text)",
            }}
          >
            <div className="flex items-start gap-2.5">
              <span
                className="text-amber-500 font-semibold"
                style={{ fontSize: 16, letterSpacing: "0.05em" }}
              >
                ⚠️ DELETION PROTECTION ENABLED
              </span>
            </div>

            <p className="m-0 text-base text-(--dashboard-muted) leading-relaxed">
              This {subjectLabel} has deletion protection enabled in its
              settings to prevent accidental removal. You must confirm that you
              wish to override this setting before continuing.
            </p>

            <label className="flex items-center gap-2.5 mt-1 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={bypassProtection}
                onChange={(event) => setBypassProtection(event.target.checked)}
                disabled={loading}
                className="w-4 h-4 rounded border-gray-300 text-amber-600 focus:ring-amber-500 cursor-pointer"
              />

              <span className="text-base font-semibold text-foreground">
                I want to override deletion protection
              </span>
            </label>
          </div>
        )}

        <label className="grid gap-2">
          <span
            style={{
              ...typography.bodySm,
              color: "var(--dashboard-text)",
              fontWeight: 600,
            }}
          >
            {subjectLabel === "project" ? "Project name" : "Confirmation name"}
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
            placeholder={projectName}
            aria-label={`Type the ${subjectLabel} name to confirm removal`}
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
              transition:
                "border-color 180ms ease, box-shadow 180ms ease, background-color 180ms ease",
              boxShadow:
                confirmationName.length > 0 && confirmationMatches
                  ? "0 0 0 3px color-mix(in srgb, #22c55e 12%, transparent)"
                  : confirmationName.length > 0
                    ? "0 0 0 3px color-mix(in srgb, #ef4444 10%, transparent)"
                    : "none",
              ...typography.bodySm,
            }}
          />

          <span
            aria-live="polite"
            style={{
              ...typography.bodySm,
              minHeight: 18,
              color: "#f87171",
              opacity: showNameMismatch ? 1 : 0,
              transform: showNameMismatch ? "translateY(0)" : "translateY(-4px)",
              transition:
                "opacity 180ms ease, transform 180ms ease, color 180ms ease",
            }}
          >
            {showNameMismatch
              ? "The typed name must match exactly before removal is enabled."
              : " "}
          </span>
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
            onClick={handleConfirm}
            disabled={confirmDisabled}
            className="inline-flex items-center justify-center gap-2"
            style={{
              minHeight: 42,
              padding: "0 16px",
              borderRadius: borderRadius.lg,
              border: "1px solid color-mix(in srgb, #ef4444 26%, transparent)",
              background: "linear-gradient(180deg, #ef4444 0%, #dc2626 100%)",
              color: "#fff",
              cursor: confirmDisabled ? "not-allowed" : "pointer",
              opacity: confirmDisabled ? 0.8 : 1,
              ...typography.bodySm,
            }}
          >
            {loading ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : null}

            {loading ? "Working..." : actionLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
