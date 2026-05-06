"use client";

import { useEffect } from "react";
import { LoaderCircle, RotateCcw, X } from "lucide-react";
import { formatDetailedDeploymentTimestamp } from "@/lib/database-deployment-ui";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import type { LiveMicroserviceProjectRollbackOptionRecord } from "@/types/live-project";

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
    <div
      className="fixed inset-0 z-60 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="microservice-rollback-title"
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
          width: "min(100%, 760px)",
          // height: "min(88vh, 880px)",
          padding: "22px",
          overflow: "hidden",
          borderRadius: borderRadius.xl,
          border: "1px solid color-mix(in srgb, var(--dashboard-accent) 18%, var(--dashboard-border) 82%)",
          background:
            "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 97%, white 3%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 100%, transparent) 100%)",
          boxShadow: "0 24px 64px color-mix(in srgb, var(--dashboard-shadow) 58%, transparent)",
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
                fontSize: 18,
              }}
            >
              Roll back version
            </h2>
            <p
              style={{
                ...typography.bodySm,
                margin: 0,
                color: "var(--dashboard-muted)",
              }}
            >
              Choose one of the previously deployed microservice versions for{" "}
              <strong style={{ color: "var(--dashboard-text)" }}>{projectName}</strong>. This restores the saved service images and keeps your current ports, domains, and rollout settings.
            </p>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="inline-flex items-center justify-center border-0"
            style={{
              width: 55,
              height: 33,
              borderRadius: borderRadius.lg,
              background: "var(--dashboard-panel)",
              color: "var(--dashboard-muted)",
              cursor: loading ? "not-allowed" : "pointer",
            }}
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
                  className="grid gap-2 text-left border-0"
                  style={{
                    padding: "16px 18px",
                    borderRadius: borderRadius.xl,
                    border: active
                      ? "1px solid color-mix(in srgb, var(--dashboard-accent) 28%, var(--dashboard-border) 72%)"
                      : "1px solid var(--dashboard-border)",
                    background: active
                      ? "color-mix(in srgb, var(--dashboard-accent) 10%, var(--dashboard-panel) 90%)"
                      : "var(--dashboard-panel)",
                    cursor: loading ? "not-allowed" : "pointer",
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
                        {option.deployUrl || "Deployment URL captured with this version"}
                      </span>
                    </div>

                    <span
                      className="inline-flex items-center justify-center"
                      style={{
                        minHeight: 28,
                        padding: "0 10px",
                        borderRadius: borderRadius.pill,
                        border: active
                          ? "1px solid color-mix(in srgb, var(--dashboard-accent) 24%, transparent)"
                          : "1px solid var(--dashboard-border)",
                        background: active
                          ? "var(--dashboard-accent-soft)"
                          : "color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent)",
                        color: active
                          ? "var(--dashboard-accent)"
                          : "var(--dashboard-muted)",
                        ...typography.caption,
                      }}
                    >
                      {option.serviceVersions.length} services
                    </span>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    {option.serviceVersions.map((service) => (
                      <span
                        key={`${option.snapshotId}-${service.serviceName}`}
                        className="inline-flex items-center justify-center"
                        style={{
                          minHeight: 26,
                          padding: "0 10px",
                          borderRadius: borderRadius.pill,
                          border: "1px solid var(--dashboard-border)",
                          background: "color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent)",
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
            style={{
              ...typography.bodySm,
              padding: "12px 14px",
              borderRadius: borderRadius.lg,
              border: "1px solid var(--dashboard-border)",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent) 100%)",
              color: "var(--dashboard-muted)",
            }}
          >
            Only one earlier stable deployment is available right now. The
            currently live deployment is not listed as a rollback target.
          </div>
        ) : null}

        {selectedOption ? (
          <div
            style={{
              ...typography.bodySm,
              padding: "12px 14px",
              borderRadius: borderRadius.lg,
              border: "1px solid var(--dashboard-border)",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent) 100%)",
              color: "var(--dashboard-muted)",
            }}
          >
            Rolling back will queue a new deployment using the saved service image tags from{" "}
            <strong style={{ color: "var(--dashboard-text)" }}>
              {formatRollbackTimestamp(selectedOption.createdAt)}
            </strong>. Current ports, domains, and other deployment settings will stay as they are.
          </div>
        ) : null}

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
            onClick={onConfirm}
            disabled={loading || !selectedSnapshotId}
            className="inline-flex items-center justify-center gap-2 border-0"
            style={{
              minHeight: 42,
              padding: "0 16px",
              borderRadius: borderRadius.lg,
              background:
                "linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%)",
              color: "#fff",
              cursor: loading || !selectedSnapshotId ? "not-allowed" : "pointer",
              opacity: loading || !selectedSnapshotId ? 0.8 : 1,
              ...typography.bodySm,
            }}
          >
            {loading ? <LoaderCircle size={16} className="animate-spin" /> : <RotateCcw size={16} />}
            {loading ? "Starting rollback..." : "Roll back"}
          </button>
        </div>
      </div>
    </div>
  );
}
