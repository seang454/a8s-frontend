"use client";

import type { SecurityFindingStatus, SecuritySeverity } from "./types";

export function SecurityGradeBadge({
  grade,
  size = "md",
}: {
  grade: string;
  size?: "sm" | "md" | "lg";
}) {
  const normalized = (grade || "A").toUpperCase();
  const palette: Record<string, string> = {
    A: "bg-emerald-500/15 text-emerald-600 border-emerald-500/30 dark:text-emerald-400",
    B: "bg-lime-500/15 text-lime-700 border-lime-500/30 dark:text-lime-400",
    C: "bg-amber-500/15 text-amber-700 border-amber-500/30 dark:text-amber-400",
    D: "bg-orange-500/15 text-orange-700 border-orange-500/30 dark:text-orange-400",
    F: "bg-rose-500/15 text-rose-700 border-rose-500/30 dark:text-rose-400",
  };
  const cls = palette[normalized] ?? palette.A;
  const dims =
    size === "lg"
      ? "h-12 w-12 text-xl font-bold rounded-2xl"
      : size === "sm"
        ? "h-6 w-6 text-xs font-bold rounded-md"
        : "h-8 w-8 text-sm font-bold rounded-lg";

  return (
    <span
      className={`inline-flex items-center justify-center border ${cls} ${dims}`}
      title={`Security Grade ${normalized}`}
    >
      {normalized}
    </span>
  );
}

export function SeverityPill({ severity }: { severity: SecuritySeverity | string }) {
  const styles: Record<string, string> = {
    Critical: "bg-rose-500/15 text-rose-700 border-rose-500/30 dark:text-rose-300",
    High: "bg-orange-500/15 text-orange-700 border-orange-500/30 dark:text-orange-300",
    Medium: "bg-amber-500/15 text-amber-700 border-amber-500/30 dark:text-amber-300",
    Low: "bg-sky-500/15 text-sky-700 border-sky-500/30 dark:text-sky-300",
    Info: "bg-slate-500/15 text-slate-700 border-slate-500/30 dark:text-slate-300",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${styles[severity] ?? styles.Info}`}
    >
      {severity}
    </span>
  );
}

export function FindingStatusPill({ status }: { status: SecurityFindingStatus | string }) {
  const meta: Record<string, { label: string; cls: string }> = {
    ACTIVE: {
      label: "Active",
      cls: "bg-rose-500/10 text-rose-700 border-rose-500/25 dark:text-rose-300",
    },
    VERIFIED: {
      label: "Verified",
      cls: "bg-orange-500/10 text-orange-700 border-orange-500/25 dark:text-orange-300",
    },
    MITIGATED: {
      label: "Mitigated",
      cls: "bg-emerald-500/10 text-emerald-700 border-emerald-500/25 dark:text-emerald-300",
    },
    FALSE_POSITIVE: {
      label: "False Positive",
      cls: "bg-slate-500/10 text-slate-600 border-slate-500/25 dark:text-slate-300",
    },
    RISK_ACCEPTED: {
      label: "Risk Accepted",
      cls: "bg-amber-500/10 text-amber-700 border-amber-500/25 dark:text-amber-300",
    },
  };
  const info = meta[status] ?? {
    label: status,
    cls: "bg-slate-500/10 text-slate-600 border-slate-500/25",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${info.cls}`}
    >
      {info.label}
    </span>
  );
}

export function SlaPill({
  daysRemaining,
  breached,
}: {
  daysRemaining?: number | null;
  breached: boolean;
}) {
  if (daysRemaining === null || daysRemaining === undefined) {
    return null;
  }
  if (breached || daysRemaining < 0) {
    return (
      <span className="inline-flex items-center rounded-full border border-rose-500/30 bg-rose-500/15 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
        SLA Overdue ({Math.abs(daysRemaining)}d)
      </span>
    );
  }
  const urgent = daysRemaining <= 5;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${
        urgent
          ? "border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300"
          : "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
      }`}
    >
      SLA {daysRemaining}d left
    </span>
  );
}
