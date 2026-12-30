"use client";

import { useEffect, useMemo, useState } from "react";
import { SearchableSelect } from "@/components/ui/SearchableSelect";
import {
  CalendarClock,
  ChevronDown,
  ChevronRight,
  Clock,
  LoaderCircle,
  Save,
  ShieldCheck,
} from "lucide-react";
import {
  updateDatabaseDeploymentBackupSettings,
} from "@/lib/database-deployment-client";
import {
  calculateNextRun,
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
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { translateNow } from "@/lib/i18n/dashboardCopy";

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
  const safeInterval = clampScheduleInterval(mode, interval);

  if (mode === "minutely") {
    return `*/${safeInterval} * * * *`;
  }

  if (mode === "hourly") {
    return `0 */${safeInterval} * * *`;
  }

  if (mode === "daily") {
    return `${minute} ${hour} */${safeInterval} * *`;
  }

  return `${minute} ${hour} * * ${Math.min(6, Math.max(0, Number(weekday) || 0))}`;
}

function fieldStyle() {
  return {
    ...typography.bodySm,
    minHeight: 42,
    padding: "0 12px",
    outline: "none",
  } as const;
}

function clampScheduleInterval(mode: ScheduleMode, interval: string) {
  const max = mode === "minutely" ? 59 : mode === "hourly" ? 23 : 31;
  return Math.min(max, Math.max(1, Number(interval) || 1));
}

function scheduleUnitLabel(mode: ScheduleMode, interval: string) {
  const count = clampScheduleInterval(mode, interval);

  if (mode === "minutely") {
    return count === 1 ? "minute" : "minutes";
  }

  if (mode === "hourly") {
    return count === 1 ? "hour" : "hours";
  }

  return count === 1 ? "day" : "days";
}

function buildRelativeNextRun(mode: ScheduleMode, interval: string, base: Date) {
  if (mode === "manual") {
    return null;
  }

  const next = new Date(base);
  const count = clampScheduleInterval(mode, interval);

  if (mode === "minutely") {
    next.setMinutes(next.getMinutes() + count);
  } else if (mode === "hourly") {
    next.setHours(next.getHours() + count);
  } else {
    next.setDate(next.getDate() + count);
  }

  return next;
}

function buildNextIntervalRunAfter(mode: ScheduleMode, interval: string, base: Date, now: Date) {
  let next = buildRelativeNextRun(mode, interval, base);

  while (next && next.getTime() <= now.getTime()) {
    next = buildRelativeNextRun(mode, interval, next);
  }

  return next;
}

