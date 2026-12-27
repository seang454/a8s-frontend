"use client";

import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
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
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  FileText,
  Flame,
  Gauge,
  Layers,
  Loader2,
  RefreshCw,
  Search,
  Waypoints,
  X,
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
import type {
  TraceAnalyticsSummary,
  TraceSummaryItem,
} from "@/app/api/monitoring/traces/route";
import { ActivePill } from "@/components/ui/active-pill";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

const traceLatencyAreaConfig = {
  p50Ms: { label: "p50 (ms)", color: "var(--chart-4)" },
  p95Ms: { label: "p95 (ms)", color: "var(--chart-1)" },
} satisfies ChartConfig;

const traceVolumeAreaConfig = {
  count: { label: "Traces", color: "var(--chart-1)" },
  errors: { label: "Errors", color: "#e11d48" },
} satisfies ChartConfig;

const slowestOpChartConfig = {
  avgDurationMs: { label: "Avg Duration (ms)", color: "var(--chart-1)" },
} satisfies ChartConfig;

const profileNsChartConfig = {
  workloads: { label: "Profiled Workloads", color: "var(--chart-1)" },
} satisfies ChartConfig;

interface ProfileItem {
  serviceName: string;
  namespace: string;
  cluster: string;
  profileType: string;
  status: "ACTIVE" | "IDLE";
}

