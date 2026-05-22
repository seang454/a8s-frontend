"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Archive,
  CalendarClock,
  ChevronDown,
  ChevronRight,
  Clock,
  HardDrive,
  LoaderCircle,
  Save,
  ShieldCheck,
} from "lucide-react";
import {
  updateDatabaseDeploymentBackupSettings,
} from "@/lib/database-deployment-client";
import {
  parseCron,
  type ScheduleMode,
} from "@/lib/backup-utils";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import { 
  loadDatabaseBackupSettings,
  backupSettingsLoadSucceeded
} from "@/store/slices/database-backups-slice";
import { toast } from "sonner";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

type DatabaseBackupSettingsPanelProps = {
  deploymentId: string;
  targetType?: "SINGLE" | "CLUSTER";
};

function buildCron({
  enabled,
  mode,
  interval,
  time,
  weekday,
}: {
  enabled: boolean;
  mode: ScheduleMode;
  interval: string;
  time: string;
  weekday: string;
}) {
  if (!enabled || mode === "manual") {
    return null;
  }

  const [hourValue, minuteValue] = time.split(":");
  const hour = Number.isFinite(Number(hourValue))
    ? Math.min(23, Math.max(0, Number(hourValue)))
    : 2;
  const minute = Number.isFinite(Number(minuteValue))
    ? Math.min(59, Math.max(0, Number(minuteValue)))
    : 0;
  const safeInterval = Math.min(31, Math.max(1, Number(interval) || 1));
  const safeWeekday = Math.min(6, Math.max(0, Number(weekday) || 0));

  if (mode === "minutely") {
    return `*/${safeInterval} * * * *`;
  }

  if (mode === "hourly") {
    return `0 */${safeInterval} * * *`;
  }

  if (mode === "daily") {
    return `${minute} ${hour} */${safeInterval} * *`;
  }

  return `${minute} ${hour} * * ${safeWeekday}`;
}

const weekdayOptions = [
  { value: "0", label: "Sunday" },
  { value: "1", label: "Monday" },
  { value: "2", label: "Tuesday" },
  { value: "3", label: "Wednesday" },
  { value: "4", label: "Thursday" },
  { value: "5", label: "Friday" },
  { value: "6", label: "Saturday" },
];

function fieldStyle() {
  return {
    ...typography.bodySm,
    minHeight: 42,
    padding: "0 12px",
    borderRadius: borderRadius.lg,
    border: "1px solid var(--dashboard-border)",
    background: "var(--dashboard-panel-soft)",
    color: "var(--dashboard-text)",
    outline: "none",
  } as const;
}