function formatSchedulerStartTime(value: Date | null) {
  if (!value) {
    return "Not scheduled";
  }

  const today = new Date();
  const time = value.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });

  if (value.toDateString() === today.toDateString()) {
    return `Today at ${time}`;
  }

  return value.toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function dateInputValue(value: Date) {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function timeInputValue(value: Date) {
  return `${String(value.getHours()).padStart(2, "0")}:${String(value.getMinutes()).padStart(2, "0")}`;
}

function parseLocalStartAt(dateValue: string, timeValue: string) {
  const [year, month, day] = dateValue.split("-").map(Number);
  const [hour, minute] = timeValue.split(":").map(Number);

  if (
    !Number.isFinite(year) ||
    !Number.isFinite(month) ||
    !Number.isFinite(day) ||
    !Number.isFinite(hour) ||
    !Number.isFinite(minute)
  ) {
    return null;
  }

  return new Date(year, month - 1, day, hour, minute, 0, 0);
}

export function DatabaseBackupSettingsPanel({
  deploymentId,
  targetType = "SINGLE",
}: DatabaseBackupSettingsPanelProps) {
  const { t } = useDashboardI18n();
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
  const [customStartEnabled, setCustomStartEnabled] = useState(false);
  const [customStartDate, setCustomStartDate] = useState(() => dateInputValue(new Date()));
  const [customStartTime, setCustomStartTime] = useState(() => timeInputValue(buildRelativeNextRun("minutely", "1", new Date()) ?? new Date()));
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
      setScheduleMode(parsed.mode === "weekly" ? "daily" : parsed.mode);
      setScheduleInterval(parsed.mode === "weekly" ? "7" : parsed.interval);
      setScheduleTime(parsed.time);
      setScheduleWeekday(parsed.weekday);

      if (data.scheduleStartAt) {
        const startAt = new Date(data.scheduleStartAt);
        setCustomStartEnabled(true);
        setCustomStartDate(dateInputValue(startAt));
        setCustomStartTime(timeInputValue(startAt));
      } else {
        setCustomStartEnabled(false);
      }
    }
    
    load();
    return () => { active = false; };
  }, [deploymentId, dispatch, targetType]);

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

  const nextRunPreview = useMemo((): { target: Date | null; phase: "start" | "backup" } | null => {
    if (!enabled || scheduleMode === "manual") return null;
    const customStartAt = customStartEnabled
      ? parseLocalStartAt(customStartDate, customStartTime)
      : null;

    if (customStartAt && customStartAt.getTime() > now.getTime()) {
      return {
        target: customStartAt,
        phase: "start",
      };
    }

    if (customStartAt) {
      const backendNextRun =
        nextScheduledAtDate && nextScheduledAtDate.getTime() > now.getTime()
          ? nextScheduledAtDate
          : null;

      return {
        target:
          backendNextRun ??
          buildNextIntervalRunAfter(scheduleMode, scheduleInterval, customStartAt, now),
        phase: "backup",
      };
    }

    if (customStartEnabled) {
      return {
        target: null,
        phase: "start",
      };
    }

    if (settings?.enabled === enabled && settings?.schedule === generatedCron) {
      return {
        target: nextScheduledAtDate,
        phase: "backup",
      };
    }

    return {
      target: calculateNextRun(scheduleMode, scheduleInterval, scheduleTime, scheduleWeekday),
      phase: "backup",
    };
  }, [
    enabled,
    generatedCron,
    nextScheduledAtDate,
    now,
    customStartDate,
    customStartEnabled,
    customStartTime,
    scheduleInterval,
    scheduleMode,
    scheduleTime,
    scheduleWeekday,
    settings?.enabled,
    settings?.schedule,
  ]);
  const nextRun = nextRunPreview?.target ?? null;
  const countdownLabel = nextRunPreview?.phase === "start" ? "Starting in" : "Backup in";
  const scheduledTimeLabel = nextRunPreview?.phase === "start" ? "Scheduler starts" : "Next backup";

  const customStartAt = useMemo(
    () => customStartEnabled ? parseLocalStartAt(customStartDate, customStartTime) : null,
    [customStartDate, customStartEnabled, customStartTime],
  );
  const customStartIsPast = Boolean(
    customStartAt && customStartAt.getTime() <= now.getTime(),
  );

  const countdown = useMemo(() => {
    if (!nextRun) return null;
    const diff = nextRun.getTime() - now.getTime();
    if (diff <= 0) return "0s";
    
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

    const parts = [];
    if (hours > 0) parts.push(`${hours}h`);
    if (minutes > 0 || hours > 0) parts.push(`${minutes}m`);
    parts.push(`${seconds}s`);
    return parts.join(" ");
  }, [nextRun, now]);

  // The switch and the mode say the same thing, so they always change together.
  function chooseMode(mode: ScheduleMode) {
    setScheduleMode(mode);
    setEnabled(mode !== "manual");
    if (mode === "minutely" && Number(scheduleInterval) < 5) setScheduleInterval("30");
    if (mode !== "minutely" && scheduleMode === "minutely") setScheduleInterval("1");
  }

  async function handleSave() {
    setSaving(true);
    setError(null);

    if (enabled && scheduleMode !== "manual" && customStartIsPast) {
      setSaving(false);
      setError("Choose a scheduler start time in the future.");
      return;
    }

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
        scheduleStartAt:
          enabled && scheduleMode !== "manual" && customStartAt
            ? customStartAt.toISOString()
            : null,
      },
      targetType,
    );

    setSaving(false);
    if (!result.ok || !result.data) {
      setError(result.message || "Could not save backup settings.");
      return;
    }

    toast.success(translateNow("Backup settings saved."));
    
    // Update Redux store immediately with the result from the backend
    dispatch(backupSettingsLoadSucceeded({ 
      deploymentId, 
      settings: result.data 
    }));

    const data = result.data;
    const parsed = parseCron(data.schedule);
    setEnabled(Boolean(data.enabled));
    
    if (data.scheduleStartAt) {
      const startAt = new Date(data.scheduleStartAt);
      setCustomStartEnabled(true);
      setCustomStartDate(dateInputValue(startAt));
      setCustomStartTime(timeInputValue(startAt));
    } else {
      setCustomStartEnabled(false);
    }
    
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
    setScheduleMode(parsed.mode === "weekly" ? "daily" : parsed.mode);
    setScheduleInterval(parsed.mode === "weekly" ? "7" : parsed.interval);
    setScheduleTime(parsed.time);
    setScheduleWeekday(parsed.weekday);
  }

  return (
    <div
      className="a8s-glass-card rounded-2xl grid gap-4"
      style={{
        padding: "20px",
      }}
    >
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="grid gap-1">
          <h3 className="m-0" style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}>
            {t("Backup settings")}
          </h3>
          <p style={{ ...typography.bodySm, margin: 0, color: "var(--dashboard-muted)" }}>
            {t("Choose a backup interval and optionally set the first start time.")}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={loading || saving}
          className="a8s-btn-primary inline-flex items-center gap-2 disabled:opacity-55 disabled:cursor-not-allowed"
          style={{
            ...typography.bodySm,
            padding: "9px 16px",
          }}
        >
          {saving ? <LoaderCircle className="animate-spin" size={14} /> : <Save size={14} />}
          {t("Save")}
        </button>
      </div>

      {loading ? (
        <div className="flex items-center gap-2" style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}>
          <LoaderCircle className="animate-spin" size={16} />
          {t("Loading backup settings…")}
        </div>
      ) : null}

      {error ? (
        <span className="text-rose-700 dark:text-rose-300" style={{ ...typography.bodySm }}>
          {t(error)}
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
                {t("Scheduled backups")}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={enabled}
                aria-label={t("Scheduled backups")}
                onClick={() => chooseMode(enabled ? "manual" : "daily")}
                className="a8s-glass-subcard rounded-full flex items-center justify-between gap-3 transition-colors hover:border-[var(--app-border-strong)]"
                style={{
                  ...typography.bodySm,
                  minHeight: 42,
                  padding: "0 14px",
                  color: "var(--app-text)",
                  cursor: "pointer",
                }}
              >
                <span>{enabled ? t("On") : t("Off")}</span>
                <span
                  style={{
                    width: 34,
                    height: 20,
                    borderRadius: borderRadius.pill,
                    background: enabled
                      ? "var(--dashboard-accent)"
                      : "color-mix(in srgb, var(--dashboard-muted) 35%, transparent)",
                    position: "relative",
                    transition: "background 180ms ease-out",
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
                      transition: "left 180ms ease-out",
                    }}
                  />
                </span>
              </button>
            </label>

            <label className="grid gap-1.5">
              <span className="inline-flex items-center gap-2" style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                <CalendarClock size={14} />
                {t("Schedule mode")}
              </span>
              <SearchableSelect
                value={scheduleMode}
                onChange={(val) => chooseMode(val as ScheduleMode)}
                searchable={false}
                options={[
                  { value: "manual", label: "Manual only" },
                  { value: "minutely", label: "Backup every N minutes" },
                  { value: "hourly", label: "Backup every N hours" },
                  { value: "daily", label: "Backup every N days" },
                ]}
              />
            </label>

            {(scheduleMode === "minutely" || scheduleMode === "hourly" || scheduleMode === "daily") ? (
              <label className="grid gap-1.5">
                <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                  {t("Backup every N")}{" "}{t(scheduleUnitLabel(scheduleMode, "2"))}
                </span>
                <input
                  type="number"
                  min={scheduleMode === "minutely" ? 5 : 1}
                  max={scheduleMode === "minutely" ? 59 : scheduleMode === "hourly" ? 23 : 31}
                  value={scheduleInterval}
                  onChange={(event) => setScheduleInterval(event.target.value)}
                  className="a8s-form-input"
                  style={fieldStyle()}
                />
              </label>
            ) : null}

            {scheduleMode === "daily" ? (
              <label className="grid gap-1.5">
                <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>{t("Time of the backup")}</span>
                <input
                  type="time"
                  value={scheduleTime}
                  onChange={(event) => setScheduleTime(event.target.value || "02:00")}
                  className="a8s-form-input"
                  style={fieldStyle()}
                />
              </label>
            ) : null}

          </div>

          {enabled && scheduleMode !== "manual" ? (
            <div className="grid gap-2">
              <button
                type="button"
                onClick={() => setShowAdvanced((current) => !current)}
                style={{
                  ...typography.caption,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  width: "fit-content",
                  color: "var(--dashboard-muted)",
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  padding: 0,
                }}
              >
                {showAdvanced ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                {t("Advanced Setting")}
              </button>

              {showAdvanced ? (
                <div
                  className="a8s-glass-subcard rounded-xl grid gap-3 p-3.5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}>
                      {t("Custom scheduler start")}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCustomStartEnabled((current) => !current)}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        width: 34,
                        height: 20,
                        borderRadius: borderRadius.pill,
                        border: 0,
                        background: customStartEnabled
                          ? "var(--dashboard-accent)"
                          : "color-mix(in srgb, var(--dashboard-muted) 35%, transparent)",
                        cursor: "pointer",
                        padding: 0,
                        position: "relative",
                        transition: "background 180ms ease-out",
                      }}
                      aria-pressed={customStartEnabled}
                      aria-label={t("Toggle custom scheduler start")}
                    >
                      <span
                        style={{
                          position: "absolute",
                          top: 2,
                          left: customStartEnabled ? 16 : 2,
                          width: 16,
                          height: 16,
                          borderRadius: "999px",
                          background: "white",
                          transition: "left 180ms ease-out",
                        }}
                      />
                    </button>
                  </div>

                  {customStartEnabled ? (
                    <div
                      className="grid gap-3"
                      style={{
                        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 180px), 1fr))",
                      }}
                    >
                      <label className="grid gap-1.5">
                        <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                          {t("Start date")}
                        </span>
                        <input
                          type="date"
                          min={dateInputValue(now)}
                          value={customStartDate}
                          onChange={(event) => setCustomStartDate(event.target.value)}
                          className="a8s-form-input"
                          style={fieldStyle()}
                        />
                      </label>

                      <label className="grid gap-1.5">
                        <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                          {t("Start time")}
                        </span>
                        <input
                          type="time"
                          value={customStartTime}
                          onChange={(event) => setCustomStartTime(event.target.value)}
                          className="a8s-form-input"
                          style={fieldStyle()}
                        />
                      </label>
                    </div>
                  ) : null}

                  {customStartIsPast ? (
                    <span className="text-rose-700 dark:text-rose-300" style={{ ...typography.bodySm }}>
                      {t("Choose a future start time.")}
                    </span>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}

          {enabled ? null : (
            <p className="m-0" style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}>
              {t("You can still make a backup yourself at any time, on the Backups page.")}
            </p>
          )}
          {enabled && scheduleMode !== "manual" ? (
            <p className="m-0" style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}>
              {t("The newest {0} scheduled backups stay. Backups you make yourself stay until you delete them.", [retentionPolicy])}
            </p>
          ) : null}
          {enabled && scheduleMode !== "manual" ? (
            <div
              className="a8s-glass-subcard rounded-xl flex items-center justify-between p-3.5"
            >
              <div className="grid gap-0.5">
                <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                  {t(scheduledTimeLabel)}
                </span>
                <span style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}>
                  {t(formatSchedulerStartTime(nextRun))}
                </span>
              </div>
              <div className="grid gap-0.5 text-right">
                <span className="flex items-center justify-end gap-1.5" style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                  <Clock size={12} />
                  {t(countdownLabel)}
                </span>
                <span style={{ ...typography.bodyStrong, color: "var(--dashboard-accent)" }}>
                  {t(countdown) || "--"}
                </span>
              </div>
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
