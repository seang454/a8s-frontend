"use client";

import { useMemo, useState, type ReactNode } from "react";
import Image from "next/image";
import { AlertTriangle, Check, CheckCircle2, Copy, LoaderCircle, Search, Terminal } from "lucide-react";
import { EnterpriseLogViewer, type EnterpriseLogEntry } from "@/components/logs/EnterpriseLogViewer";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import {
  DATABASE_DEPLOYMENT_STAGES,
  splitTraceId,
  type DatabaseDeploymentPhase,
} from "@/lib/database-deployment-progress";
import { normalizeDatabaseEngineLabel, resolveDatabaseEngineLogoSrc } from "@/lib/database-deployment-ui";
import { typography } from "@/styles/typography";

type Tone = "danger" | "success" | "active" | "idle";

const TONES: Record<Tone, { color: string; background: string; borderColor: string }> = {
  danger: {
    color: "var(--danger-fg)",
    background: "var(--danger-bg)",
    borderColor: "color-mix(in srgb, var(--danger-fg) 35%, var(--dashboard-border) 65%)",
  },
  success: {
    color: "var(--success-fg)",
    background: "var(--success-bg)",
    borderColor: "color-mix(in srgb, var(--success-fg) 35%, var(--dashboard-border) 65%)",
  },
  active: {
    color: "var(--dashboard-text)",
    background: "var(--dashboard-accent-soft)",
    borderColor: "var(--dashboard-accent)",
  },
  idle: {
    color: "var(--dashboard-muted)",
    background: "transparent",
    borderColor: "var(--dashboard-border)",
  },
};

const LOG_FILTERS = [
  { key: "all", label: "All" },
  { key: "error", label: "Error" },
  { key: "warn", label: "Warning" },
  { key: "success", label: "Success" },
] as const;

type LogFilter = (typeof LOG_FILTERS)[number]["key"];

function useCopy() {
  const [copied, setCopied] = useState(false);
  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // the text can still be selected by hand
    }
  };
  return [copied, copy] as const;
}

