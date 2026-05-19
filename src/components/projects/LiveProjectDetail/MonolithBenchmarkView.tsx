"use client";

import { useState, useEffect, useMemo } from "react";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import { 
  fetchBenchmarkRuns, 
  pollActiveBenchmarkRun, 
  startBenchmarkRun, 
  setSelectedRun, 
  clearBenchmarkError 
} from "@/store/slices/benchmark-slice";
import { 
  Activity, 
  Zap, 
  Gauge, 
  Clock, 
  Play, 
  RefreshCw, 
  CheckCircle2, 
  XCircle, 
  Terminal,
  Plus,
  Trash
} from "lucide-react";
import { toast } from "sonner";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

export type BenchmarkRunResponse = {
  id: string;
  projectId: string;
  status: "QUEUED" | "RUNNING" | "COMPLETED" | "FAILED";
  concurrency: number;
  totalRequests: number;
  targetUrl: string;
  requestsPerSecond?: number;
  timePerRequestMs?: number;
  transferRateKbytes?: number;
  completeRequests?: number;
  failedRequests?: number;
  p50LatencyMs?: number;
  p80LatencyMs?: number;
  p95LatencyMs?: number;
  p99LatencyMs?: number;
  rawOutput?: string;
  errorMessage?: string;
  createdAt: string;
};

