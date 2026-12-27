"use client";

import { useState, useEffect, useMemo } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { ViewportPortal } from "@/components/ui/viewport-portal";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import {
  fetchBenchmarkRuns,
  pollActiveBenchmarkRun,
  startBenchmarkRun,
  deleteBenchmarkRun,
  clearBenchmarkError,
} from "@/store/slices/benchmark-slice";
import {
  fetchLiveMonolithRouteCheckJob,
  startLiveMonolithRouteCheck,
  type RouteCheckJobRecord,
} from "@/lib/live-project-client";
import { Download, Gauge, Plus, RefreshCw, Route, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  downloadBenchmarkReport,
  type BenchmarkRunResponse,
} from "@/components/projects/LiveProjectDetail/benchmark-report-utils";
import { ActionMenu } from "@/components/ui/action-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Field, SettingsList, SettingsSection } from "@/components/ui/settings-section";
import { StatStrip } from "@/components/ui/stat-strip";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { translateNow } from "@/lib/i18n/dashboardCopy";

type TestingKitTab = "load" | "routes";

const PRESETS = [
  {
    id: "smoke",
    name: "Smoke Test",
    subtitle: "Quick health check",
    concurrency: 10,
    totalRequests: 100,
  },
  {
    id: "standard",
    name: "Standard Load",
    subtitle: "Typical production burst",
    concurrency: 50,
    totalRequests: 1000,
  },
  {
    id: "storm",
    name: "Heavy Storm",
    subtitle: "High-concurrency stress",
    concurrency: 100,
    totalRequests: 5000,
  },
];

const latencyChartConfig = {
  ms: {
    label: "Latency (ms)",
    color: "var(--primary)",
  },
} satisfies ChartConfig;

const throughputChartConfig = {
  rps: {
    label: "Requests / sec",
    color: "var(--primary)",
  },
} satisfies ChartConfig;

