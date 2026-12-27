"use client";

import { useEffect } from "react";
import { ViewportPortal } from "@/components/ui/viewport-portal";
import { LoaderCircle, RotateCcw, X } from "lucide-react";
import { formatDetailedDeploymentTimestamp } from "@/lib/database-deployment-ui";
import { typography } from "@/styles/typography";
import type { LiveMicroserviceProjectRollbackOptionRecord } from "@/types/live-project";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

type MicroserviceRollbackModalProps = {
  open: boolean;
  projectName: string;
  options: LiveMicroserviceProjectRollbackOptionRecord[];
  selectedSnapshotId: string | null;
  loading?: boolean;
  onSelect: (snapshotId: string) => void;
  onCancel: () => void;
  onConfirm: () => void;
};

function formatRollbackTimestamp(value: string) {
  const formatted = formatDetailedDeploymentTimestamp(value);
  return formatted === "Unknown time" ? value : formatted;
}

export function MicroserviceRollbackModal({
  open,
  projectName,
  options,
  selectedSnapshotId,
  loading = false,
  onSelect,
  onCancel,
  onConfirm,
}: MicroserviceRollbackModalProps) {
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

  const selectedOption =
    options.find((option) => option.snapshotId === selectedSnapshotId) || null;

  return (
    <ViewportPortal>
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-950/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="microservice-rollback-title"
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
          width: "min(100%, 760px)",
          height: "min(88vh, 880px)",
          padding: "22px",
          overflow: "hidden",
          gridTemplateRows: "auto minmax(0, 1fr) auto auto",
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="grid gap-1.5 min-w-0">
            <h2
              id="microservice-rollback-title"
              style={{
                ...typography.bodyStrong,
                margin: 0,
                color: "var(--dashboard-text)",
                fontSize: 16,
              }}
            >
              {t("Roll back version")}
            </h2>
            <p
              style={{
                ...typography.bodySm,
                margin: 0,
                color: "var(--dashboard-muted)",
              }}
            >
              {t("Choose one of the previously deployed microservice versions for")}{" "}
              <strong style={{ color: "var(--dashboard-text)" }}>{projectName}</strong>{t(". This restores the saved service images and keeps your current ports, domains, and rollout settings.")}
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
          className="min-h-0"
          style={{
            overflowY: "auto",
            paddingRight: 4,
          }}
        >
          <div className="grid gap-3">
            {options.map((option) => {
              const active = option.snapshotId === selectedSnapshotId;
              return (
                <button
                  key={option.snapshotId}
                  type="button"
                  onClick={() => onSelect(option.snapshotId)}
                  disabled={loading}
                  className={`grid gap-2 text-left rounded-xl transition-all cursor-pointer disabled:cursor-not-allowed ${
                    active
                      ? "a8s-glass-elevated ring-1 ring-[var(--primary)]/40"
                      : "a8s-glass-subcard hover:border-[var(--app-border-strong)]"
                  }`}
                  style={{
                    padding: "16px 18px",
                  }}
                >
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="grid gap-1 min-w-0">
                      <span
                        style={{
                          ...typography.bodyStrong,
                          color: "var(--dashboard-text)",
                        }}
                      >
                        {formatRollbackTimestamp(option.createdAt)}
                      </span>
                      <span
                        style={{
                          ...typography.caption,
                          color: "var(--dashboard-muted)",
                          overflowWrap: "anywhere",
                        }}
                      >
                        {option.deployUrl || t("Deployment URL captured with this version")}
                      </span>
                    </div>

                    <span
                      className={`inline-flex items-center justify-center rounded-full px-2.5 min-h-7 ${
                        active
                          ? "bg-[var(--primary-fill)]/15 text-[var(--primary)] border border-[var(--primary)]/30"
                          : "a8s-glass-tray text-[var(--app-text-muted)]"
                      }`}
                      style={{
                        ...typography.caption,
                      }}
                    >
                      {option.serviceVersions.length}{" "}{t("services")}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    {option.serviceVersions.map((service) => (
                      <span
                        key={`${option.snapshotId}-${service.serviceName}`}
                        className="a8s-glass-tray inline-flex items-center justify-center rounded-full px-2.5 min-h-[26px]"
                        style={{
                          color: "var(--dashboard-text)",
                          ...typography.caption,
                        }}
                      >
                        {service.serviceName}
                        {service.imageTag ? ` · ${service.imageTag}` : ""}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {options.length === 1 ? (
          <div
            className="a8s-glass-subcard rounded-xl"
            style={{
              ...typography.bodySm,
              padding: "12px 14px",
              color: "var(--dashboard-muted)",
            }}
          >
            {t("Only one earlier stable deployment is available right now. The currently live deployment is not listed as a rollback target.")}
          </div>
        ) : null}

        {selectedOption ? (
          <div
            className="a8s-glass-subcard rounded-xl"
            style={{
              ...typography.bodySm,
              padding: "12px 14px",
              color: "var(--dashboard-muted)",
            }}
          >
            {t("Rolling back will queue a new deployment using the saved service image tags from")}{" "}
            <strong style={{ color: "var(--dashboard-text)" }}>
              {formatRollbackTimestamp(selectedOption.createdAt)}
            </strong>{t(". Current ports, domains, and other deployment settings will stay as they are.")}
          </div>
        ) : null}

        <div className="flex items-center justify-end gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="a8s-form-cancel-btn disabled:opacity-65 disabled:cursor-not-allowed"
          >
            {t("Cancel")}
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={loading || !selectedSnapshotId}
            className="a8s-form-submit-btn"
          >
            {loading ? <LoaderCircle size={16} className="animate-spin" /> : <RotateCcw size={16} />}
            {loading ? t("Starting rollback...") : t("Roll back")}
          </button>
        </div>
      </div>
    </div>
    </ViewportPortal>
  );
}