/** Steps and log of a database while it is created, in the look of the deployment page for apps. */
export function DatabaseDeploymentProgress({
  projectName,
  engine,
  version,
  isCluster = false,
  phase,
  stage,
  title,
  status,
  error,
  entries,
  actions,
  footer,
}: {
  projectName: string;
  engine: string;
  version?: string | null;
  isCluster?: boolean;
  phase: DatabaseDeploymentPhase;
  /** Index of the stage that is running, or in which it failed. */
  stage: number;
  title: string;
  status: string;
  error?: string | null;
  entries: EnterpriseLogEntry[];
  actions?: ReactNode;
  footer?: string | null;
}) {
  const { t } = useDashboardI18n();
  const logoSrc = resolveDatabaseEngineLogoSrc(engine);
  const tone = TONES[phase === "error" ? "danger" : phase === "success" ? "success" : "active"];

  return (
    <article className="a8s-glass-card grid w-full gap-5 rounded-2xl p-5 sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-(--dashboard-border-soft) pb-4">
        <div className="flex min-w-0 items-start gap-3.5">
          <span className="mt-0.5 inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl border" style={tone}>
            {phase === "error" ? (
              <AlertTriangle size={20} aria-hidden="true" />
            ) : phase === "success" ? (
              <CheckCircle2 size={20} aria-hidden="true" />
            ) : (
              <LoaderCircle size={20} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
            )}
          </span>
          <div className="grid min-w-0 gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                className="[overflow-wrap:anywhere]"
                style={{
                  ...typography.title,
                  margin: 0,
                  color: "var(--dashboard-text)",
                  fontSize: "clamp(20px, 2vw, 26px)",
                  lineHeight: 1.2,
                  letterSpacing: "-0.02em",
                }}
              >
                {projectName || t(title)}
              </h2>
              <span role="status" className="rounded-full border px-2.5 py-0.5 text-xs font-medium" style={tone}>
                {t(title)}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-(--dashboard-border) px-2.5 py-0.5 text-xs text-(--dashboard-muted)">
                {logoSrc ? <Image src={logoSrc} alt="" width={14} height={14} className="h-3.5 w-3.5 object-contain" /> : null}
                {t(normalizeDatabaseEngineLabel(engine))}
                {version ? ` ${version}` : ""}
                {isCluster ? ` · ${t("Cluster")}` : ""}
              </span>
            </div>
            <p style={{ ...typography.bodySm, margin: 0, color: "var(--dashboard-muted)" }}>{t(status)}</p>
          </div>
        </div>
        {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
      </header>

      <Stages phase={phase} stage={stage} />

      {phase === "error" ? <Failure error={error} stage={stage} /> : null}

      <LogConsole entries={entries} live={phase === "running"} />

      {footer ? <p className="m-0 text-xs text-(--dashboard-muted)">{t(footer)}</p> : null}
    </article>
  );
}

function Stages({ phase, stage }: { phase: DatabaseDeploymentPhase; stage: number }) {
  const { t } = useDashboardI18n();

  return (
    <ol className="m-0 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-3">
      {DATABASE_DEPLOYMENT_STAGES.map((label, index) => {
        const done = phase === "success" || index < stage;
        const current = !done && index === stage;
        const failed = current && phase === "error";
        const tone = TONES[failed ? "danger" : done ? "success" : current ? "active" : "idle"];
        return (
          <li
            key={label}
            aria-current={current ? "step" : undefined}
            className="flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium"
            style={tone}
          >
            <span className="flex min-w-0 items-center gap-2">
              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current text-[11px] font-semibold tabular-nums">
                {failed ? (
                  <AlertTriangle size={11} aria-hidden="true" />
                ) : done ? (
                  <Check size={12} aria-hidden="true" />
                ) : current ? (
                  <LoaderCircle size={12} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
                ) : (
                  index + 1
                )}
              </span>
              <span>{t(label)}</span>
            </span>
            <span className="shrink-0">{t(failed ? "Failed" : done ? "Done" : current ? "Running" : "Pending")}</span>
          </li>
        );
      })}
    </ol>
  );
}

function Failure({ error, stage }: { error?: string | null; stage: number }) {
  const { t } = useDashboardI18n();
  const [copied, copy] = useCopy();
  const { message, traceId } = splitTraceId(error);

  return (
    <div role="alert" className="flex items-start gap-2.5 rounded-xl border px-4 py-3 text-[13px] leading-relaxed" style={TONES.danger}>
      <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
      <div className="grid min-w-0 gap-1.5">
        <strong className="font-semibold">
          {t("Stopped at: {0}", [t(DATABASE_DEPLOYMENT_STAGES[stage] ?? DATABASE_DEPLOYMENT_STAGES[0])])}
        </strong>
        <span className="text-(--dashboard-text)">
          {traceId
            ? t("A8S had an internal error. Your settings are not the reason, so try again. If it happens again, send this trace ID to support.")
            : t(message || "The database deployment did not complete successfully.")}
        </span>
        {traceId ? (
          <span className="flex flex-wrap items-center gap-2 text-(--dashboard-text)">
            <span>{t("Trace ID")}</span>
            <code className="rounded-md border border-(--dashboard-border) px-2 py-0.5 font-mono text-xs [overflow-wrap:anywhere]">{traceId}</code>
            <button
              type="button"
              onClick={() => void copy(traceId)}
              className="a8s-btn-glass min-h-8 px-3 text-xs"
              aria-label={t("Copy {0}", [t("Trace ID")])}
            >
              {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
              {t(copied ? "Copied" : "Copy")}
            </button>
          </span>
        ) : null}
      </div>
    </div>
  );
}

function LogConsole({ entries, live }: { entries: EnterpriseLogEntry[]; live: boolean }) {
  const { t } = useDashboardI18n();
  const [filter, setFilter] = useState<LogFilter>("all");
  const [search, setSearch] = useState("");
  const [copied, copy] = useCopy();

  const translated = useMemo(() => entries.map((entry) => ({ ...entry, message: t(entry.message) })), [entries, t]);
  const query = search.trim().toLowerCase();
  const shown = useMemo(
    () =>
      translated.filter(
        (entry) => (filter === "all" || entry.level === filter) && (!query || entry.message.toLowerCase().includes(query)),
      ),
    [translated, filter, query],
  );

  return (
    <section aria-label={t("Deployment logs")} className="overflow-hidden rounded-xl border border-slate-800 bg-[#0b1120]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-[#0f172a] px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-200">
          <Terminal size={13} className="text-sky-300" aria-hidden="true" />
          <h3 className="m-0 text-xs font-medium text-slate-200">{t("Deployment logs")}</h3>
          {live ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2 py-0.5 text-emerald-300">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400 motion-reduce:animate-none" aria-hidden="true" />
              {t("Live")}
            </span>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="relative">
            <Search size={12} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("Filter logs...")}
              aria-label={t("Filter logs...")}
              className="h-8 w-40 rounded-full border border-slate-700 bg-slate-900 pl-7 pr-2 text-xs text-slate-200 placeholder:text-slate-400 focus:border-sky-400 focus:outline-none sm:w-48"
            />
          </span>
          <div className="flex items-center gap-1 rounded-full border border-slate-700 bg-slate-900 p-0.5">
            {LOG_FILTERS.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                aria-pressed={filter === key}
                onClick={() => setFilter(key)}
                className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-sky-400 ${
                  filter === key ? "bg-slate-700 text-white" : "text-slate-300 hover:bg-slate-800"
                }`}
              >
                {t(label)}
                <span className="font-mono tabular-nums">
                  {key === "all" ? entries.length : entries.filter((entry) => entry.level === key).length}
                </span>
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={entries.length === 0}
            onClick={() => void copy(translated.map((entry) => `${entry.timestamp}  ${entry.message}`).join("\n"))}
            className="inline-flex h-8 items-center gap-1 rounded-full border border-slate-700 bg-slate-800 px-2.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-sky-400 disabled:opacity-50"
          >
            {copied ? <Check size={12} aria-hidden="true" /> : <Copy size={12} aria-hidden="true" />}
            {t(copied ? "Copied" : "Copy")}
          </button>
        </div>
      </div>
      {shown.length > 0 ? (
        // the console already has a frame
        <div className="[&_*]:rounded-none! [&_.pf-v6-c-log-viewer\_\_main]:border-0!">
          <EnterpriseLogViewer entries={shown} height={300} showSource={false} showTimestamps wrapText />
        </div>
      ) : (
        <p className="m-0 grid h-[300px] place-items-center px-6 text-center text-xs text-slate-300">
          {entries.length === 0 ? t("Waiting for log output...") : t("No log lines match.")}
        </p>
      )}
    </section>
  );
}
