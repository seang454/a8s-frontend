"use client";

import { useEffect, useState } from "react";
import { ViewportPortal } from "@/components/ui/viewport-portal";
import { LoaderCircle, RotateCcw, X } from "lucide-react";
import { typography } from "@/styles/typography";
import type { DatabaseDeploymentBackupRunRecord } from "@/types/database-deployment";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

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
  const { t } = useDashboardI18n();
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
    <ViewportPortal>
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="database-backup-restore-title"
      className="fixed inset-0 flex items-center justify-center px-4 bg-slate-900/25 dark:bg-black/55"
      style={{
        zIndex: 1000,
      }}
    >
      <div
        className="a8s-glass-panel rounded-2xl grid gap-6 w-full"
        style={{
          position: "relative",
          maxWidth: 420,
          padding: 24,
        }}
      >
        <button
          type="button"
          aria-label={t("Close restore dialog")}
          onClick={onDismiss || onClose}
          className="a8s-form-close-btn"
          style={{
            position: "absolute",
            top: 16,
            right: 16,
          }}
        >
          <X size={16} />
        </button>

        <div className="grid gap-1.5 pr-10">
          <h3
            id="database-backup-restore-title"
            className="m-0"
            style={{ ...typography.bodyStrong, fontSize: 16, color: "var(--app-text)" }}
          >
            {t(title)}
          </h3>
          <p
            className="m-0"
            style={{ ...typography.bodySm, color: "var(--app-text-muted)" }}
          >
            {t(description)}
          </p>
        </div>

        <div
          className="a8s-glass-subcard rounded-xl grid gap-2"
          style={{
            padding: "12px 16px",
          }}
        >
          <div className="flex justify-between items-center">
            <span style={{ ...typography.caption, color: "var(--app-text-muted)" }}>
              {run.triggerType === "SCHEDULED" ? t("Scheduled backup") : t("Manual backup")}
            </span>
            <span style={{ ...typography.caption, color: "var(--app-text-muted)" }}>
              {formatTimestamp(run.startedAt)}
            </span>
          </div>
          {run.filePath ? (
            <span 
              className="truncate" 
              style={{ ...typography.bodySm, color: "var(--app-text)", fontSize: 15, opacity: 0.78 }}
              title={run.filePath.split("/").pop() || ""}
            >
              {run.filePath.split("/").pop()}
            </span>
          ) : null}
        </div>

        {status === "confirm" ? (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/25">
            <p
              className="m-0 text-rose-700 dark:text-rose-300"
              style={{ ...typography.bodySm, fontSize: 15 }}
            >
              {t("Restore is destructive. This will replace all live data.")}
            </p>
          </div>
        ) : null}

        {status === "loading" ? (
          <div className="grid gap-2">
            <div
              className="inline-flex items-center gap-2"
              style={{ ...typography.bodySm, color: "var(--app-text)" }}
            >
              <LoaderCircle size={14} className="animate-spin" />
              <span>{t("Restoring...")}</span>
              <span className="ml-auto opacity-65">{formattedElapsed}</span>
            </div>
            {message && (
              <p className="m-0 opacity-70" style={{ ...typography.bodySm, color: "var(--app-text-muted)" }}>{t(message)}</p>
            )}
          </div>
        ) : message ? (
          <p
            className={`m-0 ${
              status === "success"
                ? "text-emerald-700 dark:text-emerald-300"
                : "text-rose-700 dark:text-rose-300"
            }`}
            style={{
              ...typography.bodySm,
            }}
          >
            {t(message)}
          </p>
        ) : null}

        <div className="flex items-center justify-end gap-3 pt-2">
          {isFinished ? (
            <button
              type="button"
              onClick={onClose}
              className="a8s-form-cancel-btn"
            >
              {t("Close")}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onClose}
                disabled={isBusy}
                className="a8s-form-cancel-btn disabled:opacity-40"
              >
                {t("Cancel")}
              </button>
              <button
                type="button"
                onClick={onConfirm}
                disabled={isBusy}
                className="inline-flex min-h-[40px] items-center justify-center gap-2 px-5 rounded-full bg-rose-700 hover:bg-rose-800 text-white border border-rose-500/30 transition-all disabled:opacity-40 cursor-pointer"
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
    </ViewportPortal>
  );
}