export function DatabaseBackupSettingsPanel({
  deploymentId,
  targetType = "SINGLE",
}: DatabaseBackupSettingsPanelProps) {
  const dispatch = useAppDispatch();
  const settings = useAppSelector(state => state.databaseBackups.settingsByDeploymentId[deploymentId] || null);
  const loading = useAppSelector(state => state.databaseBackups.loadingById[deploymentId] || false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [storageProvider, setStorageProvider] = useState<"local" | "s3" | "gcs" | "azure" | "minio">("local");
  const [storageTarget, setStorageTarget] = useState(".a8s-backups");
  const [credentialSecret, setCredentialSecret] = useState("");
  const [retentionPolicy, setRetentionPolicy] = useState("5");
  const [scheduleMode, setScheduleMode] = useState<ScheduleMode>("manual");
  const [scheduleInterval, setScheduleInterval] = useState("1");
  const [scheduleTime, setScheduleTime] = useState("02:00");
  const [scheduleWeekday, setScheduleWeekday] = useState("1");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const nextScheduledAtRaw = settings?.nextScheduledAt;
  const nextScheduledAtDate = useMemo(() => {
    return nextScheduledAtRaw ? new Date(nextScheduledAtRaw) : null;
  }, [nextScheduledAtRaw]);

  // Auto-refresh when countdown reaches zero
  useEffect(() => {
    if (!enabled || !nextScheduledAtDate || loading || saving) return;

    const diff = nextScheduledAtDate.getTime() - now.getTime();
    // If we've passed the scheduled time, refresh to get the next one
    if (diff <= 0 && diff > -10000) { 
      dispatch(loadDatabaseBackupSettings(deploymentId, { force: true, silent: true, targetType }));
    }
  }, [now, nextScheduledAtDate, enabled, loading, saving, dispatch, deploymentId, targetType]);



  useEffect(() => {
    let active = true;

    async function load() {
      setError(null);
      const result = await dispatch(loadDatabaseBackupSettings(deploymentId, { targetType }));
      if (!active) return;
      
      if (!result.ok || !result.data) {
        setError(result.message || "Could not load backup settings.");
        return;
      }

      const data = result.data;
      const parsed = parseCron(data.schedule);
      setEnabled(Boolean(data.enabled));
      
      const dest = data.destinationPath || ".a8s-backups";
      if (dest.startsWith("s3://")) {
        setStorageProvider("s3");
        setStorageTarget(dest.substring(5));
      } else if (dest.startsWith("gs://")) {
        setStorageProvider("gcs");
        setStorageTarget(dest.substring(5));
      } else if (dest.startsWith("azure://")) {
        setStorageProvider("azure");
        setStorageTarget(dest.substring(8));
      } else if (dest.startsWith("minio://")) {
        setStorageProvider("minio");
        setStorageTarget(dest.substring(8));
      } else {
        setStorageProvider("local");
        setStorageTarget(dest);
      }

      setCredentialSecret(data.credentialSecret || "");
      setRetentionPolicy(data.retentionPolicy || "5");
      setScheduleMode(parsed.mode);
      setScheduleInterval(parsed.interval);
      setScheduleTime(parsed.time);
      setScheduleWeekday(parsed.weekday);
    }
    
    load();
    return () => { active = false; };
  }, [deploymentId, dispatch, targetType]);

  const nextRun = useMemo(() => {
    if (!enabled) return null;
    return nextScheduledAtDate;
  }, [enabled, nextScheduledAtDate]);

  const generatedCron = useMemo(
    () =>
      buildCron({
        enabled,
        mode: scheduleMode,
        interval: scheduleInterval,
        time: scheduleTime,
        weekday: scheduleWeekday,
      }),
    [enabled, scheduleInterval, scheduleMode, scheduleTime, scheduleWeekday],
  );

  const countdown = useMemo(() => {
    if (!nextRun) return null;
    const diff = nextRun.getTime() - now.getTime();
    if (diff <= 0) return "Starting...";
    
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

    const parts = [];
    if (hours > 0) parts.push(`${hours}h`);
    if (minutes > 0 || hours > 0) parts.push(`${minutes}m`);
    parts.push(`${seconds}s`);
    return parts.join(" ");
  }, [nextRun, now]);

  async function handleSave() {
    setSaving(true);
    setError(null);

    let computedDest = storageTarget;
    if (storageProvider === "s3") computedDest = "s3://" + storageTarget;
    else if (storageProvider === "gcs") computedDest = "gs://" + storageTarget;
    else if (storageProvider === "azure") computedDest = "azure://" + storageTarget;
    else if (storageProvider === "minio") computedDest = "minio://" + storageTarget;

    const result = await updateDatabaseDeploymentBackupSettings(
      deploymentId,
      {
        enabled,
        destinationPath: computedDest,
        credentialSecret: credentialSecret.trim(),
        retentionPolicy,
        schedule: generatedCron ?? "",
      },
      targetType,
    );

    setSaving(false);
    if (!result.ok || !result.data) {
      setError(result.message || "Could not save backup settings.");
      return;
    }

    toast.success("Backup settings saved.");
    
    // Update Redux store immediately with the result from the backend
    dispatch(backupSettingsLoadSucceeded({ 
      deploymentId, 
      settings: result.data 
    }));

    const data = result.data;
    const parsed = parseCron(data.schedule);
    setEnabled(Boolean(data.enabled));
    
    const dest = data.destinationPath || ".a8s-backups";
    if (dest.startsWith("s3://")) {
      setStorageProvider("s3");
      setStorageTarget(dest.substring(5));
    } else if (dest.startsWith("gs://")) {
      setStorageProvider("gcs");
      setStorageTarget(dest.substring(5));
    } else if (dest.startsWith("azure://")) {
      setStorageProvider("azure");
      setStorageTarget(dest.substring(8));
    } else if (dest.startsWith("minio://")) {
      setStorageProvider("minio");
      setStorageTarget(dest.substring(8));
    } else {
      setStorageProvider("local");
      setStorageTarget(dest);
    }

    setCredentialSecret(data.credentialSecret || "");
    setRetentionPolicy(data.retentionPolicy || "5");
    setScheduleMode(parsed.mode);
    setScheduleInterval(parsed.interval);
    setScheduleTime(parsed.time);
    setScheduleWeekday(parsed.weekday);
  }

  return (
    <div
      className="grid gap-4"
      style={{
        padding: "16px",
        borderRadius: borderRadius.xl,
        border: "1px solid var(--dashboard-border)",
        background:
          "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 95%, white 5%) 0%, var(--dashboard-panel-soft) 100%)",
      }}
    >
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="grid gap-1">
          <h3 className="m-0" style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}>
            Backup settings
          </h3>
          <p style={{ ...typography.bodySm, margin: 0, color: "var(--dashboard-muted)" }}>
            Configure retention and automatic backups here. The cron is generated for you.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={loading || saving}
          style={{
            ...typography.bodySm,
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "10px 14px",
            borderRadius: borderRadius.lg,
            border: "1px solid var(--dashboard-border)",
            background:
              "color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent)",
            color: "var(--dashboard-text)",
            cursor: loading || saving ? "not-allowed" : "pointer",
            opacity: loading || saving ? 0.6 : 1,
          }}
        >
          {saving ? <LoaderCircle className="animate-spin" size={14} /> : <Save size={14} />}
          Save
        </button>
      </div>

      {loading ? (
        <div className="flex items-center gap-2" style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}>
          <LoaderCircle className="animate-spin" size={16} />
          Loading backup settings…
        </div>
      ) : null}

      {error ? (
        <span style={{ ...typography.bodySm, color: "var(--dashboard-danger)" }}>
          {error}
        </span>
      ) : null}


      {!loading ? (
        <>
          <div
            className="grid gap-3"
            style={{
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
            }}
          >
            <label className="grid gap-1.5">
              <span className="inline-flex items-center gap-2" style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                <ShieldCheck size={14} />
                Backup enabled
              </span>
              <button
                type="button"
                onClick={() => setEnabled((current) => !current)}
                style={{
                  ...typography.bodySm,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  padding: "12px 14px",
                  borderRadius: borderRadius.lg,
                  border: "1px solid var(--dashboard-border)",
                  background: "var(--dashboard-panel-soft)",
                  color: "var(--dashboard-text)",
                  cursor: "pointer",
                }}
              >
                <span>{enabled ? "Enabled" : "Disabled"}</span>
                <span
                  style={{
                    width: 34,
                    height: 20,
                    borderRadius: borderRadius.pill,
                    background: enabled
                      ? "var(--dashboard-accent)"
                      : "color-mix(in srgb, var(--dashboard-muted) 35%, transparent)",
                    position: "relative",
                    transition: "background 160ms ease",
                  }}
                >
                  <span
                    style={{
                      position: "absolute",
                      top: 2,
                      left: enabled ? 16 : 2,
                      width: 16,
                      height: 16,
                      borderRadius: "999px",
                      background: "white",
                      transition: "left 160ms ease",
                    }}
                  />
                </span>
              </button>
            </label>

            <label className="grid gap-1.5">
              <span className="inline-flex items-center gap-2" style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                <CalendarClock size={14} />
                Schedule mode
              </span>
              <select
                value={scheduleMode}
                onChange={(event) => setScheduleMode(event.target.value as ScheduleMode)}
                style={fieldStyle()}
              >
                <option value="manual">Manual only</option>
                <option value="minutely">Every N minutes</option>
                <option value="hourly">Every N hours</option>
                <option value="daily">Every N days</option>
                <option value="weekly">Every week</option>
              </select>
            </label>

            {(scheduleMode === "minutely" || scheduleMode === "hourly" || scheduleMode === "daily") ? (
              <label className="grid gap-1.5">
                <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                  {scheduleMode === "minutely" ? "Run every N minutes" : scheduleMode === "hourly" ? "Run every N hours" : "Run every N days"}
                </span>
                <input
                  type="number"
                  min={1}
                  max={scheduleMode === "minutely" ? 59 : scheduleMode === "hourly" ? 23 : 31}
                  value={scheduleInterval}
                  onChange={(event) => setScheduleInterval(event.target.value)}
                  style={fieldStyle()}
                />
              </label>
            ) : null}

            {(scheduleMode === "daily" || scheduleMode === "weekly") ? (
              <label className="grid gap-1.5">
                <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                  Backup time
                </span>
                <input
                  type="time"
                  value={scheduleTime}
                  onChange={(event) => setScheduleTime(event.target.value)}
                  style={fieldStyle()}
                />
              </label>
            ) : null}

            {scheduleMode === "weekly" ? (
              <label className="grid gap-1.5">
                <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                  Weekday
                </span>
                <select
                  value={scheduleWeekday}
                  onChange={(event) => setScheduleWeekday(event.target.value)}
                  style={fieldStyle()}
                >
                  {weekdayOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
          </div>

          {enabled && scheduleMode !== "manual" ? (
            <div
              className="flex items-center justify-between p-3"
              style={{
                borderRadius: borderRadius.lg,
                border: "1px solid var(--dashboard-border)",
                background: "color-mix(in srgb, var(--dashboard-panel-soft) 40%, transparent)",
              }}
            >
              <div className="grid gap-0.5">
                <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                  Next scheduled backup
                </span>
                <span style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}>
                  {nextRun ? nextRun.toLocaleString([], {
                    month: "short",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                  }) : "Not scheduled"}
                </span>
              </div>
              <div className="grid gap-0.5 text-right">
                <span className="flex items-center justify-end gap-1.5" style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                  <Clock size={12} />
                  Starting in
                </span>
                <span style={{ ...typography.bodyStrong, color: "var(--dashboard-accent)" }}>
                  {countdown || "--"}
                </span>
              </div>
            </div>
          ) : null}

          <div className="pt-2">
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              style={{
                ...typography.caption,
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                color: "var(--dashboard-muted)",
                background: "none",
                border: "none",
                cursor: "pointer",
                padding: 0,
              }}
            >
              {showAdvanced ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              Advanced settings
            </button>
          </div>

          {showAdvanced ? (
            <div
              className="grid gap-4 p-4 animate-in fade-in duration-300"
              style={{
                borderRadius: borderRadius.lg,
                background: "color-mix(in srgb, var(--dashboard-panel-soft) 50%, transparent)",
                border: "1px solid var(--dashboard-border)",
              }}
            >
              <div className="grid gap-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="grid gap-1.5">
                    <span className="inline-flex items-center gap-2" style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                      <HardDrive size={14} />
                      Storage Provider
                    </span>
                    <select
                      value={storageProvider}
                      onChange={(e) => {
                        const nextProvider = e.target.value as "local" | "s3" | "gcs" | "azure" | "minio";
                        setStorageProvider(nextProvider);
                        // Set reasonable default target if changing provider
                        if (storageTarget === ".a8s-backups" || storageTarget === "") {
                          if (nextProvider === "local") setStorageTarget(".a8s-backups");
                          else if (nextProvider === "s3") setStorageTarget("my-s3-bucket/backups");
                          else if (nextProvider === "gcs") setStorageTarget("my-gcs-bucket/backups");
                          else if (nextProvider === "azure") setStorageTarget("my-container/backups");
                          else if (nextProvider === "minio") setStorageTarget("minio-bucket/backups");
                        }
                      }}
                      style={fieldStyle()}
                    >
                      <option value="local">Local Filesystem / PV</option>
                      <option value="s3">Amazon S3</option>
                      <option value="gcs">Google Cloud Storage (GCS)</option>
                      <option value="azure">Azure Blob Storage</option>
                      <option value="minio">MinIO (S3 Compatible)</option>
                    </select>
                  </label>

                  <label className="grid gap-1.5">
                    <span className="inline-flex items-center gap-2" style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                      <Archive size={14} />
                      Retention Policy (Count)
                    </span>
                    <input
                      type="number"
                      min={1}
                      value={retentionPolicy}
                      onChange={(event) => setRetentionPolicy(event.target.value)}
                      style={fieldStyle()}
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="grid gap-1.5">
                    <span className="inline-flex items-center gap-2" style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                      <HardDrive size={14} />
                      {storageProvider === "local" ? "Local Backup Path" : `${storageProvider === "s3" ? "S3" : storageProvider === "gcs" ? "GCS" : storageProvider === "azure" ? "Azure" : "MinIO"} Bucket / Container Name`}
                    </span>
                    <input
                      value={storageTarget}
                      onChange={(event) => setStorageTarget(event.target.value)}
                      placeholder={
                        storageProvider === "local" ? ".a8s-backups" : "my-bucket-name/prefix"
                      }
                      style={fieldStyle()}
                    />
                  </label>

                  {storageProvider !== "local" && (
                    <label className="grid gap-1.5 animate-in fade-in slide-in-from-top-1 duration-200">
                      <span className="inline-flex items-center gap-2" style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                        <ShieldCheck size={14} />
                        Secret Name (Credentials)
                      </span>
                      <input
                        value={credentialSecret}
                        onChange={(event) => setCredentialSecret(event.target.value)}
                        placeholder={`${storageProvider}-credentials-secret`}
                        style={fieldStyle()}
                      />
                    </label>
                  )}
                </div>

                {storageProvider !== "local" && (
                  <div 
                    className="p-3 rounded-lg border border-dashed border-white/10"
                    style={{ background: "rgba(255, 255, 255, 0.02)" }}
                  >
                    <span className="block text-xs font-semibold mb-1" style={{ color: "var(--dashboard-text)" }}>
                      Recommended Credentials for {
                        storageProvider === "s3" ? "Amazon S3" :
                        storageProvider === "gcs" ? "Google Cloud Storage" :
                        storageProvider === "azure" ? "Azure Blob Storage" : "MinIO"
                      }:
                    </span>
                    <p className="text-[10.5px] leading-relaxed m-0" style={{ color: "var(--dashboard-muted)" }}>
                      {storageProvider === "s3" && "Create a Kubernetes secret containing AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, and AWS_DEFAULT_REGION."}
                      {storageProvider === "gcs" && "Create a Kubernetes secret containing GCP_SERVICE_ACCOUNT_KEY (JSON service account credential)."}
                      {storageProvider === "azure" && "Create a Kubernetes secret containing AZURE_STORAGE_ACCOUNT, AZURE_STORAGE_KEY."}
                      {storageProvider === "minio" && "Create a Kubernetes secret containing MINIO_ENDPOINT, MINIO_ACCESS_KEY, MINIO_SECRET_KEY."}
                    </p>
                  </div>
                )}
              </div>

              <div
                className="grid gap-1.5"
                style={{
                  padding: "12px 14px",
                  borderRadius: borderRadius.lg,
                  border: "1px solid var(--dashboard-border)",
                  background: "var(--dashboard-panel-soft)",
                }}
              >
                <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                  Generated cron
                </span>
                <strong style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}>
                  {generatedCron || "No automatic schedule"}
                </strong>
              </div>
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
