"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Archive,
  Clock3,
  Ban,
  Trash2,
  Download,
  FileArchive,
  LoaderCircle,
  MoreHorizontal,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import {
  buildDatabaseDeploymentBackupDownloadPath,
  cancelDatabaseDeploymentBackupRestore,
  deleteDatabaseDeploymentBackupRun,
  restoreDatabaseDeploymentBackupRun,
} from "@/lib/database-deployment-client";
import {
  describeBackupSchedule,
  formatCountdown,
  formatElapsedTime,
  parseCron,
} from "@/lib/backup-utils";
import { DatabaseBackupRestoreConfirmModal } from "@/components/projects/DatabaseBackupRestoreConfirmModal";
import { typography } from "@/styles/typography";
import type {
  DatabaseDeploymentBackupRunRecord,
} from "@/types/database-deployment";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import { 
  loadDatabaseBackupSettings,
  backupSettingsLoadSucceeded,
  backupRunDeleted
} from "@/store/slices/database-backups-slice";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { translateNow } from "@/lib/i18n/dashboardCopy";

type DatabaseBackupCardProps = {
  deploymentId: string | null;
  refreshNonce?: number;
  pendingRun?: boolean;
  showSettingsSummary?: boolean;
  pageMode?: boolean;
  targetType?: "SINGLE" | "CLUSTER";
  onTriggerBackup?: () => void;
  isTriggering?: boolean;
};

type BrowserSaveFileHandle = {
  createWritable: () => Promise<{
    write: (data: Blob) => Promise<void>;
    close: () => Promise<void>;
  }>;
};

type BrowserSaveWindow = Window &
  typeof globalThis & {
    showSaveFilePicker?: (options?: {
      suggestedName?: string;
      types?: Array<{
        description: string;
        accept: Record<string, string[]>;
      }>;
    }) => Promise<BrowserSaveFileHandle>;
  };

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

function isActiveBackupRunStatus(status: string | null | undefined) {
  return ["RUNNING", "PENDING", "STARTING"].includes((status || "").trim().toUpperCase());
}

function resolveBackupDownloadFileName(
  contentDisposition: string | null,
  filePath: string | null,
  runId: string,
) {
  const utf8FileName = contentDisposition?.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
  if (utf8FileName) {
    return decodeURIComponent(utf8FileName.replace(/^"|"$/g, ""));
  }

  const quotedFileName = contentDisposition?.match(/filename="?([^";]+)"?/i)?.[1];
  if (quotedFileName) {
    return quotedFileName;
  }

  const pathFileName = filePath?.split(/[\\/]/).filter(Boolean).pop();
  return pathFileName || `backup-${runId}.archive`;
}

async function readDownloadError(response: Response) {
  try {
    const payload = await response.clone().json();
    if (typeof payload?.message === "string" && payload.message.trim()) {
      return payload.message;
    }
    if (typeof payload?.error === "string" && payload.error.trim()) {
      return payload.error;
    }
  } catch {
    // The download proxy can return plain text for backend errors.
  }

  const text = await response.text().catch(() => "");
  return text.trim() || `Download failed with status ${response.status}.`;
}

async function requestBackupSaveHandle(fileName: string) {
  const browserWindow = window as BrowserSaveWindow;

  if (!browserWindow.showSaveFilePicker) {
    return null;
  }

  return browserWindow.showSaveFilePicker({
    suggestedName: fileName,
    types: [
      {
        description: "Backup archive",
        accept: {
          "application/octet-stream": [
            ".archive",
            ".bak",
            ".dump",
            ".gz",
            ".sql",
            ".tar",
            ".zip",
          ],
        },
      },
    ],
  });
}

