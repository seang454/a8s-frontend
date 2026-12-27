"use client";

import { useCallback, useEffect, useState } from "react";
import { ViewportPortal } from "@/components/ui/viewport-portal";
import { AlertTriangle, LoaderCircle } from "lucide-react";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import { DashboardText } from "@/components/DashboardText";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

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
  const { t } = useDashboardI18n();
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
    <ViewportPortal>
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/20 dark:bg-black/55 p-4 animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-removal-title"
      onClick={() => {
        if (!loading) {
          handleCancel();
        }
      }}
    >
      <div
        className="grid gap-4 w-full a8s-glass-panel rounded-2xl animate-in fade-in zoom-in-95 slide-in-from-bottom-2 duration-200"
        onClick={(event) => event.stopPropagation()}
        style={{
          width: "min(100%, 460px)",
          padding: "24px",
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
                "color-mix(in srgb, #e11d48 14%, var(--dashboard-panel) 86%)",
              color: "#fb7185",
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
                fontSize: 16,
              }}
            >
              {t(actionLabel)}
            </h2>

            {description ? (
              <p
                style={{
                  ...typography.bodySm,
                  margin: 0,
                  color: "var(--dashboard-muted)",
                }}
              >
                {t(description)}
              </p>
            ) : null}

            <p
              style={{
                ...typography.bodySm,
                margin: 0,
                color: "var(--dashboard-muted)",
              }}
            >
              <DashboardText
                text={t("Type {0} to confirm {1} removal.")}
                values={[
                  <strong key="name" style={{ color: "var(--dashboard-text)" }}>
                    {projectName}
                  </strong>,
                  t(subjectLabel),
                ]}
              />
            </p>
          </div>
        </div>

        {protectFromDelete && (
          <div
            className="flex flex-col gap-3 p-3.5 rounded-xl border text-sm"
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
                className="text-amber-700 dark:text-amber-300 font-semibold"
                style={{ fontSize: 14, letterSpacing: 0 }}
              >
                {t("⚠️ DELETION PROTECTION ENABLED")}
              </span>
            </div>

            <p className="m-0 text-sm text-(--dashboard-muted) leading-relaxed">
              {t("This {0} has deletion protection enabled in its settings to prevent accidental removal. You must confirm that you wish to override this setting before continuing.", [subjectLabel])}
            </p>

            <label className="flex items-center gap-2.5 mt-1 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={bypassProtection}
                onChange={(event) => setBypassProtection(event.target.checked)}
                disabled={loading}
                className="w-4 h-4 rounded border-gray-300 text-amber-700 dark:text-amber-300 focus:ring-amber-500 cursor-pointer"
              />

              <span className="text-sm font-semibold text-foreground">
                {t("I want to override deletion protection")}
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
            {subjectLabel === "project" ? t("Project name") : t("Confirmation name")}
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
            aria-label={t("Type the {0} name to confirm removal", [subjectLabel])}
            style={{
              minHeight: 46,
              padding: "0 14px",
              borderRadius: borderRadius.lg,
              border: `1px solid ${
                confirmationName.length === 0
                  ? "var(--dashboard-border)"
                  : confirmationMatches
                    ? "color-mix(in srgb, #22c55e 35%, var(--dashboard-border) 65%)"
                    : "color-mix(in srgb, #e11d48 35%, var(--dashboard-border) 65%)"
              }`,
              background: "var(--dashboard-panel)",
              color: "var(--dashboard-text)",
              outline: "none",
              transition:
                "border-color 180ms ease-out, box-shadow 180ms ease-out, background-color 180ms ease-out",
              boxShadow:
                confirmationName.length > 0 && confirmationMatches
                  ? "0 0 0 3px color-mix(in srgb, #22c55e 12%, transparent)"
                  : confirmationName.length > 0
                    ? "0 0 0 3px color-mix(in srgb, #e11d48 10%, transparent)"
                    : "none",
              ...typography.bodySm,
            }}
          />

          <span
            aria-live="polite"
            style={{
              ...typography.bodySm,
              minHeight: 18,
              color: "#fb7185",
              opacity: showNameMismatch ? 1 : 0,
              transform: showNameMismatch ? "translateY(0)" : "translateY(0)",
              transition:
                "opacity 180ms ease-out, transform 180ms ease-out, color 180ms ease-out",
            }}
          >
            {showNameMismatch
              ? t("The typed name must match exactly before removal is enabled.")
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
              borderRadius: 9999,
              border: "1px solid var(--dashboard-border)",
              background: "var(--dashboard-panel)",
              color: "var(--dashboard-text)",
              cursor: loading ? "not-allowed" : "pointer",
              opacity: loading ? 0.65 : 1,
              ...typography.bodySm,
            }}
          >
            {t("Cancel")}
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
              border: "1px solid color-mix(in srgb, #e11d48 26%, transparent)",
              background: "#c7362e",
              color: "#fff",
              cursor: confirmDisabled ? "not-allowed" : "pointer",
              opacity: confirmDisabled ? 0.8 : 1,
              ...typography.bodySm,
            }}
          >
            {loading ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : null}

            {loading ? t("Working...") : t(actionLabel)}
          </button>
        </div>
      </div>
    </div>
    </ViewportPortal>
  );
}
