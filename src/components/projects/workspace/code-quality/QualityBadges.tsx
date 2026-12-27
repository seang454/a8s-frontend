"use client";

import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clock,
  Info,
  MinusCircle,
  XCircle,
} from "lucide-react";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

export function ratingNumberToLetter(raw: string | undefined | null): "A" | "B" | "C" | "D" | "E" | null {
  if (!raw) return null;
  const trimmed = raw.trim().toUpperCase();
  if (["A", "B", "C", "D", "E"].includes(trimmed)) {
    return trimmed as "A" | "B" | "C" | "D" | "E";
  }
  const n = Math.round(Number.parseFloat(trimmed));
  if (n === 1) return "A";
  if (n === 2) return "B";
  if (n === 3) return "C";
  if (n === 4) return "D";
  if (n >= 5) return "E";
  return null;
}

const RATING_STYLES: Record<string, { bg: string; text: string; border: string; hex: string }> = {
  A: {
    bg: "rgba(16, 185, 129, 0.16)",
    text: "#059669",
    border: "rgba(16, 185, 129, 0.35)",
    hex: "#10b981",
  },
  B: {
    bg: "rgba(132, 204, 22, 0.16)",
    text: "#65a30d",
    border: "rgba(132, 204, 22, 0.35)",
    hex: "#84cc16",
  },
  C: {
    bg: "rgba(245, 158, 11, 0.16)",
    text: "#d97706",
    border: "rgba(245, 158, 11, 0.35)",
    hex: "#f59e0b",
  },
  D: {
    bg: "rgba(249, 115, 22, 0.16)",
    text: "#ea580c",
    border: "rgba(249, 115, 22, 0.35)",
    hex: "#f97316",
  },
  E: {
    bg: "rgba(225, 29, 72, 0.16)",
    text: "#be123c",
    border: "rgba(225, 29, 72, 0.35)",
    hex: "#e11d48",
  },
};

export function getRatingHex(letter: string | null | undefined): string {
  return RATING_STYLES[letter || "A"]?.hex || "#94a3b8";
}

