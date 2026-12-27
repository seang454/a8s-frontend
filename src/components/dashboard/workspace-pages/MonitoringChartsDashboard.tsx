"use client";

import * as React from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  XAxis,
  YAxis,
} from "recharts";
import { Search } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import type { MonitoringOverviewRecord } from "@/types/monitoring";
import { EmptyState } from "@/components/ui/empty-state";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { StatStrip } from "@/components/ui/stat-strip";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { cn } from "@/lib/utils";

function formatCpuHuman(cores: number): string {
  if (!Number.isFinite(cores) || cores <= 0) return "0m";
  if (cores < 1) return `${Math.round(cores * 1000)}m`;
  return `${cores.toFixed(2)} cores`;
}

function formatBytesHuman(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KiB", "MiB", "GiB", "TiB"];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const val = bytes / 1024 ** idx;
  return `${val.toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}

function formatRateHuman(bps: number): string {
  return `${formatBytesHuman(bps)}/s`;
}

function formatTimeTick(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

const lineChartConfig = {
  cpuCores: {
    label: "CPU Load (cores)",
    color: "var(--chart-1)",
  },
  memoryGiB: {
    label: "Memory (GiB)",
    color: "var(--chart-2)",
  },
  errorRate: {
    label: "5xx Error Rate (%)",
    color: "var(--chart-4)",
  },
} satisfies ChartConfig;

export function MonitoringChartsDashboard({
  overview,
}: {
  overview: MonitoringOverviewRecord | null;
}) {
  const { t } = useDashboardI18n();
  const [activeLineMetric, setActiveLineMetric] = React.useState<
    "cpuCores" | "memoryGiB" | "errorRate"
  >("cpuCores");
  const [workloadQuery, setWorkloadQuery] = React.useState("");
  const [workloadStatus, setWorkloadStatus] = React.useState<
    "all" | "healthy" | "pending" | "degraded"
  >("all");
  const [workloadNamespace, setWorkloadNamespace] = React.useState<string>("__all__");

  const ns = overview?.namespaceMetrics;
  const telemetry = overview?.telemetry;
  const totalPods = ns?.totalPods ?? 0;
  const runningPods = ns?.runningPods ?? 0;
  const totalThroughput =
    (ns?.networkReceiveBytesPerSecond ?? 0) + (ns?.networkTransmitBytesPerSecond ?? 0);

  // Merge Prometheus CPU, Memory, and Error Rate time-series into a unified human-readable dataset
  const timeSeriesData = React.useMemo(() => {
    const cpuPoints =
      overview?.namespaceSeries?.find((s) => s.key === "cpu")?.points ?? [];
    const memPoints =
      overview?.namespaceSeries?.find((s) => s.key === "memory")?.points ?? [];
    const errPoints = telemetry?.errorRateSeries ?? [];

    const len = Math.max(cpuPoints.length, memPoints.length, errPoints.length);
    if (len === 0) {
      const nowIso = new Date().toISOString();
      return [
        {
          timeLabel: formatTimeTick(nowIso),
          cpuCores: Number((ns?.cpuCores ?? 0).toFixed(3)),
          memoryGiB: Number(((ns?.memoryBytes ?? 0) / 1024 ** 3).toFixed(2)),
          errorRate: Number((telemetry?.errorRatePercent ?? 0).toFixed(2)),
        },
      ];
    }

    const rows: Array<{
      timeLabel: string;
      cpuCores: number;
      memoryGiB: number;
      errorRate: number;
    }> = [];

    for (let i = 0; i < len; i++) {
      const ts =
        cpuPoints[i]?.timestamp ||
        memPoints[i]?.timestamp ||
        errPoints[i]?.timestamp ||
        new Date().toISOString();
      rows.push({
        timeLabel: formatTimeTick(ts),
        cpuCores: Number((cpuPoints[i]?.value ?? 0).toFixed(3)),
        memoryGiB: Number(((memPoints[i]?.value ?? 0) / 1024 ** 3).toFixed(2)),
        errorRate: Number((errPoints[i]?.value ?? 0).toFixed(2)),
      });
    }
    return rows;
  }, [overview, telemetry, ns]);

  // Top 7 workloads by CPU (millicores) for horizontal bar chart
  const topWorkloadsBarData = React.useMemo(() => {
    const list = [...(overview?.projects ?? [])]
      .sort((a, b) => (b.cpuCores ?? 0) - (a.cpuCores ?? 0))
      .slice(0, 7)
      .map((p) => ({
        name: p.name.length > 22 ? `${p.name.slice(0, 20)}…` : p.name,
        fullName: p.name,
        cpuMillicores: Math.max(1, Math.round((p.cpuCores ?? 0) * 1000)),
      }));
    return list;
  }, [overview?.projects]);

  const workloadNamespaces = React.useMemo(() => {
    const set = new Set<string>();
    for (const p of overview?.projects ?? []) {
      if (p.namespace) set.add(p.namespace);
    }
    return Array.from(set).sort();
  }, [overview?.projects]);

  const filteredWorkloads = React.useMemo(() => {
    const list = overview?.projects ?? [];
    const q = workloadQuery.trim().toLowerCase();
    return list.filter((p) => {
      if (workloadNamespace !== "__all__" && p.namespace !== workloadNamespace) {
        return false;
      }
      if (workloadStatus !== "all") {
        const isHealthy = p.failedPods === 0 && p.pendingPods === 0;
        if (workloadStatus === "healthy" && !isHealthy) return false;
        if (workloadStatus === "degraded" && p.failedPods === 0) return false;
        if (workloadStatus === "pending" && (p.failedPods > 0 || p.pendingPods === 0)) {
          return false;
        }
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.namespace.toLowerCase().includes(q) ||
        p.status.toLowerCase().includes(q)
      );
    });
  }, [overview?.projects, workloadQuery, workloadStatus, workloadNamespace]);

  const uptime = telemetry?.uptimePercent;
  const latency = telemetry?.p95LatencyMs;
  const restarts = ns?.restartsLastHour ?? 0;

  return (
    <div className="grid w-full grid-cols-1 gap-6">
      <StatStrip
        items={[
          {
            label: t("Running Pods"),
            value: runningPods,
            hint: t("of {0}", [totalPods]),
            tone:
              totalPods === 0 || runningPods === totalPods
                ? "default"
                : runningPods / totalPods < 0.8
                  ? "danger"
                  : "warning",
          },
          { label: t("CPU Usage"), value: formatCpuHuman(ns?.cpuCores ?? 0) },
          { label: t("Memory Used"), value: formatBytesHuman(ns?.memoryBytes ?? 0) },
          { label: "Throughput", value: formatRateHuman(totalThroughput) },
          {
            label: "Latency p95",
            value: typeof latency === "number" ? `${latency.toFixed(0)} ms` : "—",
          },
          {
            label: t("Restarts (1h)"),
            value: restarts,
            tone: restarts > 0 ? "warning" : "default",
          },
          {
            label: "Uptime",
            value: typeof uptime === "number" ? `${uptime.toFixed(2)}%` : "—",
          },
        ]}
      />

      <div className="a8s-glass-card grid divide-y divide-(--app-border) rounded-2xl lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:divide-x lg:divide-y-0">
        <section className="grid min-w-0 content-start gap-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="m-0 text-[15px] font-semibold text-content">
              {t("Usage over the last hour")}
            </h3>
            <SegmentedControl
              label={t("Metric")}
              value={activeLineMetric}
              onChange={setActiveLineMetric}
              options={[
                { value: "cpuCores", label: "CPU" },
                { value: "memoryGiB", label: t("Memory") },
                { value: "errorRate", label: t("Errors") },
              ]}
            />
          </div>
          <ChartContainer config={lineChartConfig} className="aspect-auto h-[260px] w-full">
            <AreaChart
              accessibilityLayer
              data={timeSeriesData}
              margin={{ left: 0, right: 8, top: 8 }}
            >
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="timeLabel"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={36}
              />
              <YAxis tickLine={false} axisLine={false} width={40} tick={{ fontSize: 12 }} />
              <ChartTooltip content={<ChartTooltipContent indicator="line" />} />
              <Area
                dataKey={activeLineMetric}
                type="monotone"
                stroke={`var(--color-${activeLineMetric})`}
                fill={`var(--color-${activeLineMetric})`}
                fillOpacity={0.1}
                strokeWidth={2}
              />
            </AreaChart>
          </ChartContainer>
        </section>

        <section className="grid min-w-0 content-start gap-5 p-5 sm:p-6">
          <h3 className="m-0 flex min-h-9 items-center text-[15px] font-semibold text-content">
            {t("Top Workloads by CPU Usage")}
          </h3>
          {topWorkloadsBarData.length > 0 ? (
            <ul className="m-0 grid list-none gap-4 p-0">
              {topWorkloadsBarData.map((workload) => (
                <li key={workload.fullName} className="grid grid-cols-1 gap-1.5">
                  <div className="flex items-baseline justify-between gap-4 text-[13px]">
                    <span className="truncate text-soft" title={workload.fullName}>
                      {workload.fullName}
                    </span>
                    <span className="shrink-0 font-medium tabular-nums text-content">
                      {workload.cpuMillicores}m
                    </span>
                  </div>
                  <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-(--app-surface-strong)">
                    <div
                      className="h-full rounded-full bg-(--chart-1)"
                      style={{
                        width: `${(workload.cpuMillicores / topWorkloadsBarData[0].cpuMillicores) * 100}%`,
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState compact title={t("No active workload CPU metrics reported yet.")} />
          )}
        </section>
      </div>

      <section className="a8s-glass-card overflow-hidden rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--app-border) px-5 py-3.5">
          <h3 className="m-0 flex items-baseline gap-2 text-[15px] font-semibold text-content">
            {t("Active Workloads")}
            <span className="text-[13px] font-medium tabular-nums text-muted">
              {filteredWorkloads.length}
            </span>
          </h3>
          {(overview?.projects ?? []).length > 0 ? (
            <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
              <label className="relative w-full sm:w-60">
                <span className="sr-only">{t("Search workload or namespace...")}</span>
                <Search
                  size={14}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                />
                <input
                  type="search"
                  value={workloadQuery}
                  onChange={(e) => setWorkloadQuery(e.target.value)}
                  placeholder={t("Search workloads")}
                  className="a8s-form-input pl-9"
                />
              </label>
              {workloadNamespaces.length > 1 ? (
                <Select value={workloadNamespace} onValueChange={setWorkloadNamespace}>
                  <SelectTrigger aria-label={t("Filter workloads by namespace")} className="pl-4">
                    <SelectValue placeholder={t("All Namespaces")} />
                  </SelectTrigger>
                  <SelectContent align="end">
                    <SelectItem value="__all__">{t("All Namespaces")}</SelectItem>
                    {workloadNamespaces.map((nsName) => (
                      <SelectItem key={nsName} value={nsName}>
                        {nsName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : null}
              <SegmentedControl
                label={t("Status")}
                value={workloadStatus}
                onChange={setWorkloadStatus}
                options={[
                  { value: "all", label: t("All") },
                  { value: "healthy", label: t("Healthy") },
                  { value: "pending", label: t("Pending") },
                  { value: "degraded", label: t("Degraded") },
                ]}
              />
            </div>
          ) : null}
        </div>

        {filteredWorkloads.length === 0 ? (
          <EmptyState
            compact
            title={
              (overview?.projects ?? []).length === 0
                ? t("Nothing is running yet")
                : t("No workloads match your filter.")
            }
            description={
              (overview?.projects ?? []).length === 0
                ? t("Workloads appear here a minute after your first deployment.")
                : undefined
            }
          />
        ) : (
          <div className="relative overflow-x-auto">
            <table className="a8s-table">
              <thead>
                <tr>
                  <th>Workload</th>
                  <th>Namespace</th>
                  <th>{t("Status")}</th>
                  <th className="!text-right">Pods</th>
                  <th className="!text-right">{t("CPU Usage")}</th>
                  <th className="!text-right">{t("Restarts (1h)")}</th>
                </tr>
              </thead>
              <tbody>
                {filteredWorkloads.slice(0, 20).map((w) => {
                  const isHealthy = w.failedPods === 0 && w.pendingPods === 0;
                  return (
                    <tr key={w.id}>
                      <td className="font-medium text-content">{w.name}</td>
                      <td>{w.namespace}</td>
                      <td>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 font-medium",
                            isHealthy
                              ? "text-emerald-700 dark:text-emerald-300"
                              : w.failedPods > 0
                                ? "text-rose-700 dark:text-rose-300"
                                : "text-amber-700 dark:text-amber-300",
                          )}
                        >
                          <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
                          {isHealthy ? t("Healthy") : w.failedPods > 0 ? t("Degraded") : t("Pending")}
                        </span>
                      </td>
                      <td className="text-right tabular-nums">
                        {w.runningPods} / {w.totalPods}
                      </td>
                      <td className="text-right tabular-nums">{formatCpuHuman(w.cpuCores)}</td>
                      <td className="text-right tabular-nums">{w.restartsLastHour}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
