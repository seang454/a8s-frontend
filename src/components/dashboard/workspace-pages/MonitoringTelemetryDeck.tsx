"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  AlertTriangle,
  Bell,
  CheckCircle2,
  Database,
  Gauge,
  RefreshCw,
  Search,
  ShieldAlert,
} from "lucide-react";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { MonitoringOverviewRecord } from "@/types/monitoring";
import type { CentralizedLogItem } from "@/app/api/monitoring/logs/route";
import type { AlertmanagerAlertItem } from "@/app/api/monitoring/alerts/route";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

const logVolumeChartConfig = {
  info: { label: "Info", color: "#10b981" },
  warn: { label: "Warning", color: "#f59e0b" },
  error: { label: "Error", color: "#e11d48" },
} satisfies ChartConfig;

const logServiceChartConfig = {
  count: { label: "Log Lines", color: "var(--chart-1)" },
} satisfies ChartConfig;

function formatHumanReadableLog(raw: string): { text: string; stream?: string } {
  if (!raw) return { text: "" };
  const trimmed = raw.trim();
  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    try {
      const parsed = JSON.parse(trimmed) as {
        body?: string;
        message?: string;
        msg?: string;
        attributes?: { stream?: string; filename?: string };
      };
      const body = parsed.body || parsed.message || parsed.msg || trimmed;
      const stream = parsed.attributes?.stream;
      // Clean escaped quotes and redundant ts= prefix if already shown in timestamp column
      const cleaned = String(body)
        .replace(/^ts=\S+\s+/i, "")
        .replace(/\\"/g, '"')
        .trim();
      return { text: cleaned || body, stream };
    } catch {
      // Not valid JSON; return as-is
    }
  }
  return { text: trimmed };
}

export type MonitoringPillarTab =
  | "metrics"
  | "logs"
  | "traces"
  | "profiles"
  | "alerts";

function ErrorSparkline({ values }: { values: number[] }) {
  const { t } = useDashboardI18n();
  const safe = values.length >= 2 ? values : [0, 0, 0, 0, 0, 0];
  const max = Math.max(...safe, 0.5);
  const w = 160;
  const h = 32;
  const step = w / (safe.length - 1);
  const pts = safe
    .map((v, i) => `${(i * step).toFixed(1)},${(h - (v / max) * (h - 6) - 3).toFixed(1)}`)
    .join(" ");

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="w-36 h-8 overflow-visible"
      aria-label={t("Error rate sparkline")}
    >
      <polyline
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={pts}
        className="text-sky-700 dark:text-sky-300"
      />
    </svg>
  );
}

/**
 * Compact, theme-consistent telemetry strip (Latency p50/p95/p99, Error Rate, Uptime)
 * matching A8s glass cards (a8s-glass-elevated, text-content, text-muted).
 */
