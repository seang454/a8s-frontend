"use client";

import { useState, useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import { 
  fetchBenchmarkRuns, 
  pollActiveBenchmarkRun, 
  startBenchmarkRun, 
  deleteBenchmarkRun,
  clearBenchmarkError 
} from "@/store/slices/benchmark-slice";
import {
  fetchLiveMonolithRouteCheckJob,
  startLiveMonolithRouteCheck,
  type RouteCheckJobRecord,
} from "@/lib/live-project-client";
import { 
  Zap, 
  Play, 
  RefreshCw, 
  Plus,
  Trash,
  MoreHorizontal,
  Eye,
  Download,
  Trash2,
  Route,
  CheckCircle2,
  XCircle,
  AlertTriangle
} from "lucide-react";
import { toast } from "sonner";
import { downloadBenchmarkReport } from "@/components/projects/LiveProjectDetail/benchmark-report-utils";

type TestingKitTab = "load" | "routes";

export function MonolithBenchmarkView({
  projectId,
  deployUrl,
}: {
  projectId: string;
  deployUrl?: string | null;
}) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { 
    runs, 
    loadingRuns, 
    running, 
    activeRunId, 
    error 
  } = useAppSelector((state) => state.benchmark);

  // Form state
  const [concurrency, setConcurrency] = useState(50);
  const [totalRequests, setTotalRequests] = useState(1000);
  const [targetPath, setTargetPath] = useState("/");
  const [headers, setHeaders] = useState<{ key: string; value: string }[]>([
    { key: "X-Stress-Test", value: "a8s-testing-kit" }
  ]);
  const [openActionRunId, setOpenActionRunId] = useState<string | null>(null);
  const [activeTestingTab, setActiveTestingTab] = useState<TestingKitTab>("load");
  const [routeCheckJob, setRouteCheckJob] = useState<RouteCheckJobRecord | null>(null);
  const [routeCheckRunning, setRouteCheckRunning] = useState(false);
  const actionMenuRef = useRef<HTMLDivElement | null>(null);

  // Initial fetch
  useEffect(() => {
    void dispatch(fetchBenchmarkRuns(projectId));
  }, [dispatch, projectId]);

  // Handle Redux errors
  useEffect(() => {
    if (error) {
      toast.error(error);
      dispatch(clearBenchmarkError());
    }
  }, [error, dispatch]);

  useEffect(() => {
    if (!openActionRunId) return;

    const closeMenu = (event: MouseEvent) => {
      if (!actionMenuRef.current?.contains(event.target as Node)) {
        setOpenActionRunId(null);
      }
    };

    document.addEventListener("mousedown", closeMenu);
    return () => document.removeEventListener("mousedown", closeMenu);
  }, [openActionRunId]);

  // Polling active run
  useEffect(() => {
    if (!activeRunId) return;

    const interval = setInterval(() => {
      void dispatch(pollActiveBenchmarkRun({ projectId, runId: activeRunId }))
        .unwrap()
        .then((data) => {
          if (data.status === "COMPLETED") {
            toast.success("Benchmark completed successfully!");
            router.push(`/project/${projectId}/benchmark/${data.id}`);
          } else if (data.status === "FAILED") {
            toast.error("Benchmark failed: " + (data.errorMessage || "Unknown error"));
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
      void fetchLiveMonolithRouteCheckJob(projectId, routeCheckJob.jobId).then((result) => {
        if (!result.ok || !result.data) {
          return;
        }
        setRouteCheckJob(result.data);
        if (result.data.status === "COMPLETED") {
          setRouteCheckRunning(false);
          toast.success("Route check completed.");
        }
        if (result.data.status === "FAILED") {
          setRouteCheckRunning(false);
          toast.error(result.data.errorMessage || "Route check failed.");
        }
      });
    }, 1500);

    return () => window.clearInterval(interval);
  }, [projectId, routeCheckJob?.jobId, routeCheckJob?.status]);

  const handleStartBenchmark = async () => {
    if (running) return;
    if (concurrency > totalRequests) {
      toast.error("Concurrency cannot exceed total requests.");
      return;
    }

    const headersMap: Record<string, string> = {};
    headers.forEach((h) => {
      if (h.key.trim() && h.value.trim()) {
        headersMap[h.key.trim()] = h.value.trim();
      }
    });

    try {
      await dispatch(startBenchmarkRun({
        projectId,
        concurrency,
        totalRequests,
        targetPath,
        headers: headersMap
      })).unwrap();
      toast.success("Apache Benchmark stress test initiated!");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : typeof err === "string" ? err : "Failed to start benchmark test";
      toast.error(msg);
    }
  };

  const handleStartRouteCheck = async () => {
    if (routeCheckRunning) return;
    setRouteCheckRunning(true);
    const result = await startLiveMonolithRouteCheck(projectId);
    if (result.ok && result.data) {
      setRouteCheckJob(result.data);
      toast.success("Route check started.");
      return;
    }
    setRouteCheckRunning(false);
    toast.error(result.message || "Could not start route check.");
  };

  const handleRefreshHistory = async () => {
    try {
      await dispatch(fetchBenchmarkRuns(projectId)).unwrap();
      toast.success("Benchmark history refreshed.");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : typeof err === "string" ? err : "Failed to refresh benchmark history";
      toast.error(msg);
    }
  };

  const applyPreset = (c: number, n: number, name: string) => {
    setConcurrency(c);
    setTotalRequests(n);
    toast.info(`Applied preset: ${name}`);
  };

  const addHeader = () => {
    setHeaders([...headers, { key: "", value: "" }]);
  };

  const removeHeader = (index: number) => {
    setHeaders(headers.filter((_, i) => i !== index));
  };

  const updateHeader = (index: number, key: string, value: string) => {
    const newHeaders = [...headers];
    newHeaders[index] = { key, value };
    setHeaders(newHeaders);
  };

  return (
    <div className="grid gap-6 w-full">
      <div className="a8s-glass-tray rounded-[20px] p-1.5 flex flex-wrap items-center gap-2">
        <TestingKitTabButton
          active={activeTestingTab === "load"}
          icon={<Zap className="w-4 h-4" />}
          label="Load Test"
          description="ApacheBench"
          onClick={() => setActiveTestingTab("load")}
        />
        <TestingKitTabButton
          active={activeTestingTab === "routes"}
          icon={<Route className="w-4 h-4" />}
          label="Route Check"
          description="Browser 404 check"
          onClick={() => setActiveTestingTab("routes")}
        />
      </div>

      {activeTestingTab === "routes" && (
        <RouteCheckPanel
          deployUrl={deployUrl}
          job={routeCheckJob}
          running={routeCheckRunning || routeCheckJob?.status === "RUNNING"}
          onRun={() => void handleStartRouteCheck()}
        />
      )}

      {activeTestingTab === "load" && (
        <>
      {/* Configuration Console */}
      <div className="a8s-glass-card rounded-[24px] overflow-hidden p-6 grid gap-6">
        <div className="flex items-center justify-between gap-4 flex-wrap pb-4 border-b border-[var(--app-border)]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold m-0">Apache Benchmark (`ab`) Testing Kit</h3>
              <p className="text-base text-muted-foreground m-0">Stress-test your live monolithic deployment with real-time latency percentiles</p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => applyPreset(10, 100, "Gentle Smoke Test")}
              className="a8s-btn-glass px-3 py-1.5 text-sm"
            >
              Smoke Test (10c/100n)
            </button>
            <button
              onClick={() => applyPreset(50, 1000, "Standard Load")}
              className="a8s-btn-glass px-3 py-1.5 text-sm"
            >
              Standard Load (50c/1kn)
            </button>
            <button
              onClick={() => applyPreset(100, 5000, "Heavy Storm")}
              className="px-3 py-1.5 rounded-xl border border-red-500/30 bg-red-500/5 text-sm font-semibold text-red-500 hover:bg-red-500/12 transition-all cursor-pointer"
            >
              Heavy Storm (100c/5kn)
            </button>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Sliders */}
          <div className="grid gap-4 content-start">
            <div className="grid gap-1.5">
              <div className="flex justify-between text-base font-semibold">
                <span>Concurrency Level (-c)</span>
                <span className="text-primary">{concurrency} concurrent users</span>
              </div>
              <input 
                type="range" 
                min="1" 
                max="200" 
                value={concurrency} 
                onChange={(e) => {
                  const nextConcurrency = Number(e.target.value);
                  setConcurrency(nextConcurrency);
                  setTotalRequests((current) => Math.max(current, nextConcurrency));
                }}
                className="w-full accent-primary cursor-pointer" 
                disabled={running}
              />
              <span className="text-base text-muted-foreground">Number of multiple requests to perform at a time</span>
            </div>

            <div className="grid gap-1.5 mt-2">
              <div className="flex justify-between text-base font-semibold">
                <span>Total Requests (-n)</span>
                <span className="text-primary">{totalRequests} requests</span>
              </div>
              <input 
                type="range" 
                min={concurrency} 
                max="10000" 
                step="50"
                value={totalRequests} 
                onChange={(e) => setTotalRequests(Number(e.target.value))}
                className="w-full accent-primary cursor-pointer" 
                disabled={running}
              />
              <span className="text-base text-muted-foreground">Total number of requests to perform for the benchmarking session</span>
            </div>
          </div>

          {/* Inputs & Headers */}
          <div className="grid gap-4 content-start">
            <div className="grid gap-1.5">
              <label className="text-base font-semibold">Target Path</label>
              <input
                type="text"
                value={targetPath}
                onChange={(e) => setTargetPath(e.target.value)}
                placeholder="/api/v1/health"
                className="a8s-form-input text-base"
                disabled={running}
              />
              <span className="text-base text-muted-foreground">Appended to your live project deployment domain</span>
            </div>

            <div className="grid gap-2 mt-1">
              <div className="flex items-center justify-between">
                <label className="text-base font-semibold">Custom Headers (-H)</label>
                <button
                  onClick={addHeader}
                  disabled={running}
                  className="flex items-center gap-1 text-base text-primary font-medium hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Header
                </button>
              </div>
              <div className="grid gap-2 max-h-[140px] overflow-y-auto pr-1">
                {headers.map((h, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Header Name (e.g. Authorization)"
                      value={h.key}
                      onChange={(e) => updateHeader(i, e.target.value, h.value)}
                      className="a8s-form-input flex-1 text-base"
                      disabled={running}
                    />
                    <input
                      type="text"
                      placeholder="Value (e.g. Bearer token)"
                      value={h.value}
                      onChange={(e) => updateHeader(i, h.key, e.target.value)}
                      className="a8s-form-input flex-1 text-base"
                      disabled={running}
                    />
                    <button
                      onClick={() => removeHeader(i)}
                      disabled={running}
                      className="p-2 rounded-xl hover:bg-red-500/10 text-muted-foreground hover:text-red-500 transition-colors cursor-pointer"
                    >
                      <Trash className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <button
          onClick={handleStartBenchmark}
          disabled={running}
          className="a8s-btn-primary px-6 py-3 rounded-[14px] text-base disabled:opacity-50 mt-2"
        >
          {running ? (
            <>
              <RefreshCw className="w-5 h-5 animate-spin" />
              Executing Apache Benchmark ({concurrency}c / {totalRequests}n)...
            </>
          ) : (
            <>
              <Play className="w-5 h-5 fill-current" />
              Start Benchmark Stress Test
            </>
          )}
        </button>
      </div>

      {/* Historical Runs Table */}
      <div className="a8s-glass-card rounded-[24px] overflow-hidden">
        <div className="p-5 border-b border-[var(--app-border)] flex items-center justify-between">
          <h3 className="text-base font-bold m-0">Benchmark Execution History</h3>
          <button
            type="button"
            aria-label="Refresh benchmark history"
            title="Refresh benchmark history"
            onClick={() => void handleRefreshHistory()}
            disabled={loadingRuns}
            className="a8s-btn-glass h-9 w-9 rounded-xl text-[var(--app-text-muted)] hover:text-[var(--app-text)]"
          >
            <RefreshCw className={`w-4 h-4 ${loadingRuns ? "animate-spin" : ""}`} />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-base">
            <thead>
              <tr className="border-b border-[var(--app-border)] text-base text-muted-foreground uppercase bg-[var(--glass-tray-bg)]">
                <th className="py-3 px-5 font-semibold">Run ID / Date</th>
                <th className="py-3 px-5 font-semibold">Target URL</th>
                <th className="py-3 px-5 font-semibold">Config</th>
                <th className="py-3 px-5 font-semibold">Throughput</th>
                <th className="py-3 px-5 font-semibold">Status</th>
                <th className="py-3 px-5 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--app-border)]">
              {loadingRuns && runs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-muted-foreground text-base">Loading historical runs...</td>
                </tr>
              ) : runs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-muted-foreground text-base">No benchmark stress tests executed yet.</td>
                </tr>
              ) : (
                runs.map((r) => (
                  <tr
                    key={r.id}
                    className="hover:bg-[var(--glass-tray-bg)]/50 transition-colors"
                  >
                    <td className="py-3.5 px-5 font-mono text-base">
                      <div className="font-bold text-foreground">{r.id.split("-")[0]}</div>
                      <div className="text-base text-muted-foreground mt-0.5">{new Date(r.createdAt).toLocaleString()}</div>
                    </td>
                    <td className="py-3.5 px-5 text-base font-mono max-w-[200px] truncate" title={r.targetUrl}>
                      {r.targetUrl}
                    </td>
                    <td className="py-3.5 px-5 text-base">
                      <span className="font-semibold">{r.concurrency}c</span> / <span className="font-semibold">{r.totalRequests}n</span>
                    </td>
                    <td className="py-3.5 px-5 text-base font-semibold">
                      {r.requestsPerSecond ? `${r.requestsPerSecond.toFixed(1)} rps` : "N/A"}
                    </td>
                    <td className="py-3.5 px-5">
                      {r.status === "COMPLETED" && <span className="px-2 py-0.5 rounded-full text-base font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">COMPLETED</span>}
                      {r.status === "FAILED" && <span className="px-2 py-0.5 rounded-full text-base font-bold bg-red-500/10 text-red-500 border border-red-500/20">FAILED</span>}
                      {(r.status === "RUNNING" || r.status === "QUEUED") && <span className="px-2 py-0.5 rounded-full text-base font-bold bg-yellow-500/10 text-yellow-500 border border-yellow-500/20 animate-pulse">{r.status}</span>}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div
                        ref={openActionRunId === r.id ? actionMenuRef : null}
                        className="relative inline-flex justify-end"
                      >
                        <button
                          type="button"
                          aria-label="Open benchmark actions"
                          aria-expanded={openActionRunId === r.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenActionRunId((current) => current === r.id ? null : r.id);
                          }}
                          className="a8s-btn-glass h-8 w-8 rounded-lg text-[var(--app-text-muted)] hover:text-[var(--app-text)]"
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </button>

                        {openActionRunId === r.id ? (
                          <div
                            className="a8s-glass-panel absolute right-0 top-9 z-30 w-44 overflow-hidden rounded-[14px] p-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                router.push(`/project/${projectId}/benchmark/${r.id}`);
                                setOpenActionRunId(null);
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-base font-medium text-[var(--app-text)] hover:bg-[var(--glass-tray-bg)] transition-colors"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              View
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenActionRunId(null);
                                void downloadBenchmarkReport(r).then(() => {
                                  toast.success("Benchmark report downloaded.");
                                });
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-base font-medium text-[var(--app-text)] hover:bg-[var(--glass-tray-bg)] transition-colors"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Download PDF
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenActionRunId(null);
                                const confirmed = window.confirm("Delete this benchmark history record?");
                                if (!confirmed) return;
                                void dispatch(deleteBenchmarkRun({ projectId, runId: r.id }))
                                  .unwrap()
                                  .then(() => {
                                    toast.success("Benchmark run deleted.");
                                  })
                                  .catch((err: unknown) => {
                                    const message = err instanceof Error ? err.message : typeof err === "string" ? err : "Failed to delete benchmark run";
                                    toast.error(message);
                                  });
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-base font-medium text-red-500 hover:bg-red-500/10 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Delete
                            </button>
                          </div>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
        </>
      )}
    </div>
  );
}

function TestingKitTabButton({
  active,
  icon,
  label,
  description,
  onClick,
}: {
  active: boolean;
  icon: ReactNode;
  label: string;
  description: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`flex min-w-[190px] flex-1 items-center gap-3 rounded-[14px] px-4 py-3 text-left transition-all cursor-pointer ${
        active
          ? "a8s-glass-elevated text-[var(--app-text)]"
          : "border border-transparent bg-transparent text-[var(--app-text-muted)] hover:text-[var(--app-text)]"
      }`}
    >
      <span
        className="flex h-9 w-9 items-center justify-center rounded-xl"
        style={{
          background: active ? "var(--brand-gradient)" : "var(--glass-tray-bg)",
          color: active ? "#fff" : "var(--app-text-muted)",
        }}
      >
        {icon}
      </span>
      <span className="grid gap-0.5">
        <span className="text-base font-bold">{label}</span>
        <span className="text-base opacity-70">{description}</span>
      </span>
    </button>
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
  const summary = job?.summary || { discovered: 0, passed: 0, failed: 0, warnings: 0 };

  return (
    <div className="grid gap-6">
      <div className="a8s-glass-card rounded-[24px] overflow-hidden p-6 grid gap-6">
        <div className="flex items-center justify-between gap-4 flex-wrap pb-4 border-b border-[var(--app-border)]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
              <Route className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold m-0">Route Check</h3>
              <p className="text-base text-muted-foreground m-0">
                Browser-check public routes discovered from the live domain.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRun}
            disabled={running || !deployUrl}
            className="a8s-btn-primary px-5 py-2.5 rounded-[14px] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {running ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                Checking routes...
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                Run Route Check
              </>
            )}
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-5">
          <RouteCheckMetric label="Target" value={deployUrl || "Deploy URL pending"} wide />
          <RouteCheckMetric label="Discovered" value={String(summary.discovered)} />
          <RouteCheckMetric label="Passed" value={String(summary.passed)} tone="success" />
          <RouteCheckMetric label="Failed" value={String(summary.failed)} tone="danger" />
          <RouteCheckMetric label="Warnings" value={String(summary.warnings)} tone="warning" />
        </div>

        {job?.errorMessage ? (
          <div className="rounded-[16px] border border-red-500/20 bg-red-500/10 p-4 text-base text-red-500">
            {job.errorMessage}
          </div>
        ) : null}

        <RouteCheckResultsTable job={job} running={running} />
      </div>
    </div>
  );
}

function RouteCheckMetric({
  label,
  value,
  tone,
  wide,
}: {
  label: string;
  value: string;
  tone?: "success" | "danger" | "warning";
  wide?: boolean;
}) {
  const color = tone === "success"
    ? "#10b981"
    : tone === "danger"
      ? "#ef4444"
      : tone === "warning"
        ? "#f59e0b"
        : "var(--dashboard-text)";

  return (
    <div className={`a8s-glass-subcard rounded-[16px] p-4 grid gap-2 min-w-0 ${wide ? "md:col-span-1" : ""}`}>
      <span className="text-base font-semibold text-muted-foreground">{label}</span>
      <span className="text-base font-bold truncate" style={{ color }} title={value}>
        {value}
      </span>
    </div>
  );
}

function RouteCheckResultsTable({
  job,
  running,
}: {
  job: RouteCheckJobRecord | null;
  running: boolean;
}) {
  if (!job && !running) {
    return (
      <div className="a8s-glass-subcard rounded-[16px] p-8 text-center text-base text-muted-foreground">
        No route check has been run yet.
      </div>
    );
  }

  if (running && (!job || job.routes.length === 0)) {
    return (
      <div className="a8s-glass-subcard rounded-[16px] p-8 text-center text-base text-muted-foreground">
        Discovering public routes and opening them in the browser...
      </div>
    );
  }

  return (
    <div className="a8s-glass-table-wrap overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-base">
          <thead>
            <tr className="border-b border-[var(--app-border)] text-base text-muted-foreground uppercase bg-[var(--glass-tray-bg)]">
              <th className="py-3 px-5 font-semibold">Route</th>
              <th className="py-3 px-5 font-semibold">HTTP</th>
              <th className="py-3 px-5 font-semibold">Browser</th>
              <th className="py-3 px-5 font-semibold">Duration</th>
              <th className="py-3 px-5 font-semibold">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--app-border)]">
            {(job?.routes || []).map((route) => (
              <tr key={route.path} className="hover:bg-[var(--glass-tray-bg)]/50 transition-colors">
                <td className="py-3.5 px-5 font-mono text-base">{route.path}</td>
                <td className="py-3.5 px-5 font-semibold">
                  {route.httpStatus ?? "N/A"}
                </td>
                <td className="py-3.5 px-5">
                  {route.browserOk ? (
                    <span className="inline-flex items-center gap-1.5 text-emerald-500 font-bold">
                      <CheckCircle2 className="w-4 h-4" />
                      PASS
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-red-500 font-bold">
                      <XCircle className="w-4 h-4" />
                      FAIL
                    </span>
                  )}
                </td>
                <td className="py-3.5 px-5">{route.durationMs == null ? "N/A" : `${route.durationMs} ms`}</td>
                <td className="py-3.5 px-5 max-w-[360px]">
                  <div className="flex flex-col gap-1">
                    {route.error ? <span className="text-red-500">{route.error}</span> : null}
                    {route.consoleErrors.length > 0 ? (
                      <span className="inline-flex items-center gap-1.5 text-yellow-500">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        {route.consoleErrors.length} console error{route.consoleErrors.length === 1 ? "" : "s"}
                      </span>
                    ) : null}
                    {!route.error && route.consoleErrors.length === 0 ? (
                      <span className="text-muted-foreground">No issues detected</span>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
