"use client";

import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Download,
  Gauge,
  RefreshCw,
  Terminal,
  XCircle,
} from "lucide-react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  downloadBenchmarkReport,
  formatBenchmarkMetric,
  type BenchmarkRunResponse,
} from "@/components/projects/LiveProjectDetail/benchmark-report-utils";
import { toast } from "sonner";

type BenchmarkRunResultPageContentProps = {
  projectId: string;
  runId: string;
};

export function BenchmarkRunResultPageContent({
  projectId,
  runId,
}: BenchmarkRunResultPageContentProps) {
  const router = useRouter();
  const [run, setRun] = useState<BenchmarkRunResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadRun() {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`/api/v1/projects/live/${projectId}/benchmark/runs/${runId}`, {
          cache: "no-store",
        });
        const payload = await response.json().catch(() => null);

        if (!response.ok) {
          throw new Error(payload?.message || "Could not load benchmark result.");
        }

        if (!cancelled) {
          setRun(payload as BenchmarkRunResponse);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load benchmark result.");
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
      { name: "p50", latency: run.p50LatencyMs || 0 },
      { name: "p80", latency: run.p80LatencyMs || 0 },
      { name: "p95", latency: run.p95LatencyMs || 0 },
      { name: "p99", latency: run.p99LatencyMs || 0 },
    ];
  }, [run]);

  if (loading) {
    return (
      <div className="grid min-h-[420px] place-items-center">
        <div className="flex items-center gap-2 text-base text-muted-foreground">
          <RefreshCw className="h-4 w-4 animate-spin text-primary" />
          Loading benchmark result...
        </div>
      </div>
    );
  }

  if (error || !run) {
    return (
      <div className="grid min-h-[420px] place-items-center">
        <div className="grid gap-4 text-center">
          <p className="m-0 text-base text-red-500">{error || "Benchmark result not found."}</p>
          <button
            type="button"
            onClick={() => router.push(`/project/${projectId}?tab=benchmark`)}
            className="mx-auto inline-flex items-center gap-2 rounded-lg border border-(--dashboard-border) px-4 py-2 text-base font-semibold hover:bg-panel transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Benchmarks
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => router.push(`/project/${projectId}?tab=benchmark`)}
          className="inline-flex items-center gap-2 rounded-lg border border-(--dashboard-border) px-3 py-2 text-base font-semibold hover:bg-panel transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        <button
          type="button"
          onClick={() => {
            void downloadBenchmarkReport(run).then(() => {
              toast.success("Benchmark report downloaded.");
            });
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-base font-bold text-white shadow-sm hover:opacity-90 transition-opacity"
        >
          <Download className="h-4 w-4" />
          Download PDF
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(260px,0.95fr)_minmax(0,2fr)]">
        <div className="grid gap-4 content-start">
          <MetricCard
            label="Requests / Second"
            value={formatBenchmarkMetric(run.requestsPerSecond, " rps")}
            helper="Mean throughput across all concurrent requests"
            icon={<Gauge className="h-4 w-4 text-primary" />}
          />
          <MetricCard
            label="Time / Request (Mean)"
            value={formatBenchmarkMetric(run.timePerRequestMs, " ms")}
            helper="Average latency per concurrent batch"
            icon={<Clock className="h-4 w-4 text-yellow-500" />}
          />
          <div
            className="grid gap-3 rounded-xl border border-(--dashboard-border) p-5 shadow-sm"
            style={{ background: "var(--dashboard-panel)" }}
          >
            <div className="flex items-center justify-between text-base font-semibold uppercase tracking-wider text-muted-foreground">
              <span>Complete vs Failed</span>
              <Activity className="h-4 w-4 text-emerald-500" />
            </div>
            <div className="mt-1 flex items-center gap-2 text-2xl font-black text-foreground">
              <span className="flex items-center gap-1 text-emerald-500">
                <CheckCircle2 className="h-5 w-5" />
                {run.completeRequests || 0}
              </span>
              <span className="text-lg text-muted-foreground">/</span>
              <span className="flex items-center gap-1 text-red-500">
                <XCircle className="h-5 w-5" />
                {run.failedRequests || 0}
              </span>
            </div>
            <span className="text-base text-muted-foreground">Total transferred requests evaluation</span>
          </div>
        </div>

        <div
          className="grid gap-4 rounded-xl border border-(--dashboard-border) p-6 shadow-sm"
          style={{ background: "var(--dashboard-panel)" }}
        >
          <h3 className="m-0 flex items-center gap-2 text-base font-bold">
            <Activity className="h-4 w-4 text-primary" />
            Latency Distribution Percentiles (ms)
          </h3>
          <div className="h-[300px] w-full pt-2">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" stroke="var(--dashboard-muted)" fontSize={12} tickLine={false} />
                  <YAxis stroke="var(--dashboard-muted)" fontSize={12} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: "var(--dashboard-panel)",
                      borderColor: "var(--dashboard-border)",
                      borderRadius: "8px",
                      fontSize: "16px",
                    }}
                  />
                  <Bar dataKey="latency" fill="var(--dashboard-accent)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full w-full items-center justify-center rounded-lg border border-dashed border-(--dashboard-border) text-base text-muted-foreground">
                No percentile data available for this run.
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-3 rounded-xl border border-(--dashboard-border) p-6 shadow-sm" style={{ background: "#0f172a" }}>
        <div className="flex flex-wrap items-center justify-between gap-2 text-base font-semibold text-slate-400">
          <span className="flex items-center gap-1.5">
            <Terminal className="h-4 w-4 text-slate-300" />
            Raw Apache Benchmark Output
          </span>
          <span className="min-w-0 truncate">Target: {run.targetUrl}</span>
        </div>
        <pre className="m-0 max-h-[460px] overflow-x-auto rounded-lg border border-slate-800 bg-[#1F2937] p-4 font-mono text-base leading-relaxed text-slate-300 whitespace-pre-wrap">
          {run.status === "RUNNING" || run.status === "QUEUED" ? (
            <span className="animate-pulse text-slate-500">ab is warming up... waiting for server response buffer...</span>
          ) : run.rawOutput ? (
            run.rawOutput
          ) : run.errorMessage ? (
            <span className="text-red-400">{run.errorMessage}</span>
          ) : (
            "No raw output recorded."
          )}
        </pre>
      </div>
    </div>
  );
}

function MetricCard({
  label,
  value,
  helper,
  icon,
}: {
  label: string;
  value: string;
  helper: string;
  icon: ReactNode;
}) {
  return (
    <div
      className="grid gap-3 rounded-xl border border-(--dashboard-border) p-5 shadow-sm"
      style={{ background: "var(--dashboard-panel)" }}
    >
      <div className="flex items-center justify-between text-base font-semibold uppercase tracking-wider text-muted-foreground">
        <span>{label}</span>
        {icon}
      </div>
      <div className="mt-1 text-3xl font-black text-foreground">{value}</div>
      <span className="text-base text-muted-foreground">{helper}</span>
    </div>
  );
}