export function MonolithBenchmarkView({ projectId }: { projectId: string }) {
  const dispatch = useAppDispatch();
  const { 
    runs, 
    selectedRun, 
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

  // Polling active run
  useEffect(() => {
    if (!activeRunId) return;

    const interval = setInterval(() => {
      void dispatch(pollActiveBenchmarkRun({ projectId, runId: activeRunId }))
        .unwrap()
        .then((data) => {
          if (data.status === "COMPLETED") {
            toast.success("Benchmark completed successfully!");
          } else if (data.status === "FAILED") {
            toast.error("Benchmark failed: " + (data.errorMessage || "Unknown error"));
          }
        })
        .catch(() => {});
    }, 1500);

    return () => clearInterval(interval);
  }, [activeRunId, projectId, dispatch]);

  const handleStartBenchmark = async () => {
    if (running) return;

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

  const chartData = useMemo(() => {
    if (!selectedRun || selectedRun.status !== "COMPLETED") return [];
    return [
      { name: "p50", latency: selectedRun.p50LatencyMs || 0 },
      { name: "p80", latency: selectedRun.p80LatencyMs || 0 },
      { name: "p95", latency: selectedRun.p95LatencyMs || 0 },
      { name: "p99", latency: selectedRun.p99LatencyMs || 0 }
    ];
  }, [selectedRun]);

  return (
    <div className="grid gap-6 w-full">
      {/* Configuration Console */}
      <div 
        className="rounded-xl border overflow-hidden p-6 grid gap-6"
        style={{
          borderColor: "var(--dashboard-border)",
          background: "linear-gradient(180deg, var(--dashboard-panel) 0%, var(--dashboard-panel-soft) 100%)",
        }}
      >
        <div className="flex items-center justify-between gap-4 flex-wrap pb-4 border-b border-(--dashboard-border-soft)">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold m-0">Apache Benchmark (`ab`) Testing Kit</h3>
              <p className="text-xs text-muted-foreground m-0">Stress-test your live monolithic deployment with real-time latency percentiles</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => applyPreset(10, 100, "Gentle Smoke Test")}
              className="px-3 py-1.5 rounded-lg border border-(--dashboard-border) text-xs font-medium hover:bg-panel transition-all"
            >
              Smoke Test (10c/100n)
            </button>
            <button
              onClick={() => applyPreset(50, 1000, "Standard Load")}
              className="px-3 py-1.5 rounded-lg border border-(--dashboard-border) text-xs font-medium hover:bg-panel transition-all"
            >
              Standard Load (50c/1kn)
            </button>
            <button
              onClick={() => applyPreset(100, 5000, "Heavy Storm")}
              className="px-3 py-1.5 rounded-lg border border-red-500/30 text-xs font-medium text-red-500 hover:bg-red-500/10 transition-all"
            >
              Heavy Storm (100c/5kn)
            </button>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Sliders */}
          <div className="grid gap-4 content-start">
            <div className="grid gap-1.5">
              <div className="flex justify-between text-sm font-semibold">
                <span>Concurrency Level (-c)</span>
                <span className="text-primary">{concurrency} concurrent users</span>
              </div>
              <input 
                type="range" 
                min="1" 
                max="200" 
                value={concurrency} 
                onChange={(e) => setConcurrency(Number(e.target.value))}
                className="w-full accent-primary cursor-pointer" 
                disabled={running}
              />
              <span className="text-[11px] text-muted-foreground">Number of multiple requests to perform at a time</span>
            </div>

            <div className="grid gap-1.5 mt-2">
              <div className="flex justify-between text-sm font-semibold">
                <span>Total Requests (-n)</span>
                <span className="text-primary">{totalRequests} requests</span>
              </div>
              <input 
                type="range" 
                min="10" 
                max="10000" 
                step="50"
                value={totalRequests} 
                onChange={(e) => setTotalRequests(Number(e.target.value))}
                className="w-full accent-primary cursor-pointer" 
                disabled={running}
              />
              <span className="text-[11px] text-muted-foreground">Total number of requests to perform for the benchmarking session</span>
            </div>
          </div>

          {/* Inputs & Headers */}
          <div className="grid gap-4 content-start">
            <div className="grid gap-1.5">
              <label className="text-sm font-semibold">Target Path</label>
              <input 
                type="text" 
                value={targetPath} 
                onChange={(e) => setTargetPath(e.target.value)}
                placeholder="/api/v1/health" 
                className="px-3 py-2 rounded-lg border border-(--dashboard-border) bg-panel text-sm focus:outline-none focus:border-primary"
                disabled={running}
              />
              <span className="text-[11px] text-muted-foreground">Appended to your live project deployment domain</span>
            </div>

            <div className="grid gap-2 mt-1">
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold">Custom Headers (-H)</label>
                <button 
                  onClick={addHeader} 
                  disabled={running}
                  className="flex items-center gap-1 text-xs text-primary font-medium hover:underline"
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
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-(--dashboard-border) bg-panel text-xs"
                      disabled={running}
                    />
                    <input 
                      type="text" 
                      placeholder="Value (e.g. Bearer token)" 
                      value={h.value} 
                      onChange={(e) => updateHeader(i, h.key, e.target.value)}
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-(--dashboard-border) bg-panel text-xs"
                      disabled={running}
                    />
                    <button 
                      onClick={() => removeHeader(i)} 
                      disabled={running}
                      className="p-1.5 rounded-lg hover:bg-red-500/10 text-muted-foreground hover:text-red-500 transition-colors"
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
          className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold text-white shadow-lg disabled:opacity-50 transition-all cursor-pointer mt-2"
          style={{
            background: "linear-gradient(135deg, var(--dashboard-accent) 0%, color-mix(in srgb, var(--dashboard-accent) 80%, #000 20%) 100%)",
            boxShadow: "0 4px 12px color-mix(in srgb, var(--dashboard-accent) 30%, transparent)",
          }}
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

      {/* Results Dashboard */}
      {selectedRun && (
        <div className="grid gap-6 md:grid-cols-3">
          {/* Metric Cards */}
          <div className="grid gap-4 md:col-span-1 content-start">
            <div 
              className="rounded-xl border border-(--dashboard-border) p-5 grid gap-1 shadow-sm"
              style={{ background: "var(--dashboard-panel)" }}
            >
              <div className="flex items-center justify-between text-muted-foreground text-xs font-semibold uppercase tracking-wider">
                <span>Requests / Second</span>
                <Gauge className="w-4 h-4 text-primary" />
              </div>
              <div className="text-3xl font-black text-foreground mt-1">
                {selectedRun.status === "RUNNING" || selectedRun.status === "QUEUED" ? (
                  <span className="text-lg text-muted-foreground animate-pulse">Calculating...</span>
                ) : selectedRun.requestsPerSecond ? (
                  `${selectedRun.requestsPerSecond.toFixed(2)} rps`
                ) : (
                  "N/A"
                )}
              </div>
              <span className="text-[11px] text-muted-foreground mt-1">Mean throughput across all concurrent requests</span>
            </div>

            <div 
              className="rounded-xl border border-(--dashboard-border) p-5 grid gap-1 shadow-sm"
              style={{ background: "var(--dashboard-panel)" }}
            >
              <div className="flex items-center justify-between text-muted-foreground text-xs font-semibold uppercase tracking-wider">
                <span>Time / Request (Mean)</span>
                <Clock className="w-4 h-4 text-yellow-500" />
              </div>
              <div className="text-3xl font-black text-foreground mt-1">
                {selectedRun.status === "RUNNING" || selectedRun.status === "QUEUED" ? (
                  <span className="text-lg text-muted-foreground animate-pulse">Calculating...</span>
                ) : selectedRun.timePerRequestMs ? (
                  `${selectedRun.timePerRequestMs.toFixed(2)} ms`
                ) : (
                  "N/A"
                )}
              </div>
              <span className="text-[11px] text-muted-foreground mt-1">Average latency per concurrent batch</span>
            </div>

            <div 
              className="rounded-xl border border-(--dashboard-border) p-5 grid gap-1 shadow-sm"
              style={{ background: "var(--dashboard-panel)" }}
            >
              <div className="flex items-center justify-between text-muted-foreground text-xs font-semibold uppercase tracking-wider">
                <span>Complete vs Failed</span>
                <Activity className="w-4 h-4 text-emerald-500" />
              </div>
              <div className="text-2xl font-black text-foreground mt-1 flex items-center gap-2">
                <span className="text-emerald-500 flex items-center gap-1">
                  <CheckCircle2 className="w-5 h-5 inline" /> {selectedRun.completeRequests || 0}
                </span>
                <span className="text-muted-foreground text-lg">/</span>
                <span className="text-red-500 flex items-center gap-1">
                  <XCircle className="w-5 h-5 inline" /> {selectedRun.failedRequests || 0}
                </span>
              </div>
              <span className="text-[11px] text-muted-foreground mt-1">Total transferred requests evaluation</span>
            </div>
          </div>

          {/* Charts & Raw Output */}
          <div className="grid gap-6 md:col-span-2 content-start">
            <div 
              className="rounded-xl border border-(--dashboard-border) p-6 grid gap-4 shadow-sm"
              style={{ background: "var(--dashboard-panel)" }}
            >
              <h3 className="text-base font-bold m-0 flex items-center gap-2">
                <Activity className="w-4 h-4 text-primary" /> Latency Distribution Percentiles (ms)
              </h3>
              <div className="h-[220px] w-full pt-2">
                {selectedRun.status === "RUNNING" || selectedRun.status === "QUEUED" ? (
                  <div className="h-full w-full flex items-center justify-center border border-dashed border-(--dashboard-border) rounded-lg">
                    <div className="flex flex-col items-center gap-2 text-muted-foreground">
                      <RefreshCw className="w-6 h-6 animate-spin text-primary" />
                      <span className="text-xs font-medium">Benchmarking in progress... streaming latency metrics</span>
                    </div>
                  </div>
                ) : chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <XAxis dataKey="name" stroke="var(--dashboard-muted)" fontSize={12} tickLine={false} />
                      <YAxis stroke="var(--dashboard-muted)" fontSize={12} tickLine={false} />
                      <Tooltip 
                        contentStyle={{ 
                          background: "var(--dashboard-panel)", 
                          borderColor: "var(--dashboard-border)",
                          borderRadius: "8px",
                          fontSize: "12px"
                        }} 
                      />
                      <Bar dataKey="latency" fill="var(--dashboard-accent)" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full w-full flex items-center justify-center border border-dashed border-(--dashboard-border) rounded-lg text-muted-foreground text-xs">
                    No percentile data available for this run.
                  </div>
                )}
              </div>
            </div>

            {/* Raw Terminal Output */}
            <div 
              className="rounded-xl border border-(--dashboard-border) p-6 grid gap-3 shadow-sm"
              style={{ background: "#0f172a" }}
            >
              <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
                <span className="flex items-center gap-1.5"><Terminal className="w-4 h-4 text-slate-300" /> Raw Apache Benchmark Output</span>
                <span>Target: {selectedRun.targetUrl}</span>
              </div>
              <pre className="text-[11px] text-slate-300 font-mono overflow-x-auto max-h-[250px] p-4 rounded-lg bg-slate-950 border border-slate-800 m-0 leading-relaxed whitespace-pre-wrap">
                {selectedRun.status === "RUNNING" || selectedRun.status === "QUEUED" ? (
                  <span className="animate-pulse text-slate-500">ab is warming up... waiting for server response buffer...</span>
                ) : selectedRun.rawOutput ? (
                  selectedRun.rawOutput
                ) : selectedRun.errorMessage ? (
                  <span className="text-red-400">{selectedRun.errorMessage}</span>
                ) : (
                  "No raw output recorded."
                )}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* Historical Runs Table */}
      <div 
        className="rounded-xl border border-(--dashboard-border) overflow-hidden shadow-sm"
        style={{ background: "var(--dashboard-panel)" }}
      >
        <div className="p-5 border-b border-(--dashboard-border-soft) flex items-center justify-between">
          <h3 className="text-base font-bold m-0">Benchmark Execution History</h3>
          <button 
            onClick={() => void dispatch(fetchBenchmarkRuns(projectId))} 
            disabled={loadingRuns} 
            className="p-1.5 rounded-lg hover:bg-panel text-muted-foreground hover:text-foreground transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loadingRuns ? "animate-spin" : ""}`} />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-(--dashboard-border-soft) text-xs text-muted-foreground uppercase bg-panel/50">
                <th className="py-3 px-5 font-semibold">Run ID / Date</th>
                <th className="py-3 px-5 font-semibold">Target URL</th>
                <th className="py-3 px-5 font-semibold">Config</th>
                <th className="py-3 px-5 font-semibold">Throughput</th>
                <th className="py-3 px-5 font-semibold">Status</th>
                <th className="py-3 px-5 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-(--dashboard-border-soft)">
              {loadingRuns && runs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-muted-foreground text-xs">Loading historical runs...</td>
                </tr>
              ) : runs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-muted-foreground text-xs">No benchmark stress tests executed yet.</td>
                </tr>
              ) : (
                runs.map((r) => (
                  <tr 
                    key={r.id} 
                    className={`hover:bg-panel/50 transition-colors cursor-pointer ${selectedRun?.id === r.id ? "bg-primary/5" : ""}`}
                    onClick={() => dispatch(setSelectedRun(r))}
                  >
                    <td className="py-3.5 px-5 font-mono text-xs">
                      <div className="font-bold text-foreground">{r.id.split("-")[0]}</div>
                      <div className="text-[10px] text-muted-foreground mt-0.5">{new Date(r.createdAt).toLocaleString()}</div>
                    </td>
                    <td className="py-3.5 px-5 text-xs font-mono max-w-[200px] truncate" title={r.targetUrl}>
                      {r.targetUrl}
                    </td>
                    <td className="py-3.5 px-5 text-xs">
                      <span className="font-semibold">{r.concurrency}c</span> / <span className="font-semibold">{r.totalRequests}n</span>
                    </td>
                    <td className="py-3.5 px-5 text-xs font-semibold">
                      {r.requestsPerSecond ? `${r.requestsPerSecond.toFixed(1)} rps` : "N/A"}
                    </td>
                    <td className="py-3.5 px-5">
                      {r.status === "COMPLETED" && <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">COMPLETED</span>}
                      {r.status === "FAILED" && <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-500/10 text-red-500 border border-red-500/20">FAILED</span>}
                      {(r.status === "RUNNING" || r.status === "QUEUED") && <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-yellow-500/10 text-yellow-500 border border-yellow-500/20 animate-pulse">{r.status}</span>}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button 
                        onClick={(e) => { e.stopPropagation(); dispatch(setSelectedRun(r)); }}
                        className="px-2.5 py-1 rounded-md border border-(--dashboard-border) text-xs font-medium hover:bg-panel transition-colors"
                      >
                        View
                      </button>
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
