"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Server } from "lucide-react";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

type NodeHealthMetric = {
  nodeName: string;
  role?: string;
  status?: string;
  kubeletVersion?: string;
  cpuUsageCores: number;
  cpuCapacityCores: number;
  memoryUsageBytes: number;
  memoryCapacityBytes: number;
};

type ClusterHealthResponse = {
  connected: boolean;
  metricsServerAvailable: boolean;
  metricsServerInstalled?: boolean;
  totalPods: number;
  runningPods: number;
  failedPods: number;
  totalDeployments: number;
  readyDeployments: number;
  nodes?: NodeHealthMetric[];
  errorMessage?: string | null;
};

export type ClusterOverviewMeta = {
  id: string;
  name: string;
  status?: string;
  argocdAgentStatus?: string;
  provider?: string;
  environment?: string;
  defaultIngressDomain?: string;
  storageProvider?: string;
  workspaceId?: string;
  agentConnected?: boolean;
};

function getPercent(usage: number, capacity: number) {
  if (!capacity || capacity <= 0) return 0;
  return Math.min(100, Math.round((usage / capacity) * 100));
}

export function ClusterHealthOverviewSection({
  cluster,
}: {
  cluster: ClusterOverviewMeta;
}) {
  const { t } = useDashboardI18n();
  const [health, setHealth] = useState<ClusterHealthResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadHealth = useCallback(async () => {
    try {
      const res = await fetch(`/api/clusters/${encodeURIComponent(cluster.id)}/health`, {
        cache: "no-store",
      });
      if (!res.ok) {
        setHealth(null);
      } else {
        const data = (await res.json()) as ClusterHealthResponse;
        setHealth(data);
      }
    } catch {
      setHealth(null);
    } finally {
      setLoading(false);
    }
  }, [cluster.id]);

  useEffect(() => {
    setLoading(true);
    void loadHealth();
    const timer = setInterval(() => void loadHealth(), 10_000);
    return () => clearInterval(timer);
  }, [loadHealth]);

  const tunnelConnected = health?.connected ?? cluster.agentConnected ?? false;
  const argoStatus = (cluster.argocdAgentStatus || "DISCONNECTED").toUpperCase();

  return (
    <div className="grid gap-5 w-full">
      {/* 8 Cluster Metadata Summary Cards */}
      <div className="a8s-stagger grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="a8s-glass-card rounded-2xl p-4">
          <p className="text-xs text-muted m-0">a8s-agent Tunnel</p>
          <p
            className={`mt-1.5 text-sm font-semibold m-0 ${
              tunnelConnected ? "text-emerald-700 dark:text-emerald-300" : "text-muted"
            }`}
          >
            {tunnelConnected ? "CONNECTED" : t("OFFLINE")}
          </p>
        </div>

        <div className="a8s-glass-card rounded-2xl p-4">
          <p className="text-xs text-muted m-0">{t("Cluster Status")}</p>
          <p className="mt-1.5 text-sm font-semibold text-content m-0">
            {(cluster.status || "ACTIVE").toUpperCase()}
          </p>
        </div>

        <div className="a8s-glass-card rounded-2xl p-4">
          <p className="text-xs text-muted m-0">Argo CD Agent</p>
          <p className="mt-1.5 text-sm font-semibold text-content m-0">
            {t(argoStatus)}
          </p>
        </div>

        <div className="a8s-glass-card rounded-2xl p-4">
          <p className="text-xs text-muted m-0">{t("Provider / Environment")}</p>
          <p className="mt-1.5 text-sm font-semibold text-content m-0 truncate">
            {(cluster.provider || "BYOK").toUpperCase()} · {(cluster.environment || "PRODUCTION").toUpperCase()}
          </p>
        </div>

        <div className="a8s-glass-card rounded-2xl p-4">
          <p className="text-xs text-muted m-0">Ingress Domain</p>
          <p className="mt-1.5 text-xs font-mono text-content m-0 truncate">
            {cluster.defaultIngressDomain || "—"}
          </p>
        </div>

        <div className="a8s-glass-card rounded-2xl p-4">
          <p className="text-xs text-muted m-0">{t("Storage Provider")}</p>
          <p className="mt-1.5 text-xs font-mono uppercase text-content m-0 truncate">
            {cluster.storageProvider || "DEFAULT"}
          </p>
        </div>

        <div className="a8s-glass-card rounded-2xl p-4">
          <p className="text-xs text-muted m-0">Hub Namespace (Argo CD)</p>
          <p className="mt-1.5 text-xs font-mono text-content m-0 break-all">
            cluster-{cluster.id}
          </p>
        </div>

        <div className="a8s-glass-card rounded-2xl p-4">
          <p className="text-xs text-muted m-0">Workspace ID</p>
          <p className="mt-1.5 text-xs font-mono text-content m-0 break-all">
            {cluster.workspaceId || "—"}
          </p>
        </div>
      </div>

      {/* Live Kubernetes Health & Node Resources */}
      <div className="grid gap-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-content m-0 flex items-center gap-2">
            <Server className="w-4 h-4 text-primary" />
            {t("Live Kubernetes Health & Node Resources")}
          </h2>
          <span className="text-xs text-muted">
            {t("Auto-refreshes every 10s via a8s-agent")}
          </span>
        </div>

        {loading && !health ? (
          <div className="a8s-glass-card rounded-2xl p-8 text-center text-xs text-muted animate-pulse">
            {t("Loading live cluster health via a8s-agent...")}
          </div>
        ) : !health || !health.connected ? (
          <div className="a8s-glass-card rounded-2xl p-6 flex items-center gap-3 text-xs text-amber-700 dark:text-amber-300">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              {t(health?.errorMessage) || t("a8s-agent is not connected yet. Live node metrics will appear once connected.")}
            </span>
          </div>
        ) : (
          <div className="grid gap-3.5">
            {/* 3 Summary KPI Cards */}
            <div className="a8s-stagger grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="a8s-glass-card rounded-2xl p-4">
                <p className="text-[11px] font-semibold text-muted m-0">
                  {t("Total Pods")}
                </p>
                <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-content m-0">
                  {health.totalPods}
                </p>
                <p className="mt-1 text-xs m-0">
                  <span className="text-emerald-700 dark:text-emerald-300 font-medium">
                    {health.runningPods}{" "}{t("running")}
                  </span>
                  {health.failedPods > 0 && (
                    <span className="text-rose-700 dark:text-rose-300 font-medium ml-2">
                      {health.failedPods}{" "}{t("failed")}
                    </span>
                  )}
                </p>
              </div>

              <div className="a8s-glass-card rounded-2xl p-4">
                <p className="text-[11px] font-semibold text-muted m-0">
                  Deployments
                </p>
                <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-content m-0">
                  {health.totalDeployments}
                </p>
                <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-300 font-medium m-0">
                  {health.readyDeployments}{" "}{t("ready")}
                </p>
              </div>

              <div className="a8s-glass-card rounded-2xl p-4 sm:col-span-2">
                <p className="text-[11px] font-semibold text-muted m-0">
                  Metrics Server
                </p>
                <div className="mt-2.5 flex items-center gap-2">
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      health.metricsServerAvailable
                        ? "bg-emerald-500 "
                        : "bg-rose-500"
                    }`}
                  />
                  <span className="text-sm font-semibold text-content">
                    {health.metricsServerAvailable
                      ? t("Available (Live CPU/RAM Usage)")
                      : health.metricsServerInstalled
                        ? t("Installed, but not working")
                        : t("Not Installed")}
                  </span>
                </div>
              </div>
            </div>

            {/* Per-Node CPU & Memory Cards */}
            {health.nodes && health.nodes.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {health.nodes.map((node, index) => {
                  const cpuPct = getPercent(node.cpuUsageCores, node.cpuCapacityCores);
                  const memPct = getPercent(node.memoryUsageBytes, node.memoryCapacityBytes);
                  const isLastOdd =
                    index === (health.nodes?.length ?? 0) - 1 &&
                    (health.nodes?.length ?? 0) % 2 !== 0;

                  return (
                    <div
                      key={node.nodeName}
                      className={`a8s-glass-card rounded-2xl p-4 grid gap-3 ${
                        isLastOdd ? "md:col-span-2" : ""
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                          <span className="text-xs font-semibold text-content truncate">
                            {node.nodeName}
                          </span>
                          {node.role && (
                            <span className="a8s-glass-tray rounded-full px-2 py-0.5 text-[11px] font-semibold text-muted">
                              {node.role}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-mono text-muted">
                          {t(node.status) || t("Ready")}
                          {node.kubeletVersion ? ` · ${node.kubeletVersion}` : ""}
                        </span>
                      </div>

                      <div className="grid gap-2.5">
                        {/* CPU */}
                        <div>
                          <div className="flex items-center justify-between text-[11px] mb-1">
                            <span className="font-semibold text-muted">
                              CPU
                            </span>
                            <span className="font-mono tabular-nums text-content font-medium">
                              {Math.round(node.cpuUsageCores * 1000)}m /{" "}
                              {Math.round(node.cpuCapacityCores * 1000)}m ({cpuPct}%)
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-full overflow-hidden a8s-glass-tray">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                cpuPct > 85
                                  ? "bg-rose-500"
                                  : cpuPct > 70
                                    ? "bg-amber-500"
                                    : "bg-primary"
                              }`}
                              style={{ width: `${Math.max(cpuPct, 1)}%` }}
                            />
                          </div>
                        </div>

                        {/* Memory */}
                        <div>
                          <div className="flex items-center justify-between text-[11px] mb-1">
                            <span className="font-semibold text-muted">
                              Memory
                            </span>
                            <span className="font-mono tabular-nums text-content font-medium">
                              {Math.round(node.memoryUsageBytes / 1024 / 1024)}Mi /{" "}
                              {Math.round(node.memoryCapacityBytes / 1024 / 1024)}Mi ({memPct}%)
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-full overflow-hidden a8s-glass-tray">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                memPct > 85
                                  ? "bg-rose-500"
                                  : memPct > 70
                                    ? "bg-amber-500"
                                    : "bg-primary"
                              }`}
                              style={{ width: `${Math.max(memPct, 1)}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
