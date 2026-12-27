"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { defineStepper } from "@stepperize/react";
import {
  CheckCircle2,
  Cloud,
  Cpu,
  Layers,
  Loader2,
  PlugZap,
  Radio,
  Rocket,
  XCircle,
  Clock,
} from "lucide-react";
import { toast } from "sonner";
import { ActivePill } from "@/components/ui/active-pill";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { translateNow } from "@/lib/i18n/dashboardCopy";

export type TracerJob = {
  id: string;
  action: string;
  status: string;
  outputLogs?: string;
  errorMessage?: string;
  startedAt?: string;
  finishedAt?: string;
};

export type TracerNode = {
  name?: string;
  role?: string;
  public_ip?: string;
  private_ip?: string;
};

export type ClusterProcessTracerProps = {
  clusterId?: string;
  clusterName: string;
  clusterStatus?: string;
  provisionStatus?: string;
  provider?: string;
  argocdAgentStatus?: string;
  isFresh?: boolean;
  jobs?: TracerJob[];
  nodes?: TracerNode[];
  agentLogs?: string[];
  loadingJobs?: boolean;
  agentConnected?: boolean;
  onBootstrap?: () => Promise<void> | void;
  onConnectArgoCd?: () => Promise<void> | void;
  bootstrapping?: boolean;
  connectingArgoCd?: boolean;
};

type StepVisualState = "done" | "running" | "failed" | "waiting";

const { Stepper } = defineStepper([
  {
    id: "order",
    title: "Order & Placement",
    description: "Validates your selected provider, region/zones, node plan, and cluster engine.",
  },
  {
    id: "infra",
    title: "Cloud VMs (OpenTofu)",
    description: "Initializes OpenTofu and provisions virtual machines, disks, and firewall rules.",
  },
  {
    id: "k8s",
    title: "Kubernetes & Kubespray",
    description: "Installs K3s / Kubespray, configures networking (CNI), and prepares kubeconfig.",
  },
  {
    id: "agent",
    title: "Agent & Bootstrap",
    description: "Connects the A8S agent to the platform and installs Ingress, Longhorn, and Argo CD.",
  },
  {
    id: "ready",
    title: "Cluster Ready",
    description: "Cluster is healthy and ready to deploy microservices and managed databases.",
  },
]);

function formatDuration(start?: string, end?: string): string {
  if (!start) return "—";
  const s = new Date(start).getTime();
  const e = end ? new Date(end).getTime() : Date.now();
  if (!Number.isFinite(s) || !Number.isFinite(e) || e < s) return "—";
  const secs = Math.round((e - s) / 1000);
  if (secs < 60) return `${secs}s`;
  const mins = Math.floor(secs / 60);
  return `${mins}m ${secs % 60}s`;
}

function stateColors(state: StepVisualState) {
  switch (state) {
    case "done":
      return {
        border: "border-emerald-500/40",
        badge: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
        stroke: "#10b981",
        label: "DONE",
      };
    case "running":
      return {
        border: "border-primary/50",
        badge: "bg-sky-500/10 text-sky-700 dark:text-sky-300",
        stroke: "var(--primary)",
        label: "RUNNING",
      };
    case "failed":
      return {
        border: "border-rose-500/55",
        badge: "bg-rose-500/10 text-rose-700 dark:text-rose-300",
        stroke: "#f43f5e",
        label: "FAILED",
      };
    default:
      return {
        border: "border-[var(--app-border)] opacity-80",
        badge: "bg-slate-500/12 text-muted",
        stroke: "#94a3b8",
        label: "WAITING",
      };
  }
}

type StageLogId = "order" | "infra" | "k8s" | "agent" | "ready";
type LogFilterTab = "all" | StageLogId;

const stageLogTabs: Array<{ id: LogFilterTab; label: string }> = [
  { id: "all", label: "All Logs" },
  { id: "order", label: "1. Order" },
  { id: "infra", label: "2. Cloud VMs" },
  { id: "k8s", label: "3. K8s / WireGuard" },
  { id: "agent", label: "4. Agent & Bootstrap" },
  { id: "ready", label: "5. Ready" },
];