export function MonitoringTelemetrySummaryStrip({
  overview,
}: {
  overview: MonitoringOverviewRecord | null;
}) {
  const { t } = useDashboardI18n();
  const telemetry = overview?.telemetry;
  const p50 = telemetry?.p50LatencyMs ?? 0;
  const p95 = telemetry?.p95LatencyMs ?? 0;
  const p99 = telemetry?.p99LatencyMs ?? 0;
  const errRate = telemetry?.errorRatePercent ?? 0;
  const uptime = telemetry?.uptimePercent;
  const sparkValues = (telemetry?.errorRateSeries ?? []).map((p) => p.value);

  return (
    <div className="a8s-stagger grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 w-full">
      <div className="a8s-glass-elevated rounded-xl p-4 flex items-center justify-between">
        <div>
          <p className="text-xs font-medium text-muted m-0">Latency (p50 / p95 / p99)</p>
          <p className="text-sm font-semibold font-mono tabular-nums text-content m-0 mt-1.5">
            {p50.toFixed(1)} / {p95.toFixed(1)} / {p99.toFixed(1)} ms
          </p>
        </div>
        <Gauge className="w-5 h-5 text-sky-700 dark:text-sky-300 shrink-0" />
      </div>

      <div className="a8s-glass-elevated rounded-xl p-4 flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-muted m-0">{t("5xx Error Rate")}</p>
          <p
            className={`text-xl font-semibold font-mono tabular-nums m-0 mt-1 ${
              errRate > 1
                ? "text-rose-700 dark:text-rose-300"
                : errRate > 0.2
                ? "text-amber-700 dark:text-amber-300"
                : "text-content"
            }`}
          >
            {errRate.toFixed(2)}%
          </p>
        </div>
        <ErrorSparkline values={sparkValues} />
      </div>

      <div className="a8s-glass-elevated rounded-xl p-4 flex items-center justify-between">
        <div>
          <p className="text-xs font-medium text-muted m-0">{t("Availability / Uptime")}</p>
          <p className="text-xl font-semibold font-mono tabular-nums text-emerald-700 dark:text-emerald-300 m-0 mt-1">
            {typeof uptime === "number" ? `${uptime.toFixed(2)}%` : "—"}
          </p>
        </div>
        <Activity className="w-5 h-5 text-emerald-700 dark:text-emerald-300 shrink-0" />
      </div>

      <div className="a8s-glass-elevated rounded-xl p-4 flex items-center justify-between">
        <div>
          <p className="text-xs font-medium text-muted m-0">{t("Connected Clusters")}</p>
          <p className="text-xl font-semibold font-mono tabular-nums text-content m-0 mt-1">
            {overview?.clusters?.length ?? 0}
          </p>
        </div>
        <CheckCircle2 className="w-5 h-5 text-primary shrink-0" />
      </div>
    </div>
  );
}

