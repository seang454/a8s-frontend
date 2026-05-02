"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Archive,
  CalendarClock,
  HardDrive,
  LoaderCircle,
  Save,
  ShieldCheck,
} from "lucide-react";
import {
  fetchDatabaseDeploymentBackupSettings,
  updateDatabaseDeploymentBackupSettings,
} from "@/lib/database-deployment-client";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

type DatabaseBackupSettingsPanelProps = {
  deploymentId: string;
};

type ScheduleMode = "manual" | "hourly" | "daily" | "weekly";

function parseCron(cron: string | null | undefined) {
  const value = (cron || "").trim();
  if (!value) {
    return {
      mode: "manual" as ScheduleMode,
      interval: "1",
      time: "02:00",
      weekday: "1",
    };
  }

  const hourly = /^0\s+0\s+\*\/(\d+)\s+\*\s+\*\s+\*$/i.exec(value);
  if (hourly) {
    return {
      mode: "hourly" as ScheduleMode,
      interval: hourly[1],
      time: "02:00",
      weekday: "1",
    };
  }

  const daily = /^0\s+(\d{1,2})\s+(\d{1,2})\s+\*\/(\d+)\s+\*\s+\*$/i.exec(value);
  if (daily) {
    return {
      mode: "daily" as ScheduleMode,
      interval: daily[3],
      time: `${daily[2].padStart(2, "0")}:${daily[1].padStart(2, "0")}`,
      weekday: "1",
    };
  }

  const weekly = /^0\s+(\d{1,2})\s+(\d{1,2})\s+\*\s+\*\s+(\d)$/i.exec(value);
  if (weekly) {
    return {
      mode: "weekly" as ScheduleMode,
      interval: "1",
      time: `${weekly[2].padStart(2, "0")}:${weekly[1].padStart(2, "0")}`,
      weekday: weekly[3],
    };
  }

  return {
    mode: "manual" as ScheduleMode,
    interval: "1",
    time: "02:00",
    weekday: "1",
  };
}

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

  if (mode === "hourly") {
    return `0 0 */${safeInterval} * * *`;
  }

  if (mode === "daily") {
    return `0 ${minute} ${hour} */${safeInterval} * *`;
  }

  return `0 ${minute} ${hour} * * ${safeWeekday}`;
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
}: DatabaseBackupSettingsPanelProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [destinationPath, setDestinationPath] = useState(".a8s-backups");
  const [credentialSecret, setCredentialSecret] = useState("");
  const [retentionPolicy, setRetentionPolicy] = useState("5");
  const [scheduleMode, setScheduleMode] = useState<ScheduleMode>("manual");
  const [scheduleInterval, setScheduleInterval] = useState("1");
  const [scheduleTime, setScheduleTime] = useState("02:00");
  const [scheduleWeekday, setScheduleWeekday] = useState("1");

  async function loadSettings(activeDeploymentId: string) {
    setLoading(true);
    setError(null);

    const result = await fetchDatabaseDeploymentBackupSettings(activeDeploymentId);
    if (!result.ok || !result.data) {
      setError(result.message || "Could not load backup settings.");
      setLoading(false);
      return;
    }

    const parsed = parseCron(result.data.schedule);
    setEnabled(Boolean(result.data.enabled));
    setDestinationPath(result.data.destinationPath || ".a8s-backups");
    setCredentialSecret(result.data.credentialSecret || "");
    setRetentionPolicy(result.data.retentionPolicy || "5");
    setScheduleMode(parsed.mode);
    setScheduleInterval(parsed.interval);
    setScheduleTime(parsed.time);
    setScheduleWeekday(parsed.weekday);
    setLoading(false);
  }

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadSettings(deploymentId);
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [deploymentId]);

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

  async function handleSave() {
    setSaving(true);
    setError(null);
    setMessage(null);

    const result = await updateDatabaseDeploymentBackupSettings(deploymentId, {
      enabled,
      destinationPath,
      credentialSecret: credentialSecret.trim() || null,
      retentionPolicy,
      schedule: generatedCron,
    });

    setSaving(false);

    if (!result.ok || !result.data) {
      setError(result.message || "Could not save backup settings.");
      return;
    }

    setMessage("Backup settings saved.");
    const parsed = parseCron(result.data.schedule);
    setEnabled(Boolean(result.data.enabled));
    setDestinationPath(result.data.destinationPath || ".a8s-backups");
    setCredentialSecret(result.data.credentialSecret || "");
    setRetentionPolicy(result.data.retentionPolicy || "5");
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

      {message ? (
        <span style={{ ...typography.bodySm, color: "var(--dashboard-success)" }}>
          {message}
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
                <HardDrive size={14} />
                Object prefix
              </span>
              <input
                value={destinationPath}
                onChange={(event) => setDestinationPath(event.target.value)}
                placeholder=".a8s-backups"
                style={fieldStyle()}
              />
            </label>

            <label className="grid gap-1.5">
              <span className="inline-flex items-center gap-2" style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                <Archive size={14} />
                Retention count
              </span>
              <input
                type="number"
                min={1}
                value={retentionPolicy}
                onChange={(event) => setRetentionPolicy(event.target.value)}
                style={fieldStyle()}
              />
            </label>

            <label className="grid gap-1.5">
              <span className="inline-flex items-center gap-2" style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                <ShieldCheck size={14} />
                Credential secret
              </span>
              <input
                value={credentialSecret}
                onChange={(event) => setCredentialSecret(event.target.value)}
                placeholder="Optional secret in this namespace"
                style={fieldStyle()}
              />
            </label>
          </div>

          <div
            className="grid gap-3"
            style={{
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
            }}
          >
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
                <option value="hourly">Every N hours</option>
                <option value="daily">Every N days</option>
                <option value="weekly">Every week</option>
              </select>
            </label>

            {(scheduleMode === "hourly" || scheduleMode === "daily") ? (
              <label className="grid gap-1.5">
                <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                  {scheduleMode === "hourly" ? "Run every N hours" : "Run every N days"}
                </span>
                <input
                  type="number"
                  min={1}
                  max={scheduleMode === "hourly" ? 24 : 31}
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
        </>
      ) : null}
    </div>
  );
}
