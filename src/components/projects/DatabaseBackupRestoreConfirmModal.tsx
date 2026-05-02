"use client";

import { useEffect, useState } from "react";
import { LoaderCircle, RotateCcw, X } from "lucide-react";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import type { DatabaseDeploymentBackupRunRecord } from "@/types/database-deployment";

function formatTimestamp(value: string | null) {
  if (!value) {
    return "Unknown time";
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(parsed);
}

export function DatabaseBackupRestoreConfirmModal({
  run,
  restoring = false,
  status = "confirm",
  message = null,
  onClose,
  onConfirm,
}: {
  run: DatabaseDeploymentBackupRunRecord;
  restoring?: boolean;
  status?: "confirm" | "loading" | "success" | "error";
  message?: string | null;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
}) {
  const isBusy = restoring || status === "loading";
  const isFinished = status === "success" || status === "error";
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (status !== "loading") {
      return;
    }

    const startedAt = Date.now();
    const updateElapsedSeconds = () => {
      setElapsedSeconds(Math.max(0, Math.floor((Date.now() - startedAt) / 1000)));
    };

    const timeoutId = window.setTimeout(updateElapsedSeconds, 0);
    const intervalId = window.setInterval(updateElapsedSeconds, 1000);

    return () => {
      window.clearTimeout(timeoutId);
      window.clearInterval(intervalId);
    };
  }, [status, run.id]);

  const displayedElapsedSeconds = status === "loading" ? elapsedSeconds : 0;
  const elapsedMinutes = Math.floor(displayedElapsedSeconds / 60);
  const elapsedRemainderSeconds = displayedElapsedSeconds % 60;
  const formattedElapsed =
    elapsedMinutes > 0
      ? `${elapsedMinutes}m ${String(elapsedRemainderSeconds).padStart(2, "0")}s`
      : `${displayedElapsedSeconds}s`;
  const title =
    status === "success"
      ? "Restore completed"
      : status === "error"
        ? "Restore failed"
        : "Restore backup";
  const description =
    status === "success"
      ? "The selected backup has been restored."
      : status === "error"
        ? "The database could not be restored from this backup."
        : status === "loading"
          ? "Restoring the selected backup into the live database. Large restores can take several minutes."
        : "This will overwrite the current database with the selected backup.";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="database-backup-restore-title"
      className="fixed inset-0 flex items-center justify-center px-4"
      style={{
        zIndex: 90,
        background: "color-mix(in srgb, var(--dashboard-shadow) 54%, transparent)",
        backdropFilter: "blur(10px)",
      }}
    >
      <div
        className="grid gap-4 w-full"
        style={{
          maxWidth: 460,
          padding: 22,
          borderRadius: borderRadius.xl,
          border: "1px solid var(--dashboard-border)",
          background:
            "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 96%, white 4%) 0%, var(--dashboard-panel-soft) 100%)",
          boxShadow: "0 24px 64px color-mix(in srgb, var(--dashboard-shadow) 70%, transparent)",
        }}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="grid gap-1.5">
            <h3
              id="database-backup-restore-title"
              className="m-0"
              style={{ ...typography.bodyStrong, fontSize: 18, color: "var(--dashboard-text)" }}
            >
              {title}
            </h3>
            <p
              className="m-0"
              style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}
            >
              {description}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isBusy}
            aria-label="Close restore confirmation"
            className="inline-flex items-center justify-center"
            style={{
              width: 34,
              height: 34,
              borderRadius: borderRadius.lg,
              border: "1px solid var(--dashboard-border)",
              background: "var(--dashboard-panel)",
              color: "var(--dashboard-muted)",
              cursor: isBusy ? "not-allowed" : "pointer",
              opacity: isBusy ? 0.55 : 1,
              flexShrink: 0,
              lineHeight: 1,
              padding: 0,
            }}
          >
            <X size={16} />
          </button>
        </div>

        <div
          className="grid gap-2"
          style={{
            padding: "14px 16px",
            borderRadius: borderRadius.lg,
            border: "1px solid var(--dashboard-border)",
            background:
              "color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent)",
          }}
        >
          <strong style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}>
            {run.triggerType === "SCHEDULED" ? "Scheduled backup" : "Manual backup"}
          </strong>
          <span style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}>
            {formatTimestamp(run.startedAt)}
          </span>
          {run.filePath ? (
            <span style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}>
              {run.filePath.split("/").pop()}
            </span>
          ) : null}
        </div>

        {status === "confirm" ? (
          <p
            className="m-0"
            style={{ ...typography.bodySm, color: "var(--dashboard-danger)" }}
          >
            Restore is destructive. Make sure you really want to replace the live data.
          </p>
        ) : null}

        {status === "loading" ? (
          <div
            className="grid gap-2"
            style={{
              padding: "12px 14px",
              borderRadius: borderRadius.lg,
              border: "1px solid var(--dashboard-border)",
              background:
                "color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent)",
            }}
          >
            <div
              className="inline-flex items-center gap-2"
              style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}
            >
              <LoaderCircle size={14} className="animate-spin" />
              Restore in progress
            </div>
            <p
              className="m-0"
              style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}
            >
              Keep this tab open while the database import finishes.
            </p>
            <p
              className="m-0"
              style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}
            >
              Elapsed time: {formattedElapsed}
            </p>
            {elapsedSeconds >= 20 ? (
              <p
                className="m-0"
                style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}
              >
                The restore is still running on the backend. This is normal for larger dumps.
              </p>
            ) : null}
            {message ? (
              <p
                className="m-0"
                style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}
              >
                {message}
              </p>
            ) : null}
          </div>
        ) : message ? (
          <p
            className="m-0"
            style={{
              ...typography.bodySm,
              color:
                status === "success"
                  ? "var(--dashboard-success)"
                  : status === "error"
                    ? "var(--dashboard-danger)"
                    : "var(--dashboard-muted)",
            }}
          >
            {message}
          </p>
        ) : null}

        <div className="flex items-center justify-end gap-2 flex-wrap">
          {isFinished ? (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center"
              style={{
                ...typography.bodySm,
                minHeight: 40,
                padding: "0 14px",
                borderRadius: borderRadius.lg,
                border: "1px solid var(--dashboard-border)",
                background: "var(--dashboard-panel)",
                color: "var(--dashboard-text)",
                cursor: "pointer",
              }}
            >
              Close
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onClose}
                disabled={isBusy}
                className="inline-flex items-center justify-center"
                style={{
                  ...typography.bodySm,
                  minHeight: 40,
                  padding: "0 14px",
                  borderRadius: borderRadius.lg,
                  border: "1px solid var(--dashboard-border)",
                  background: "var(--dashboard-panel)",
                  color: "var(--dashboard-text)",
                  cursor: isBusy ? "not-allowed" : "pointer",
                  opacity: isBusy ? 0.55 : 1,
                }}
              >
                {status === "loading" ? "Please wait" : "Cancel"}
              </button>
              <button
                type="button"
                onClick={onConfirm}
                disabled={isBusy}
                className="inline-flex items-center gap-2"
                style={{
                  ...typography.bodySm,
                  minHeight: 40,
                  padding: "0 14px",
                  borderRadius: borderRadius.lg,
                  border: "1px solid color-mix(in srgb, var(--dashboard-danger) 52%, var(--dashboard-border) 48%)",
                  background:
                    "linear-gradient(135deg, color-mix(in srgb, var(--dashboard-danger) 18%, white 82%) 0%, color-mix(in srgb, var(--dashboard-danger) 12%, transparent) 100%)",
                  color: "var(--dashboard-danger)",
                  cursor: isBusy ? "wait" : "pointer",
                  justifyContent: "center",
                }}
              >
                {isBusy ? (
                  <LoaderCircle size={14} className="animate-spin" />
                ) : (
                  <RotateCcw size={14} />
                )}
                Restore backup
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