export function MonitoringCentralizedLogsPanel({
  namespaces,
  cluster = "all",
  initialTraceId = "",
}: {
  namespaces: string[];
  cluster?: string;
  initialTraceId?: string;
}) {
  const { t } = useDashboardI18n();
  const [source, setSource] = useState<"all" | "loki" | "opensearch">("all");
  const [level, setLevel] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [traceId, setTraceId] = useState(initialTraceId);
  const [logs, setLogs] = useState<CentralizedLogItem[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (initialTraceId) {
      setTraceId(initialTraceId);
    }
  }, [initialTraceId]);

  const selectedNamespace = namespaces[0] || "";

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ source, limit: "60" });
      if (selectedNamespace) qs.set("namespace", selectedNamespace);
      if (cluster && cluster !== "all") qs.set("cluster", cluster);
      if (search.trim()) qs.set("query", search.trim());
      if (traceId.trim()) qs.set("traceId", traceId.trim());
      if (level !== "all") qs.set("level", level);

      const res = await fetch(`/api/monitoring/logs?${qs.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      setLogs(Array.isArray(data.logs) ? data.logs : []);
      setNotice(data.notice || null);
    } catch {
      setLogs([]);
      setNotice("Unable to query centralized logs from monitoring backend.");
    } finally {
      setLoading(false);
    }
  }, [source, level, search, traceId, selectedNamespace, cluster]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  const logVolumeData = useMemo(() => {
    if (logs.length === 0) return [];
    const buildBuckets = (bySeconds: boolean) => {
      const map = new Map<string, { time: string; info: number; warn: number; error: number }>();
      for (const entry of logs) {
        const d = new Date(entry.timestamp);
        let label = entry.timestamp.slice(11, 16);
        if (!Number.isNaN(d.getTime())) {
          if (bySeconds) {
            const sec = Math.floor(d.getSeconds() / 5) * 5;
            const copy = new Date(d);
            copy.setSeconds(sec, 0);
            label = copy.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
          } else {
            label = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
          }
        }
        const b = map.get(label) || { time: label, info: 0, warn: 0, error: 0 };
        if (entry.level === "error") b.error += 1;
        else if (entry.level === "warn") b.warn += 1;
        else b.info += 1;
        map.set(label, b);
      }
      return Array.from(map.values()).reverse().slice(-14);
    };

    let series = buildBuckets(false);
    if (series.length < 2) {
      series = buildBuckets(true);
    }
    if (series.length === 1) {
      return [
        { time: "Earlier", info: 0, warn: 0, error: 0 },
        series[0],
        { time: "Now", info: 0, warn: 0, error: 0 },
      ];
    }
    return series;
  }, [logs]);

  const logSummary = useMemo(() => {
    let info = 0;
    let warn = 0;
    let error = 0;
    const svcMap = new Map<string, number>();
    for (const entry of logs) {
      if (entry.level === "error") error += 1;
      else if (entry.level === "warn") warn += 1;
      else info += 1;
      const svc = entry.service || "unknown";
      svcMap.set(svc, (svcMap.get(svc) || 0) + 1);
    }
    const topServices = Array.from(svcMap.entries())
      .map(([service, count]) => ({
        service: service.length > 20 ? `${service.slice(0, 18)}…` : service,
        count,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
    return { total: logs.length, info, warn, error, topServices };
  }, [logs]);

  return (
    <div className="grid gap-4 w-full">
      {/* KPI Summary Row */}
      <div className="a8s-stagger grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="a8s-glass-elevated rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted m-0">{t("Total Logs")}</p>
            <p className="text-2xl font-semibold font-mono tabular-nums text-content m-0 mt-1">
              {logSummary.total}
            </p>
          </div>
          <Database className="w-5 h-5 text-primary" />
        </div>
        <div className="a8s-glass-elevated rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted m-0">{t("Info")}</p>
            <p className="text-2xl font-semibold font-mono tabular-nums text-emerald-700 dark:text-emerald-300 m-0 mt-1">
              {logSummary.info}
            </p>
          </div>
          <CheckCircle2 className="w-5 h-5 text-emerald-700 dark:text-emerald-300" />
        </div>
        <div className="a8s-glass-elevated rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted m-0">{t("Warnings")}</p>
            <p className="text-2xl font-semibold font-mono tabular-nums text-amber-700 dark:text-amber-300 m-0 mt-1">
              {logSummary.warn}
            </p>
          </div>
          <AlertTriangle className="w-5 h-5 text-amber-700 dark:text-amber-300" />
        </div>
        <div className="a8s-glass-elevated rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted m-0">{t("Errors")}</p>
            <p className="text-2xl font-semibold font-mono tabular-nums text-rose-700 dark:text-rose-300 m-0 mt-1">
              {logSummary.error}
            </p>
          </div>
          <ShieldAlert className="w-5 h-5 text-rose-700 dark:text-rose-300" />
        </div>
      </div>
      {/* Header & Source Selector */}
      <div className="a8s-glass-elevated rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-content flex items-center gap-2 m-0">
            <Database className="w-4 h-4 text-primary" />
            {t("Centralized Structured Logs (Loki + OpenSearch)")}
          </h3>
          <p className="text-xs text-muted m-0 mt-1">
            {t("Filter aggregated logs across clusters and correlate directly by")}{" "}<span className="font-mono">trace_id</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(["all", "loki", "opensearch"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSource(s)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                source === s
                  ? "bg-primary text-primary-foreground "
                  : "a8s-btn-glass text-content hover:opacity-90"
              }`}
            >
              {s}
            </button>
          ))}
          <button
            type="button"
            onClick={() => void loadLogs()}
            className="a8s-btn-glass inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-content cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            {t("Refresh")}
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="a8s-glass-elevated rounded-xl p-3.5 flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("Filter log message, service, or HTTP status...")}
            className="w-full pl-8 pr-3 py-1.5 rounded-full text-xs bg-(--dashboard-panel) border border-(--dashboard-border) text-content placeholder:text-muted focus:border-(--dashboard-accent) outline-none"
          />
        </div>
        <input
          type="text"
          value={traceId}
          onChange={(e) => setTraceId(e.target.value)}
          placeholder={t("Correlate by trace_id...")}
          className="w-full sm:w-52 px-3 py-1.5 rounded-full font-mono text-xs bg-(--dashboard-panel) border border-(--dashboard-border) text-content placeholder:text-muted focus:border-(--dashboard-accent) outline-none"
        />
        <Select value={level} onValueChange={setLevel}>
          <SelectTrigger size="sm" aria-label={t("Filter log level")} className="min-w-[130px]">
            <SelectValue placeholder={t("All Levels")} />
          </SelectTrigger>
          <SelectContent align="end">
            <SelectItem value="all">{t("All Levels")}</SelectItem>
            <SelectItem value="error">ERROR</SelectItem>
            <SelectItem value="warn">WARN</SelectItem>
            <SelectItem value="info">INFO</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {notice && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-700 dark:text-amber-300">
          {t(notice)}
        </div>
      )}

      {/* 2-Column Charts Row: Log Volume AreaChart + Top Logging Services BarChart */}
      {logVolumeData.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-7 a8s-glass-elevated rounded-xl p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-content m-0">
                  {t("Log Volume Over Time")}
                </h3>
                <p className="text-xs text-muted m-0 mt-0.5">
                  {t("Ingested Info, Warning, and Error log volume grouped by minute.")}
                </p>
              </div>
              <span className="text-[11px] font-mono tabular-nums text-muted">
                {logs.length}{" "}{t("entries")}
              </span>
            </div>
            <ChartContainer config={logVolumeChartConfig} className="aspect-auto h-[180px] w-full">
              <AreaChart data={logVolumeData} margin={{ left: 0, right: 12, top: 8 }}>
                <defs>
                  <linearGradient id="fillLogInfo" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-info)" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="var(--color-info)" stopOpacity={0.04} />
                  </linearGradient>
                  <linearGradient id="fillLogWarn" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-warn)" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="var(--color-warn)" stopOpacity={0.04} />
                  </linearGradient>
                  <linearGradient id="fillLogErr" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-error)" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="var(--color-error)" stopOpacity={0.04} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="time" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
                <YAxis tickLine={false} axisLine={false} width={30} tick={{ fontSize: 11 }} allowDecimals={false} />
                <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
                <Area dataKey="info" type="natural" stackId="a" fill="url(#fillLogInfo)" stroke="var(--color-info)" strokeWidth={2} />
                <Area dataKey="warn" type="natural" stackId="a" fill="url(#fillLogWarn)" stroke="var(--color-warn)" strokeWidth={2} />
                <Area dataKey="error" type="natural" stackId="a" fill="url(#fillLogErr)" stroke="var(--color-error)" strokeWidth={2} />
              </AreaChart>
            </ChartContainer>
          </div>

          <div className="lg:col-span-5 a8s-glass-elevated rounded-xl p-5 flex flex-col gap-3">
            <div>
              <h3 className="text-sm font-semibold text-content m-0">
                {t("Top Logging Services")}
              </h3>
              <p className="text-xs text-muted m-0 mt-0.5">
                {t("Services emitting the highest log volume in the current window.")}
              </p>
            </div>
            <ChartContainer config={logServiceChartConfig} className="h-[180px] w-full">
              <BarChart
                accessibilityLayer
                data={logSummary.topServices}
                layout="vertical"
                margin={{ left: 4, right: 16, top: 4, bottom: 4 }}
              >
                <XAxis type="number" dataKey="count" hide />
                <YAxis
                  dataKey="service"
                  type="category"
                  tickLine={false}
                  axisLine={false}
                  width={120}
                  tick={{ fontSize: 11 }}
                />
                <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
                <Bar dataKey="count" fill="var(--color-count)" radius={[0, 6, 6, 0]} barSize={18} />
              </BarChart>
            </ChartContainer>
          </div>
        </div>
      )}

      {/* Logs Table */}
      <div className="a8s-glass-elevated rounded-xl overflow-hidden">
        <div className="max-h-96 overflow-y-auto divide-y divide-(--dashboard-border) font-mono text-xs">
          {logs.length === 0 ? (
            <div className="p-8 text-center text-muted font-sans text-xs">
              {loading ? t("Querying Loki & OpenSearch...") : t("No matching centralized log entries found.")}
            </div>
          ) : (
            logs.map((entry, idx) => {
              const formatted = formatHumanReadableLog(entry.message);
              return (
              <div
                key={`${entry.timestamp}-${idx}`}
                className="px-4 py-2.5 flex flex-col gap-1 hover:bg-(--dashboard-panel) transition-colors"
              >
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="tabular-nums text-muted">
                    {entry.timestamp.replace("T", " ").slice(0, 19)}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[11px] font-semibold ${
                      entry.level === "error"
                        ? "bg-rose-500/10 text-rose-700 dark:text-rose-300"
                        : entry.level === "warn"
                        ? "bg-amber-500/10 text-amber-700 dark:text-amber-300"
                        : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    }`}
                  >
                    {entry.level}
                  </span>
                  <span className="text-primary font-semibold">{entry.service}</span>
                  <span className="text-muted">{entry.namespace}</span>
                  <span className="px-1.5 py-0.5 rounded-full bg-(--dashboard-panel) border border-(--dashboard-border) text-muted text-[11px]">
                    {entry.source}
                  </span>
                  {formatted.stream && (
                    <span className="text-muted text-[11px]">{formatted.stream}</span>
                  )}
                  {entry.traceId && (
                    <button
                      type="button"
                      onClick={() => setTraceId(entry.traceId)}
                      className="px-1.5 py-0.5 rounded-full bg-sky-500/10 text-sky-700 dark:text-sky-300 hover:underline cursor-pointer"
                    >
                      trace:{entry.traceId.slice(0, 12)}
                    </button>
                  )}
                </div>
                <div className="text-content font-sans text-xs break-words leading-relaxed">
                  {t(formatted.text)}
                </div>
              </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

export function MonitoringAlertsPanel({
  namespaces,
  cluster = "all",
}: {
  namespaces: string[];
  cluster?: string;
}) {
  const { t } = useDashboardI18n();
  const [alerts, setAlerts] = useState<AlertmanagerAlertItem[]>([]);
  const [counts, setCounts] = useState({ active: 0, critical: 0, warning: 0 });
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const selectedNamespace = namespaces[0] || "";

  const loadAlerts = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (selectedNamespace) qs.set("namespace", selectedNamespace);
      if (cluster && cluster !== "all") qs.set("cluster", cluster);
      const queryStr = qs.toString() ? `?${qs.toString()}` : "";
      const res = await fetch(`/api/monitoring/alerts${queryStr}`, { cache: "no-store" });
      const data = await res.json();
      setAlerts(Array.isArray(data.alerts) ? data.alerts : []);
      setCounts({
        active: Number(data.activeCount || 0),
        critical: Number(data.criticalCount || 0),
        warning: Number(data.warningCount || 0),
      });
      setNotice(data.notice || null);
    } catch {
      setAlerts([]);
      setNotice("Unable to query Alertmanager from monitoring backend.");
    } finally {
      setLoading(false);
    }
  }, [selectedNamespace, cluster]);

  useEffect(() => {
    void loadAlerts();
  }, [loadAlerts]);

  const severityBarData = useMemo(() => {
    const infoCount = Math.max(0, counts.active - counts.critical - counts.warning);
    return [
      { severity: "Critical", count: counts.critical },
      { severity: "Warning", count: counts.warning },
      { severity: "Info", count: infoCount },
    ];
  }, [counts]);

  const namespaceAlertData = useMemo(() => {
    const map = new Map<string, number>();
    for (const a of alerts) {
      map.set(a.namespace || "cluster", (map.get(a.namespace || "cluster") || 0) + 1);
    }
    return Array.from(map.entries())
      .map(([namespace, count]) => ({ namespace, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [alerts]);

  const alertChartConfig: ChartConfig = {
    count: { label: "Alerts", color: "#f59e0b" },
  };

  return (
    <div className="grid gap-4 w-full">
      {/* Summary Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="a8s-glass-elevated rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted m-0">{t("Active Alerts")}</p>
            <p className="text-2xl font-semibold font-mono tabular-nums text-content m-0 mt-1">
              {counts.active}
            </p>
          </div>
          <Bell className="w-5 h-5 text-primary" />
        </div>
        <div className="a8s-glass-elevated rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted m-0">{t("Critical")}</p>
            <p className="text-2xl font-semibold font-mono tabular-nums text-rose-700 dark:text-rose-300 m-0 mt-1">
              {counts.critical}
            </p>
          </div>
          <ShieldAlert className="w-5 h-5 text-rose-700 dark:text-rose-300" />
        </div>
        <div className="a8s-glass-elevated rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted m-0">{t("Warning")}</p>
            <p className="text-2xl font-semibold font-mono tabular-nums text-amber-700 dark:text-amber-300 m-0 mt-1">
              {counts.warning}
            </p>
          </div>
          <AlertTriangle className="w-5 h-5 text-amber-700 dark:text-amber-300" />
        </div>
      </div>

      {/* Charts Row: Alerts by Severity + Alerts by Namespace */}
      {alerts.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="a8s-glass-elevated rounded-xl p-5 flex flex-col gap-3">
            <div>
              <h3 className="text-sm font-semibold text-content m-0">{t("Alerts by Severity")}</h3>
              <p className="text-xs text-muted m-0 mt-0.5">
                {t("Current breakdown of firing alerts across severity tiers.")}
              </p>
            </div>
            <ChartContainer config={alertChartConfig} className="h-[170px] w-full">
              <BarChart data={severityBarData} margin={{ left: 0, right: 12, top: 4 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="severity" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
                <YAxis tickLine={false} axisLine={false} width={28} allowDecimals={false} tick={{ fontSize: 11 }} />
                <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
                <Bar dataKey="count" fill="var(--color-count)" radius={[6, 6, 0, 0]} barSize={36} />
              </BarChart>
            </ChartContainer>
          </div>

          <div className="a8s-glass-elevated rounded-xl p-5 flex flex-col gap-3">
            <div>
              <h3 className="text-sm font-semibold text-content m-0">{t("Alerts by Namespace")}</h3>
              <p className="text-xs text-muted m-0 mt-0.5">
                {t("Namespaces generating the most active Alertmanager incidents.")}
              </p>
            </div>
            <ChartContainer config={alertChartConfig} className="h-[170px] w-full">
              <BarChart data={namespaceAlertData} layout="vertical" margin={{ left: 8, right: 16, top: 4 }}>
                <XAxis type="number" dataKey="count" hide />
                <YAxis dataKey="namespace" type="category" tickLine={false} axisLine={false} width={110} tick={{ fontSize: 11 }} />
                <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
                <Bar dataKey="count" fill="#e11d48" radius={[0, 6, 6, 0]} barSize={18} />
              </BarChart>
            </ChartContainer>
          </div>
        </div>
      )}

      {/* Controls Bar */}
      <div className="a8s-glass-elevated rounded-xl p-3.5 flex items-center justify-between gap-3">
        <p className="text-xs text-muted m-0">
          {t("Live firing alerts from")}{" "}<span className="font-mono text-content">Alertmanager</span>{" "}{t("routed to Slack, PagerDuty, or webhooks.")}
        </p>
        <button
          type="button"
          onClick={() => void loadAlerts()}
          className="a8s-btn-glass inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-content cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          {t("Refresh")}
        </button>
      </div>

      {notice && (
        <div className="a8s-glass-elevated rounded-xl px-4 py-3 text-xs text-muted flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-300 shrink-0" />
          {t(notice)}
        </div>
      )}

      {alerts.length > 0 && (
        <div className="a8s-glass-elevated rounded-xl divide-y divide-(--dashboard-border) overflow-hidden">
          {alerts.map((alert) => (
            <div
              key={alert.fingerprint || `${alert.alertname}-${alert.startsAt}`}
              className="p-4 flex flex-wrap items-start justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <AlertTriangle
                    className={`w-4 h-4 ${
                      alert.severity === "critical" ? "text-rose-700 dark:text-rose-300" : "text-amber-700 dark:text-amber-300"
                    }`}
                  />
                  <span className="font-mono text-xs font-semibold text-content">
                    {alert.alertname}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full font-mono text-[11px] uppercase font-semibold ${
                      alert.severity === "critical"
                        ? "bg-rose-500/10 text-rose-700 dark:text-rose-300"
                        : "bg-amber-500/10 text-amber-700 dark:text-amber-300"
                    }`}
                  >
                    {alert.severity}
                  </span>
                </div>
                <p className="text-xs text-muted m-0">{t(alert.summary)}</p>
              </div>
              <div className="text-right font-mono text-[11px] text-muted space-y-0.5">
                <div className="text-primary font-medium">
                  {alert.namespace} / {alert.service}
                </div>
                <div>route: {alert.receiver}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
