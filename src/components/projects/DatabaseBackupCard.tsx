"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Trash2,
  Download,
  LoaderCircle,
  MoreHorizontal,
  RotateCcw,
} from "lucide-react";
import {
  buildDatabaseDeploymentBackupDownloadPath,
  deleteDatabaseDeploymentBackupRun,
  fetchDatabaseDeploymentBackupSettings,
  restoreDatabaseDeploymentBackupRun,
} from "@/lib/database-deployment-client";
import {
  describeBackupSchedule,
  formatCountdown,
} from "@/lib/backup-utils";
import { DatabaseBackupRestoreConfirmModal } from "@/components/projects/DatabaseBackupRestoreConfirmModal";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import type {
  DatabaseDeploymentBackupRunRecord,
  DatabaseDeploymentBackupSettingsRecord,
} from "@/types/database-deployment";

type DatabaseBackupCardProps = {
  deploymentId: string | null;
  refreshNonce?: number;
  pendingRun?: boolean;
  showSettingsSummary?: boolean;
  pageMode?: boolean;
  onTriggerBackup?: () => void;
  isTriggering?: boolean;
};


const cardSurface = {
  borderRadius: borderRadius.xl,
  border: "1px solid var(--dashboard-border)",
  background:
    "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 95%, white 5%) 0%, var(--dashboard-panel-soft) 100%)",
  boxShadow: "0 16px 32px var(--dashboard-shadow)",
} as const;

const metricSurface = {
  borderRadius: borderRadius.lg,
  border: "1px solid var(--dashboard-border)",
  background:
    "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent) 100%)",
} as const;