async function saveBackupBlob(
  blob: Blob,
  fileName: string,
  fileHandle: BrowserSaveFileHandle | null,
) {
  if (fileHandle) {
    const writable = await fileHandle.createWritable();
    await writable.write(blob);
    await writable.close();
    return;
  }

  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = fileName;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

function normalizeStatusTone(status: string | null | undefined) {
  switch ((status || "").trim().toUpperCase()) {
    case "SUCCEEDED":
    case "COMPLETED":
      return "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
    case "FAILED":
      return "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300";
    case "RUNNING":
      return "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300";
    default:
      return "a8s-glass-tray text-[var(--app-text-muted)]";
  }
}

function BackupRunRow({
  deploymentId,
  run,
  restoring,
  removing,
  cancellingRestore,
  onRestore,
  onCancelRestore,
  onRemove,
  targetType,
}: {
  deploymentId: string;
  run: DatabaseDeploymentBackupRunRecord;
  restoring: boolean;
  removing: boolean;
  cancellingRestore: boolean;
  onRestore: () => void;
  onCancelRestore: () => void;
  onRemove: () => void;
  targetType: "SINGLE" | "CLUSTER";
}) {
  const { t } = useDashboardI18n();
  const statusTone = normalizeStatusTone(run.status);
  const restoreStatus = (run.restoreStatus || "").trim().toUpperCase();
  const restoreTone = normalizeStatusTone(run.restoreStatus);
  const isRestoreRunning = restoreStatus === "RUNNING";
  const hasDownloadableArtifact = Boolean(run.filePath);
  const canDownload =
    run.status.toUpperCase() === "SUCCEEDED" && hasDownloadableArtifact;
  const [downloading, setDownloading] = useState(false);
  const canRestore =
    canDownload &&
    !downloading &&
    !restoring &&
    !removing &&
    !isRestoreRunning;
  const canRemove =
    !downloading &&
    !restoring &&
    !removing &&
    !cancellingRestore &&
    run.status.trim().toUpperCase() !== "RUNNING" &&
    !isRestoreRunning;
  const canCancelRestore =
    isRestoreRunning &&
    !downloading &&
    !removing &&
    !cancellingRestore;
  const actionBlocked =
    removing ||
    downloading ||
    cancellingRestore ||
    (restoring && restoreStatus !== "RUNNING");
  const showStatusBadge = !["SUCCEEDED", "COMPLETED"].includes(
    run.status.trim().toUpperCase(),
  );
  const showRestoreStatusBadge = isRestoreRunning;
  const showMessage =
    !["SUCCEEDED", "COMPLETED"].includes(run.status.trim().toUpperCase()) &&
    Boolean(run.message);
  const showRestoreMessage =
    Boolean(run.restoreMessage) &&
    ["RUNNING", "FAILED"].includes(restoreStatus);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const showDownloadAction = !isRestoreRunning && (canDownload || downloading);
  const showRestoreAction = !isRestoreRunning && (canRestore || restoring);
  const showCancelRestoreAction = isRestoreRunning || cancellingRestore;
  const showRemoveAction = !isRestoreRunning && (canRemove || removing);
  const hasRowActions =
    showDownloadAction ||
    showRestoreAction ||
    showCancelRestoreAction ||
    showRemoveAction;
  const downloadPath = buildDatabaseDeploymentBackupDownloadPath(
    deploymentId,
    run.id,
    targetType,
  );

  const handleDownload = useCallback(async () => {
    if (!canDownload || downloading) {
      return;
    }

    setMenuOpen(false);
    setDownloading(true);

    try {
      const fallbackFileName = resolveBackupDownloadFileName(
        null,
        run.filePath,
        run.id,
      );
      const fileHandle = await requestBackupSaveHandle(fallbackFileName);
      const response = await fetch(downloadPath, {
        credentials: "include",
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error(await readDownloadError(response));
      }

      const blob = await response.blob();
      const fileName = resolveBackupDownloadFileName(
        response.headers.get("content-disposition") ||
          response.headers.get("x-a8s-content-disposition"),
        run.filePath,
        run.id,
      );
      await saveBackupBlob(blob, fileName, fileHandle);
      toast.success(translateNow("Backup saved."));
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }
      const message =
        error instanceof Error ? error.message : "Could not download backup.";
      toast.error(message);
    } finally {
      setDownloading(false);
    }
  }, [canDownload, downloadPath, downloading, run.filePath, run.id]);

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
      className="a8s-glass-subcard rounded-xl grid gap-3 transition-all hover:border-[var(--app-border-strong)]"
      style={{
        padding: "14px",
      }}
    >

      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className="a8s-glass-elevated rounded-xl inline-flex items-center justify-center"
            style={{
              width: 36,
              height: 36,
              color: "var(--dashboard-accent)",
              flexShrink: 0,
            }}
          >
            <FileArchive size={17} />
          </span>
          <div className="grid min-w-0 gap-1.5">
          <div className="flex items-center gap-2">
            <strong
              style={{
                ...typography.bodyStrong,
                fontSize: 14,
                color: "var(--dashboard-text)",
              }}
            >
              {run.triggerType === "SCHEDULED" ? t("Scheduled backup") : t("Manual backup")}
            </strong>

            {showStatusBadge ? (
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 ${statusTone}`}
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                {run.status.trim().toUpperCase() === "RUNNING" && (
                  <LoaderCircle className="animate-spin" size={11} />
                )}
                {run.status.trim().toLowerCase().replace(/_/g, " ").split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")}
              </span>
            ) : null}
            {showRestoreStatusBadge ? (
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 ${restoreTone}`}
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                {t("Restoring…")}
              </span>
            ) : null}
          </div>
          <span
            style={{
              ...typography.bodySm,
              fontSize: 14,
              color: "var(--dashboard-muted)",
            }}
          >
            {formatTimestamp(run.startedAt)} · {formatFileSize(run.fileSizeBytes)}
          </span>

          <div className="flex flex-wrap gap-1.5">
            <span
              className={`a8s-glass-tray inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 ${
                hasDownloadableArtifact
                  ? "text-emerald-700 dark:text-emerald-300"
                  : "text-[var(--app-text-muted)]"
              }`}
              style={{
                ...typography.caption,
              }}
            >
              <Archive size={11} />
              {hasDownloadableArtifact ? t("Archive ready") : t("No archive")}
            </span>
            <span
              className="a8s-glass-tray inline-flex items-center gap-1 rounded-full px-2.5 py-0.5"
              style={{
                ...typography.caption,
                color: "var(--dashboard-muted)",
              }}
            >
              <Clock3 size={11} />
              {run.triggerType === "SCHEDULED" ? t("Scheduled") : t("Manual")}
            </span>
          </div>

          {showMessage ? (
            <span
              style={{
                ...typography.bodySm,
                fontSize: 14,
                opacity: 0.65,
                lineHeight: 1.5,
              }}
            >
              {t(run.message)}
            </span>
          ) : !hasDownloadableArtifact && run.status.toUpperCase() === "SUCCEEDED" ? (
            <span
              style={{
                ...typography.bodySm,
                fontSize: 14,
                opacity: 0.65,
                lineHeight: 1.5,
              }}
            >
              {t("This backup archive is no longer available.")}
            </span>
          ) : null}
          {showRestoreMessage ? (
            <span
              style={{
                ...typography.bodySm,
                fontSize: 14,
                opacity: 0.65,
                lineHeight: 1.5,
              }}
            >
              {t(run.restoreMessage)}
            </span>
          ) : null}
        </div>
        </div>

        {hasRowActions ? (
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
              disabled={actionBlocked}
              className="a8s-btn-glass inline-flex items-center justify-center"
              style={{
                width: 34,
                height: 34,
                borderRadius: 9999,
                cursor: actionBlocked ? "wait" : "pointer",
                opacity: actionBlocked ? 0.7 : 1,
              }}
            >
              {actionBlocked ? (
                <LoaderCircle className="animate-spin" size={14} />
              ) : (
                <MoreHorizontal size={14} />
              )}
            </button>

            {menuOpen ? (
              <div
                className="a8s-glass-panel rounded-2xl grid"
                style={{
                  position: "absolute",
                  top: "calc(100% + 8px)",
                  right: 0,
                  minWidth: 168,
                  padding: 6,
                  gap: 2,
                  zIndex: 50,
                }}
              >
                {showDownloadAction ? (
                  <button
                    type="button"
                    onClick={handleDownload}
                    disabled={!canDownload || downloading}
                    className="flex items-center gap-2 px-2.5 py-2 rounded-full transition-colors hover:bg-[var(--glass-tray-bg)]"
                    style={{
                      ...typography.bodySm,
                      fontSize: 15,
                      border: "none",
                      background: "transparent",
                      color: canDownload
                        ? "var(--app-text)"
                        : "var(--app-text-muted)",
                      cursor: canDownload && !downloading ? "pointer" : "not-allowed",
                      opacity: canDownload && !downloading ? 1 : 0.5,
                      textAlign: "left",
                    }}
                  >
                    {downloading ? (
                      <LoaderCircle className="animate-spin" size={14} />
                    ) : (
                      <Download size={14} />
                    )}
                    {downloading ? t("Downloading...") : t("Download")}
                  </button>
                ) : null}
                {showRestoreAction ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onRestore();
                    }}
                    disabled={!canRestore}
                    className="flex items-center gap-2 px-2.5 py-2 rounded-full transition-colors hover:bg-[var(--glass-tray-bg)]"
                    style={{
                      ...typography.bodySm,
                      fontSize: 15,
                      border: "none",
                      background: "transparent",
                      color: canRestore
                        ? "var(--app-text)"
                        : "var(--app-text-muted)",
                      cursor: canRestore ? "pointer" : "not-allowed",
                      opacity: canRestore ? 1 : 0.5,
                      textAlign: "left",
                    }}
                  >
                    <RotateCcw size={14} />
                    {t("Restore")}
                  </button>
                ) : null}
                {showCancelRestoreAction ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onCancelRestore();
                    }}
                    disabled={!canCancelRestore}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-full transition-colors hover:bg-[var(--glass-tray-bg)] ${
                      canCancelRestore
                        ? "text-amber-700 dark:text-amber-300"
                        : "text-[var(--app-text-muted)]"
                    }`}
                    style={{
                      ...typography.bodySm,
                      fontSize: 15,
                      border: "none",
                      background: "transparent",
                      cursor: canCancelRestore ? "pointer" : "not-allowed",
                      opacity: canCancelRestore ? 1 : 0.5,
                      textAlign: "left",
                    }}
                  >
                    {cancellingRestore ? (
                      <LoaderCircle className="animate-spin" size={14} />
                    ) : (
                      <Ban size={14} />
                    )}
                    {cancellingRestore ? t("Cancelling...") : t("Stop restore")}
                  </button>
                ) : null}
                {showRemoveAction ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onRemove();
                    }}
                    disabled={!canRemove}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-full transition-colors hover:bg-rose-500/10 ${
                      canRemove
                        ? "text-rose-700 dark:text-rose-300"
                        : "text-[var(--app-text-muted)]"
                    }`}
                    style={{
                      ...typography.bodySm,
                      fontSize: 15,
                      border: "none",
                      background: "transparent",
                      cursor: canRemove ? "pointer" : "not-allowed",
                      opacity: canRemove ? 1 : 0.5,
                      textAlign: "left",
                    }}
                  >
                    <Trash2 size={14} />
                    {t("Remove")}
                  </button>
                ) : null}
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
  targetType = "SINGLE",
  onTriggerBackup,
  isTriggering = false,
}: DatabaseBackupCardProps) {
  const { t } = useDashboardI18n();

  const dispatch = useAppDispatch();
  const settings = useAppSelector(state => state.databaseBackups.settingsByDeploymentId[deploymentId || ""] || null);
  const loading = useAppSelector(state => state.databaseBackups.loadingById[deploymentId || ""] || false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [restoringRunId, setRestoringRunId] = useState<string | null>(null);
  const [removingRunId, setRemovingRunId] = useState<string | null>(null);
  const [cancellingRestoreRunId, setCancellingRestoreRunId] = useState<string | null>(null);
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

  const nextScheduledAtValue = settings?.nextScheduledAt ?? null;

  const nextScheduledAt = useMemo(() => {
    if (!nextScheduledAtValue) {
      return null;
    }

    const parsed = new Date(nextScheduledAtValue);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }, [nextScheduledAtValue]);

  const scheduleSummary = useMemo(
    () => describeBackupSchedule(settings?.schedule, Boolean(settings?.enabled)),
    [settings?.enabled, settings?.schedule],
  );

  const hasRunningBackup = useMemo(
    () =>
      settings?.recentBackups.some(
        (run) => isActiveBackupRunStatus(run.status),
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

  // The backup runs on the cluster; ask until it is done.
  const waiting = hasRunningBackup || hasRunningRestore;
  useEffect(() => {
    if (!deploymentId || !waiting) return;
    const intervalId = window.setInterval(() => {
      void dispatch(loadDatabaseBackupSettings(deploymentId, { force: true, silent: true, targetType }));
    }, 5_000);
    return () => window.clearInterval(intervalId);
  }, [deploymentId, waiting, targetType, dispatch]);

  const nextScheduledCountdown = useMemo(
    () => {
      const parsed = parseCron(settings?.schedule);
      // Hide countdown if already running OR if manual
      if (hasRunningBackup || parsed.mode === "manual" || !settings?.enabled || !nextScheduledAt) {
        return null;
      }
      return formatCountdown(nextScheduledAt, now);
    },
    [nextScheduledAt, now, settings?.enabled, settings?.schedule, hasRunningBackup],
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

  const loadSettings = useCallback(
    async (
      activeDeploymentId: string,
      options?: {
        silent?: boolean;
        force?: boolean;
      },
    ) => {
      const result = await dispatch(loadDatabaseBackupSettings(activeDeploymentId, { 
        force: options?.force, 
        silent: options?.silent,
        targetType: targetType
      }));
      
      if (!result.ok) {
        if (!options?.silent) {
          setError(result.message || "Could not load backup history.");
        }
        return null;
      }
      
      return result.data;
    },
    [dispatch, targetType],
  );

  useEffect(() => {
    if (!deploymentId) {
      const handle = window.setTimeout(() => {
        setError(null);
      }, 0);
      return () => window.clearTimeout(handle);
    }

    const handle = window.setTimeout(() => {
      void loadSettings(deploymentId, { force: true });
    }, 0);
    return () => window.clearTimeout(handle);
  }, [deploymentId, refreshNonce, dispatch, loadSettings]);


  const visibleBackups = useMemo(
    () =>
      (settings?.recentBackups || [])
        .filter((run) => !isActiveBackupRunStatus(run.status))
        .slice(0, pageMode ? 100 : 5),
    [settings?.recentBackups, pageMode],
  );

  const showBackupProgress = pendingRun || hasRunningBackup;

  const isStarting = nextScheduledCountdown === "0s";

  const triggeredForDateRef = useRef<number | null>(null);

  const prevRunningBackupRef = useRef(hasRunningBackup);

  useEffect(() => {
    if (isStarting && nextScheduledAt) {
      triggeredForDateRef.current = nextScheduledAt.getTime();
    }

    if (!prevRunningBackupRef.current && hasRunningBackup) {
      if (triggeredForDateRef.current === nextScheduledAt?.getTime()) {
        toast.success(translateNow("Scheduled backup starting..."));
        triggeredForDateRef.current = null;
      }
    }
    prevRunningBackupRef.current = hasRunningBackup;
  }, [hasRunningBackup, isStarting, nextScheduledAt]);

  useEffect(() => {
    if (!deploymentId || (!hasRunningBackup && !hasRunningRestore && !isTriggering && !isStarting)) {
      return;
    }

    const intervalId = window.setInterval(() => {
      void loadSettings(deploymentId, { silent: true, force: true });
    }, 2000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [deploymentId, hasRunningBackup, hasRunningRestore, isTriggering, isStarting, loadSettings]);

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
      toast.error(translateNow("This backup is not available to restore anymore."));
      return;
    }

    if ((run.restoreStatus || "").trim().toUpperCase() === "RUNNING") {
      toast.error(translateNow("This backup is already being restored."));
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
      const latestResult = await dispatch(loadDatabaseBackupSettings(
        deploymentId,
        { force: true, silent: true }
      ));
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

      const result = await restoreDatabaseDeploymentBackupRun(deploymentId, runId, targetType);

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
    const toastId = toast.loading(translateNow("Removing backup..."));

    // Optimistic update
    const previousSettings = settings;
    dispatch(backupRunDeleted({ deploymentId, runId }));

    try {
      const result = await deleteDatabaseDeploymentBackupRun(deploymentId, runId, targetType);
      if (!result.ok) {
        toast.error(result.message || translateNow("Could not remove this backup."), { id: toastId });
        // Rollback on error
        if (previousSettings) {
          dispatch(backupSettingsLoadSucceeded({ deploymentId, settings: previousSettings }));
        }
        return;
      }

      toast.success(translateNow("Backup removed."), { id: toastId });
      // Full refresh just in case
      await loadSettings(deploymentId, { silent: true, force: true });
    } catch {
       toast.error(translateNow("An error occurred while removing the backup."), { id: toastId });
       if (previousSettings) {
         dispatch(backupSettingsLoadSucceeded({ deploymentId, settings: previousSettings }));
       }
    } finally {
      setRemovingRunId(null);
    }
  }

  async function handleCancelRestore(runId: string) {
    if (!deploymentId || cancellingRestoreRunId) {
      return;
    }

    setCancellingRestoreRunId(runId);
    const toastId = toast.loading(translateNow("Cancelling restore..."));

    try {
      const result = await cancelDatabaseDeploymentBackupRestore(deploymentId, runId, targetType);
      if (!result.ok) {
        toast.error(result.message || translateNow("Could not cancel this restore."), { id: toastId });
        return;
      }

      if (restoringRunId === runId) {
        restoreLockRef.current = false;
        setRestoringRunId(null);
        setRestoreModalState("error");
        setRestoreModalMessage(result.data?.message || "Restore cancelled.");
      }

      toast.success(result.data?.message || translateNow("Restore cancelled."), { id: toastId });
      await loadSettings(deploymentId, { silent: true, force: true });
    } catch {
      toast.error(translateNow("An error occurred while cancelling the restore."), { id: toastId });
    } finally {
      setCancellingRestoreRunId(null);
    }
  }

  useEffect(() => {
    if (!deploymentId || !restoringRunId || restoreModalState !== "loading") {
      return;
    }

    let cancelled = false;

    const pollRestoreStatus = async () => {
      const latestResult = await dispatch(loadDatabaseBackupSettings(deploymentId, { force: true, silent: true }));
      if (!latestResult.ok || !latestResult.data || cancelled) {
        return;
      }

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
  }, [deploymentId, restoringRunId, restoreModalState, dispatch]);

  return (
    <article
      className={
        pageMode
          ? "flex flex-col min-h-0"
          : "a8s-glass-card rounded-2xl flex flex-col min-h-0"
      }
      style={{
        flex: 1,
        gap: 12,
        padding: pageMode ? 0 : 20,
        height: "100%",
      }}
    >

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="grid gap-1">
          <div className="flex items-center gap-2">
            <h3
              className="type-body-strong m-0"
              style={{ color: "var(--dashboard-text)", fontSize: 14 }}
            >
              {t("Backup history")}
            </h3>
            {showBackupProgress && (
              <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-xl bg-[rgb(var(--primary-rgb)/0.12)] border border-[rgb(var(--primary-rgb)/0.28)]">
                <div className="w-1.5 h-1.5 rounded-full a8s-skeleton" />
                <span className="text-xs font-semibold text-[var(--primary)]">
                  {t("Live")}
                </span>
              </div>
            )}
          </div>
        </div>
        {onTriggerBackup && (
          <button 
            onClick={() => {
              if (!settings?.enabled) {
                toast.error(translateNow("Backups are not enabled for this deployment. Please enable them in the settings panel below."));
                return;
              }
              onTriggerBackup?.();
            }}
            disabled={isTriggering || pendingRun}
            className="a8s-btn-glass inline-flex h-9 items-center justify-center gap-2 no-underline px-3.5 disabled:opacity-55 disabled:cursor-not-allowed"
            style={{ ...typography.caption, fontSize: 14 }}
          >
            {isTriggering ? <LoaderCircle className="animate-spin" size={14} /> : <Download size={14} />}
            {t("Trigger Manual Backup")}
          </button>
        )}
      </div>


      {loading ? (
        <div
          className="a8s-glass-subcard rounded-xl flex items-center gap-2"
          style={{
            padding: "13px 14px",
            ...typography.bodySm,
            color: "var(--dashboard-muted)",
          }}
        >
          <LoaderCircle className="animate-spin" size={16} />
          {t("Loading backup history…")}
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
          {t("No live database deployment is available for backup.")}
        </p>
      ) : null}

      {error ? (
        <p
          className="text-rose-700 dark:text-rose-300"
          style={{
            ...typography.bodySm,
            margin: 0,
            lineHeight: 1.55,
          }}
        >
          {t(error)}
        </p>
      ) : null}

      {notice ? (
        <p
          className="text-emerald-700 dark:text-emerald-300"
          style={{
            ...typography.bodySm,
            margin: 0,
            lineHeight: 1.55,
          }}
        >
          {t(notice)}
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
                  className="a8s-glass-subcard rounded-xl grid gap-1"
                  style={{
                    flex: "1 0 220px",
                    minWidth: 220,
                    padding: "13px 14px",
                  }}
                >
                  <span
                    style={{
                      ...typography.caption,
                      color: "var(--dashboard-muted)",
                      letterSpacing: 0,
                    }}
                  >
                    {t(item.label)}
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

          <div className="flex-1 overflow-y-auto min-h-0 pr-1" style={{ flexBasis: 0, scrollbarWidth: "thin" }}>
            <div className="grid gap-3">
            {/* Running status labels removed in favor of direct history list updates */}

            {showBackupProgress && !hasRunningBackup ? (
              <span
                className="inline-flex items-center gap-2"
                style={{
                  ...typography.bodySm,
                  color: "var(--dashboard-muted)",
                }}
              >
                <LoaderCircle className="animate-spin" size={14} />
                {t("Starting backup…")}
              </span>
            ) : null}

            {showBackupProgress && hasRunningBackup ? (
              <div className="flex flex-col mb-4 p-3.5 rounded-xl border" style={{ borderColor: "rgb(var(--primary-rgb) / 0.34)", background: "rgb(var(--primary-rgb) / 0.08)" }}>
                <span className="text-sm font-medium text-(--dashboard-accent) mb-1.5 flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full a8s-skeleton" />
                  {t("Backup in progress")}
                </span>
                <span
                  className="text-xl font-semibold font-mono tracking-tight"
                  style={{ color: "var(--dashboard-accent)" }}
                >
                  {formatElapsedTime(new Date(settings?.recentBackups?.[0]?.startedAt || now.getTime()), now) || "..."}
                </span>
              </div>
            ) : null}

            {visibleBackups.length ? (
              visibleBackups.map((run) => (
                <BackupRunRow
                  key={run.id}
                  deploymentId={deploymentId}
                  run={run}
                  targetType={targetType}
                  restoring={restoringRunId === run.id}
                  removing={removingRunId === run.id}
                  cancellingRestore={cancellingRestoreRunId === run.id}
                  onRestore={() => handleRequestRestore(run)}
                  onCancelRestore={() => void handleCancelRestore(run.id)}
                  onRemove={() => void handleRemove(run.id)}
                />
              ))
            ) : (
              <p
                className="a8s-glass-subcard rounded-xl"
                style={{
                  ...typography.bodySm,
                  margin: 0,
                  padding: "13px 14px",
                  color: "var(--dashboard-muted)",
                  lineHeight: 1.55,
                }}
              >
                {showBackupProgress
                  ? t("Backup history will appear here when the current backup finishes.")
                  : t("No backups yet.")}
              </p>
            )}
            </div>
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
          onDismiss={() => {
            setRestoreTarget(null);
          }}
          onConfirm={() => void handleRestore(restoreTarget.id)}
        />
      ) : null}
    </article>
  );
}
