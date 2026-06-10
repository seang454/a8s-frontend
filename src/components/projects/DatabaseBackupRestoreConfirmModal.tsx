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
  onDismiss,
  onConfirm,
}: {
  run: DatabaseDeploymentBackupRunRecord;
  restoring?: boolean;
  status?: "confirm" | "loading" | "success" | "error";
  message?: string | null;
  onClose: () => void;
  onDismiss?: () => void;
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
          ? "Restoring backup. This can take several minutes."
        : "Overwrite the current database with this backup.";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="database-backup-restore-title"
      className="fixed inset-0 flex items-center justify-center px-4"
      style={{
        zIndex: 90,
        background: "rgba(0, 0, 0, 0.4)",
        backdropFilter: "blur(12px)",
      }}
    >
      <div
        className="grid gap-6 w-full"
        style={{
          position: "relative",
          maxWidth: 420,
          padding: 24,
          borderRadius: borderRadius.xl,
          border: "1px solid var(--dashboard-border)",
          background: "var(--dashboard-panel)",
          boxShadow: "0 20px 50px rgba(0, 0, 0, 0.3)",
        }}
      >
        <button
          type="button"
          aria-label="Close restore dialog"
          onClick={onDismiss || onClose}
          className="inline-flex items-center justify-center transition-colors hover:bg-white/10"
          style={{
            position: "absolute",
            top: 14,
            right: 14,
            width: 30,
            height: 30,
            borderRadius: borderRadius.lg,
            border: "1px solid var(--dashboard-border-soft)",
            background: "var(--dashboard-panel-soft)",
            color: "var(--dashboard-muted)",
            cursor: "pointer",
          }}
        >
          <X size={15} />
        </button>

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
            style={{ ...typography.bodySm, color: "var(--dashboard-muted)", opacity: 0.8 }}
          >
            {description}
          </p>
        </div>

        <div
          className="grid gap-2"
          style={{
            padding: "12px 16px",
            borderRadius: borderRadius.lg,
            background: "rgba(255, 255, 255, 0.03)",
            border: "1px solid rgba(255, 255, 255, 0.05)",
          }}
        >
          <div className="flex justify-between items-center">
            <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
              {run.triggerType === "SCHEDULED" ? "Scheduled backup" : "Manual backup"}
            </span>
            <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
              {formatTimestamp(run.startedAt)}
            </span>
          </div>
          {run.filePath ? (
            <span 
              className="truncate" 
              style={{ ...typography.bodySm, color: "var(--dashboard-text)", fontSize: 16, opacity: 0.6 }}
              title={run.filePath.split("/").pop() || ""}
            >
              {run.filePath.split("/").pop()}
            </span>
          ) : null}
        </div>

        {status === "confirm" ? (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-red-500/5 border border-red-500/10">
            <p
              className="m-0"
              style={{ ...typography.bodySm, color: "#ff6b6b", fontSize: 16 }}
            >
              Restore is destructive. This will replace all live data.
            </p>
          </div>
        ) : null}

        {status === "loading" ? (
          <div className="grid gap-2">
            <div
              className="inline-flex items-center gap-2"
              style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}
            >
              <LoaderCircle size={14} className="animate-spin" />
              <span>Restoring...</span>
              <span className="ml-auto opacity-60">{formattedElapsed}</span>
            </div>
            {message && (
              <p className="m-0 opacity-60" style={{ ...typography.bodySm }}>{message}</p>
            )}
          </div>
        ) : message ? (
          <p
            className="m-0"
            style={{
              ...typography.bodySm,
              color:
                status === "success"
                  ? "var(--dashboard-success)"
                  : "var(--dashboard-danger)",
            }}
          >
            {message}
          </p>
        ) : null}

        <div className="flex items-center justify-end gap-3 pt-2">
          {isFinished ? (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
              style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}
            >
              Close
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onClose}
                disabled={isBusy}
                className="px-4 py-2 rounded-lg hover:bg-white/5 transition-colors disabled:opacity-40"
                style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onConfirm}
                disabled={isBusy}
                className="flex items-center gap-2 px-5 py-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 transition-all disabled:opacity-40"
                style={{ ...typography.bodySm, fontWeight: 600 }}
              >
                {isBusy ? (
                  <LoaderCircle size={14} className="animate-spin" />
                ) : (
                  <RotateCcw size={14} />
                )}
                Restore
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