function splitLogsByStage(rawLogs?: string): Record<StageLogId, string> {
  const buckets: Record<StageLogId, string[]> = {
    order: [],
    infra: [],
    k8s: [],
    agent: [],
    ready: [],
  };
  if (!rawLogs) {
    return { order: "", infra: "", k8s: "", agent: "", ready: "" };
  }

  let current: StageLogId = "order";
  for (const line of rawLogs.split(/\r?\n/)) {
    if (line.includes("--- [Placement ")) {
      current = "infra";
    } else if (
      line.includes("--- Waiting for SSH readiness") ||
      line.includes("--- Deploying WireGuard") ||
      line.includes("--- Skipping WireGuard") ||
      line.includes("--- Running Ansible") ||
      line.includes("--- Enterprise CIS") ||
      line.includes("Step 3.5:") ||
      line.includes("--- Scheduling 6-hourly etcd")
    ) {
      current = "k8s";
    } else if (line.includes("--- Registering ")) {
      current = "agent";
    } else if (line.includes("provisioned successfully!")) {
      current = "ready";
    }
    buckets[current].push(line);
  }

  return {
    order: buckets.order.join("\n").trim(),
    infra: buckets.infra.join("\n").trim(),
    k8s: buckets.k8s.join("\n").trim(),
    agent: buckets.agent.join("\n").trim(),
    ready: buckets.ready.join("\n").trim(),
  };
}

