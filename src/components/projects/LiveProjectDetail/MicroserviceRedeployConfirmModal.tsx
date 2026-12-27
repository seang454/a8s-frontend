"use client";

import { useEffect } from "react";
import { ViewportPortal } from "@/components/ui/viewport-portal";
import { LoaderCircle, Rocket, X } from "lucide-react";
import { typography } from "@/styles/typography";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

type MicroserviceRedeployConfirmModalProps = {
  open: boolean;
  projectName: string;
  namespace: string | null;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function MicroserviceRedeployConfirmModal({
  open,
  projectName,
  namespace,
  loading = false,
  onCancel,
  onConfirm,
}: MicroserviceRedeployConfirmModalProps) {
  const { t } = useDashboardI18n();
  useEffect(() => {
    if (!open) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !loading) {
        onCancel();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [loading, onCancel, open]);

  if (!open) {
    return null;
  }

  return (
    <ViewportPortal>
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-950/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="microservice-redeploy-title"
      onClick={() => {
        if (!loading) {
          onCancel();
        }
      }}
    >
      <div
        className="a8s-glass-panel rounded-2xl grid gap-4 w-full"
        onClick={(event) => event.stopPropagation()}
        style={{
          width: "min(100%, 560px)",
          padding: "22px",
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="grid gap-1.5 min-w-0">
            <h2
              id="microservice-redeploy-title"
              style={{
                ...typography.bodyStrong,
                margin: 0,
                color: "var(--dashboard-text)",
                fontSize: 16,
              }}
            >
              {t("Redeploy workspace")}
            </h2>
            <p
              style={{
                ...typography.bodySm,
                margin: 0,
                color: "var(--dashboard-muted)",
              }}
            >
              {t("Start a fresh update for")}{" "}
              <strong style={{ color: "var(--dashboard-text)" }}>
                {projectName}
              </strong>{" "}
              {t("using the current version and settings.")}
            </p>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="a8s-form-close-btn shrink-0 disabled:opacity-50"
            aria-label={t("Close")}
          >
            <X size={18} />
          </button>
        </div>

        <div
          className="a8s-glass-subcard rounded-xl grid gap-1.5"
          style={{
            padding: "16px 18px",
          }}
        >
          <span
            style={{
              ...typography.caption,
              color: "var(--dashboard-accent)",
              letterSpacing: 0,
            }}
          >
            {t("Confirmation")}
          </span>
          <span style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}>
            {t("This will run the workspace again with the same setup you have now.")}
          </span>
          <span
            style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}
          >
            {namespace
              ? t("Workspace: {0}", [namespace])
              : t("The workspace location will be filled in automatically.")}
          </span>
        </div>

        <div className="flex items-center justify-end gap-3 flex-wrap">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="a8s-form-cancel-btn disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {t("Cancel")}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="a8s-form-submit-btn"
          >
            {loading ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <Rocket size={16} />
            )}
            {t("Redeploy")}
          </button>
        </div>
      </div>
    </div>
    </ViewportPortal>
  );
}
