"use client";

import { useEffect, useState } from "react";
import { ViewportPortal } from "@/components/ui/viewport-portal";
import { AlertTriangle, LoaderCircle } from "lucide-react";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import { DashboardText } from "@/components/DashboardText";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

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
  const { t } = useDashboardI18n();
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
    <ViewportPortal>
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/20 dark:bg-black/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="deployment-removal-title"
      onClick={() => {
        if (!loading) {
          onCancel();
        }
      }}
    >
      <div
        className="grid gap-4 w-full a8s-glass-panel rounded-2xl"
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
              background: "color-mix(in srgb, #e11d48 14%, var(--dashboard-panel) 86%)",
              color: "#fb7185",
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
                fontSize: 16,
              }}
            >
              {t("Delete deployment")}
            </h2>
            <p
              style={{
                ...typography.bodySm,
                margin: 0,
                color: "var(--dashboard-muted)",
              }}
            >
              {t(description)}
            </p>
            <p
              style={{
                ...typography.bodySm,
                margin: 0,
                color: "var(--dashboard-muted)",
              }}
            >
              <DashboardText
                text={t("Type {0} to confirm deployment deletion.")}
                values={[
                  <strong key="name" style={{ color: "var(--dashboard-text)" }}>
                    {deploymentName}
                  </strong>,
                ]}
              />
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
            {t("Deployment name")}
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
            aria-label={t("Type the deployment name to confirm deletion")}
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
              ...typography.bodySm,
            }}
          />
          {confirmationName.length > 0 && !confirmationMatches ? (
            <span
              style={{
                ...typography.bodySm,
                color: "#fb7185",
              }}
            >
              {t("The typed name must match exactly before deletion is enabled.")}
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
              border: "1px solid color-mix(in srgb, #e11d48 26%, transparent)",
              background: "#c7362e",
              color: "#fff",
              cursor: loading || !confirmationMatches ? "not-allowed" : "pointer",
              opacity: loading || !confirmationMatches ? 0.8 : 1,
              ...typography.bodySm,
            }}
          >
            {loading ? <LoaderCircle size={16} className="animate-spin" /> : null}
            {loading ? t("Deleting...") : t("Delete deployment")}
          </button>
        </div>
      </div>
    </div>
    </ViewportPortal>
  );
}
