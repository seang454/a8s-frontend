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
  Rocket,
  XCircle,
  Clock,
} from "lucide-react";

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
        badge: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
        stroke: "#10b981",
        label: "DONE",
      };
    case "running":
      return {
        border: "border-sky-500/50 shadow-[0_0_0_3px_rgba(14,165,233,0.12)]",
        badge: "bg-sky-500/15 text-sky-600 dark:text-sky-400",
        stroke: "#0ea5e9",
        label: "RUNNING",
      };
    case "failed":
      return {
        border: "border-rose-500/55 shadow-[0_0_0_3px_rgba(244,63,94,0.12)]",
        badge: "bg-rose-500/15 text-rose-600 dark:text-rose-400",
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
    if (st === "done") return <CheckCircle2 size={14} className="text-emerald-500 shrink-0" />;
    if (st === "running") return <Loader2 size={14} className="text-sky-500 animate-spin shrink-0" />;
    if (st === "failed") return <XCircle size={14} className="text-rose-500 shrink-0" />;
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
                className="rounded-[20px] border border-[var(--app-border)] p-4 overflow-x-auto"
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
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wide uppercase a8s-glass-elevated text-muted">
                              {idx === 0 ? "Start" : idx === arr.length - 1 ? "Finish" : `Step ${idx + 1}`}
                            </span>
                            <Stepper.Trigger
                              type="button"
                              onClick={() => {
                                void stepper.goTo(stepId);
                                setSelectedLogTab(stepId);
                              }}
                              className={`w-[196px] text-left rounded-[16px] border bg-[var(--app-surface)]/95 backdrop-blur-md p-3 transition-all cursor-pointer ${
                                colors.border
                              } ${
                                isSelected
                                  ? "ring-2 ring-primary/45 -translate-y-0.5 shadow-lg"
                                  : "hover:-translate-y-0.5"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 mb-2">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  {stepIcon(stepId)}
                                  <Stepper.Title className="text-xs font-bold text-content truncate">
                                    {stepDef.title}
                                  </Stepper.Title>
                                </div>
                                <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold shrink-0 ${colors.badge}`}>
                                  {colors.label}
                                </span>
                              </div>

                              <div className="rounded-[10px] bg-black/[0.03] dark:bg-white/[0.04] border border-[var(--app-border)] px-2.5 py-2 space-y-1 text-[11px]">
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
              <div className="a8s-glass-subcard rounded-[16px] p-3.5 flex items-start justify-between gap-3 flex-wrap text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {stateIcon(activeState)}
                    <span className="font-bold text-content">
                      {stepper.current.title}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${stateColors(activeState).badge}`}>
                      {stateColors(activeState).label}
                    </span>
                  </div>
                  <p className="text-muted m-0">{stepper.current.description}</p>
                  {activeState === "failed" && createJob?.errorMessage && (
                    <p className="text-rose-600 dark:text-rose-400 font-mono m-0 pt-1">
                      Error: {createJob.errorMessage}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {onBootstrap && (
                    <button
                      type="button"
                      disabled={bootstrapping || clusterStatus === "BOOTSTRAPPING"}
                      onClick={() => void onBootstrap()}
                      className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-[11px] font-semibold text-white shadow-sm hover:opacity-90 disabled:opacity-50"
                      title={
                        agentConnected === false
                          ? "Requires a8s-agent connected inside the cluster"
                          : "Run idempotent cluster bootstrap"
                      }
                    >
                      {bootstrapping || clusterStatus === "BOOTSTRAPPING" ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Rocket className="h-3 w-3" />
                      )}
                      {isFresh
                        ? "Optional Bootstrap (Fresh)"
                        : clusterStatus === "ACTIVE"
                        ? "Re-Bootstrap Cluster"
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
                      {argocdAgentStatus === "CONNECTED" ? "Reconnect Argo CD" : "Connect Argo CD"}
                    </button>
                  )}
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
          <span className="font-bold text-content uppercase tracking-wider text-[11px]">
            Real-Time Execution Logs
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFollowLive((v) => !v)}
              className={`px-3 py-1 rounded-full text-xs font-semibold border transition cursor-pointer ${
                followLive
                  ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                  : "border-[var(--app-border)] text-muted hover:text-content"
              }`}
            >
              {followLive ? "Auto-Scroll: ON" : "Auto-Scroll: OFF"}
            </button>
            <span className="text-muted font-mono text-[11px]">
              {jobs.length > 0 ? `${jobs.length} job(s)` : agentLogs.length > 0 ? `${agentLogs.length} agent line(s)` : "No jobs"}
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
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                  active ? "a8s-pill-active" : "text-muted hover:text-content"
                }`}
              >
                {st === "failed" && <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />}
                {st === "running" && <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-pulse" />}
                {st === "done" && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                {tab.label}
              </button>
            );
          })}
        </div>

        {loadingJobs && jobs.length === 0 ? (
          <div className="a8s-glass-subcard rounded-[16px] p-6 text-center text-xs text-muted">
            Loading live provisioning logs...
          </div>
        ) : jobs.length === 0 && agentLogs.length === 0 ? (
          <div className="a8s-glass-subcard rounded-[16px] p-4 text-xs text-muted">
            No OpenTofu / Provisioner job logs recorded yet.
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
              <div key={job.id} className="a8s-glass-subcard rounded-[16px] p-4 space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-content">{job.action}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        job.status === "SUCCEEDED"
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                          : job.status === "FAILED"
                            ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                            : "bg-sky-500/15 text-sky-600 dark:text-sky-400"
                      }`}
                    >
                      {job.status}
                    </span>
                  </div>
                  {job.startedAt && (
                    <span className="font-mono text-[11px] text-muted">
                      {new Date(job.startedAt).toLocaleString()}
                    </span>
                  )}
                </div>
                {job.errorMessage && (
                  <div className="rounded-[12px] border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs font-mono text-rose-600 dark:text-rose-400">
                    {job.errorMessage}
                  </div>
                )}
                <pre
                  ref={idx === 0 ? logContainerRef : undefined}
                  className="rounded-[14px] bg-[#0d1015] border border-white/10 p-3 text-[11px] leading-relaxed font-mono text-emerald-300 overflow-x-auto max-h-96 whitespace-pre-wrap break-words m-0"
                >
                  {displayedLog}
                </pre>
              </div>
              );
            })}

            {agentLogs.length > 0 && (selectedLogTab === "all" || selectedLogTab === "agent") && (
              <div className="a8s-glass-subcard rounded-[16px] p-4 space-y-2">
                <span className="text-xs font-bold text-content">Agent Telemetry Logs (Bootstrap &amp; Argo CD)</span>
                <pre className="rounded-[14px] bg-[#0d1015] border border-white/10 p-3 text-[11px] leading-relaxed font-mono text-emerald-300 overflow-x-auto max-h-72 whitespace-pre-wrap break-words m-0">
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