function formatDateTime(iso: string) {
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function MonolithBenchmarkView({
  projectId,
  deployUrl,
}: {
  projectId: string;
  deployUrl?: string | null;
}) {
  const { t } = useDashboardI18n();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { runs, loadingRuns, running, activeRunId, error } = useAppSelector(
    (state) => state.benchmark,
  );

  const [concurrency, setConcurrency] = useState(50);
  const [totalRequests, setTotalRequests] = useState(1000);
  const [targetPath, setTargetPath] = useState("/");
  const [headers, setHeaders] = useState<{ key: string; value: string }[]>([
    { key: "X-Stress-Test", value: "a8s-testing-kit" },
  ]);
  const [activeTestingTab, setActiveTestingTab] =
    useState<TestingKitTab>("load");
  const [routeCheckJob, setRouteCheckJob] =
    useState<RouteCheckJobRecord | null>(null);
  const [routeCheckRunning, setRouteCheckRunning] = useState(false);
  const [pendingDeleteRun, setPendingDeleteRun] =
    useState<BenchmarkRunResponse | null>(null);
  const [deletingRunId, setDeletingRunId] = useState<string | null>(null);
  const [runSearch, setRunSearch] = useState("");
  const [runStatusFilter, setRunStatusFilter] = useState<
    "ALL" | "COMPLETED" | "RUNNING" | "FAILED"
  >("ALL");

  const filteredRuns = useMemo(() => {
    const q = runSearch.trim().toLowerCase();
    return runs.filter((r) => {
      if (runStatusFilter === "COMPLETED" && r.status !== "COMPLETED") return false;
      if (runStatusFilter === "FAILED" && r.status !== "FAILED") return false;
      if (runStatusFilter === "RUNNING" && r.status !== "RUNNING" && r.status !== "QUEUED") {
        return false;
      }
      if (!q) return true;
      return (
        r.id.toLowerCase().includes(q) ||
        r.targetUrl.toLowerCase().includes(q) ||
        `${r.concurrency}c / ${r.totalRequests}n`.toLowerCase().includes(q) ||
        r.status.toLowerCase().includes(q)
      );
    });
  }, [runs, runSearch, runStatusFilter]);

  useEffect(() => {
    void dispatch(fetchBenchmarkRuns(projectId));
  }, [dispatch, projectId]);

  useEffect(() => {
    if (error) {
      toast.error(error);
      dispatch(clearBenchmarkError());
    }
  }, [error, dispatch]);

  useEffect(() => {
    if (!activeRunId) return;

    const interval = setInterval(() => {
      void dispatch(pollActiveBenchmarkRun({ projectId, runId: activeRunId }))
        .unwrap()
        .then((data) => {
          if (data.status === "COMPLETED") {
            toast.success(translateNow("Load benchmark completed!"));
            router.push(`/project/${projectId}/benchmark/${data.id}`);
          } else if (data.status === "FAILED") {
            toast.error(
              translateNow("Benchmark failed: ") + (data.errorMessage || translateNow("Unknown error")),
            );
            router.push(`/project/${projectId}/benchmark/${data.id}`);
          }
        })
        .catch(() => {});
    }, 1500);

    return () => clearInterval(interval);
  }, [activeRunId, projectId, dispatch, router]);

  useEffect(() => {
    if (!routeCheckJob?.jobId || routeCheckJob.status !== "RUNNING") {
      return;
    }

    const interval = window.setInterval(() => {
      void fetchLiveMonolithRouteCheckJob(projectId, routeCheckJob.jobId).then(
        (result) => {
          if (!result.ok || !result.data) return;
          setRouteCheckJob(result.data);
          if (result.data.status === "COMPLETED") {
            setRouteCheckRunning(false);
            toast.success(translateNow("Route diagnostics completed."));
          }
          if (result.data.status === "FAILED") {
            setRouteCheckRunning(false);
            toast.error(result.data.errorMessage || translateNow("Route check failed."));
          }
        },
      );
    }, 1500);

    return () => window.clearInterval(interval);
  }, [projectId, routeCheckJob?.jobId, routeCheckJob?.status]);

  const completedRuns = useMemo(
    () => runs.filter((r) => r.status === "COMPLETED"),
    [runs],
  );
  const latestCompleted = completedRuns[0] ?? null;

  const peakRps = useMemo(() => {
    if (completedRuns.length === 0) return null;
    return Math.max(...completedRuns.map((r) => r.requestsPerSecond ?? 0));
  }, [completedRuns]);

  const successRate = useMemo(() => {
    if (!latestCompleted) return null;
    const ok = latestCompleted.completeRequests ?? 0;
    const fail = latestCompleted.failedRequests ?? 0;
    const total = ok + fail;
    if (total === 0) return 100;
    return Math.round((ok / total) * 1000) / 10;
  }, [latestCompleted]);

  const latencyChartData = useMemo(() => {
    if (!latestCompleted) return [];
    return [
      { percentile: "P50", ms: latestCompleted.p50LatencyMs ?? 0 },
      { percentile: "P80", ms: latestCompleted.p80LatencyMs ?? 0 },
      { percentile: "P95", ms: latestCompleted.p95LatencyMs ?? 0 },
      { percentile: "P99", ms: latestCompleted.p99LatencyMs ?? 0 },
    ];
  }, [latestCompleted]);

  const throughputChartData = useMemo(() => {
    return [...completedRuns]
      .slice(0, 8)
      .reverse()
      .map((r, idx) => ({
        run: `#${idx + 1}`,
        rps: Number((r.requestsPerSecond ?? 0).toFixed(1)),
      }));
  }, [completedRuns]);

  const handleStartBenchmark = async () => {
    if (running) return;
    if (concurrency > totalRequests) {
      toast.error(translateNow("Concurrency cannot exceed total requests."));
      return;
    }

    const headersMap: Record<string, string> = {};
    headers.forEach((h) => {
      if (h.key.trim() && h.value.trim()) {
        headersMap[h.key.trim()] = h.value.trim();
      }
    });

    try {
      await dispatch(
        startBenchmarkRun({
          projectId,
          concurrency,
          totalRequests,
          targetPath,
          headers: headersMap,
        }),
      ).unwrap();
      toast.success(translateNow("Load benchmark test started!"));
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : typeof err === "string"
            ? err
            : "Failed to start benchmark test";
      toast.error(msg);
    }
  };

  const handleStartRouteCheck = async () => {
    if (routeCheckRunning) return;
    setRouteCheckRunning(true);
    const result = await startLiveMonolithRouteCheck(projectId);
    if (result.ok && result.data) {
      setRouteCheckJob(result.data);
      toast.success(translateNow("Route diagnostics started."));
      return;
    }
    setRouteCheckRunning(false);
    toast.error(result.message || translateNow("Could not start route check."));
  };

  const handleRefreshHistory = async () => {
    try {
      await dispatch(fetchBenchmarkRuns(projectId)).unwrap();
      toast.success(translateNow("Benchmark history refreshed."));
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : typeof err === "string"
            ? err
            : "Failed to refresh benchmark history";
      toast.error(msg);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDeleteRun) return;
    setDeletingRunId(pendingDeleteRun.id);
    try {
      await dispatch(
        deleteBenchmarkRun({ projectId, runId: pendingDeleteRun.id }),
      ).unwrap();
      toast.success(translateNow("Benchmark run deleted."));
      setPendingDeleteRun(null);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : typeof err === "string"
            ? err
            : "Failed to delete benchmark run";
      toast.error(message);
    } finally {
      setDeletingRunId(null);
    }
  };

  const applyPreset = (c: number, n: number, name: string) => {
    setConcurrency(c);
    setTotalRequests(n);
    toast.info(translateNow("Applied {0} ({1}c / {2}n)", [name, c, n]));
  };

  const addHeader = () => setHeaders([...headers, { key: "", value: "" }]);
  const removeHeader = (index: number) =>
    setHeaders(headers.filter((_, i) => i !== index));
  const updateHeader = (index: number, key: string, value: string) => {
    const next = [...headers];
    next[index] = { key, value };
    setHeaders(next);
  };

  const cleanDomainPreview = deployUrl
    ? deployUrl.replace(/^https?:\/\//, "").replace(/\/+$/, "")
    : null;
  const requestPath = targetPath.startsWith("/") ? targetPath : `/${targetPath}`;
  const activePreset = PRESETS.find(
    (preset) =>
      preset.concurrency === concurrency && preset.totalRequests === totalRequests,
  );

  return (
    <div className="grid w-full grid-cols-1 gap-6">
      <PageHeader
        title={t("Testing Kit")}
        description={
          cleanDomainPreview
            ? t("Measure how {0} behaves under load, and find broken routes.", [cleanDomainPreview])
            : t("Deploy this project first. Tests run against its live URL.")
        }
        actions={
          <SegmentedControl
            label={t("Test type")}
            value={activeTestingTab}
            onChange={setActiveTestingTab}
            options={[
              { value: "load", label: t("Load Testing") },
              { value: "routes", label: t("Route Diagnostics") },
            ]}
          />
        }
      />

      {activeTestingTab === "routes" ? (
        <RouteCheckPanel
          deployUrl={deployUrl}
          job={routeCheckJob}
          running={routeCheckRunning || routeCheckJob?.status === "RUNNING"}
          onRun={() => void handleStartRouteCheck()}
        />
      ) : (
        <>
          <SettingsList>
            <SettingsSection
              title={t("Load profile")}
              description={t("Pick a preset, or set your own numbers.")}
            >
              <div className="grid grid-cols-1 gap-6">
                <SegmentedControl
                  label={t("Load profile")}
                  value={activePreset?.id ?? "custom"}
                  onChange={(presetId) => {
                    const preset = PRESETS.find((item) => item.id === presetId);
                    if (preset) {
                      applyPreset(preset.concurrency, preset.totalRequests, preset.name);
                    }
                  }}
                  options={[
                    ...PRESETS.map((preset) => ({
                      value: preset.id,
                      label: t(preset.name),
                      disabled: running,
                    })),
                    ...(activePreset ? [] : [{ value: "custom", label: t("Custom") }]),
                  ]}
                  className="justify-self-start"
                />
                <div className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
                  <LoadSlider
                    id="benchmark-concurrency"
                    label={t("Concurrent users")}
                    value={concurrency}
                    min={1}
                    max={200}
                    disabled={running}
                    onChange={(nextC) => {
                      setConcurrency(nextC);
                      setTotalRequests((cur) => Math.max(cur, nextC));
                    }}
                  />
                  <LoadSlider
                    id="benchmark-requests"
                    label={t("Total Requests")}
                    value={totalRequests}
                    min={concurrency}
                    max={10000}
                    step={50}
                    disabled={running}
                    onChange={setTotalRequests}
                  />
                </div>
              </div>
            </SettingsSection>

            <SettingsSection
              title={t("Request")}
              description={t("Every request is a GET to this path.")}
            >
              <div className="grid grid-cols-1 gap-6">
                <Field
                  label={t("Target Endpoint Path")}
                  htmlFor="benchmark-path"
                  hint={
                    <span className="font-mono [overflow-wrap:anywhere]">
                      {cleanDomainPreview
                        ? `https://${cleanDomainPreview}${requestPath}`
                        : t("Appended to your live deployment URL")}
                    </span>
                  }
                >
                  <input
                    id="benchmark-path"
                    list="benchmark-path-options"
                    className="a8s-form-input font-mono"
                    value={targetPath}
                    onChange={(e) => setTargetPath(e.target.value)}
                    placeholder="/actuator/health"
                    disabled={running}
                  />
                  <datalist id="benchmark-path-options">
                    {["/", "/actuator/health", "/swagger-ui/index.html"].map((path) => (
                      <option key={path} value={path} />
                    ))}
                  </datalist>
                </Field>

                <div className="grid grid-cols-1 gap-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[13px] font-medium text-soft">{t("Custom Headers")}</span>
                    <ActionMenu
                      label={t("Add header")}
                      icon={Plus}
                      items={[
                        {
                          key: "blank",
                          label: t("Empty header"),
                          disabled: running,
                          onSelect: addHeader,
                        },
                        ...HEADER_PRESETS.map((preset) => ({
                          key: preset.key,
                          label: `${preset.key}: ${preset.value.trim()}`,
                          disabled:
                            running ||
                            headers.some(
                              (h) => h.key.trim().toLowerCase() === preset.key.toLowerCase(),
                            ),
                          onSelect: () =>
                            setHeaders([...headers, { key: preset.key, value: preset.value }]),
                        })),
                      ]}
                    />
                  </div>
                  {headers.length === 0 ? (
                    <p className="m-0 text-[13px] text-muted">{t("No custom headers.")}</p>
                  ) : (
                    headers.map((h, i) => {
                      const isSensitive = /authorization|api-key|token|secret/i.test(h.key);
                      return (
                        <div
                          key={i}
                          className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto] items-center gap-2.5"
                        >
                          <input
                            aria-label={t("Header name")}
                            className="a8s-form-input font-mono"
                            value={h.key}
                            onChange={(e) => updateHeader(i, e.target.value, h.value)}
                            placeholder="Header-Name"
                            disabled={running}
                          />
                          <input
                            aria-label={t("Header value")}
                            type={isSensitive ? "password" : "text"}
                            className="a8s-form-input font-mono"
                            value={h.value}
                            onChange={(e) => updateHeader(i, h.key, e.target.value)}
                            placeholder={isSensitive ? "Bearer <token>" : "value"}
                            disabled={running}
                          />
                          <button
                            type="button"
                            onClick={() => removeHeader(i)}
                            disabled={running}
                            className="a8s-btn-glass size-9 p-0"
                            aria-label={t("Remove header")}
                            title={t("Remove header")}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </SettingsSection>

            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4 sm:px-7">
              <span className="text-[13px] tabular-nums text-muted">
                {t("Sends {0} requests from {1} concurrent users.", [
                  totalRequests.toLocaleString(),
                  concurrency,
                ])}
              </span>
              <button
                type="button"
                onClick={() => void handleStartBenchmark()}
                disabled={running}
                className="a8s-btn-primary h-9 px-5 text-[13px]"
              >
                {running ? <RefreshCw size={14} className="animate-spin" /> : null}
                {running ? t("Running stress test...") : t("Start Load Benchmark")}
              </button>
            </div>
          </SettingsList>

          {completedRuns.length > 0 ? (
            <section className="grid grid-cols-1 gap-4">
              <h3 className="m-0 text-[15px] font-semibold text-content">{t("Latest result")}</h3>
              <StatStrip
                items={[
                  {
                    label: t("Peak Throughput"),
                    value: peakRps !== null ? peakRps.toFixed(1) : "—",
                    hint: "req/s",
                  },
                  {
                    label: t("Median Latency (P50)"),
                    value: latestCompleted?.p50LatencyMs?.toFixed(0) ?? "—",
                    hint: "ms",
                  },
                  {
                    label: t("Tail Latency (P95)"),
                    value: latestCompleted?.p95LatencyMs?.toFixed(0) ?? "—",
                    hint: "ms",
                  },
                  {
                    label: t("Success Rate"),
                    value: successRate !== null ? `${successRate}%` : "—",
                    hint: t("{0} failed", [latestCompleted?.failedRequests ?? 0]),
                    tone: successRate !== null && successRate < 99 ? "danger" : "default",
                  },
                ]}
              />
              <div className="a8s-glass-card grid divide-y divide-(--app-border) rounded-2xl lg:grid-cols-2 lg:divide-x lg:divide-y-0">
                <figure className="m-0 grid min-w-0 gap-4 p-5 sm:p-6">
                  <figcaption className="text-[13px] font-medium text-content">
                    {t("Response time by percentile")}{" "}
                    <span className="font-normal text-muted">(ms)</span>
                  </figcaption>
                  <ChartContainer config={latencyChartConfig} className="h-[200px] w-full">
                    <BarChart data={latencyChartData} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                      <CartesianGrid vertical={false} />
                      <XAxis dataKey="percentile" tickLine={false} axisLine={false} fontSize={12} />
                      <YAxis tickLine={false} axisLine={false} fontSize={12} width={48} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="ms" fill="var(--color-ms)" radius={[4, 4, 0, 0]} maxBarSize={40} />
                    </BarChart>
                  </ChartContainer>
                </figure>
                <figure className="m-0 grid min-w-0 gap-4 p-5 sm:p-6">
                  <figcaption className="text-[13px] font-medium text-content">
                    {t("Throughput across recent runs")}{" "}
                    <span className="font-normal text-muted">(req/s)</span>
                  </figcaption>
                  <ChartContainer config={throughputChartConfig} className="h-[200px] w-full">
                    <AreaChart data={throughputChartData} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                      <CartesianGrid vertical={false} />
                      <XAxis dataKey="run" tickLine={false} axisLine={false} fontSize={12} />
                      <YAxis tickLine={false} axisLine={false} fontSize={12} width={48} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Area
                        type="monotone"
                        dataKey="rps"
                        stroke="var(--color-rps)"
                        fill="var(--color-rps)"
                        fillOpacity={0.1}
                        strokeWidth={2}
                        dot={throughputChartData.length < 3}
                      />
                    </AreaChart>
                  </ChartContainer>
                </figure>
              </div>
            </section>
          ) : null}

          <section className="a8s-glass-card overflow-hidden rounded-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--app-border) px-5 py-3.5">
              <h3 className="m-0 text-[15px] font-semibold text-content">
                {t("Benchmark Execution History")}
              </h3>
              {runs.length > 0 ? (
                <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
                  <SearchField
                    value={runSearch}
                    onChange={setRunSearch}
                    placeholder={t("Search run ID or endpoint...")}
                  />
                  <SegmentedControl
                    label={t("Status")}
                    value={runStatusFilter}
                    onChange={setRunStatusFilter}
                    options={[
                      { value: "ALL", label: t("All") },
                      { value: "COMPLETED", label: t("Completed") },
                      { value: "RUNNING", label: t("Running") },
                      { value: "FAILED", label: t("Failed") },
                    ]}
                  />
                  <button
                    type="button"
                    onClick={() => void handleRefreshHistory()}
                    disabled={loadingRuns}
                    className="a8s-btn-glass size-9 p-0"
                    aria-label={t("Refresh")}
                    title={t("Refresh")}
                  >
                    <RefreshCw size={14} className={loadingRuns ? "animate-spin" : ""} />
                  </button>
                </div>
              ) : null}
            </div>

            {runs.length === 0 ? (
              <EmptyState
                compact
                icon={Gauge}
                title={t("No benchmark runs yet")}
                description={t("Start a benchmark above. Each run is saved here with its report.")}
              />
            ) : filteredRuns.length === 0 ? (
              <EmptyState
                compact
                title={t("No runs match your filter")}
                description={t("Try clearing your search or status filter.")}
              />
            ) : (
              <div className="relative overflow-x-auto">
                <table className="a8s-table">
                  <thead>
                    <tr>
                      <th>{t("Run / Date")}</th>
                      <th>{t("Target Endpoint")}</th>
                      <th>{t("Profile")}</th>
                      <th>{t("Throughput & P95")}</th>
                      <th>{t("Status")}</th>
                      <th>
                        <span className="sr-only">{t("Actions")}</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRuns.map((r) => (
                      <tr key={r.id}>
                        <td className="whitespace-nowrap">
                          <div className="font-medium text-content">{formatDateTime(r.createdAt)}</div>
                          <div className="font-mono text-xs text-muted">{r.id.slice(0, 8)}</div>
                        </td>
                        <td className="max-w-[280px]">
                          <div className="truncate" title={r.targetUrl}>
                            {r.targetUrl.replace(/^https?:\/\//, "")}
                          </div>
                        </td>
                        <td className="whitespace-nowrap tabular-nums">
                          {t("{0} users, {1} requests", [
                            r.concurrency,
                            r.totalRequests.toLocaleString(),
                          ])}
                        </td>
                        <td className="whitespace-nowrap tabular-nums">
                          {r.status === "COMPLETED"
                            ? `${(r.requestsPerSecond ?? 0).toFixed(1)} req/s · ${(r.p95LatencyMs ?? 0).toFixed(0)} ms`
                            : "—"}
                        </td>
                        <td>
                          <RunStatus status={r.status} />
                        </td>
                        <td>
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => router.push(`/project/${projectId}/benchmark/${r.id}`)}
                              className="a8s-btn-glass h-9 px-4 text-[13px]"
                              title={t("View full report")}
                            >
                              {t("View")}
                            </button>
                            <ActionMenu
                              label={t("Actions")}
                              items={[
                                ...(r.status === "COMPLETED"
                                  ? [
                                      {
                                        key: "download",
                                        label: t("Download PDF report"),
                                        icon: Download,
                                        onSelect: () => {
                                          void downloadBenchmarkReport(r).then(() => {
                                            toast.success(
                                              translateNow("Benchmark PDF report downloaded."),
                                            );
                                          });
                                        },
                                      },
                                    ]
                                  : []),
                                {
                                  key: "delete",
                                  label: t("Delete run"),
                                  icon: Trash2,
                                  tone: "danger",
                                  onSelect: () => setPendingDeleteRun(r),
                                },
                              ]}
                            />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {pendingDeleteRun && (
        <ViewportPortal>
          <div
            className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/20 p-4 dark:bg-black/55"
            onClick={() => {
              if (!deletingRunId) setPendingDeleteRun(null);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="delete-run-title"
              onClick={(e) => e.stopPropagation()}
              className="a8s-glass-panel grid w-full max-w-md gap-5 rounded-2xl p-6"
            >
              <div className="grid grid-cols-1 gap-1.5">
                <h3 id="delete-run-title" className="m-0 text-base font-semibold text-content">
                  {t("Delete benchmark run?")}
                </h3>
                <p className="m-0 text-[13.5px] leading-relaxed text-muted">
                  {t("This permanently removes run")}{" "}
                  <span className="font-mono text-content">
                    #{pendingDeleteRun.id.slice(0, 8)}
                  </span>{" "}
                  {t("from your execution history.")}
                </p>
              </div>
              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={Boolean(deletingRunId)}
                  onClick={() => setPendingDeleteRun(null)}
                  className="a8s-btn-glass h-9 px-4 text-[13px]"
                >
                  {t("Cancel")}
                </button>
                <button
                  type="button"
                  disabled={Boolean(deletingRunId)}
                  onClick={() => void handleConfirmDelete()}
                  className="a8s-btn-danger-solid h-9 px-4 text-[13px]"
                >
                  {deletingRunId ? t("Deleting...") : t("Delete run")}
                </button>
              </div>
            </div>
          </div>
        </ViewportPortal>
      )}
    </div>
  );
}

const HEADER_PRESETS = [
  { key: "Authorization", value: "Bearer " },
  { key: "Cache-Control", value: "no-cache" },
  { key: "Accept", value: "application/json" },
];

function LoadSlider({
  id,
  label,
  value,
  min,
  max,
  step,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  disabled: boolean;
  onChange: (value: number) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[13px] font-medium text-soft">
          {label}
        </label>
        <output htmlFor={id} className="text-base font-semibold tabular-nums text-content">
          {value.toLocaleString()}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        disabled={disabled}
        className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-(--app-border-strong) accent-(--primary-fill) disabled:cursor-not-allowed disabled:opacity-50"
      />
      <div className="flex justify-between text-xs tabular-nums text-muted">
        <span>{min.toLocaleString()}</span>
        <span>{max.toLocaleString()}</span>
      </div>
    </div>
  );
}

function SearchField({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <label className="relative w-full sm:w-64">
      <span className="sr-only">{placeholder}</span>
      <Search
        size={14}
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
      />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="a8s-form-input pl-9"
      />
    </label>
  );
}

function RunStatus({ status }: { status: BenchmarkRunResponse["status"] }) {
  const { t } = useDashboardI18n();
  const [label, tone] =
    status === "COMPLETED"
      ? [t("Completed"), "text-emerald-700 dark:text-emerald-300"]
      : status === "FAILED"
        ? [t("Failed"), "text-rose-700 dark:text-rose-300"]
        : [status === "QUEUED" ? t("Queued") : t("Running"), "text-sky-700 dark:text-sky-300"];

  return (
    <span className={`inline-flex items-center gap-1.5 font-medium ${tone}`}>
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}

function RouteCheckPanel({
  deployUrl,
  job,
  running,
  onRun,
}: {
  deployUrl?: string | null;
  job: RouteCheckJobRecord | null;
  running: boolean;
  onRun: () => void;
}) {
  const { t } = useDashboardI18n();
  const runButton = (
    <button
      type="button"
      onClick={onRun}
      disabled={running || !deployUrl}
      className="a8s-btn-primary h-9 px-4 text-[13px]"
    >
      {running ? <RefreshCw size={14} className="animate-spin" /> : null}
      {running ? t("Checking routes...") : t("Run Route Check")}
    </button>
  );

  if (!job && !running) {
    return (
      <EmptyState
        framed
        icon={Route}
        title={t("Check every public route")}
        description={t("A8S crawls your live site and reports pages that return 404 or log console errors.")}
        action={runButton}
      />
    );
  }

  const summary = job?.summary || { discovered: 0, passed: 0, failed: 0, warnings: 0 };

  return (
    <>
      <StatStrip
        items={[
          { label: t("Discovered"), value: summary.discovered },
          { label: t("Passed"), value: summary.passed },
          { label: t("Failed"), value: summary.failed, tone: summary.failed > 0 ? "danger" : "default" },
          {
            label: t("Warnings"),
            value: summary.warnings,
            tone: summary.warnings > 0 ? "warning" : "default",
          },
        ]}
      />
      {job?.errorMessage ? (
        <p
          role="alert"
          className="m-0 rounded-xl bg-rose-500/10 px-4 py-3 text-[13px] text-rose-700 dark:text-rose-300"
        >
          {t(job.errorMessage)}
        </p>
      ) : null}
      <RouteCheckResultsTable job={job} running={running} action={runButton} />
    </>
  );
}

function RouteCheckResultsTable({
  job,
  running,
  action,
}: {
  job: RouteCheckJobRecord | null;
  running: boolean;
  action: ReactNode;
}) {
  const { t } = useDashboardI18n();
  const [routeSearch, setRouteSearch] = useState("");
  const [routeFilter, setRouteFilter] = useState<"all" | "pass" | "fail" | "warnings">("all");

  const filteredRoutes = useMemo(() => {
    const list = job?.routes || [];
    const q = routeSearch.trim().toLowerCase();
    return list.filter((route) => {
      if (routeFilter === "pass" && !route.browserOk) return false;
      if (routeFilter === "fail" && route.browserOk) return false;
      if (routeFilter === "warnings" && route.consoleErrors.length === 0) return false;
      if (!q) return true;
      return (
        route.path.toLowerCase().includes(q) ||
        String(route.httpStatus ?? "").toLowerCase().includes(q) ||
        (route.error || "").toLowerCase().includes(q)
      );
    });
  }, [job?.routes, routeSearch, routeFilter]);

  const discovering = running && (!job || job.routes.length === 0);

  return (
    <section className="a8s-glass-card overflow-hidden rounded-2xl">
      <div className="flex flex-wrap items-center gap-2.5 border-b border-(--app-border) px-5 py-3.5">
        <SegmentedControl
          label={t("Result")}
          value={routeFilter}
          onChange={setRouteFilter}
          options={[
            { value: "all", label: t("All") },
            { value: "pass", label: t("Pass") },
            { value: "fail", label: t("Fail") },
            { value: "warnings", label: t("Warnings") },
          ]}
        />
        <SearchField
          value={routeSearch}
          onChange={setRouteSearch}
          placeholder={t("Search route path or HTTP status...")}
        />
        <div className="sm:ml-auto">{action}</div>
      </div>
      {discovering ? (
        <EmptyState
          compact
          title={t("Discovering public routes and checking responses...")}
          description={t("This usually takes under a minute.")}
        />
      ) : filteredRoutes.length === 0 ? (
        <EmptyState compact title={t("No routes match your search or filter.")} />
      ) : (
        <div className="relative overflow-x-auto">
          <table className="a8s-table">
            <thead>
              <tr>
                <th>Route</th>
                <th>HTTP</th>
                <th>{t("Result")}</th>
                <th>{t("Duration")}</th>
                <th>{t("Details")}</th>
              </tr>
            </thead>
            <tbody>
              {filteredRoutes.map((route) => (
                <tr key={route.path}>
                  <td className="font-mono text-content">{route.path}</td>
                  <td className="tabular-nums">{route.httpStatus ?? "N/A"}</td>
                  <td>
                    <span
                      className={`font-medium ${
                        route.browserOk
                          ? "text-emerald-700 dark:text-emerald-300"
                          : "text-rose-700 dark:text-rose-300"
                      }`}
                    >
                      {route.browserOk ? t("Pass") : t("Fail")}
                    </span>
                  </td>
                  <td className="tabular-nums">
                    {route.durationMs == null ? "N/A" : `${route.durationMs} ms`}
                  </td>
                  <td className="max-w-[340px]">
                    {route.error ? (
                      <div className="text-rose-700 dark:text-rose-300">{t(route.error)}</div>
                    ) : null}
                    {route.consoleErrors.length > 0 ? (
                      <div className="text-amber-700 dark:text-amber-300">
                        {t("{0} console errors", [route.consoleErrors.length])}
                      </div>
                    ) : null}
                    {!route.error && route.consoleErrors.length === 0 ? (
                      <span className="text-muted">{t("No issues detected")}</span>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