export function MonitoringTracesPanel({
  namespaces = [],
  cluster = "all",
  onInspectTraceLogs,
}: {
  namespaces?: string[];
  cluster?: string;
  onInspectTraceLogs?: (traceId: string) => void;
}) {
  const { t: translate } = useDashboardI18n();
  const [source, setSource] = useState<"all" | "jaeger" | "tempo">("all");
  const [services, setServices] = useState<string[]>([]);
  const [selectedService, setSelectedService] = useState("");
  const [selectedNamespace, setSelectedNamespace] = useState("");
  const [lookback, setLookback] = useState("1h");
  const [statusFilter, setStatusFilter] = useState<"all" | "errors" | "slow">("all");
  const [chartMode, setChartMode] = useState<"latency" | "volume">("latency");
  const [traces, setTraces] = useState<TraceSummaryItem[]>([]);
  const [analytics, setAnalytics] = useState<TraceAnalyticsSummary | null>(null);
  const [expandedTraceId, setExpandedTraceId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  const loadTraces = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ lookback, limit: "50", source });
      if (selectedService) params.set("service", selectedService);
      if (selectedNamespace) params.set("namespace", selectedNamespace);
      if (cluster && cluster !== "all") params.set("cluster", cluster);

      const res = await fetch(`/api/monitoring/traces?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      setServices(Array.isArray(data.services) ? data.services : []);
      if (!selectedService && data.selectedService) {
        setSelectedService(data.selectedService);
      }
      setTraces(Array.isArray(data.traces) ? data.traces : []);
      setAnalytics(data.analytics || null);
      setNotice(data.notice || null);
    } catch {
      setNotice("Could not reach the traces API.");
      setTraces([]);
      setAnalytics(null);
    } finally {
      setLoading(false);
    }
  }, [lookback, selectedNamespace, selectedService, source, cluster]);

  useEffect(() => {
    void loadTraces();
  }, [loadTraces]);

  const filtered = useMemo(() => {
    return traces.filter((t) => {
      if (statusFilter === "errors" && !t.hasError) return false;
      if (statusFilter === "slow" && t.durationMs <= 500) return false;
      if (!searchTerm.trim()) return true;
      const q = searchTerm.toLowerCase();
      return (
        t.traceId.toLowerCase().includes(q) ||
        t.serviceName.toLowerCase().includes(q) ||
        t.operationName.toLowerCase().includes(q)
      );
    });
  }, [traces, statusFilter, searchTerm]);

  const errorCount = filtered.filter((t) => t.hasError).length;
  const sortedDurations = useMemo(
    () => filtered.map((t) => t.durationMs).sort((a, b) => a - b),
    [filtered]
  );
  const pickPct = (p: number) =>
    sortedDurations.length > 0
      ? sortedDurations[Math.min(sortedDurations.length - 1, Math.floor(p * (sortedDurations.length - 1)))]
      : 0;

  const p50Ms = analytics?.p50Ms ?? pickPct(0.5);
  const p95Ms = analytics?.p95Ms ?? pickPct(0.95);
  const p99Ms = analytics?.p99Ms ?? pickPct(0.99);
  const errorRate = analytics?.errorRatePercent ?? (filtered.length > 0 ? (errorCount * 100) / filtered.length : 0);
  const avgSpans = analytics?.avgSpansPerTrace ?? (
    filtered.length > 0
      ? filtered.reduce((sum, t) => sum + t.spanCount, 0) / filtered.length
      : 0
  );

  const timeSeriesData = useMemo(() => {
    let raw = analytics?.timeSeries && analytics.timeSeries.length > 0 ? analytics.timeSeries : [];
    if (raw.length === 0 && filtered.length > 0) {
      const buckets = new Map<string, { time: string; durs: number[]; errors: number }>();
      for (const t of [...filtered].sort((a, b) => a.startTimeIso.localeCompare(b.startTimeIso))) {
        const d = new Date(t.startTimeIso);
        const label = Number.isNaN(d.getTime())
          ? t.startTimeIso.slice(11, 16)
          : d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        const b = buckets.get(label) || { time: label, durs: [], errors: 0 };
        b.durs.push(t.durationMs);
        if (t.hasError) b.errors += 1;
        buckets.set(label, b);
      }
      raw = Array.from(buckets.values()).map((b) => {
        const sorted = [...b.durs].sort((a, c) => a - c);
        return {
          time: b.time,
          p50Ms: sorted[Math.floor(0.5 * (sorted.length - 1))] ?? 0,
          p95Ms: sorted[Math.floor(0.95 * (sorted.length - 1))] ?? 0,
          count: b.durs.length,
          errors: b.errors,
        };
      });
    }
    if (raw.length === 1) {
      return [
        { time: "Earlier", p50Ms: 0, p95Ms: 0, count: 0, errors: 0 },
        raw[0],
        { time: "Now", p50Ms: 0, p95Ms: 0, count: 0, errors: 0 },
      ];
    }
    return raw;
  }, [analytics?.timeSeries, filtered]);

  const topOperationsData = useMemo(() => {
    const sourceOps =
      analytics?.topOperations && analytics.topOperations.length > 0
        ? analytics.topOperations
        : (() => {
            const map = new Map<string, number[]>();
            for (const t of filtered) {
              const key = `${t.serviceName} · ${t.operationName}`;
              const arr = map.get(key) || [];
              arr.push(t.durationMs);
              map.set(key, arr);
            }
            return Array.from(map.entries())
              .map(([operation, list]) => ({
                operation,
                avgDurationMs: Math.round((list.reduce((s, v) => s + v, 0) / list.length) * 100) / 100,
                count: list.length,
              }))
              .sort((a, b) => b.avgDurationMs - a.avgDurationMs)
              .slice(0, 7);
          })();

    return sourceOps.map((op) => ({
      operation: op.operation.length > 26 ? `${op.operation.slice(0, 24)}…` : op.operation,
      avgDurationMs: op.avgDurationMs,
      count: op.count,
    }));
  }, [analytics?.topOperations, filtered]);

  return (
    <div className="grid gap-4 w-full">
      {/* Header & Source Selector (ALL | JAEGER | TEMPO) */}
      <div className="a8s-glass-elevated rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-sky-500/10 flex items-center justify-center">
            <Waypoints className="w-5 h-5 text-sky-700 dark:text-sky-300" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-content m-0">
              {translate("Distributed Tracing Analytics (Jaeger + Tempo)")}
            </h3>
            <p className="text-xs text-muted m-0 mt-0.5">
              {translate("Analyze request latency percentiles, service fan-out, span waterfalls, and correlated logs.")}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(["all", "jaeger", "tempo"] as const).map((s) => (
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
            onClick={() => void loadTraces()}
            disabled={loading}
            className="a8s-btn-glass inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-content cursor-pointer"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            {translate("Refresh")}
          </button>
        </div>
      </div>

      {/* 4 Analytics KPI Cards */}
      <div className="a8s-stagger grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="a8s-glass-elevated rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted m-0">{translate("Traces Analyzed")}</p>
            <p className="text-2xl font-semibold font-mono tabular-nums text-content m-0 mt-1">
              {filtered.length}
            </p>
          </div>
          <Waypoints className="w-5 h-5 text-primary" />
        </div>

        <div className="a8s-glass-elevated rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted m-0">Latency (p50 / p95 / p99)</p>
            <p className="text-sm font-semibold font-mono tabular-nums text-content m-0 mt-1.5">
              {p50Ms.toFixed(1)} / {p95Ms.toFixed(1)} / {p99Ms.toFixed(1)} ms
            </p>
          </div>
          <Gauge className="w-5 h-5 text-sky-700 dark:text-sky-300 shrink-0" />
        </div>

        <div className="a8s-glass-elevated rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted m-0">{translate("Error Rate")}</p>
            <p
              className={`text-2xl font-semibold font-mono tabular-nums m-0 mt-1 ${
                errorRate > 5 ? "text-rose-700 dark:text-rose-300" : errorRate > 0 ? "text-amber-700 dark:text-amber-300" : "text-emerald-700 dark:text-emerald-300"
              }`}
            >
              {errorRate.toFixed(1)}%
            </p>
          </div>
          <AlertTriangle className={`w-5 h-5 ${errorCount > 0 ? "text-rose-700 dark:text-rose-300" : "text-emerald-700 dark:text-emerald-300"}`} />
        </div>

        <div className="a8s-glass-elevated rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted m-0">{translate("Avg Spans / Trace")}</p>
            <p className="text-2xl font-semibold font-mono tabular-nums text-content m-0 mt-1">
              {avgSpans.toFixed(1)}
            </p>
          </div>
          <Layers className="w-5 h-5 text-soft" />
        </div>
      </div>

      {/* 2-Column Tracing Analytics Charts */}
      {filtered.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-7 a8s-glass-elevated rounded-xl p-5 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-content m-0">
                  {chartMode === "latency" ? translate("Latency Percentiles Over Time") : translate("Trace & Error Volume")}
                </h3>
                <p className="text-xs text-muted m-0 mt-0.5">
                  {chartMode === "latency"
                    ? translate("p50 median vs p95 tail latency across sampled request traces.")
                    : translate("Total request traces vs failed traces bucketed by minute.")}
                </p>
              </div>
              <div className="inline-flex items-center gap-1 rounded-full p-1 border border-(--dashboard-border) bg-(--dashboard-panel)">
                <button
                  type="button"
                  onClick={() => setChartMode("latency")}
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer transition-all ${
                    chartMode === "latency" ? "bg-primary text-primary-foreground" : "text-muted hover:text-content"
                  }`}
                >
                  Latency
                </button>
                <button
                  type="button"
                  onClick={() => setChartMode("volume")}
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer transition-all ${
                    chartMode === "volume" ? "bg-primary text-primary-foreground" : "text-muted hover:text-content"
                  }`}
                >
                  {translate("Volume")}
                </button>
              </div>
            </div>

            <ChartContainer
              config={chartMode === "latency" ? traceLatencyAreaConfig : traceVolumeAreaConfig}
              className="aspect-auto h-[190px] w-full"
            >
              <AreaChart data={timeSeriesData} margin={{ left: 0, right: 12, top: 8 }}>
                <defs>
                  <linearGradient id="fillTraceP95" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--chart-1)" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="var(--chart-1)" stopOpacity={0.04} />
                  </linearGradient>
                  <linearGradient id="fillTraceP50" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--chart-4)" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="var(--chart-4)" stopOpacity={0.04} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="time" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
                <YAxis tickLine={false} axisLine={false} width={36} tick={{ fontSize: 11 }} />
                <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
                {chartMode === "latency" ? (
                  <>
                    <Area dataKey="p95Ms" type="natural" fill="url(#fillTraceP95)" stroke="var(--chart-1)" strokeWidth={2} />
                    <Area dataKey="p50Ms" type="natural" fill="url(#fillTraceP50)" stroke="var(--chart-4)" strokeWidth={2} />
                  </>
                ) : (
                  <>
                    <Area dataKey="count" type="natural" fill="url(#fillTraceP95)" stroke="var(--chart-1)" strokeWidth={2} />
                    <Area dataKey="errors" type="natural" fill="#e11d4825" stroke="#e11d48" strokeWidth={2} />
                  </>
                )}
              </AreaChart>
            </ChartContainer>
          </div>

          <div className="lg:col-span-5 a8s-glass-elevated rounded-xl p-5 flex flex-col gap-3">
            <div>
              <h3 className="text-sm font-semibold text-content m-0">
                {translate("Slowest Operations (Avg ms)")}
              </h3>
              <p className="text-xs text-muted m-0 mt-0.5">
                {translate("Endpoints consuming the highest average request latency.")}
              </p>
            </div>
            <ChartContainer config={slowestOpChartConfig} className="h-[190px] w-full">
              <BarChart
                accessibilityLayer
                data={topOperationsData}
                layout="vertical"
                margin={{ left: 4, right: 16, top: 4, bottom: 4 }}
              >
                <XAxis type="number" dataKey="avgDurationMs" hide />
                <YAxis
                  dataKey="operation"
                  type="category"
                  tickLine={false}
                  axisLine={false}
                  width={150}
                  tick={{ fontSize: 11 }}
                />
                <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
                <Bar
                  dataKey="avgDurationMs"
                  fill="var(--color-avgDurationMs)"
                  radius={[0, 6, 6, 0]}
                  barSize={18}
                />
              </BarChart>
            </ChartContainer>
          </div>
        </div>
      )}

      {/* Filters Bar */}
      <div className="a8s-glass-elevated rounded-xl p-3.5 flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="pointer-events-none w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={translate("Filter by trace ID, service, or operation...")}
            className="w-full h-9 rounded-full border border-[var(--form-input-border)] bg-[var(--form-input-bg)] pl-9 pr-8 text-xs text-content placeholder:text-muted outline-none transition focus:border-[var(--form-input-focus-border)]"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              aria-label={translate("Clear trace search")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-content cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {namespaces.length > 0 && (
          <Select
            value={selectedNamespace || "__all__"}
            onValueChange={(v) => setSelectedNamespace(v === "__all__" ? "" : v)}
          >
            <SelectTrigger size="sm" aria-label={translate("Filter traces by namespace")} className="min-w-[155px]">
              <SelectValue placeholder={translate("All My Namespaces")} />
            </SelectTrigger>
            <SelectContent align="end">
              <SelectItem value="__all__">{translate("All My Namespaces")}</SelectItem>
              {namespaces.map((ns) => (
                <SelectItem key={ns} value={ns}>
                  {ns}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {services.length > 0 && (
          <Select value={selectedService || "__all__"} onValueChange={(v) => setSelectedService(v === "__all__" ? "" : v)}>
            <SelectTrigger size="sm" aria-label={translate("Filter traces by service")} className="min-w-[155px]">
              <SelectValue placeholder={translate("All Services")} />
            </SelectTrigger>
            <SelectContent align="end">
              <SelectItem value="__all__">{translate("All Services")}</SelectItem>
              {services.map((svc) => (
                <SelectItem key={svc} value={svc}>
                  {svc}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as "all" | "errors" | "slow")}>
          <SelectTrigger size="sm" aria-label={translate("Filter traces by status")} className="min-w-[125px]">
            <SelectValue placeholder={translate("All Status")} />
          </SelectTrigger>
          <SelectContent align="end">
            <SelectItem value="all">{translate("All Traces")}</SelectItem>
            <SelectItem value="errors">{translate("Errors Only")}</SelectItem>
            <SelectItem value="slow">{translate("Slow (>500ms)")}</SelectItem>
          </SelectContent>
        </Select>

        <Select value={lookback} onValueChange={setLookback}>
          <SelectTrigger size="sm" aria-label={translate("Select lookback window")} className="min-w-[110px]">
            <SelectValue placeholder={translate("Last 1h")} />
          </SelectTrigger>
          <SelectContent align="end">
            <SelectItem value="15m">{translate("Last 15m")}</SelectItem>
            <SelectItem value="1h">{translate("Last 1h")}</SelectItem>
            <SelectItem value="6h">{translate("Last 6h")}</SelectItem>
            <SelectItem value="24h">{translate("Last 24h")}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {notice && (
        <div className="rounded-xl px-4 py-3 text-xs bg-amber-500/10 border border-amber-500/25 text-amber-700 dark:text-amber-300">
          {translate(notice)}
        </div>
      )}

      {/* Trace Table with Expandable Span Waterfall */}
      <div className="a8s-table-card">
        <div className="overflow-x-auto">
          <table className="a8s-table">
            <thead>
              <tr>
                <th className="w-8" />
                <th>Trace ID</th>
                <th>Service</th>
                <th>Operation</th>
                <th>Engine</th>
                <th>Spans</th>
                <th>{translate("Duration")}</th>
                <th>{translate("Status")}</th>
                <th className="!text-right">{translate("Time")}</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-muted">
                    <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                    {translate("Querying Jaeger & Tempo traces...")}
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-muted">
                    {translate("No distributed traces found for this filter. Once an OpenTelemetry-instrumented service handles traffic, traces and span waterfalls stream here automatically.")}
                  </td>
                </tr>
              ) : (
                filtered.map((t) => {
                  const isExpanded = expandedTraceId === t.traceId;
                  const traceTotal = Math.max(t.durationMs, 0.01);
                  return (
                    <Fragment key={t.traceId}>
                      <tr
                        data-selected={isExpanded ? "true" : undefined}
                        onClick={() => setExpandedTraceId(isExpanded ? null : t.traceId)}
                        className="cursor-pointer"
                      >
                        <td className="text-muted">
                          {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                        </td>
                        <td className="font-mono tabular-nums text-[11px] text-primary">
                          {t.traceId.slice(0, 16)}
                        </td>
                        <td className="font-semibold text-content">{t.serviceName}</td>
                        <td className="font-mono text-[11px] text-muted max-w-[240px] truncate">
                          {t.operationName}
                        </td>
                        <td>
                          <span className="px-1.5 py-0.5 rounded-full bg-(--dashboard-panel) border border-(--dashboard-border) font-mono text-[11px] uppercase text-muted">
                            {t.source || "jaeger"}
                          </span>
                        </td>
                        <td className="font-mono tabular-nums text-content">{t.spanCount}</td>
                        <td className="font-mono tabular-nums font-semibold text-content">
                          {t.durationMs.toFixed(1)} ms
                        </td>
                        <td>
                          {t.hasError ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/10 text-rose-700 dark:text-rose-300">
                              <AlertTriangle className="w-3 h-3" />{" "}{translate("Error")}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                              <CheckCircle2 className="w-3 h-3" />{" "}{translate("OK")}
                            </span>
                          )}
                        </td>
                        <td className="font-mono tabular-nums text-muted whitespace-nowrap text-right">
                          {new Date(t.startTimeIso).toLocaleTimeString()}
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-(--dashboard-panel-soft)/40">
                          <td colSpan={9} className="p-4">
                            <div className="space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2 text-xs">
                                  <Clock className="w-3.5 h-3.5 text-primary" />
                                  <span className="font-semibold text-content">{translate("Span Waterfall")}</span>
                                  <span className="font-mono text-[11px] text-muted">
                                    trace_id: {t.traceId}
                                  </span>
                                </div>
                                {onInspectTraceLogs && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onInspectTraceLogs(t.traceId);
                                    }}
                                    className="a8s-btn-glass inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-primary cursor-pointer"
                                  >
                                    <FileText className="w-3.5 h-3.5" />
                                    {translate("Inspect Correlated Logs")}
                                  </button>
                                )}
                              </div>

                              <div className="space-y-2 rounded-xl border border-(--dashboard-border) p-3">
                                {(t.spans && t.spans.length > 0 ? t.spans : [
                                  {
                                    spanId: t.traceId.slice(0, 8),
                                    serviceName: t.serviceName,
                                    operationName: t.operationName,
                                    startOffsetMs: 0,
                                    durationMs: t.durationMs,
                                    hasError: t.hasError,
                                  },
                                ]).map((sp) => {
                                  const leftPct = Math.min(96, Math.max(0, (sp.startOffsetMs / traceTotal) * 100));
                                  const widthPct = Math.max(3, Math.min(100 - leftPct, (sp.durationMs / traceTotal) * 100));
                                  return (
                                    <div key={sp.spanId} className="grid grid-cols-12 items-center gap-3 text-[11px]">
                                      <div className="col-span-5 sm:col-span-4 truncate">
                                        <span className="font-semibold text-content">{sp.serviceName}</span>{" "}
                                        <span className="font-mono text-muted">{sp.operationName}</span>
                                      </div>
                                      <div className="col-span-5 sm:col-span-6 h-5 rounded-xl bg-(--dashboard-border)/40 relative overflow-hidden">
                                        <div
                                          className={`absolute top-1 bottom-1 rounded-xl ${
                                            sp.hasError ? "bg-rose-500" : "bg-primary"
                                          }`}
                                          style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                                        />
                                      </div>
                                      <div className="col-span-2 text-right font-mono tabular-nums text-content">
                                        {sp.durationMs.toFixed(1)} ms
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function MonitoringProfilesPanel({
  namespaces = [],
}: {
  namespaces?: string[];
}) {
  const { t: translate } = useDashboardI18n();
  const [selectedNamespace, setSelectedNamespace] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "IDLE">("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [profiles, setProfiles] = useState<ProfileItem[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfiles = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedNamespace) params.set("namespace", selectedNamespace);
      const res = await fetch(`/api/monitoring/profiles?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      setProfiles(Array.isArray(data.profiles) ? data.profiles : []);
      setNotice(data.notice || null);
    } catch {
      setNotice("Could not reach the continuous profiling API.");
      setProfiles([]);
    } finally {
      setLoading(false);
    }
  }, [selectedNamespace]);

  useEffect(() => {
    void loadProfiles();
  }, [loadProfiles]);

  const discoveredNamespaces = useMemo(() => {
    const set = new Set<string>(namespaces);
    for (const p of profiles) {
      if (p.namespace) set.add(p.namespace);
    }
    return Array.from(set).sort();
  }, [namespaces, profiles]);

  const filteredProfiles = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return profiles.filter((p) => {
      if (statusFilter !== "ALL" && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.serviceName.toLowerCase().includes(q) ||
        p.namespace.toLowerCase().includes(q) ||
        p.profileType.toLowerCase().includes(q)
      );
    });
  }, [profiles, searchTerm, statusFilter]);

  const namespaceBarData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of profiles) {
      counts.set(p.namespace || "default", (counts.get(p.namespace || "default") || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([namespace, workloads]) => ({
        namespace: namespace.length > 20 ? `${namespace.slice(0, 18)}…` : namespace,
        rawNamespace: namespace,
        workloads,
      }))
      .sort((a, b) => b.workloads - a.workloads)
      .slice(0, 8);
  }, [profiles]);

  const activeCount = profiles.filter((p) => p.status === "ACTIVE").length;
  const coveragePct = profiles.length > 0 ? (activeCount / profiles.length) * 100 : 0;
  const radius = 64;
  const circumference = Math.PI * radius;
  const dashOffset = circumference - (coveragePct / 100) * circumference;

  return (
    <div className="grid gap-4 w-full">
      {/* KPI Summary Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="a8s-glass-elevated rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted m-0">{translate("Profiled Workloads")}</p>
            <p className="text-2xl font-semibold font-mono tabular-nums text-content m-0 mt-1">
              {profiles.length}
            </p>
          </div>
          <Flame className="w-5 h-5 text-amber-700 dark:text-amber-300" />
        </div>
        <div className="a8s-glass-elevated rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted m-0">{translate("Namespaces Covered")}</p>
            <p className="text-2xl font-semibold font-mono tabular-nums text-content m-0 mt-1">
              {namespaceBarData.length}
            </p>
          </div>
          <Layers className="w-5 h-5 text-sky-700 dark:text-sky-300" />
        </div>
        <div className="a8s-glass-elevated rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted m-0">{translate("eBPF Sampling Health")}</p>
            <p className="text-2xl font-semibold font-mono tabular-nums text-emerald-700 dark:text-emerald-300 m-0 mt-1">
              {coveragePct.toFixed(0)}%
            </p>
          </div>
          <Activity className="w-5 h-5 text-emerald-700 dark:text-emerald-300" />
        </div>
      </div>

      {/* Charts Row: Workloads by Namespace (Horizontal Bar) + Sampling Coverage Gauge */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7 a8s-glass-elevated rounded-xl p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-content m-0">
                {translate("Profiled Workloads by Namespace")}
              </h3>
              <p className="text-xs text-muted m-0 mt-0.5">
                {translate("Distribution of active eBPF CPU profiling targets across cluster namespaces.")}
              </p>
            </div>
            <span className="text-[11px] font-mono text-muted">
              {profiles.length} targets
            </span>
          </div>

          {namespaceBarData.length > 0 ? (
            <ChartContainer config={profileNsChartConfig} className="h-[220px] w-full">
              <BarChart
                accessibilityLayer
                data={namespaceBarData}
                layout="vertical"
                margin={{ left: 8, right: 16, top: 4, bottom: 4 }}
              >
                <XAxis type="number" dataKey="workloads" hide />
                <YAxis
                  dataKey="namespace"
                  type="category"
                  tickLine={false}
                  axisLine={false}
                  width={140}
                  tick={{ fontSize: 11 }}
                />
                <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
                <Bar
                  dataKey="workloads"
                  fill="var(--color-workloads)"
                  radius={[0, 6, 6, 0]}
                  barSize={18}
                />
              </BarChart>
            </ChartContainer>
          ) : (
            <div className="h-[200px] flex items-center justify-center text-xs text-muted">
              {translate("No profiled namespaces reported yet.")}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 a8s-glass-elevated rounded-xl p-5 flex flex-col justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-content m-0">
              {translate("Continuous eBPF Collector Status")}
            </h3>
            <p className="text-xs text-muted m-0 mt-0.5">
              {translate("Zero-overhead Linux kernel CPU profiling via Grafana Alloy & Pyroscope.")}
            </p>
          </div>

          <div className="relative flex flex-col items-center justify-center py-2">
            <svg viewBox="0 0 160 92" className="w-44 h-24 overflow-visible">
              <path
                d="M 16 80 A 64 64 0 0 1 144 80"
                fill="none"
                stroke="currentColor"
                strokeWidth="11"
                strokeLinecap="round"
                className="text-(--dashboard-border)"
              />
              <path
                d="M 16 80 A 64 64 0 0 1 144 80"
                fill="none"
                stroke="var(--chart-1)"
                strokeWidth="11"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
              />
            </svg>
            <div className="absolute bottom-2 text-center">
              <div className="text-2xl font-semibold font-mono tabular-nums text-content">
                {coveragePct.toFixed(0)}%
              </div>
              <div className="text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold">
                {activeCount}{" "}{translate("Active Collectors")}
              </div>
            </div>
          </div>

          <p className="text-xs text-center text-muted m-0">
            {translate("Sampling mode:")}{" "}<span className="font-semibold text-content">CPU Flamegraph (eBPF)</span>{" "}{translate("· Last 1 hour window")}
          </p>
        </div>
      </div>

      {/* Filter & Controls Bar */}
      <div className="a8s-glass-elevated rounded-xl p-3.5 flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={translate("Filter by service or namespace...")}
            className="w-full h-9 rounded-full border border-[var(--form-input-border)] bg-[var(--form-input-bg)] pl-9 pr-8 text-xs text-content placeholder:text-muted outline-none transition focus:border-[var(--form-input-focus-border)]"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              aria-label={translate("Clear profile search")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-content cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="a8s-glass-tray inline-flex items-center gap-1 rounded-full p-1">
          {(
            [
              { id: "ALL", label: "All" },
              { id: "ACTIVE", label: "Active" },
              { id: "IDLE", label: "Idle" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setStatusFilter(opt.id)}
              className={`relative isolate px-2.5 py-1 rounded-full text-xs font-semibold transition-[color,scale] duration-200 active:scale-[0.98] cursor-pointer ${
                statusFilter === opt.id ? "text-white" : "text-muted hover:text-content"
              }`}
            >
              {statusFilter === opt.id ? <ActivePill layoutId="monitoring-observability-panels-1" /> : null}
              {translate(opt.label)}
            </button>
          ))}
        </div>

        <Select
          value={selectedNamespace || "__all__"}
          onValueChange={(v) => setSelectedNamespace(v === "__all__" ? "" : v)}
        >
          <SelectTrigger size="sm" aria-label={translate("Filter profiles by namespace")} className="min-w-[175px]">
            <SelectValue placeholder={translate("All Namespaces")} />
          </SelectTrigger>
          <SelectContent align="end">
            <SelectItem value="__all__">
              {translate("All Namespaces (")}{discoveredNamespaces.length})
            </SelectItem>
            {discoveredNamespaces.map((ns) => (
              <SelectItem key={ns} value={ns}>
                {ns}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <button
          type="button"
          onClick={() => void loadProfiles()}
          disabled={loading}
          className="a8s-btn-glass inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-content cursor-pointer"
        >
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
          {translate("Refresh")}
        </button>
      </div>

      {notice && (
        <div className="rounded-xl px-4 py-3 text-xs bg-amber-500/10 border border-amber-500/25 text-amber-700 dark:text-amber-300">
          {translate(notice)}
        </div>
      )}

      {/* Profiled Workloads Table */}
      <div className="a8s-table-card">
        <div className="overflow-x-auto">
          <table className="a8s-table">
            <thead>
              <tr>
                <th>{translate("Service / Workload")}</th>
                <th>Namespace</th>
                <th>{translate("Profiling Mode")}</th>
                <th className="!text-right">{translate("Collector Status")}</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-muted">
                    <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                    {translate("Loading profiled services...")}
                  </td>
                </tr>
              ) : filteredProfiles.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-muted">
                    <Activity className="w-4 h-4 inline mr-1.5 text-amber-700 dark:text-amber-300" />
                    {translate("No active CPU profiles matched this filter yet.")}
                  </td>
                </tr>
              ) : (
                filteredProfiles.map((p, idx) => (
                  <tr key={`${p.namespace}-${p.serviceName}-${idx}`}>
                    <td className="font-semibold text-content">{p.serviceName}</td>
                    <td className="font-mono text-[11px] text-muted">
                      {p.namespace}
                    </td>
                    <td className="text-muted">
                      {p.profileType === "process_cpu:cpu" ? "CPU Sampling (eBPF)" : p.profileType}
                    </td>
                    <td className="text-right">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        {translate(p.status)}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