export function ClusterProcessTracer({
  clusterId,
  clusterName,
  clusterStatus = "PENDING",
  provisionStatus,
  provider,
  argocdAgentStatus,
  isFresh = false,
  jobs = [],
  nodes = [],
  agentLogs = [],
  loadingJobs = false,
  agentConnected,
  onBootstrap,
  onConnectArgoCd,
  bootstrapping = false,
  connectingArgoCd = false,
}: ClusterProcessTracerProps) {
  const { t: translate } = useDashboardI18n();
  const createJob = useMemo(
    () => jobs.find((j) => j.action === "CREATE") || jobs[0],
    [jobs]
  );
  const [selectedLogTab, setSelectedLogTab] = useState<LogFilterTab>("all");
  const [followLive, setFollowLive] = useState(true);
  const logContainerRef = useRef<HTMLPreElement | null>(null);

  useEffect(() => {
    if (!followLive || !logContainerRef.current) return;
    logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
  }, [jobs, agentLogs, selectedLogTab, followLive]);

  const stepMeta = useMemo(() => {
    const createFailed = createJob?.status === "FAILED" || provisionStatus === "FAILED";
    const createRunning = createJob?.status === "RUNNING" || provisionStatus === "PROVISIONING";
    const createSucceeded = createJob?.status === "SUCCEEDED" || provisionStatus === "RUNNING";
    const hasProvisioner = jobs.length > 0 || Boolean(provisionStatus);

    const k8sLogHit =
      (createJob?.outputLogs || "").toLowerCase().includes("kubespray") ||
      (createJob?.outputLogs || "").toLowerCase().includes("k3s") ||
      (createJob?.outputLogs || "").toLowerCase().includes("docker");

    const orderState: StepVisualState = "done";

    let infraState: StepVisualState = "waiting";
    if (!hasProvisioner) {
      infraState = "done";
    } else if (createFailed && !k8sLogHit) {
      infraState = "failed";
    } else if (createSucceeded || (createFailed && k8sLogHit) || nodes.length > 0) {
      infraState = "done";
    } else if (createRunning) {
      infraState = "running";
    }

    let k8sState: StepVisualState = "waiting";
    if (!hasProvisioner) {
      k8sState = "done";
    } else if (createFailed && k8sLogHit) {
      k8sState = "failed";
    } else if (createSucceeded) {
      k8sState = "done";
    } else if (createRunning && k8sLogHit) {
      k8sState = "running";
    }

    let agentState: StepVisualState = "waiting";
    if (isFresh) {
      agentState = createSucceeded ? "done" : "waiting";
    } else if (createFailed) {
      agentState = "waiting";
    } else if (clusterStatus === "ACTIVE") {
      agentState = "done";
    } else if (clusterStatus === "CONNECTED" || clusterStatus === "BOOTSTRAPPING" || clusterStatus === "PENDING") {
      agentState = infraState === "done" && k8sState === "done" ? "running" : "waiting";
    }

    let readyState: StepVisualState = "waiting";
    if (createFailed) {
      readyState = "failed";
    } else if (isFresh ? provisionStatus === "RUNNING" : clusterStatus === "ACTIVE") {
      readyState = "done";
    }

    const defaultStepId =
      createFailed
        ? k8sLogHit
          ? "k8s"
          : "infra"
        : readyState === "done"
          ? "ready"
          : agentState === "running"
            ? "agent"
            : k8sState === "running"
              ? "k8s"
              : infraState === "running"
                ? "infra"
                : "order";

    return {
      defaultStepId,
      states: {
        order: orderState,
        infra: infraState,
        k8s: k8sState,
        agent: agentState,
        ready: readyState,
      } as Record<string, StepVisualState>,
      summaries: {
        order: [
          { k: "Cluster", v: clusterName },
          { k: "Provider", v: provider || "CUSTOM" },
        ],
        infra: [
          { k: "Tool", v: hasProvisioner ? "OpenTofu" : "BYOC / External" },
          { k: "Nodes", v: nodes.length > 0 ? `${nodes.length} VM(s)` : createFailed ? "0 created" : "Pending" },
        ],
        k8s: [
          { k: "Pipeline", v: k8sLogHit ? "Kubespray / K3s" : provider || "K8S" },
          { k: "Duration", v: formatDuration(createJob?.startedAt, createJob?.finishedAt) },
        ],
        agent: [
          { k: "Agent", v: isFresh ? "Skipped (Fresh)" : clusterStatus },
          { k: "Argo CD", v: isFresh ? "Disabled" : argocdAgentStatus || "NOT_CONNECTED" },
        ],
        ready: [
          { k: "Status", v: isFresh ? provisionStatus || clusterStatus : clusterStatus },
          { k: "Endpoint", v: nodes[0]?.public_ip || nodes[0]?.private_ip || "—" },
        ],
      } as Record<string, Array<{ k: string; v: string }>>,
    };
  }, [argocdAgentStatus, clusterName, clusterStatus, createJob, isFresh, jobs.length, nodes, provider, provisionStatus]);

  const [testingGrpc, setTestingGrpc] = useState(false);
  const [grpcResult, setGrpcResult] = useState<{
    reachable: boolean;
    host: string;
    port: number;
    latencyMs?: number;
    error?: string;
  } | null>(null);

  const handleTestThanosGrpc = async () => {
    const detectedIp = nodes.find((n) => n.public_ip || n.private_ip);
    let targetHost = detectedIp?.public_ip || detectedIp?.private_ip || "";

    if (!targetHost && clusterId) {
      try {
        const statusRes = await fetch(`/api/clusters/${encodeURIComponent(clusterId)}/agent-status`);
        const statusData = await statusRes.json().catch(() => ({}));
        const ep = String(statusData?.data?.apiServerEndpoint || statusData?.apiServerEndpoint || "").trim();
        if (ep) {
          const parsedHost = ep.replace(/^https?:\/\//i, "").split("/")[0].split(":")[0].trim();
          const isInternal =
            !parsedHost ||
            parsedHost.endsWith(".svc") ||
            parsedHost.endsWith(".local") ||
            parsedHost === "localhost" ||
            parsedHost === "127.0.0.1";
          if (!isInternal) {
            targetHost = parsedHost;
          }
        }
      } catch {
        // Fallback to manual prompt below
      }
    }

    if (!targetHost && typeof window !== "undefined") {
      targetHost = window.prompt("Enter cluster public IP or hostname to test Thanos gRPC (port 30901):")?.trim() || "";
    }
    if (!targetHost) {
      toast.error(translateNow("No cluster IP/hostname provided to test port 30901."));
      return;
    }

    setTestingGrpc(true);
    setGrpcResult(null);
    try {
      const res = await fetch("/api/clusters/test-thanos-grpc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ host: targetHost, port: 30901 }),
      });
      const data = await res.json();
      setGrpcResult(data);
      if (data.reachable) {
        toast.success(translateNow("Thanos gRPC reachable at {0}:30901 ({1}ms)", [data.host, data.latencyMs]));
      } else {
        toast.error(translateNow("Port 30901 unreachable on {0}: {1}", [targetHost, data.error || "Open TCP 30901"]));
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Test failed";
      toast.error(translateNow("Failed to test Thanos gRPC: {0}", [msg]));
    } finally {
      setTestingGrpc(false);
    }
  };

  const stepIcon = (id: string) => {
    switch (id) {
      case "order":
        return <Layers size={14} className="text-primary" />;
      case "infra":
        return <Cloud size={14} className="text-primary" />;
      case "k8s":
        return <Cpu size={14} className="text-primary" />;
      case "agent":
        return <PlugZap size={14} className="text-primary" />;
      default:
        return <Rocket size={14} className="text-primary" />;
    }
  };

  const stateIcon = (st: StepVisualState) => {
    if (st === "done") return <CheckCircle2 size={14} className="text-emerald-700 dark:text-emerald-300 shrink-0" />;
    if (st === "running") return <Loader2 size={14} className="text-sky-700 dark:text-sky-300 animate-spin shrink-0" />;
    if (st === "failed") return <XCircle size={14} className="text-rose-700 dark:text-rose-300 shrink-0" />;
    return <Clock size={14} className="text-muted shrink-0" />;
  };

  return (
    <div className="space-y-4">
      <Stepper.Root snapshot={{ step: stepMeta.defaultStepId as "order" | "infra" | "k8s" | "agent" | "ready" }}>
        {(stepper) => {
          const activeId = stepper.current.id;
          const activeState = stepMeta.states[activeId] || "waiting";

          return (
            <div className="space-y-3">
              {/* Workflow Node-Graph Canvas */}
              <div
                className="rounded-2xl border border-[var(--app-border)] p-4 overflow-x-auto"
                style={{
                  backgroundImage:
                    "radial-gradient(rgb(148 163 184 / 0.28) 1px, transparent 1px)",
                  backgroundSize: "16px 16px",
                }}
              >
                <Stepper.List className="flex items-center justify-between w-full min-w-max gap-0 list-none m-0 p-0">
                  {(["order", "infra", "k8s", "agent", "ready"] as const).map((stepId, idx, arr) => {
                    const stepDef = stepper.steps.find((s) => s.id === stepId) || stepper.current;
                    const st = stepMeta.states[stepId] || "waiting";
                    const colors = stateColors(st);
                    const isSelected = activeId === stepId;
                    const rows = stepMeta.summaries[stepId] || [];

                    return (
                      <React.Fragment key={stepId}>
                        <Stepper.Item step={stepId} className="list-none">
                          <div className="flex flex-col items-start gap-1.5">
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold a8s-glass-elevated text-muted">
                              {idx === 0 ? translate("Start") : idx === arr.length - 1 ? translate("Finish") : translate("Step {0}", [idx + 1])}
                            </span>
                            <Stepper.Trigger
                              type="button"
                              onClick={() => {
                                void stepper.goTo(stepId);
                                setSelectedLogTab(stepId);
                              }}
                              className={`w-[196px] text-left rounded-xl border bg-[var(--app-surface)]/95 p-3 transition-all cursor-pointer ${
                                colors.border
                              } ${
                                isSelected
                                  ? "ring-2 ring-primary/45 -translate-y-0.5 "
                                  : ""
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 mb-2">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  {stepIcon(stepId)}
                                  <Stepper.Title className="text-xs font-semibold text-content truncate">
                                    {translate(stepDef.title)}
                                  </Stepper.Title>
                                </div>
                                <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${colors.badge}`}>
                                  {translate(colors.label)}
                                </span>
                              </div>

                              <div className="rounded-xl bg-black/[0.03] dark:bg-white/[0.04] border border-[var(--app-border)] px-2.5 py-2 space-y-1 text-[11px]">
                                {rows.map((r) => (
                                  <div key={r.k} className="flex items-center justify-between gap-2">
                                    <span className="text-muted flex items-center gap-1">
                                      {stateIcon(st)}
                                      {r.k}
                                    </span>
                                    <span className="font-mono font-semibold text-content truncate max-w-[105px]">
                                      {r.v}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </Stepper.Trigger>
                          </div>
                        </Stepper.Item>

                        {idx < arr.length - 1 && (
                          <div className="flex items-center pt-5 shrink-0" aria-hidden="true">
                            <svg width="34" height="32" viewBox="0 0 34 32" fill="none">
                              <path
                                d="M 3 16 C 12 16, 22 16, 31 16"
                                stroke={colors.stroke}
                                strokeWidth="2"
                                strokeDasharray={st === "waiting" ? "4 4" : undefined}
                              />
                              <circle cx="3" cy="16" r="3" fill="var(--app-surface)" stroke={colors.stroke} strokeWidth="2" />
                              <circle cx="31" cy="16" r="3" fill="var(--app-surface)" stroke={colors.stroke} strokeWidth="2" />
                            </svg>
                          </div>
                        )}
                      </React.Fragment>
                    );
                  })}
                </Stepper.List>
              </div>

              {/* Active Step Inspector */}
              <div className="a8s-glass-subcard rounded-xl p-3.5 flex items-start justify-between gap-3 flex-wrap text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {stateIcon(activeState)}
                    <span className="font-semibold text-content">
                      {translate(stepper.current.title)}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${stateColors(activeState).badge}`}>
                      {translate(stateColors(activeState).label)}
                    </span>
                  </div>
                  <p className="text-muted m-0">{translate(stepper.current.description)}</p>
                  {activeState === "failed" && createJob?.errorMessage && (
                    <p className="text-rose-700 dark:text-rose-300 font-mono m-0 pt-1">
                      {translate("Error:")}{" "}{translate(createJob.errorMessage)}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {onBootstrap && (
                    <button
                      type="button"
                      disabled={bootstrapping || clusterStatus === "BOOTSTRAPPING"}
                      onClick={() => void onBootstrap()}
                      className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-[11px] font-semibold text-white hover:opacity-90 disabled:opacity-50"
                      title={
                        agentConnected === false
                          ? translate("Requires a8s-agent connected inside the cluster")
                          : translate("Run idempotent cluster bootstrap")
                      }
                    >
                      {bootstrapping || clusterStatus === "BOOTSTRAPPING" ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Rocket className="h-3 w-3" />
                      )}
                      {isFresh
                        ? translate("Optional Bootstrap (Fresh)")
                        : clusterStatus === "ACTIVE"
                        ? translate("Re-Bootstrap Cluster")
                        : "Bootstrap Cluster"}
                    </button>
                  )}
                  {onConnectArgoCd && (
                    <button
                      type="button"
                      disabled={connectingArgoCd}
                      onClick={() => void onConnectArgoCd()}
                      className="a8s-btn-glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-content disabled:opacity-50"
                    >
                      {connectingArgoCd ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <PlugZap className="h-3 w-3 text-primary" />
                      )}
                      {argocdAgentStatus === "CONNECTED" ? translate("Reconnect Argo CD") : translate("Connect Argo CD")}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={testingGrpc}
                    onClick={() => void handleTestThanosGrpc()}
                    className="a8s-btn-glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-content disabled:opacity-50"
                    title={translate("Test TCP connectivity to Thanos Sidecar gRPC (NodePort 30901)")}
                  >
                    {testingGrpc ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Radio
                        className={`h-3 w-3 ${
                          grpcResult
                            ? grpcResult.reachable
                              ? "text-emerald-700 dark:text-emerald-300"
                              : "text-rose-700 dark:text-rose-300"
                            : "text-primary"
                        }`}
                      />
                    )}
                    {grpcResult
                      ? grpcResult.reachable
                        ? translate("gRPC 30901 OK ({0}ms)", [grpcResult.latencyMs])
                        : translate("gRPC 30901 Blocked")
                      : translate("Test gRPC (30901)")}
                  </button>
                  {nodes.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {nodes.map((n, i) => (
                        <span
                        key={i}
                        className="px-2.5 py-1 rounded-full a8s-glass-elevated font-mono text-[11px] text-content"
                      >
                        {n.name || `node-${i + 1}`}: {n.public_ip || n.private_ip || "pending"}
                      </span>
                    ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        }}
      </Stepper.Root>

      {/* Full Real-Time Raw Logs (Always Visible) */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
          <span className="font-semibold text-content text-[11px]">
            {translate("Real-Time Execution Logs")}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFollowLive((v) => !v)}
              className={`px-3 py-1 rounded-full text-xs font-semibold border transition cursor-pointer ${
                followLive
                  ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "border-[var(--app-border)] text-muted hover:text-content"
              }`}
            >
              {followLive ? translate("Auto-Scroll: ON") : translate("Auto-Scroll: OFF")}
            </button>
            <span className="text-muted font-mono text-[11px]">
              {jobs.length > 0 ? translate("{0} job(s)", [jobs.length]) : agentLogs.length > 0 ? translate("{0} agent line(s)", [agentLogs.length]) : translate("No jobs")}
            </span>
          </div>
        </div>

        {/* Stage Log Filter Tabs */}
        <div className="a8s-pill-tray inline-flex items-center gap-1 p-1 flex-wrap">
          {stageLogTabs.map((tab) => {
            const active = selectedLogTab === tab.id;
            const st = tab.id === "all" ? null : stepMeta.states[tab.id];
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedLogTab(tab.id)}
                className={`relative isolate inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-[color,scale] duration-200 active:scale-[0.98] cursor-pointer ${
                  active ? "text-white" : "text-muted hover:text-content"
                }`}
              >
                {active ? <ActivePill layoutId="cluster-process-tracer-1" /> : null}
                {st === "failed" && <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />}
                {st === "running" && <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-pulse" />}
                {st === "done" && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                {translate(tab.label)}
              </button>
            );
          })}
        </div>

        {loadingJobs && jobs.length === 0 ? (
          <div className="a8s-glass-subcard rounded-xl p-6 text-center text-xs text-muted">
            {translate("Loading live provisioning logs...")}
          </div>
        ) : jobs.length === 0 && agentLogs.length === 0 ? (
          <div className="a8s-glass-subcard rounded-xl p-4 text-xs text-muted">
            {translate("No OpenTofu / Provisioner job logs recorded yet.")}
          </div>
        ) : (
          <div className="space-y-3">
            {jobs.map((job, idx) => {
              const stageMap = splitLogsByStage(job.outputLogs);
              const displayedLog =
                selectedLogTab === "all"
                  ? job.outputLogs?.trim() || "Waiting for output..."
                  : stageMap[selectedLogTab] ||
                    (selectedLogTab === "agent" && agentLogs.length > 0
                      ? "See Agent Telemetry Logs below for live bootstrap & Argo CD logs."
                      : `No logs for "${stageLogTabs.find((t) => t.id === selectedLogTab)?.label}" yet.`);

              return (
              <div key={job.id} className="a8s-glass-subcard rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-content">{job.action}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        job.status === "SUCCEEDED"
                          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                          : job.status === "FAILED"
                            ? "bg-rose-500/10 text-rose-700 dark:text-rose-300"
                            : "bg-sky-500/10 text-sky-700 dark:text-sky-300"
                      }`}
                    >
                      {translate(job.status)}
                    </span>
                  </div>
                  {job.startedAt && (
                    <span className="font-mono text-[11px] text-muted">
                      {new Date(job.startedAt).toLocaleString()}
                    </span>
                  )}
                </div>
                {job.errorMessage && (
                  <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs font-mono text-rose-700 dark:text-rose-300">
                    {translate(job.errorMessage)}
                  </div>
                )}
                <pre
                  ref={idx === 0 ? logContainerRef : undefined}
                  className="rounded-xl bg-[#0d1015] border border-white/10 p-3 text-[11px] leading-relaxed font-mono text-emerald-300 overflow-x-auto max-h-96 whitespace-pre-wrap break-words m-0"
                >
                  {displayedLog}
                </pre>
              </div>
              );
            })}

            {agentLogs.length > 0 && (selectedLogTab === "all" || selectedLogTab === "agent") && (
              <div className="a8s-glass-subcard rounded-xl p-4 space-y-2">
                <span className="text-xs font-semibold text-content">{translate("Agent Telemetry Logs (Bootstrap & Argo CD)")}</span>
                <pre className="rounded-xl bg-[#0d1015] border border-white/10 p-3 text-[11px] leading-relaxed font-mono text-emerald-300 overflow-x-auto max-h-72 whitespace-pre-wrap break-words m-0">
                  {agentLogs.join("\n")}
                </pre>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
