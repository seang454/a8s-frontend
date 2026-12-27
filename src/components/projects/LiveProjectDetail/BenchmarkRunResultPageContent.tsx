"use client";

import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  Activity,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Gauge,
  Globe,
  HardDriveDownload,
  RefreshCw,
  Terminal,
  XCircle,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  downloadBenchmarkReport,
  formatBenchmarkMetric,
  type BenchmarkRunResponse,
} from "@/components/projects/LiveProjectDetail/benchmark-report-utils";
import { toast } from "sonner";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { translateNow } from "@/lib/i18n/dashboardCopy";

type BenchmarkRunResultPageContentProps = {
  projectId: string;
  runId: string;
};

const latencyChartConfig = {
  latency: {
    label: "Latency (ms)",
    color: "#0ea5e9",
  },
} satisfies ChartConfig;

const outcomeChartConfig = {
  completed: {
    label: "Completed",
    color: "#10b981",
  },
  failed: {
    label: "Failed",
    color: "#f43f5e",
  },
} satisfies ChartConfig;

const PERCENTILE_COLORS = ["#10b981", "#0ea5e9", "#f59e0b", "#f43f5e"];

function formatRunDate(iso?: string) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function BenchmarkRunResultPageContent({
  projectId,
  runId,
}: BenchmarkRunResultPageContentProps) {
  const { t } = useDashboardI18n();
  const router = useRouter();
  const [run, setRun] = useState<BenchmarkRunResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedOutput, setCopiedOutput] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadRun() {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(
          `/api/v1/projects/live/${projectId}/benchmark/runs/${runId}`,
          { cache: "no-store" },
        );
        const payload = await response.json().catch(() => null);

        if (!response.ok) {
          throw new Error(payload?.message || "Could not load benchmark result.");
        }

        if (!cancelled) {
          setRun(payload as BenchmarkRunResponse);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not load benchmark result.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadRun();

    return () => {
      cancelled = true;
    };
  }, [projectId, runId]);

  const chartData = useMemo(() => {
    if (!run || run.status !== "COMPLETED") return [];
    return [
      { name: "P50", latency: run.p50LatencyMs ?? 0, fill: PERCENTILE_COLORS[0] },
      { name: "P80", latency: run.p80LatencyMs ?? 0, fill: PERCENTILE_COLORS[1] },
      { name: "P95", latency: run.p95LatencyMs ?? 0, fill: PERCENTILE_COLORS[2] },
      { name: "P99", latency: run.p99LatencyMs ?? 0, fill: PERCENTILE_COLORS[3] },
    ];
  }, [run]);

  const outcomeData = useMemo(() => {
    if (!run) return [];
    const ok = run.completeRequests ?? 0;
    const fail = run.failedRequests ?? 0;
    if (ok === 0 && fail === 0) return [];
    return [
      { name: "Completed", value: ok, fill: "#10b981" },
      ...(fail > 0 ? [{ name: "Failed", value: fail, fill: "#f43f5e" }] : []),
    ];
  }, [run]);

  const successRate = useMemo(() => {
    if (!run) return 0;
    const ok = run.completeRequests ?? 0;
    const fail = run.failedRequests ?? 0;
    const total = ok + fail;
    if (total === 0) return 0;
    return Math.round((ok / total) * 1000) / 10;
  }, [run]);

  async function handleCopyOutput() {
    if (!run?.rawOutput) return;
    try {
      await navigator.clipboard.writeText(run.rawOutput);
      setCopiedOutput(true);
      toast.success(translateNow("Raw telemetry copied to clipboard."));
      window.setTimeout(() => setCopiedOutput(false), 2000);
    } catch {
      toast.error(translateNow("Could not copy to clipboard."));
    }
  }

  if (loading) {
    return (
      <div className="grid gap-5">
        <div className="h-20 a8s-skeleton rounded-2xl" />
        <div className="a8s-stagger grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 a8s-skeleton rounded-2xl"
            />
          ))}
        </div>
        <div className="h-72 a8s-skeleton rounded-2xl" />
      </div>
    );
  }

  if (error || !run) {
    return (
      <div className="flex min-h-[380px] flex-col items-center justify-center rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) p-8 text-center">
        <XCircle className="h-9 w-9 text-rose-700 dark:text-rose-300" />
        <h3 className="mt-3 text-sm font-semibold text-(--dashboard-text)">
          {t("Benchmark result unavailable")}
        </h3>
        <p className="mt-1 max-w-md text-xs text-(--dashboard-muted)">
          {t(error) || t("The requested benchmark run could not be found.")}
        </p>
        <button
          type="button"
          onClick={() => router.push(`/project/${projectId}?tab=benchmark`)}
          className="mt-4 inline-flex h-9 items-center gap-2 rounded-full border border-(--dashboard-border) bg-(--dashboard-panel-soft) px-4 text-xs font-semibold text-(--dashboard-text) hover:bg-(--dashboard-panel) cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t("Back to Testing Kit")}
        </button>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className="grid gap-5"
    >
      {/* Top Action & Run Summary Header */}
      <div className="rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => router.push(`/project/${projectId}?tab=benchmark`)}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-(--dashboard-border) bg-(--dashboard-panel-soft) px-3 text-xs font-semibold text-(--dashboard-text) transition-colors hover:bg-(--dashboard-panel) cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {t("Back")}
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm font-semibold text-(--dashboard-text)">
                {t("Run #")}{run.id.slice(0, 8)}
              </span>
              <ResultStatusPill status={run.status} />
              <span className="rounded-full border border-(--dashboard-border) bg-(--dashboard-panel-soft) px-2 py-0.5 font-mono text-[11px] font-medium text-(--dashboard-muted)">
                {run.concurrency}c · {run.totalRequests.toLocaleString()} reqs
              </span>
              {run.createdAt && (
                <span className="text-xs text-(--dashboard-muted)">
                  {formatRunDate(run.createdAt)}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {run.rawOutput && (
              <button
                type="button"
                onClick={() => void handleCopyOutput()}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-(--dashboard-border) bg-(--dashboard-panel-soft) px-3 text-xs font-semibold text-(--dashboard-text) transition-colors hover:bg-(--dashboard-panel) cursor-pointer"
              >
                {copiedOutput ? (
                  <Check className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copiedOutput ? t("Copied") : t("Copy Log")}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                void downloadBenchmarkReport(run).then(() => {
                  toast.success(translateNow("Benchmark PDF report downloaded."));
                });
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1e3a5f] px-4 text-xs font-semibold text-white transition-all hover:bg-[#172e4c] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              {t("Download PDF")}
            </button>
          </div>
        </div>

        {/* Target URL Strip */}
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-(--dashboard-border) bg-(--dashboard-panel-soft)/60 px-3.5 py-2 text-xs">
          <div className="flex min-w-0 items-center gap-2">
            <Globe className="h-3.5 w-3.5 shrink-0 text-sky-700 dark:text-sky-300" />
            <span className="shrink-0 font-semibold text-(--dashboard-muted)">
              {t("Target")}
            </span>
            <a
              href={run.targetUrl}
              target="_blank"
              rel="noreferrer"
              className="truncate font-mono font-medium text-sky-700 hover:underline dark:text-sky-300"
            >
              {run.targetUrl}
            </a>
          </div>
          <a
            href={run.targetUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-(--dashboard-muted) hover:text-(--dashboard-text)"
          >
            {t("Open")}
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="a8s-stagger grid grid-cols-2 gap-3 lg:grid-cols-4">
        <ResultKpiCard
          label="Throughput"
          value={formatBenchmarkMetric(run.requestsPerSecond, "")}
          unit="req/s"
          helper={t("Mean concurrent throughput")}
          icon={<Gauge className="h-4 w-4 text-emerald-700 dark:text-emerald-300" />}
          accentClass="border-emerald-500/40"
        />
        <ResultKpiCard
          label={t("Mean Latency")}
          value={formatBenchmarkMetric(run.timePerRequestMs, "")}
          unit="ms"
          helper={t("Average request duration")}
          icon={<Clock className="h-4 w-4 text-sky-700 dark:text-sky-300" />}
          accentClass="border-sky-500/40"
        />
        <ResultKpiCard
          label={t("Transfer Rate")}
          value={formatBenchmarkMetric(run.transferRateKbytes, "")}
          unit="KB/s"
          helper={t("Network bandwidth received")}
          icon={<HardDriveDownload className="h-4 w-4 text-slate-600 dark:text-slate-300" />}
          accentClass="border-l-indigo-500"
        />
        <ResultKpiCard
          label={t("Success Rate")}
          value={`${successRate}%`}
          helper={t("{0} completed · {1} failed", [run.completeRequests ?? 0, run.failedRequests ?? 0])}
          icon={
            (run.failedRequests ?? 0) > 0 ? (
              <XCircle className="h-4 w-4 text-rose-700 dark:text-rose-300" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-teal-600 dark:text-teal-400" />
            )
          }
          accentClass={
            (run.failedRequests ?? 0) > 0
              ? "border-rose-500/40"
              : "border-l-teal-500"
          }
        />
      </div>

      {/* Charts Row: Latency Distribution (8 cols) + Request Outcome Donut (4 cols) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) p-5 lg:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="m-0 flex items-center gap-2 text-sm font-semibold text-(--dashboard-text)">
                <Activity className="h-4 w-4 text-sky-700 dark:text-sky-300" />
                {t("Latency Distribution Percentiles")}
              </h3>
              <p className="m-0 text-xs text-(--dashboard-muted)">
                {t("Percentage of requests completed within each threshold (ms)")}
              </p>
            </div>
            {chartData.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {chartData.map((d) => (
                  <span
                    key={d.name}
                    className="inline-flex items-center gap-1 rounded-full border border-(--dashboard-border) bg-(--dashboard-panel-soft) px-2 py-0.5 font-mono text-[11px] font-semibold text-(--dashboard-text)"
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: d.fill }}
                    />
                    {d.name}: {d.latency.toFixed(0)}ms
                  </span>
                ))}
              </div>
            )}
          </div>

          {chartData.length > 0 ? (
            <ChartContainer
              config={latencyChartConfig}
              className="h-[250px] w-full"
            >
              <BarChart
                data={chartData}
                margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="name"
                  tickLine={false}
                  axisLine={false}
                  fontSize={12}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  fontSize={11}
                  unit="ms"
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="latency" radius={[8, 8, 0, 0]} maxBarSize={56}>
                  {chartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ChartContainer>
          ) : (
            <div className="flex h-[250px] items-center justify-center rounded-xl border border-dashed border-(--dashboard-border) bg-(--dashboard-panel-soft)/40 text-xs text-(--dashboard-muted)">
              {t("No percentile data recorded for this run.")}
            </div>
          )}
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) p-5 lg:col-span-4">
          <div>
            <h3 className="m-0 text-sm font-semibold text-(--dashboard-text)">
              {t("Request Outcomes")}
            </h3>
            <p className="m-0 text-xs text-(--dashboard-muted)">
              {t("Completed vs failed HTTP calls")}
            </p>
          </div>

          {outcomeData.length > 0 ? (
            <div className="relative my-2 flex items-center justify-center">
              <ChartContainer
                config={outcomeChartConfig}
                className="h-[190px] w-full"
              >
                <PieChart>
                  <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                  <Pie
                    data={outcomeData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={56}
                    outerRadius={80}
                    strokeWidth={3}
                  >
                    {outcomeData.map((item) => (
                      <Cell key={item.name} fill={item.fill} />
                    ))}
                  </Pie>
                </PieChart>
              </ChartContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-xl font-semibold text-(--dashboard-text)">
                  {successRate}%
                </span>
                <span className="text-[11px] font-semibold text-(--dashboard-muted)">
                  {t("Success")}
                </span>
              </div>
            </div>
          ) : (
            <div className="flex h-[190px] items-center justify-center text-xs text-(--dashboard-muted)">
              {t("No request data")}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 border-t border-(--dashboard-border) pt-3 text-xs">
            <div className="rounded-xl bg-emerald-500/10 px-3 py-2">
              <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                {t("Completed")}
              </div>
              <div className="mt-0.5 font-mono text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                {(run.completeRequests ?? 0).toLocaleString()}
              </div>
            </div>
            <div className="rounded-xl bg-rose-500/10 px-3 py-2">
              <div className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                {t("Failed")}
              </div>
              <div className="mt-0.5 font-mono text-sm font-semibold text-rose-700 dark:text-rose-300">
                {(run.failedRequests ?? 0).toLocaleString()}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Raw Telemetry Terminal */}
      <div className="overflow-hidden rounded-2xl border border-slate-800/80 bg-[#0d1117]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#161b22] px-4 py-2.5">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
            <span className="ml-2 inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-slate-200">
              <Terminal className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300" />
              {t("Raw Benchmark Telemetry")}
            </span>
          </div>
          {run.rawOutput && (
            <button
              type="button"
              onClick={() => void handleCopyOutput()}
              className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-1 font-mono text-[11px] font-medium text-slate-300 transition-colors hover:bg-slate-700 hover:text-white cursor-pointer"
            >
              {copiedOutput ? (
                <Check className="h-3 w-3 text-emerald-700 dark:text-emerald-300" />
              ) : (
                <Copy className="h-3 w-3" />
              )}
              {copiedOutput ? t("Copied") : t("Copy")}
            </button>
          )}
        </div>
        <pre className="m-0 max-h-[380px] overflow-auto p-4 font-mono text-xs leading-relaxed text-slate-200 whitespace-pre-wrap [scrollbar-width:thin]">
          {run.status === "RUNNING" || run.status === "QUEUED" ? (
            <span className="inline-flex items-center gap-2 text-slate-400">
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              Running load test... waiting for worker metrics...
            </span>
          ) : run.rawOutput ? (
            run.rawOutput
          ) : run.errorMessage ? (
            <span className="text-rose-700 dark:text-rose-300">{run.errorMessage}</span>
          ) : (
            "No raw output recorded."
          )}
        </pre>
      </div>
    </motion.div>
  );
}

function ResultStatusPill({
  status,
}: {
  status: BenchmarkRunResponse["status"];
}) {
  const { t } = useDashboardI18n();
  if (status === "COMPLETED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        {t("Completed")}
      </span>
    );
  }
  if (status === "FAILED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/25 bg-rose-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
        <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
        {t("Failed")}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/25 bg-sky-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 dark:text-sky-300">
      <span className="h-1.5 w-1.5 animate-ping rounded-full bg-sky-500" />
      {status === "QUEUED" ? t("Queued") : t("Running")}
    </span>
  );
}

function ResultKpiCard({
  label,
  value,
  unit,
  helper,
  icon,
  accentClass,
}: {
  label: string;
  value: string;
  unit?: string;
  helper: string;
  icon: ReactNode;
  accentClass: string;
}) {
  const { t } = useDashboardI18n();
  return (
    <div
      className={`rounded-2xl border border-(--dashboard-border) ${accentClass} bg-(--dashboard-panel) p-4`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-(--dashboard-muted)">
          {t(label)}
        </span>
        {icon}
      </div>
      <div className="mt-2 flex items-baseline gap-1">
        <span className="font-mono text-2xl font-semibold tracking-tight text-(--dashboard-text)">
          {value}
        </span>
        {unit && (
          <span className="text-xs font-medium text-(--dashboard-muted)">
            {unit}
          </span>
        )}
      </div>
      <div className="mt-1 truncate text-[11px] text-(--dashboard-muted)">
        {t(helper)}
      </div>
    </div>
  );
}