export function RatingBadge({
  value,
  size = "sm",
}: {
  value?: string | null;
  size?: "xs" | "sm" | "md";
}) {
  const letter = ratingNumberToLetter(value);
  if (!letter) {
    return (
      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-[var(--app-border)] text-[11px] font-semibold text-muted">
        —
      </span>
    );
  }
  const tone = RATING_STYLES[letter];
  const dim =
    size === "xs"
      ? "h-5 w-5 text-[11px]"
      : size === "md"
        ? "h-7 w-7 text-xs"
        : "h-6 w-6 text-[11px]";
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold ${dim}`}
      style={{
        background: tone.bg,
        color: tone.text,
        border: `1px solid ${tone.border}`,
      }}
    >
      {letter}
    </span>
  );
}

export function QualityGateBadge({ status }: { status?: string | null }) {
  const { t } = useDashboardI18n();
  const normalized = (status || "").trim().toUpperCase();
  if (normalized === "OK" || normalized === "PASSED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
        <CheckCircle2 size={13} />
        {t("Passed")}
      </span>
    );
  }
  if (normalized === "ERROR" || normalized === "FAILED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs font-semibold text-rose-700 dark:text-rose-300">
        <XCircle size={13} />
        {t("Failed")}
      </span>
    );
  }
  if (normalized === "WARN" || normalized === "WARNING") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
        <AlertTriangle size={13} />
        {t("Warning")}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--app-border)] bg-[var(--app-surface-subtle)] px-2.5 py-1 text-xs font-semibold text-muted">
      <Clock size={13} />
      {t("Pending")}
    </span>
  );
}

export function CoverageDonut({ value, size = 18 }: { value?: string | number | null; size?: number }) {
  const pct =
    value === null || value === undefined || value === ""
      ? null
      : Math.max(0, Math.min(100, Number(value)));
  const r = (size - 4) / 2;
  const c = 2 * Math.PI * r;
  const stroke =
    pct === null || Number.isNaN(pct)
      ? "#94a3b8"
      : pct >= 80
        ? "#10b981"
        : pct >= 50
          ? "#f59e0b"
          : "#e11d48";
  const dash = pct === null || Number.isNaN(pct) ? 0 : (pct / 100) * c;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={pct === null ? "rgba(148,163,184,0.35)" : "rgba(225, 29, 72,0.28)"}
        strokeWidth={2.5}
      />
      {pct !== null && !Number.isNaN(pct) ? (
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={stroke}
          strokeWidth={2.5}
          strokeDasharray={`${dash} ${c}`}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      ) : null}
    </svg>
  );
}

export function DuplicationDot({ value }: { value?: string | number | null }) {
  const pct =
    value === null || value === undefined || value === "" ? null : Number(value);
  const color =
    pct === null || Number.isNaN(pct)
      ? "#94a3b8"
      : pct < 3
        ? "#10b981"
        : pct < 10
          ? "#f59e0b"
          : "#e11d48";
  return (
    <span
      className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border"
      style={{ borderColor: `${color}55`, background: `${color}15` }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
    </span>
  );
}

export function SizeBadge({ ncloc }: { ncloc?: string | number | null }) {
  const { t } = useDashboardI18n();
  const n = Number(ncloc || 0);
  const label =
    n >= 500_000 ? "XL" : n >= 100_000 ? "L" : n >= 10_000 ? "M" : n >= 1_000 ? "S" : "XS";
  return (
    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-sky-500/10 px-1.5 text-[11px] font-semibold text-sky-700 dark:text-sky-300">
      {t(label)}
    </span>
  );
}

export function SeverityPill({ severity }: { severity?: string | null }) {
  const { t } = useDashboardI18n();
  const norm = (severity || "").toUpperCase();
  if (norm === "BLOCKER") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-rose-600/30 bg-rose-600/12 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
        <MinusCircle size={12} />{" "}{t("Blocker")}
      </span>
    );
  }
  if (norm === "HIGH" || norm === "CRITICAL") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
        <AlertCircle size={12} />{" "}{t("High")}
      </span>
    );
  }
  if (norm === "MEDIUM" || norm === "MAJOR") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
        <ArrowUp size={12} />{" "}{t("Medium")}
      </span>
    );
  }
  if (norm === "LOW" || norm === "MINOR") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[11px] font-semibold text-sky-700 dark:text-sky-300">
        <ArrowDown size={12} />{" "}{t("Low")}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[var(--app-border)] bg-[var(--app-surface-subtle)] px-2 py-0.5 text-[11px] font-semibold text-muted">
      <Info size={12} />{" "}{t("Info")}
    </span>
  );
}

export function formatLoc(raw?: string | number | null): string {
  const n = Number(raw || 0);
  if (!Number.isFinite(n) || n === 0) return "0";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(Math.round(n));
}

export function formatMinutesToEffort(raw?: string | number | null): string {
  if (raw === null || raw === undefined || raw === "") return "0";
  if (typeof raw === "string" && /[a-z]/i.test(raw)) return raw;
  const mins = Math.round(Number(raw));
  if (!Number.isFinite(mins) || mins <= 0) return "0";
  const days = Math.floor(mins / (8 * 60));
  const remAfterDays = mins % (8 * 60);
  const hours = Math.floor(remAfterDays / 60);
  const remMins = remAfterDays % 60;
  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (remMins > 0 || parts.length === 0) parts.push(`${remMins}min`);
  return parts.join(" ");
}

export function formatRelativeTime(iso?: string | null): string {
  if (!iso) return "Not yet analyzed";
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return iso;
  const diffSec = Math.max(0, Math.floor((Date.now() - parsed) / 1000));
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} minute${diffMin === 1 ? "" : "s"} ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} hour${diffHr === 1 ? "" : "s"} ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay} day${diffDay === 1 ? "" : "s"} ago`;
  return new Date(parsed).toLocaleDateString();
}

export function parseLanguages(dist?: string | null): Array<{ lang: string; loc: number }> {
  if (!dist) return [];
  return dist
    .split(";")
    .map((entry) => {
      const [lang, count] = entry.split("=");
      return { lang: (lang || "").trim(), loc: Number(count || 0) };
    })
    .filter((item) => item.lang.length > 0 && item.loc > 0)
    .sort((a, b) => b.loc - a.loc);
}

export function formatLanguageLabel(lang: string): string {
  const map: Record<string, string> = {
    java: "Java",
    xml: "XML",
    yaml: "YAML",
    yml: "YAML",
    ts: "TypeScript",
    js: "JavaScript",
    py: "Python",
    go: "Go",
    cs: "C#",
    cpp: "C++",
    css: "CSS",
    web: "HTML",
    docker: "Dockerfile",
    kotlin: "Kotlin",
    json: "JSON",
  };
  return map[lang.toLowerCase()] || lang.toUpperCase();
}

export function resolveMetric(
  measures: Record<string, string> | undefined,
  ...keys: string[]
): string | undefined {
  if (!measures) return undefined;
  for (const k of keys) {
    if (measures[k] !== undefined && measures[k] !== "") {
      return measures[k];
    }
  }
  return undefined;
}
