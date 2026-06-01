type ScheduleMode = "manual" | "minutely" | "hourly" | "daily" | "weekly";

const weekdayLabels = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

export function parseCron(cron: string | null | undefined) {
  const value = (cron || "").trim();
  if (!value) {
    return {
      mode: "manual" as ScheduleMode,
      interval: "1",
      time: "02:00",
      weekday: "1",
    };
  }

  const minutely = /^\*\/(\d+)\s+\*\s+\*\s+\*\s+\*$/i.exec(value);
  if (minutely) {
    return {
      mode: "minutely" as ScheduleMode,
      interval: minutely[1],
      time: "02:00",
      weekday: "1",
    };
  }

  const hourly = /^0\s+\*\/(\d+)\s+\*\s+\*\s+\*$/i.exec(value);
  if (hourly) {
    return {
      mode: "hourly" as ScheduleMode,
      interval: hourly[1],
      time: "02:00",
      weekday: "1",
    };
  }

  const daily = /^(\d{1,2})\s+(\d{1,2})\s+\*\/(\d+)\s+\*\s+\*$/i.exec(value);
  if (daily) {
    return {
      mode: "daily" as ScheduleMode,
      interval: daily[3],
      time: `${daily[2].padStart(2, "0")}:${daily[1].padStart(2, "0")}`,
      weekday: "1",
    };
  }

  const weekly = /^(\d{1,2})\s+(\d{1,2})\s+\*\s+\*\s+(\d)$/i.exec(value);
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

export function calculateNextRun(
  mode: ScheduleMode,
  interval: string,
  time: string,
  weekday: string,
) {
  if (mode === "manual") return null;

  const now = new Date();
  const next = new Date(now);
  const [hour, minute] = time.split(":").map(Number);
  const intervalNum = Number(interval) || 1;

  if (mode === "minutely") {
    next.setSeconds(0, 0);
    const minutesToAdd = intervalNum - (next.getMinutes() % intervalNum);
    next.setMinutes(next.getMinutes() + minutesToAdd);
    if (next <= now) next.setMinutes(next.getMinutes() + intervalNum);
  } else if (mode === "hourly") {
    next.setMinutes(0, 0, 0);
    next.setHours(next.getHours() + (intervalNum - (next.getHours() % intervalNum)));
    if (next <= now) next.setHours(next.getHours() + intervalNum);
  } else if (mode === "daily") {
    next.setHours(hour, minute, 0, 0);
    if (next <= now) {
      next.setDate(next.getDate() + 1);
    }
  } else if (mode === "weekly") {
    const targetDay = Number(weekday);
    next.setHours(hour, minute, 0, 0);
    let daysUntil = (targetDay - next.getDay() + 7) % 7;
    if (daysUntil === 0 && next <= now) daysUntil = 7;
    next.setDate(next.getDate() + daysUntil);
  }

  return next;
}

export function formatCountdown(nextRun: Date | null, now: Date) {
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
}

export function formatElapsedTime(startedAt: Date | null, now: Date) {
  if (!startedAt) return null;
  const diff = Math.max(0, now.getTime() - startedAt.getTime());
  
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((diff % (1000 * 60)) / 1000);

  const parts = [];
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0 || hours > 0) parts.push(`${minutes}m`);
  if (hours === 0 && minutes === 0 && seconds === 0) {
    return "Loading...";
  }
  parts.push(`${seconds}s`);
  return parts.join(" ");
}

function formatClockTime(time: string) {
  const [hourValue, minuteValue] = time.split(":").map(Number);
  const hour = Number.isFinite(hourValue) ? hourValue : 0;
  const minute = Number.isFinite(minuteValue) ? minuteValue : 0;
  const meridiem = hour >= 12 ? "PM" : "AM";
  const normalizedHour = hour % 12 || 12;
  return `${normalizedHour}:${String(minute).padStart(2, "0")} ${meridiem}`;
}

export function describeBackupSchedule(
  cron: string | null | undefined,
  enabled: boolean,
) {
  if (!enabled) {
    return "Disabled";
  }

  const parsed = parseCron(cron);
  switch (parsed.mode) {
    case "manual":
      return "Manual only";
    case "minutely":
      return `Every ${parsed.interval} ${parsed.interval === "1" ? "minute" : "minutes"}`;
    case "hourly":
      return `Every ${parsed.interval} ${parsed.interval === "1" ? "hour" : "hours"}`;
    case "daily":
      return parsed.interval === "1"
        ? `Every day at ${formatClockTime(parsed.time)}`
        : `Every ${parsed.interval} days at ${formatClockTime(parsed.time)}`;
    case "weekly":
      return `Every ${weekdayLabels[Number(parsed.weekday) || 0]} at ${formatClockTime(parsed.time)}`;
    default:
      return "Manual only";
  }
}

export type { ScheduleMode };