function formatTimestamp(value: string | null) {
  if (!value) {
    return "Not yet";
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

function formatFileSize(value: number | null) {
  if (!value || value < 1) {
    return "Unknown size";
  }

  const units = ["B", "KB", "MB", "GB", "TB"];
  let size = value;
  let unitIndex = 0;
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }

  return `${size >= 10 || unitIndex === 0 ? size.toFixed(0) : size.toFixed(1)} ${units[unitIndex]}`;
}

function normalizeStatusTone(status: string | null | undefined) {
  switch ((status || "").trim().toUpperCase()) {
    case "SUCCEEDED":
    case "COMPLETED":
      return {
        color: "var(--dashboard-success)",
        background:
          "color-mix(in srgb, var(--dashboard-success) 14%, transparent)",
        borderColor:
          "color-mix(in srgb, var(--dashboard-success) 30%, transparent)",
      };
    case "FAILED":
      return {
        color: "var(--dashboard-danger)",
        background:
          "color-mix(in srgb, var(--dashboard-danger) 14%, transparent)",
        borderColor:
          "color-mix(in srgb, var(--dashboard-danger) 30%, transparent)",
      };
    case "RUNNING":
      return {
        color: "var(--dashboard-accent)",
        background:
          "color-mix(in srgb, var(--dashboard-accent) 14%, transparent)",
        borderColor:
          "color-mix(in srgb, var(--dashboard-accent) 30%, transparent)",
      };
    default:
      return {
        color: "var(--dashboard-muted)",
        background:
          "color-mix(in srgb, var(--dashboard-muted) 12%, transparent)",
        borderColor: "var(--dashboard-border)",
      };
  }
}

function BackupRunRow({
  deploymentId,
  run,
  restoring,
  removing,
  onRestore,
  onRemove,
}: {
  deploymentId: string;
  run: DatabaseDeploymentBackupRunRecord;
  restoring: boolean;
  removing: boolean;
  onRestore: () => void;
  onRemove: () => void;
}) {
  const statusTone = normalizeStatusTone(run.status);
  const restoreStatus = (run.restoreStatus || "").trim().toUpperCase();
  const restoreTone = normalizeStatusTone(run.restoreStatus);
  const hasDownloadableArtifact = Boolean(run.filePath);
  const canDownload =
    run.status.toUpperCase() === "SUCCEEDED" && hasDownloadableArtifact;
  const canRestore =
    canDownload && !restoring && !removing && restoreStatus !== "RUNNING";
  const canRemove =
    !restoring &&
    !removing &&
    run.status.trim().toUpperCase() !== "RUNNING" &&
    restoreStatus !== "RUNNING";
  const showStatusBadge = !["SUCCEEDED", "COMPLETED"].includes(
    run.status.trim().toUpperCase(),
  );
  const showRestoreStatusBadge = restoreStatus === "RUNNING";
  const showMessage =
    !["SUCCEEDED", "COMPLETED"].includes(run.status.trim().toUpperCase()) &&
    Boolean(run.message);
  const showRestoreMessage =
    Boolean(run.restoreMessage) &&
    ["RUNNING", "FAILED"].includes(restoreStatus);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };

    window.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [menuOpen]);

  return (
    <div
      className="grid gap-3"
      style={{
        gap: 10,
        padding: "13px 14px",
        ...metricSurface,
      }}
    >
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="grid gap-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <strong
              style={{
                ...typography.bodyStrong,
                color: "var(--dashboard-text)",
              }}
            >
              {run.triggerType === "SCHEDULED" ? "Scheduled backup" : "Manual backup"}
            </strong>
            {showStatusBadge ? (
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1"
                style={{
                  ...typography.caption,
                  fontSize: 11,
                  color: statusTone.color,
                  border: `1px solid ${statusTone.borderColor}`,
                  background: statusTone.background,
                }}
              >
                {run.status}
              </span>
            ) : null}
            {showRestoreStatusBadge ? (
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1"
                style={{
                  ...typography.caption,
                  fontSize: 11,
                  color: restoreTone.color,
                  border: `1px solid ${restoreTone.borderColor}`,
                  background: restoreTone.background,
                }}
              >
                Restoring…
              </span>
            ) : null}
          </div>
          <span
            style={{
              ...typography.bodySm,
              color: "var(--dashboard-muted)",
            }}
          >
            {formatTimestamp(run.startedAt)} · {formatFileSize(run.fileSizeBytes)}
          </span>
          {showMessage ? (
            <span
              style={{
                ...typography.bodySm,
                color: "var(--dashboard-muted)",
                lineHeight: 1.5,
              }}
            >
              {run.message}
            </span>
          ) : !hasDownloadableArtifact && run.status.toUpperCase() === "SUCCEEDED" ? (
            <span
              style={{
                ...typography.bodySm,
                color: "var(--dashboard-muted)",
                lineHeight: 1.5,
              }}
            >
              This backup archive is no longer available.
            </span>
          ) : null}
          {showRestoreMessage ? (
            <span
              style={{
                ...typography.bodySm,
                color: "var(--dashboard-muted)",
                fontSize: 12.5,
                lineHeight: 1.5,
              }}
            >
              {run.restoreMessage}
            </span>
          ) : null}
        </div>

        {canDownload || canRestore || canRemove || restoring || removing ? (
          <div
            ref={menuRef}
            style={{
              position: "relative",
              flexShrink: 0,
            }}
          >
            <button
              type="button"
              onClick={() => setMenuOpen((current) => !current)}
              disabled={restoring || removing}
              className="inline-flex items-center justify-center"
              style={{
                width: 32,
                height: 32,
                borderRadius: borderRadius.lg,
                border: "1px solid var(--dashboard-border)",
                background:
                  "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent) 100%)",
                color: "var(--dashboard-text)",
                cursor: restoring || removing ? "wait" : "pointer",
                opacity: restoring || removing ? 0.7 : 1,
              }}
            >
              {restoring || removing ? (
                <LoaderCircle className="animate-spin" size={14} />
              ) : (
                <MoreHorizontal size={14} />
              )}
            </button>

            {menuOpen ? (
              <div
                className="grid"
                style={{
                  position: "absolute",
                  top: "calc(100% + 6px)",
                  right: 0,
                  minWidth: 148,
                  padding: 6,
                  gap: 4,
                  borderRadius: borderRadius.lg,
                  border: "1px solid var(--dashboard-border)",
                  background:
                    "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 96%, white 4%) 0%, var(--dashboard-panel-soft) 100%)",
                  boxShadow:
                    "0 10px 24px color-mix(in srgb, var(--dashboard-shadow) 18%, transparent)",
                  zIndex: 10,
                }}
              >
                <a
                  href={buildDatabaseDeploymentBackupDownloadPath(deploymentId, run.id)}
                  onClick={() => setMenuOpen(false)}
                  style={{
                    ...typography.bodySm,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    minHeight: 34,
                    padding: "0 10px",
                    borderRadius: borderRadius.lg,
                    color: canDownload
                      ? "var(--dashboard-text)"
                      : "var(--dashboard-muted)",
                    pointerEvents: canDownload ? "auto" : "none",
                    opacity: canDownload ? 1 : 0.55,
                    textDecoration: "none",
                  }}
                >
                  <Download size={14} />
                  Download
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onRestore();
                  }}
                  disabled={!canRestore}
                  style={{
                    ...typography.bodySm,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    minHeight: 34,
                    padding: "0 10px",
                    borderRadius: borderRadius.lg,
                    border: "none",
                    background: "transparent",
                    color: canRestore
                      ? "var(--dashboard-text)"
                      : "var(--dashboard-muted)",
                    cursor: canRestore ? "pointer" : "not-allowed",
                    opacity: canRestore ? 1 : 0.55,
                  }}
                >
                  <RotateCcw size={14} />
                  Restore
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onRemove();
                  }}
                  disabled={!canRemove}
                  style={{
                    ...typography.bodySm,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    minHeight: 34,
                    padding: "0 10px",
                    borderRadius: borderRadius.lg,
                    border: "none",
                    background: "transparent",
                    color: canRemove
                      ? "var(--dashboard-danger)"
                      : "var(--dashboard-muted)",
                    cursor: canRemove ? "pointer" : "not-allowed",
                    opacity: canRemove ? 1 : 0.55,
                  }}
                >
                  <Trash2 size={14} />
                  Remove
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function DatabaseBackupCard({
  deploymentId,
  refreshNonce = 0,
  pendingRun = false,
  showSettingsSummary = false,
  pageMode = false,
  onTriggerBackup,
  isTriggering = false,
}: DatabaseBackupCardProps) {

  const [settings, setSettings] =
    useState<DatabaseDeploymentBackupSettingsRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [restoringRunId, setRestoringRunId] = useState<string | null>(null);
  const [removingRunId, setRemovingRunId] = useState<string | null>(null);
  const [restoreTarget, setRestoreTarget] =
    useState<DatabaseDeploymentBackupRunRecord | null>(null);
  const [restoreModalState, setRestoreModalState] = useState<
    "confirm" | "loading" | "success" | "error"
  >("confirm");
  const [restoreModalMessage, setRestoreModalMessage] = useState<string | null>(
    null,
  );
  const [now, setNow] = useState(() => new Date());
  const restoreLockRef = useRef(false);

  const nextScheduledAt = useMemo(() => {
    if (!settings?.nextScheduledAt) {
      return null;
    }

    const parsed = new Date(settings.nextScheduledAt);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }, [settings?.nextScheduledAt]);

  const scheduleSummary = useMemo(
    () => describeBackupSchedule(settings?.schedule, Boolean(settings?.enabled)),
    [settings?.enabled, settings?.schedule],
  );

  const nextScheduledCountdown = useMemo(
    () =>
      settings?.enabled && nextScheduledAt
        ? formatCountdown(nextScheduledAt, now)
        : null,
    [nextScheduledAt, now, settings?.enabled],
  );

  const retentionSummary = useMemo(() => {
    const normalized = (settings?.retentionPolicy || "").trim();
    if (!normalized) {
      return "Keep 5 backups";
    }

    const amount = Number(normalized);
    if (Number.isFinite(amount) && amount > 0) {
      return `Keep ${amount} ${amount === 1 ? "backup" : "backups"}`;
    }

    return normalized;
  }, [settings?.retentionPolicy]);

  async function loadSettings(
    activeDeploymentId: string,
    options?: {
      silent?: boolean;
      retries?: number;
    },
  ) {
    // Defer state updates to avoid synchronous setState warning
    await Promise.resolve();

    if (!options?.silent) {
      setLoading(true);
    }

    const retries = options?.retries ?? 0;
    let attempt = 0;

    while (true) {
      const result =
        await fetchDatabaseDeploymentBackupSettings(activeDeploymentId);
      if (result.ok && result.data) {
        setSettings(result.data);
        setError(null);
        if (!options?.silent) {
          setLoading(false);
        }
        return result.data;
      }

      const shouldRetry =
        attempt < retries && [404, 500, 502, 503].includes(result.status);
      if (!shouldRetry) {
        if (!options?.silent) {
          setSettings(null);
          setError(result.message || "Could not load backup history.");
          setLoading(false);
        }
        return null;
      }

      attempt += 1;
      await new Promise((resolve) => window.setTimeout(resolve, 900));
    }
  }

  useEffect(() => {
    if (!deploymentId) {
      const handle = window.setTimeout(() => {
        setSettings(null);
        setError(null);
      }, 0);
      return () => window.clearTimeout(handle);
    }

    const handle = window.setTimeout(() => {
      void loadSettings(deploymentId, { retries: 2 });
    }, 0);
    return () => window.clearTimeout(handle);
  }, [deploymentId, refreshNonce]);

  const hasRunningBackup = useMemo(
    () =>
      settings?.recentBackups.some(
        (run) => run.status.trim().toUpperCase() === "RUNNING",
      ) ?? false,
    [settings],
  );

  const hasRunningRestore = useMemo(
    () =>
      settings?.recentBackups.some(
        (run) => (run.restoreStatus || "").trim().toUpperCase() === "RUNNING",
      ) ?? false,
    [settings],
  );

  const visibleBackups = useMemo(
    () =>
      settings?.recentBackups.filter(
        (run) => run.status.trim().toUpperCase() !== "RUNNING",
      ) ?? [],
    [settings],
  );

  const showBackupProgress = pendingRun || hasRunningBackup;

  useEffect(() => {
    if (!deploymentId || (!hasRunningBackup && !hasRunningRestore)) {
      return;
    }

    const intervalId = window.setInterval(() => {
      void loadSettings(deploymentId, { silent: true });
    }, 4000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [deploymentId, hasRunningBackup, hasRunningRestore]);

  useEffect(() => {
    if (!showSettingsSummary || !settings?.enabled || !nextScheduledAt) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [nextScheduledAt, settings?.enabled, showSettingsSummary]);

  function handleRequestRestore(run: DatabaseDeploymentBackupRunRecord) {
    if (!deploymentId || restoringRunId) {
      return;
    }

    if (!run.filePath || run.status.trim().toUpperCase() !== "SUCCEEDED") {
      setError("This backup is not available to restore anymore.");
      setNotice(null);
      return;
    }

    if ((run.restoreStatus || "").trim().toUpperCase() === "RUNNING") {
      setError("This backup is already being restored.");
      setNotice(null);
      return;
    }

    setError(null);
    setNotice(null);
    setRestoreTarget(run);
    setRestoreModalState("confirm");
    setRestoreModalMessage(null);
  }

  async function handleRestore(runId: string) {
    if (!deploymentId || restoreLockRef.current) {
      return;
    }

    restoreLockRef.current = true;
    setRestoringRunId(runId);
    setError(null);
    setNotice(null);
    setRestoreModalState("loading");
    setRestoreModalMessage(null);

    try {
      const latestResult = await fetchDatabaseDeploymentBackupSettings(
        deploymentId,
      );
      if (!latestResult.ok || !latestResult.data) {
        const message =
          latestResult.message ||
          "Could not refresh backup history before restore.";
        setError(message);
        setRestoreModalState("error");
        setRestoreModalMessage(message);
        restoreLockRef.current = false;
        setRestoringRunId(null);
        return;
      }

      setSettings(latestResult.data);
      setError(null);
      const latestRun =
        latestResult.data.recentBackups.find((run) => run.id === runId) ??
        null;

      if (!latestRun) {
        const message =
          "This backup run is no longer available. Backup history was refreshed.";
        setError(message);
        setRestoreModalState("error");
        setRestoreModalMessage(message);
        restoreLockRef.current = false;
        setRestoringRunId(null);
        return;
      }

      if (!latestRun.filePath || latestRun.status.trim().toUpperCase() !== "SUCCEEDED") {
        const message =
          "Only completed backups with an available archive can be restored.";
        setError(message);
        setRestoreModalState("error");
        setRestoreModalMessage(message);
        restoreLockRef.current = false;
        setRestoringRunId(null);
        return;
      }

      const result = await restoreDatabaseDeploymentBackupRun(deploymentId, runId);

      if (!result.ok || !result.data) {
        if (
          result.status === 404 &&
          (result.message || "").trim().toLowerCase() === "backup run not found"
        ) {
          await loadSettings(deploymentId, { silent: true });
          const message =
            "This backup run could no longer be found. Backup history was refreshed.";
          setError(message);
          setRestoreModalState("error");
          setRestoreModalMessage(message);
          restoreLockRef.current = false;
          setRestoringRunId(null);
          return;
        }

        const message = result.message || "Could not restore this backup.";
        setError(message);
        setRestoreModalState("error");
        setRestoreModalMessage(message);
        restoreLockRef.current = false;
        setRestoringRunId(null);
        return;
      }

      const message =
        result.data.message || "Restore started. This can take several minutes.";
      setRestoreModalState("loading");
      setRestoreModalMessage(message);
      await loadSettings(deploymentId, { silent: true });
    } catch (error) {
      const message =
        error instanceof Error && error.message.trim().length > 0
          ? error.message.trim()
          : "Could not restore this backup.";
      setError(message);
      setRestoreModalState("error");
      setRestoreModalMessage(message);
      restoreLockRef.current = false;
      setRestoringRunId(null);
    }
  }

  async function handleRemove(runId: string) {
    if (!deploymentId || removingRunId || restoringRunId) {
      return;
    }

    setRemovingRunId(runId);
    setError(null);
    setNotice(null);

    try {
      const result = await deleteDatabaseDeploymentBackupRun(deploymentId, runId);
      if (!result.ok) {
        const message = result.message || "Could not remove this backup.";
        setError(message);
        return;
      }

      setNotice("Backup removed.");
      await loadSettings(deploymentId, { silent: true });
    } finally {
      setRemovingRunId(null);
    }
  }

  useEffect(() => {
    if (!deploymentId || !restoringRunId || restoreModalState !== "loading") {
      return;
    }

    let cancelled = false;

    const pollRestoreStatus = async () => {
      const latestResult = await fetchDatabaseDeploymentBackupSettings(deploymentId);
      if (!latestResult.ok || !latestResult.data || cancelled) {
        return;
      }

      setSettings(latestResult.data);
      const latestRun =
        latestResult.data.recentBackups.find((run) => run.id === restoringRunId) ??
        null;

      if (!latestRun) {
        const message =
          "This backup run is no longer available. Backup history was refreshed.";
        setError(message);
        setRestoreModalState("error");
        setRestoreModalMessage(message);
        restoreLockRef.current = false;
        setRestoringRunId(null);
        return;
      }

      const latestRestoreStatus = (latestRun.restoreStatus || "").trim().toUpperCase();
      if (latestRestoreStatus === "SUCCEEDED") {
        const message = latestRun.restoreMessage || "Backup restored successfully.";
        setNotice(message);
        setError(null);
        setRestoreModalState("success");
        setRestoreModalMessage(message);
        restoreLockRef.current = false;
        setRestoringRunId(null);
        return;
      }

      if (latestRestoreStatus === "FAILED") {
        const message = latestRun.restoreMessage || "Could not restore this backup.";
        setError(message);
        setRestoreModalState("error");
        setRestoreModalMessage(message);
        restoreLockRef.current = false;
        setRestoringRunId(null);
        return;
      }

      if (latestRestoreStatus === "RUNNING" && latestRun.restoreMessage) {
        setRestoreModalMessage(latestRun.restoreMessage);
      }
    };

    void pollRestoreStatus();
    const intervalId = window.setInterval(() => {
      void pollRestoreStatus();
    }, 4000);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [deploymentId, restoringRunId, restoreModalState]);

  return (
    <article
      className="grid"
      style={{
        gap: 14,
        padding: pageMode ? 0 : 18,
        height: "100%",
        ...(pageMode
          ? {}
          : cardSurface),
        alignContent: "start",
      }}
    >
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="grid gap-1">
          <h3
            className="type-body-strong m-0"
            style={{ color: "var(--dashboard-text)", fontSize: 16 }}
          >
            Backup history
          </h3>
        </div>
        {onTriggerBackup && (
          <button 
            onClick={onTriggerBackup}
            disabled={isTriggering || pendingRun}
            className="inline-flex min-h-10 items-center justify-center gap-2 no-underline px-3 py-2 rounded-lg border border-(--dashboard-border) bg-panel hover:bg-muted/50 transition-colors"
            style={{ ...typography.caption }}
          >
            {isTriggering ? <LoaderCircle className="animate-spin" size={14} /> : <Download size={14} />}
            Trigger Manual Backup
          </button>
        )}
      </div>

      {loading ? (
        <div
          className="flex items-center gap-2"
          style={{
            padding: "13px 14px",
            ...typography.bodySm,
            color: "var(--dashboard-muted)",
            ...metricSurface,
          }}
        >
          <LoaderCircle className="animate-spin" size={16} />
          Loading backup history…
        </div>
      ) : null}

      {!deploymentId ? (
        <p
          style={{
            ...typography.bodySm,
            margin: 0,
            color: "var(--dashboard-muted)",
            lineHeight: 1.55,
          }}
        >
          No live database deployment is available for backup.
        </p>
      ) : null}

      {error ? (
        <p
          style={{
            ...typography.bodySm,
            margin: 0,
            color: "var(--dashboard-danger)",
            lineHeight: 1.55,
          }}
        >
          {error}
        </p>
      ) : null}

      {notice ? (
        <p
          style={{
            ...typography.bodySm,
            margin: 0,
            color: "var(--dashboard-success)",
            lineHeight: 1.55,
          }}
        >
          {notice}
        </p>
      ) : null}

      {deploymentId && settings ? (
        <>
          {showSettingsSummary ? (
            <div
              className="flex gap-3 overflow-x-auto"
              style={{
                flexWrap: "nowrap",
                paddingBottom: 2,
                scrollbarWidth: "thin",
              }}
            >
              {[
                {
                  label: "Automatic backups",
                  value: settings.enabled ? "Enabled" : "Disabled",
                },
                {
                  label: "Schedule",
                  value: scheduleSummary,
                },
                {
                  label: "Starting in",
                  value:
                    settings.enabled && nextScheduledCountdown
                      ? nextScheduledCountdown
                      : "Manual only",
                },
                {
                  label: "Retention",
                  value: retentionSummary,
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="grid gap-1"
                  style={{
                    flex: "1 0 220px",
                    minWidth: 220,
                    padding: "13px 14px",
                    ...metricSurface,
                  }}
                >
                  <span
                    style={{
                      ...typography.caption,
                      color: "var(--dashboard-muted)",
                      textTransform: "uppercase",
                      letterSpacing: "0.08em",
                    }}
                  >
                    {item.label}
                  </span>
                  <strong
                    style={{
                      ...typography.bodyStrong,
                      color: "var(--dashboard-text)",
                      lineHeight: 1.45,
                    }}
                  >
                    {item.value}
                  </strong>
                </div>
              ))}
            </div>
          ) : null}

          <div className="grid gap-3">
            {hasRunningBackup ? (
              <span
                className="inline-flex items-center gap-2"
                style={{
                  ...typography.bodySm,
                  color: "var(--dashboard-muted)",
                }}
              >
                <LoaderCircle className="animate-spin" size={14} />
                Backup is running. History will update when it finishes.
              </span>
            ) : null}

            {hasRunningRestore ? (
              <span
                className="inline-flex items-center gap-2"
                style={{
                  ...typography.bodySm,
                  color: "var(--dashboard-muted)",
                }}
              >
                <LoaderCircle className="animate-spin" size={14} />
                Restore is running. History will update when it finishes.
              </span>
            ) : null}

            {showBackupProgress && !hasRunningBackup ? (
              <span
                className="inline-flex items-center gap-2"
                style={{
                  ...typography.bodySm,
                  color: "var(--dashboard-muted)",
                }}
              >
                <LoaderCircle className="animate-spin" size={14} />
                Starting backup…
              </span>
            ) : null}

            {visibleBackups.length ? (
              visibleBackups.map((run) => (
                <BackupRunRow
                  key={run.id}
                  deploymentId={deploymentId}
                  run={run}
                  restoring={restoringRunId === run.id}
                  removing={removingRunId === run.id}
                  onRestore={() => handleRequestRestore(run)}
                  onRemove={() => void handleRemove(run.id)}
                />
              ))
            ) : (
              <p
                style={{
                  ...typography.bodySm,
                  margin: 0,
                  padding: "13px 14px",
                  color: "var(--dashboard-muted)",
                  lineHeight: 1.55,
                  ...metricSurface,
                }}
              >
                {showBackupProgress
                  ? "Backup history will appear here when the current backup finishes."
                  : "No backups yet."}
              </p>
            )}
          </div>
        </>
      ) : null}

      {restoreTarget ? (
        <DatabaseBackupRestoreConfirmModal
          run={restoreTarget}
          restoring={restoringRunId === restoreTarget.id}
          status={restoreModalState}
          message={restoreModalMessage}
          onClose={() => {
            if (!restoringRunId) {
              setRestoreTarget(null);
              setRestoreModalState("confirm");
              setRestoreModalMessage(null);
            }
          }}
          onConfirm={() => void handleRestore(restoreTarget.id)}
        />
      ) : null}
    </article>
  );
}
