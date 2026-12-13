"use client";

import { ViewportPortal } from "@/components/ui/viewport-portal";

import { useEffect, useState, useCallback, useRef } from "react";
import {
  Server,
  Plus,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Globe,
  HardDrive,
  GitBranch,
  Trash2,
  ExternalLink,
  PlugZap,
  Loader2,
  Square,
  Copy,
  KeyRound,
  Terminal,
  Mail,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { ImportClusterModal, type FreshClusterTarget } from "@/components/clusters/ImportClusterModal";
import { BuyClusterModal } from "@/components/clusters/BuyClusterModal";
import { ClusterProcessTracer } from "@/components/clusters/ClusterProcessTracer";
import { ClusterEmailAlertsModal, type ClusterAlertTarget } from "@/components/clusters/ClusterEmailAlertsModal";
import { WorkspaceBillingBanner } from "@/components/clusters/WorkspaceBillingBanner";
import { borderRadius } from "@/styles/border";

type ClusterItem = {
  id: string;
  workspaceId?: string;
  name: string;
  provider: string;
  environment: string;
  apiServerEndpoint: string;
  defaultIngressDomain: string;
  storageProvider?: string;
  planTierTag?: string;
  argocdAgentStatus?: string;
  status?: string;
  createdAt?: string;
};

type ProvisionedNodeItem = {
  name?: string;
  role?: string;
  public_ip?: string;
  private_ip?: string;
  provider?: string;
  region?: string;
};

type ProvisionedClusterItem = {
  id: string;
  clusterId: string;
  clusterName: string;
  k8sVersion?: string;
  topologyMode?: string;
  clusterEngine?: string;
  securityProfile?: string;
  provisionMode?: string;
  nodeCount: number;
  status: string;
  billingStatus?: string;
  paidUntil?: string;
  provisionedNodes?: ProvisionedNodeItem[];
};

type ProvisioningJobItem = {
  id: string;
  action: string;
  status: string;
  outputLogs?: string;
  errorMessage?: string;
  startedAt?: string;
  finishedAt?: string;
};

type PortForwardInfo = {
  clusterId: string;
  active: boolean;
  localPort: number;
  url: string;
  ingressUrl?: string;
  kubectlCommand: string;
  message?: string;
};

type ArgoCdPortForwardInfo = {
  clusterId: string;
  active: boolean;
  localPort: number;
  url: string;
  username: string;
  password?: string | null;
  kubectlCommand: string;
  message?: string;
};

export default function ClustersPage() {
  const [clusters, setClusters] = useState<ClusterItem[]>([]);
  const [freshClusters, setFreshClusters] = useState<ProvisionedClusterItem[]>([]);
  const [provisionedByClusterId, setProvisionedByClusterId] = useState<Record<string, ProvisionedClusterItem>>({});
  const [downloadingSshId, setDownloadingSshId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [freshImportTarget, setFreshImportTarget] = useState<FreshClusterTarget | null>(null);
  const [destroyingFreshId, setDestroyingFreshId] = useState<string | null>(null);
  const [isBuyModalOpen, setIsBuyModalOpen] = useState(false);
  const [clusterToDelete, setClusterToDelete] = useState<ClusterItem | null>(null);
  const [deletingClusterId, setDeletingClusterId] = useState<string | null>(null);
  const [portForwardingId, setPortForwardingId] = useState<string | null>(null);
  const [portForwards, setPortForwards] = useState<Record<string, PortForwardInfo>>({});
  const [argoCdPortForwardingId, setArgoCdPortForwardingId] = useState<string | null>(null);
  const [argoCdPortForwards, setArgoCdPortForwards] = useState<Record<string, ArgoCdPortForwardInfo>>({});
  const [bootstrappingId, setBootstrappingId] = useState<string | null>(null);
  const [emailAlertTarget, setEmailAlertTarget] = useState<ClusterAlertTarget | null>(null);
  const [selectedProcessTarget, setSelectedProcessTarget] = useState<{
    clusterId: string;
    clusterName: string;
    status?: string;
    argocdAgentStatus?: string;
    provider?: string;
    isFresh?: boolean;
  } | null>(null);
  const [processJobs, setProcessJobs] = useState<ProvisioningJobItem[]>([]);
  const [processAgentLogs, setProcessAgentLogs] = useState<string[]>([]);
  const [loadingProcessJobs, setLoadingProcessJobs] = useState(false);

  const loadProcessJobs = useCallback(async (clusterId: string, isFresh?: boolean) => {
    try {
      const [jobsRes, agentRes] = await Promise.all([
        fetch(`/api/provisioner/clusters/${encodeURIComponent(clusterId)}/jobs`, {
          cache: "no-store",
        }),
        !isFresh
          ? fetch(`/api/clusters/${encodeURIComponent(clusterId)}/agent-status`, {
              cache: "no-store",
            }).catch(() => null)
          : Promise.resolve(null),
      ]);
      if (jobsRes.ok) {
        const data = (await jobsRes.json().catch(() => [])) as ProvisioningJobItem[];
        setProcessJobs(Array.isArray(data) ? data : []);
      } else {
        setProcessJobs([]);
      }
      if (agentRes && agentRes.ok) {
        const agentData = (await agentRes.json().catch(() => null)) as { logs?: string[] } | null;
        setProcessAgentLogs(Array.isArray(agentData?.logs) ? agentData.logs : []);
      } else {
        setProcessAgentLogs([]);
      }
    } catch {
      setProcessJobs([]);
      setProcessAgentLogs([]);
    } finally {
      setLoadingProcessJobs(false);
    }
  }, []);

  const openProcessModal = (target: {
    clusterId: string;
    clusterName: string;
    status?: string;
    argocdAgentStatus?: string;
    provider?: string;
    isFresh?: boolean;
  }) => {
    setSelectedProcessTarget(target);
    setProcessJobs([]);
    setProcessAgentLogs([]);
    setLoadingProcessJobs(true);
    void loadProcessJobs(target.clusterId, target.isFresh);
  };

  useEffect(() => {
    if (!selectedProcessTarget) return;
    const timer = window.setInterval(() => {
      void loadProcessJobs(selectedProcessTarget.clusterId, selectedProcessTarget.isFresh);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [selectedProcessTarget, loadProcessJobs]);
  const [argoCdLoadingId, setArgoCdLoadingId] = useState<string | null>(null);

  const hasLoadedRef = useRef(false);

  const fetchClusters = useCallback(async () => {
    if (!hasLoadedRef.current) {
      setLoading(true);
    }
    try {
      const [clustersRes, provRes] = await Promise.all([
        fetch("/api/clusters"),
        fetch("/api/provisioner/clusters/my", { cache: "no-store" }).catch(() => null),
      ]);

      if (provRes && provRes.ok) {
        const provData = await provRes.json().catch(() => []);
        const provList: ProvisionedClusterItem[] = Array.isArray(provData) ? provData : [];
        const map: Record<string, ProvisionedClusterItem> = {};
        provList.forEach((p) => {
          if (p.clusterId && p.status !== "DESTROYED") {
            map[p.clusterId] = p;
          }
        });
        setProvisionedByClusterId(map);
        setFreshClusters(
          provList.filter(
            (p) => (p.provisionMode || "MANAGED").toUpperCase() === "FRESH" && p.status !== "DESTROYED"
          )
        );
      }

      if (clustersRes.ok) {
        const data = await clustersRes.json();
        const list: ClusterItem[] = Array.isArray(data) ? data : [];
        setClusters(list);
        // Refresh live argocd-agent status for any cluster still in CONNECTING state
        list
          .filter((c) => c.argocdAgentStatus === "CONNECTING")
          .forEach(async (c) => {
            try {
              const statusRes = await fetch(`/api/clusters/${encodeURIComponent(c.id)}/argocd-agent/status`, {
                cache: "no-store",
              });
              if (statusRes.ok) {
                const statusData = await statusRes.json();
                if (statusData?.status && statusData.status !== c.argocdAgentStatus) {
                  setClusters((prev) =>
                    prev.map((item) =>
                      item.id === c.id ? { ...item, argocdAgentStatus: statusData.status } : item
                    )
                  );
                }
              }
            } catch {
              // Ignore transient errors
            }
          });
      }
    } catch {
      // Backend may not have returned clusters yet
    } finally {
      hasLoadedRef.current = true;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchClusters();
  }, [fetchClusters]);

  const handleConfirmDelete = async () => {
    if (!clusterToDelete) return;
    const { id: clusterId, name } = clusterToDelete;
    setDeletingClusterId(clusterId);
    try {
      const res = await fetch(`/api/clusters/${clusterId}`, { method: "DELETE" });
      if (res.ok) {
        // Best-effort teardown of any cloud/on-prem VMs if this was a purchased managed cluster
        await fetch(`/api/provisioner/clusters/customer/${encodeURIComponent(clusterId)}`, { method: "DELETE" }).catch(() => {});
        toast.success(`Cluster "${name}" removed.`);
        setClusterToDelete(null);
        fetchClusters();
      } else {
        const data = await res.json().catch(() => null);
        toast.error(data?.message || "Failed to delete cluster.");
      }
    } catch {
      toast.error("Network error while deleting cluster.");
    } finally {
      setDeletingClusterId(null);
    }
  };

  const handleOpenLonghornPortForward = async (clusterId: string) => {
    setPortForwardingId(clusterId);
    try {
      const res = await fetch(`/api/clusters/${clusterId}/longhorn-port-forward`, {
        method: "POST",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || "Failed to start Longhorn port-forward.");
        return;
      }
      const info = data as PortForwardInfo;
      setPortForwards((prev) => ({ ...prev, [clusterId]: info }));
      toast.success(`Longhorn UI ready at ${info.url}`);
      window.open(info.url, "_blank", "noopener,noreferrer");
    } catch {
      toast.error("Network error starting Longhorn port-forward.");
    } finally {
      setPortForwardingId(null);
    }
  };

  const handleStopLonghornPortForward = async (clusterId: string) => {
    try {
      await fetch(`/api/clusters/${clusterId}/longhorn-port-forward`, {
        method: "DELETE",
      });
      setPortForwards((prev) => {
        const next = { ...prev };
        delete next[clusterId];
        return next;
      });
      toast.success("Longhorn port-forward stopped.");
    } catch {
      toast.error("Failed to stop port-forward.");
    }
  };

  const handleOpenArgoCdPortForward = async (clusterId: string) => {
    setArgoCdPortForwardingId(clusterId);
    try {
      const res = await fetch(`/api/clusters/${encodeURIComponent(clusterId)}/argocd-port-forward`, {
        method: "POST",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || "Failed to start Argo CD port-forward.");
        return;
      }
      const info = data as ArgoCdPortForwardInfo;
      setArgoCdPortForwards((prev) => ({ ...prev, [clusterId]: info }));
      toast.success(`Local Argo CD UI ready at ${info.url}`);
      window.open(info.url, "_blank", "noopener,noreferrer");
    } catch {
      toast.error("Network error starting Argo CD port-forward.");
    } finally {
      setArgoCdPortForwardingId(null);
    }
  };

  const handleStopArgoCdPortForward = async (clusterId: string) => {
    try {
      await fetch(`/api/clusters/${encodeURIComponent(clusterId)}/argocd-port-forward`, {
        method: "DELETE",
      });
      setArgoCdPortForwards((prev) => {
        const next = { ...prev };
        delete next[clusterId];
        return next;
      });
      toast.success("Argo CD port-forward stopped.");
    } catch {
      toast.error("Failed to stop Argo CD port-forward.");
    }
  };

  const handleBootstrapCluster = async (clusterId: string) => {
    setBootstrappingId(clusterId);
    try {
      const res = await fetch(`/api/clusters/${encodeURIComponent(clusterId)}/bootstrap`, {
        method: "POST",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || "Failed to start cluster bootstrap.");
        return;
      }
      toast.success("Cluster bootstrap started! Check Logs & Process for live progress.");
      await fetchClusters();
    } catch {
      toast.error("Network error starting cluster bootstrap.");
    } finally {
      setBootstrappingId(null);
    }
  };

  const handleConnectArgoCdAgent = async (clusterId: string) => {
    setArgoCdLoadingId(clusterId);
    try {
      const res = await fetch(`/api/clusters/${encodeURIComponent(clusterId)}/argocd-agent/connect`, {
        method: "POST",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || "Failed to connect cluster to Central Argo CD.");
        return;
      }
      toast.success(data.message || "argocd-agent deployed for Central Argo CD Hub.");
      fetchClusters();
    } catch {
      toast.error("Network error connecting to Central Argo CD.");
    } finally {
      setArgoCdLoadingId(null);
    }
  };

  const handleDisconnectArgoCdAgent = async (clusterId: string) => {
    setArgoCdLoadingId(clusterId);
    try {
      const res = await fetch(`/api/clusters/${encodeURIComponent(clusterId)}/argocd-agent/disconnect`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || "Failed to disconnect Argo CD agent.");
        return;
      }
      toast.success(data.message || "Disconnected from Central Argo CD Hub.");
      fetchClusters();
    } catch {
      toast.error("Network error disconnecting Argo CD agent.");
    } finally {
      setArgoCdLoadingId(null);
    }
  };

  const handleDestroyFreshCluster = async (p: ProvisionedClusterItem) => {
    setDestroyingFreshId(p.clusterId);
    try {
      const res = await fetch(`/api/provisioner/clusters/customer/${encodeURIComponent(p.clusterId)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast.error(err.message || "Failed to destroy fresh cluster.");
        return;
      }
      toast.success(`Destroying fresh cluster "${p.clusterName}"...`);
      void fetchClusters();
    } catch {
      toast.error("Network error destroying fresh cluster.");
    } finally {
      setDestroyingFreshId(null);
    }
  };

  const handleDownloadSshKey = async (clusterId: string, clusterName: string) => {
    setDownloadingSshId(clusterId);
    try {
      const res = await fetch(`/api/provisioner/clusters/${encodeURIComponent(clusterId)}/ssh-key`, {
        cache: "no-store",
      });
      if (res.status === 404) {
        toast.info("SSH private key is not available yet (still provisioning or custom public key was used).");
        return;
      }
      if (!res.ok) {
        toast.error("Failed to download SSH private key.");
        return;
      }
      const keyText = await res.text();
      const blob = new Blob([keyText], { type: "application/x-pem-file" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${clusterName.replace(/[^a-zA-Z0-9._-]/g, "-")}-ssh-key.pem`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success("SSH private key downloaded! Run: chmod 600 <file>.pem");
    } catch {
      toast.error("Network error downloading SSH private key.");
    } finally {
      setDownloadingSshId(null);
    }
  };

  const platformFullClusters = clusters.filter((c) => c.planTierTag === "SELL");
  const importedByocClusters = clusters.filter((c) => c.planTierTag !== "SELL");

  const renderConnectedClusterCard = (c: ClusterItem) => {
    const isActive = c.status === "ACTIVE";
    const isWorking = c.status === "CONNECTED" || c.status === "BOOTSTRAPPING";
    const isPending = c.status === "PENDING";
    const isLonghorn = c.storageProvider === "LONGHORN";
    const argoConnected = c.argocdAgentStatus === "CONNECTED";
    const argoConnecting = c.argocdAgentStatus === "CONNECTING";
    const accentGradient = isActive
      ? "from-emerald-500/80 via-teal-400/70 to-sky-500/60"
      : isWorking
        ? "from-sky-500/80 via-blue-400/70 to-indigo-400/60"
        : isPending
          ? "from-amber-500/80 via-orange-400/70 to-yellow-400/60"
          : "from-rose-500/80 via-red-400/70 to-orange-400/60";

    return (
      <div
        key={c.id}
        className="group relative overflow-hidden a8s-glass-card rounded-[24px] p-5 sm:p-6 flex flex-col justify-between gap-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
      >
        {/* Top status accent strip */}
        <div className={`absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${accentGradient}`} />

        <div className="space-y-4 pt-0.5">
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative shrink-0 a8s-glass-elevated w-11 h-11 rounded-[14px] flex items-center justify-center text-primary">
                <Server size={20} />
                <span
                  className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-white dark:ring-slate-900 ${
                    isActive
                      ? "bg-emerald-500"
                      : isWorking
                        ? "bg-sky-500 animate-pulse"
                        : isPending
                          ? "bg-amber-500 animate-pulse"
                          : "bg-rose-500"
                  }`}
                />
              </div>
              <div className="min-w-0">
                <h4 className="text-[15px] font-bold text-content m-0 truncate leading-tight">
                  {c.name}
                </h4>
                <span
                  className={`inline-flex items-center gap-1.5 text-[11.5px] font-medium mt-1 ${
                    isActive
                      ? "text-emerald-600 dark:text-emerald-400"
                      : isWorking
                        ? "text-sky-600 dark:text-sky-400"
                        : isPending
                          ? "text-amber-600 dark:text-amber-400"
                          : "text-rose-600 dark:text-rose-400"
                  }`}
                >
                  <CheckCircle2 size={12} className="shrink-0" />
                  <span className="truncate">
                    {isActive
                      ? "Active · Ready for deployments"
                      : c.status === "CONNECTED"
                        ? "Connected · Waiting for bootstrap"
                        : c.status === "BOOTSTRAPPING"
                          ? "Bootstrapping · Installing tools..."
                          : isPending
                            ? "Pending · Waiting for agent"
                            : `${c.status || "UNKNOWN"}`}
                  </span>
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <span className="rounded-full border border-[var(--app-border)] a8s-glass-tray text-[10px] font-bold tracking-wide px-2.5 py-1 uppercase text-muted">
                {c.environment || "PRODUCTION"}
              </span>
              <button
                type="button"
                onClick={() => setClusterToDelete(c)}
                className="p-1.5 rounded-full text-muted hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/12 transition cursor-pointer"
                title="Remove Cluster"
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>

          {/* 3-Tile Cluster Highlights */}
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-[14px] a8s-glass-subcard px-3 py-2.5">
              <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
                <Layers size={11} className="text-primary shrink-0" />
                Provider
              </div>
              <div className="mt-1 text-xs font-bold text-content font-mono truncate">
                {c.provider || "CUSTOM"}
              </div>
            </div>

            <div className="rounded-[14px] a8s-glass-subcard px-3 py-2.5">
              <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
                <HardDrive size={11} className="text-primary shrink-0" />
                Storage
              </div>
              <div
                className={`mt-1 text-xs font-bold truncate ${
                  isLonghorn ? "text-sky-600 dark:text-sky-400" : "text-content"
                }`}
                title={isLonghorn ? "Longhorn v1.13.0" : "Local Path Storage"}
              >
                {isLonghorn ? "Longhorn HA" : "Local Path"}
              </div>
            </div>

            <div className="rounded-[14px] a8s-glass-subcard px-3 py-2.5">
              <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
                <GitBranch size={11} className="text-primary shrink-0" />
                Argo CD Hub
              </div>
              <div
                className={`mt-1 flex items-center gap-1.5 text-xs font-bold truncate ${
                  argoConnected
                    ? "text-emerald-600 dark:text-emerald-400"
                    : argoConnecting
                      ? "text-amber-600 dark:text-amber-400"
                      : "text-muted"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                    argoConnected
                      ? "bg-emerald-500"
                      : argoConnecting
                        ? "bg-amber-500 animate-pulse"
                        : "bg-slate-400"
                  }`}
                />
                <span className="truncate">
                  {argoConnected ? "Connected" : argoConnecting ? "Connecting" : "Offline"}
                </span>
              </div>
            </div>
          </div>

          {/* Network & Endpoints Box */}
          <div className="a8s-glass-subcard rounded-[15px] px-3.5 py-2.5 text-xs divide-y divide-[var(--app-border)]/60">
            <div className="flex items-center justify-between gap-3 py-1.5 first:pt-0.5">
              <span className="text-[11px] font-medium text-muted shrink-0">API Endpoint</span>
              <span
                className="font-mono text-[11.5px] text-content truncate max-w-[230px]"
                title={c.apiServerEndpoint}
              >
                {c.apiServerEndpoint}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 py-1.5">
              <span className="text-[11px] font-medium text-muted shrink-0">Ingress Domain</span>
              <span className="font-mono text-[11.5px] font-semibold text-content truncate">
                {c.defaultIngressDomain || "seang.shop"}
              </span>
            </div>
            {isLonghorn && c.defaultIngressDomain && (
              <div className="flex items-center justify-between gap-3 py-1.5 last:pb-0.5">
                <span className="text-[11px] font-medium text-muted shrink-0">Longhorn UI</span>
                <a
                  href={`http://longhorn.${c.defaultIngressDomain}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-[11.5px] text-primary hover:underline inline-flex items-center gap-1 font-semibold truncate"
                >
                  longhorn.{c.defaultIngressDomain}
                  <ExternalLink size={11} className="shrink-0" />
                </a>
              </div>
            )}
          </div>
        </div>

        {/* Unified Action Footer */}
        <div className="space-y-2.5 pt-3 border-t border-[var(--app-border)]">
          <div className="flex items-center gap-2 flex-wrap">
            {(c.status === "CONNECTED" || c.status === "DEGRADED") && (
              <button
                type="button"
                onClick={() => void handleBootstrapCluster(c.id)}
                disabled={bootstrappingId === c.id}
                className="px-3 py-1.5 rounded-full text-xs font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-50 inline-flex items-center gap-1.5 transition cursor-pointer"
                style={{ backgroundImage: "var(--brand-gradient)" }}
                title="Install Ingress, Storage, Database Operators, and Argo CD"
              >
                {bootstrappingId === c.id ? (
                  <Loader2 size={12} className="animate-spin" />
                ) : (
                  <PlugZap size={12} />
                )}
                Bootstrap Cluster
              </button>
            )}

            {argoConnected || argoConnecting ? (
              <button
                onClick={() => handleDisconnectArgoCdAgent(c.id)}
                disabled={argoCdLoadingId === c.id}
                className="a8s-btn-warning rounded-full px-3 py-1.5 text-xs disabled:opacity-50"
                title="Disconnect argocd-agent spoke from Central Argo CD Hub"
              >
                {argoCdLoadingId === c.id ? (
                  <Loader2 size={12} className="animate-spin" />
                ) : (
                  <Square size={11} />
                )}
                Disconnect Argo CD
              </button>
            ) : (
              <button
                onClick={() => handleConnectArgoCdAgent(c.id)}
                disabled={argoCdLoadingId === c.id}
                className="a8s-btn-glass rounded-full px-3 py-1.5 text-xs disabled:opacity-50"
                title="Stage 2: Deploy argocd-agent spoke and connect to Central Argo CD Hub"
              >
                {argoCdLoadingId === c.id ? (
                  <Loader2 size={12} className="animate-spin" />
                ) : (
                  <PlugZap size={12} className="text-primary" />
                )}
                Connect Argo CD
              </button>
            )}

            {argoCdPortForwards[c.id]?.active ? (
              <>
                <a
                  href={argoCdPortForwards[c.id].url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-full text-xs font-semibold border border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 inline-flex items-center gap-1.5 transition no-underline"
                >
                  <ExternalLink size={12} />
                  Argo CD {argoCdPortForwards[c.id].url}
                </a>
                <button
                  onClick={() => handleStopArgoCdPortForward(c.id)}
                  className="px-3 py-1.5 rounded-full text-xs font-semibold border border-rose-500/25 bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 inline-flex items-center gap-1 transition cursor-pointer"
                  title="Stop Argo CD Port-Forward"
                >
                  <Square size={11} />
                  Stop
                </button>
              </>
            ) : (
              <button
                onClick={() => handleOpenArgoCdPortForward(c.id)}
                disabled={argoCdPortForwardingId === c.id}
                className="a8s-btn-glass rounded-full px-3 py-1.5 text-xs disabled:opacity-50"
                title="Port-forward local Argo CD UI and show admin login password"
              >
                {argoCdPortForwardingId === c.id ? (
                  <Loader2 size={12} className="animate-spin" />
                ) : (
                  <ExternalLink size={12} className="text-primary" />
                )}
                Argo CD UI
              </button>
            )}

            {isLonghorn ? (
              portForwards[c.id]?.active ? (
                <>
                  <a
                    href={portForwards[c.id].url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-full text-xs font-semibold border border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 inline-flex items-center gap-1.5 transition no-underline"
                  >
                    <ExternalLink size={12} />
                    Longhorn {portForwards[c.id].url}
                  </a>
                  <button
                    onClick={() => handleStopLonghornPortForward(c.id)}
                    className="px-3 py-1.5 rounded-full text-xs font-semibold border border-rose-500/25 bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 inline-flex items-center gap-1 transition cursor-pointer"
                    title="Stop Port-Forward"
                  >
                    <Square size={11} />
                    Stop
                  </button>
                </>
              ) : (
                <button
                  onClick={() => handleOpenLonghornPortForward(c.id)}
                  disabled={portForwardingId === c.id}
                  className="a8s-btn-glass rounded-full px-3 py-1.5 text-xs disabled:opacity-50"
                  title="Port-forward svc/longhorn-frontend and open in browser"
                >
                  {portForwardingId === c.id ? (
                    <Loader2 size={12} className="animate-spin" />
                  ) : (
                    <PlugZap size={12} className="text-sky-500" />
                  )}
                  Longhorn UI
                </button>
              )
            ) : null}

            <button
              type="button"
              onClick={() =>
                setEmailAlertTarget({
                  clusterId: c.id,
                  workspaceId: c.workspaceId,
                  clusterName: c.name,
                  clusterMode:
                    c.planTierTag?.toUpperCase() === "SELL" || Boolean(provisionedByClusterId[c.id])
                      ? "FULL_BOOTSTRAPPED"
                      : "IMPORTED_BYOC",
                })
              }
              className="a8s-btn-glass rounded-full px-3 py-1.5 text-xs"
              title="Configure email alerts for this cluster"
            >
              <Mail size={12} className="text-primary" />
              Alerts
            </button>

            <button
              type="button"
              onClick={() =>
                openProcessModal({
                  clusterId: c.id,
                  clusterName: c.name,
                  status: c.status,
                  argocdAgentStatus: c.argocdAgentStatus,
                  provider: c.provider,
                  isFresh: false,
                })
              }
              className="a8s-btn-glass rounded-full px-3 py-1.5 text-xs"
              title="View provisioning process and live logs"
            >
              <Terminal size={12} className="text-primary" />
              Logs
            </button>

            {provisionedByClusterId[c.id] && (
              <button
                type="button"
                onClick={() => void handleDownloadSshKey(c.id, c.name)}
                disabled={downloadingSshId === c.id}
                className="a8s-btn-glass rounded-full px-3 py-1.5 text-xs disabled:opacity-50"
                title="Download auto-generated SSH private key (.pem)"
              >
                {downloadingSshId === c.id ? (
                  <Loader2 size={12} className="animate-spin" />
                ) : (
                  <KeyRound size={12} className="text-primary" />
                )}
                SSH Key
              </button>
            )}
          </div>
        </div>

        {argoCdPortForwards[c.id]?.active && (
          <div className="a8s-glass-subcard p-3 rounded-[14px] text-[11px] font-mono flex items-center justify-between gap-2 flex-wrap">
            <div>
              <span className="text-muted">Argo CD Login — User: </span>
              <span className="text-emerald-700 dark:text-emerald-300 font-semibold">{argoCdPortForwards[c.id].username || "admin"}</span>
              <span className="text-muted mx-2">|</span>
              <span className="text-muted">Password: </span>
              <span className="text-amber-700 dark:text-amber-300 font-semibold">
                {argoCdPortForwards[c.id].password || "(initial secret not found)"}
              </span>
            </div>
            {argoCdPortForwards[c.id].password && (
              <button
                onClick={() => {
                  navigator.clipboard.writeText(argoCdPortForwards[c.id].password || "");
                  toast.success("Argo CD password copied!");
                }}
                className="a8s-btn-glass px-2.5 py-1 text-[11px]"
              >
                <Copy size={11} />
                Copy
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="grid gap-6 w-full">
      <WorkspaceBillingBanner />
      {/* Header */}
      <div className="a8s-glass-card rounded-[24px] p-5 sm:p-6 flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="type-title m-0 text-content" style={{ fontSize: "var(--type-size-title)" }}>
            Kubernetes Infrastructure Clusters
          </h1>
          <p className="text-sm text-muted m-0 mt-1">
            Connect and manage external Kubernetes clusters for microservice and database deployments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={fetchClusters}
            className="a8s-btn-glass h-10 px-4 text-sm"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>

          <button
            type="button"
            onClick={() =>
              setEmailAlertTarget({
                clusterId: null,
                workspaceId: clusters[0]?.workspaceId || null,
                clusterName: "All Workspace Clusters",
                clusterMode: "WORKSPACE_DEFAULT",
              })
            }
            className="a8s-btn-glass h-10 px-4 text-sm"
            title="Configure default email alerts for all clusters in this workspace"
          >
            <Mail size={14} className="text-primary" />
            Email Alerts
          </button>

          <button
            onClick={() => setIsBuyModalOpen(true)}
            className="a8s-btn-primary h-10 px-4.5 text-sm active:scale-[0.98]"
          >
            <Layers size={15} />
            Buy Managed Cluster
          </button>

          <button
            onClick={() => setIsModalOpen(true)}
            className="a8s-btn-glass h-10 px-4 text-sm active:scale-[0.98]"
          >
            <Plus size={16} />
            Connect Cluster
          </button>
        </div>
      </div>

      {/* Cluster List / 3-Section Layout */}
      {loading ? (
        <div className="a8s-glass-card rounded-[24px] p-12 text-center text-sm text-muted">
          Loading clusters...
        </div>
      ) : clusters.length === 0 && freshClusters.length === 0 ? (
        <div className="a8s-glass-card rounded-[24px] p-12 text-center flex flex-col items-center justify-center gap-3">
          <div className="a8s-glass-elevated w-14 h-14 rounded-[18px] flex items-center justify-center font-bold mb-1 text-primary">
            <Server size={28} />
          </div>
          <h3 className="text-base font-bold text-content m-0">
            No Kubernetes Clusters Yet
          </h3>
          <p className="text-xs max-w-md m-0 text-muted">
            Buy a dedicated managed/fresh cluster or import your existing kubeconfig / agent cluster.
          </p>
          <button
            onClick={() => {
              setFreshImportTarget(null);
              setIsModalOpen(true);
            }}
            className="a8s-btn-primary mt-3 px-5 py-2.5 text-xs"
          >
            <Plus size={16} />
            Import Your First Cluster
          </button>
        </div>
      ) : (
        <div className="grid gap-6">
          {/* Side-by-Side: Left = Full Bootstrapped Platform Clusters | Right = Imported / BYOC Clusters */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
            {/* Left Side: Full Bootstrapped Platform Clusters */}
            <section className="grid gap-4">
              <div className="a8s-glass-card rounded-[20px] px-5 py-3.5 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-content m-0">
                    Full Bootstrapped Platform Clusters
                  </h2>
                  <p className="text-[11px] text-muted m-0 mt-0.5">
                    Platform-purchased clusters (Full + Argo CD) &amp; imported Fresh clusters
                  </p>
                </div>
                <span className="a8s-glass-elevated px-2.5 py-1 rounded-full text-xs font-bold text-primary">
                  {platformFullClusters.length}
                </span>
              </div>

              {platformFullClusters.length === 0 ? (
                <div className="a8s-glass-card rounded-[24px] p-8 text-center text-xs text-muted">
                  No full bootstrapped platform clusters yet. Buy one with <strong>Full + Argo CD</strong> or import a Fresh K8s cluster below.
                </div>
              ) : (
                <div className="grid gap-4">
                  {platformFullClusters.map((c) => renderConnectedClusterCard(c))}
                </div>
              )}
            </section>

            {/* Right Side: Imported / BYOC Clusters */}
            <section className="grid gap-4">
              <div className="a8s-glass-card rounded-[20px] px-5 py-3.5 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-content m-0">
                    Imported / BYOC Clusters
                  </h2>
                  <p className="text-[11px] text-muted m-0 mt-0.5">
                    External Kubernetes clusters connected via agent or kubeconfig
                  </p>
                </div>
                <span className="a8s-glass-elevated px-2.5 py-1 rounded-full text-xs font-bold text-content">
                  {importedByocClusters.length}
                </span>
              </div>

              {importedByocClusters.length === 0 ? (
                <div className="a8s-glass-card rounded-[24px] p-8 text-center text-xs text-muted">
                  No external clusters imported yet. Click <strong>Connect Cluster</strong> to import an external cluster.
                </div>
              ) : (
                <div className="grid gap-4">
                  {importedByocClusters.map((c) => renderConnectedClusterCard(c))}
                </div>
              )}
            </section>
          </div>

          {/* Separate Section: Fresh Kubernetes Clusters (Unmanaged — No Bootstrap / No Agent / No Argo CD) */}
          <section className="grid gap-4">
            <div className="a8s-glass-card rounded-[20px] px-5 py-3.5 flex items-center justify-between gap-3 flex-wrap">
              <div>
                <h2 className="text-sm font-bold text-content m-0">
                  Fresh Kubernetes Clusters (Unmanaged)
                </h2>
                <p className="text-[11px] text-muted m-0 mt-0.5">
                  Clean K3s/K8s clusters without agent, bootstrap tools, Argo CD, or Jenkins. Import one to promote it to Full Bootstrapped Platform Clusters.
                </p>
              </div>
              <span className="a8s-glass-elevated px-2.5 py-1 rounded-full text-xs font-bold text-amber-600 dark:text-amber-400">
                {freshClusters.length}
              </span>
            </div>

            {freshClusters.length === 0 ? (
              <div className="a8s-glass-card rounded-[24px] p-8 text-center text-xs text-muted">
                No fresh unmanaged clusters. Choose <strong>Fresh K8s</strong> in <strong>Buy Managed Cluster</strong> to provision a clean cluster.
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {freshClusters.map((p) => (
                  <div
                    key={p.id}
                    className="a8s-glass-card rounded-[24px] p-5 sm:p-6 flex flex-col justify-between gap-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="a8s-glass-elevated w-10 h-10 rounded-[12px] flex items-center justify-center text-amber-600 dark:text-amber-400">
                          <Server size={20} />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-content m-0">{p.clusterName}</h4>
                          <span
                            className={`text-xs font-mono flex items-center gap-1 mt-0.5 ${
                              p.status === "RUNNING"
                                ? "text-emerald-600 dark:text-emerald-400"
                                : p.status === "PROVISIONING" || p.status === "DESTROYING"
                                  ? "text-sky-600 dark:text-sky-400"
                                  : "text-rose-600 dark:text-rose-400"
                            }`}
                          >
                            {p.status === "PROVISIONING" || p.status === "DESTROYING" ? (
                              <Loader2 size={12} className="animate-spin" />
                            ) : (
                              <CheckCircle2 size={12} />
                            )}
                            {p.status === "RUNNING"
                              ? "RUNNING · Fresh K8s (No Agent / No Argo CD)"
                              : p.status === "PROVISIONING"
                                ? "PROVISIONING · Creating VMs & K8s..."
                                : p.status}
                          </span>
                        </div>
                      </div>
                      <span className="a8s-glass-tray text-[10px] font-bold px-2.5 py-1 rounded-full uppercase text-amber-600 dark:text-amber-400">
                        FRESH K8S
                      </span>
                    </div>

                    <div className="a8s-glass-subcard rounded-[16px] p-3.5 text-xs space-y-1.5 font-mono text-muted">
                      <div className="flex items-center justify-between gap-2">
                        <span>Engine / Version:</span>
                        <span className="text-content">{p.clusterEngine || "K3S"} · {p.k8sVersion || "latest"}</span>
                      </div>
                      {p.paidUntil && (
                        <div className="flex items-center justify-between gap-2">
                          <span>Cluster Billing:</span>
                          <span
                            className={
                              p.billingStatus === "PAST_DUE" || p.billingStatus === "ARCHIVED_SUSPENDED"
                                ? "text-rose-500 font-bold"
                                : p.billingStatus === "DUE_SOON"
                                  ? "text-amber-500 font-bold"
                                  : "text-emerald-600 dark:text-emerald-400"
                            }
                          >
                            {p.billingStatus || "ACTIVE"} · until {new Date(p.paidUntil).toLocaleDateString()}
                          </span>
                        </div>
                      )}
                      <div className="flex items-center justify-between gap-2">
                        <span>Topology / Security:</span>
                        <span className="text-content">{p.topologyMode || "SINGLE"} · {p.securityProfile || "PRODUCTION_HA"}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span>Nodes:</span>
                        <span className="text-content">{p.nodeCount} VM(s)</span>
                      </div>
                      {Array.isArray(p.provisionedNodes) && p.provisionedNodes.length > 0 && (
                        <div className="pt-1 border-t border-[var(--app-border)] space-y-1">
                          <span className="block text-[11px] font-semibold">Node IPs:</span>
                          {p.provisionedNodes.map((n, idx) => (
                            <div key={idx} className="flex items-center justify-between gap-2 text-[11px]">
                              <span>{n.name || `node-${idx + 1}`} ({n.role || "node"})</span>
                              <span className="text-content">{n.public_ip || n.private_ip || "pending"}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 flex-wrap pt-3 border-t border-[var(--app-border)]">
                      <button
                        type="button"
                        onClick={() => {
                          setFreshImportTarget({
                            provisionedClusterId: p.clusterId,
                            clusterName: p.clusterName,
                            provider: p.clusterEngine === "K3S" ? "K3S" : "KUBEADM",
                            environment: p.securityProfile === "DEV" ? "DEV" : "PRODUCTION",
                          });
                          setIsModalOpen(true);
                        }}
                        className="a8s-btn-primary px-3.5 py-2 text-xs"
                      >
                        <PlugZap size={13} />
                        Import &amp; Bootstrap to Platform
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setEmailAlertTarget({
                            clusterId: p.clusterId,
                            workspaceId: clusters[0]?.workspaceId || null,
                            clusterName: p.clusterName,
                            clusterMode: "FRESH_K8S",
                          })
                        }
                        className="a8s-btn-glass px-3 py-2 text-xs"
                        title="Configure email alerts for this fresh cluster"
                      >
                        <Mail size={13} className="text-primary" />
                        Email Alerts
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          openProcessModal({
                            clusterId: p.clusterId,
                            clusterName: p.clusterName,
                            status: p.status,
                            provider: p.clusterEngine,
                            isFresh: true,
                          })
                        }
                        className="a8s-btn-glass px-3 py-2 text-xs"
                        title="View provisioning process and live logs"
                      >
                        <Terminal size={13} className="text-primary" />
                        Logs &amp; Process
                      </button>

                      <button
                        type="button"
                        disabled={downloadingSshId === p.clusterId}
                        onClick={() => void handleDownloadSshKey(p.clusterId, p.clusterName)}
                        className="a8s-btn-glass px-3 py-2 text-xs disabled:opacity-50"
                        title="Download auto-generated SSH private key (.pem)"
                      >
                        {downloadingSshId === p.clusterId ? (
                          <Loader2 size={13} className="animate-spin" />
                        ) : (
                          <KeyRound size={13} className="text-primary" />
                        )}
                        SSH Key (.pem)
                      </button>

                      <button
                        type="button"
                        disabled={destroyingFreshId === p.clusterId}
                        onClick={() => void handleDestroyFreshCluster(p)}
                        className="p-2 rounded-full text-rose-600 dark:text-rose-400 hover:bg-rose-500/12 transition cursor-pointer disabled:opacity-50"
                        title="Destroy Fresh Cluster VMs"
                      >
                        {destroyingFreshId === p.clusterId ? (
                          <Loader2 size={16} className="animate-spin" />
                        ) : (
                          <Trash2 size={16} />
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Modal */}
      <ImportClusterModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setFreshImportTarget(null);
        }}
        onSuccess={() => {
          setFreshImportTarget(null);
          void fetchClusters();
        }}
        freshClusterTarget={freshImportTarget}
      />

      {/* Delete Confirmation Dialog */}
      {clusterToDelete && (
        <ViewportPortal>
        <div
          className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-900/20 dark:bg-black/55 backdrop-blur-[6px]"
          onClick={() => {
            if (!deletingClusterId) setClusterToDelete(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-cluster-title"
            className="w-full max-w-md rounded-[26px] a8s-glass-panel p-6 grid gap-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-[14px] bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <AlertTriangle size={22} />
              </div>
              <div className="grid gap-1">
                <h3
                  id="delete-cluster-title"
                  className="text-base font-bold text-content m-0"
                >
                  Remove Cluster
                </h3>
                <p
                  className="text-xs leading-relaxed text-muted m-0"
                >
                  Are you sure you want to remove{" "}
                  <span className="font-semibold text-content">
                    {clusterToDelete.name}
                  </span>
                  ? This will disconnect the cluster and trigger teardown of its agent resources.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                disabled={Boolean(deletingClusterId)}
                onClick={() => setClusterToDelete(null)}
                className="a8s-form-cancel-btn h-10 text-xs disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(deletingClusterId)}
                onClick={handleConfirmDelete}
                className="h-10 px-4 rounded-full text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 transition flex items-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {deletingClusterId ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    Removing...
                  </>
                ) : (
                  <>
                    <Trash2 size={14} />
                    Remove Cluster
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
        </ViewportPortal>
      )}
      <BuyClusterModal
        isOpen={isBuyModalOpen}
        onClose={() => setIsBuyModalOpen(false)}
        onSuccess={() => void fetchClusters()}
      />

      <ClusterEmailAlertsModal
        target={emailAlertTarget}
        onClose={() => setEmailAlertTarget(null)}
      />

      {/* Cluster Logs & Process Modal */}
      {selectedProcessTarget && (() => {
        const prov = provisionedByClusterId[selectedProcessTarget.clusterId] || freshClusters.find((f) => f.clusterId === selectedProcessTarget.clusterId);
        const clusterStatus = selectedProcessTarget.status || prov?.status || "PENDING";

        return (
          <ViewportPortal>
            <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/25 dark:bg-black/60 backdrop-blur-[6px] p-4">
              <div className="relative w-full max-w-[80vw] max-h-[88vh] overflow-hidden rounded-[26px] a8s-glass-panel p-6 flex flex-col gap-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="a8s-glass-elevated w-9 h-9 rounded-full flex items-center justify-center text-primary">
                      <Terminal size={16} />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-content m-0">
                        {selectedProcessTarget.clusterName} — Logs &amp; Process
                      </h3>
                      <p className="text-[11px] font-mono text-muted m-0">
                        Status: {clusterStatus} {selectedProcessTarget.provider ? `· ${selectedProcessTarget.provider}` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void loadProcessJobs(selectedProcessTarget.clusterId, selectedProcessTarget.isFresh)}
                      className="a8s-btn-glass px-3 py-1.5 text-xs"
                    >
                      <RefreshCw size={13} className={loadingProcessJobs ? "animate-spin" : ""} />
                      Refresh
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedProcessTarget(null)}
                      className="a8s-form-close-btn"
                      aria-label="Close"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto pr-1">
                  <ClusterProcessTracer
                    clusterName={selectedProcessTarget.clusterName}
                    clusterStatus={clusterStatus}
                    provisionStatus={prov?.status}
                    provider={selectedProcessTarget.provider}
                    argocdAgentStatus={selectedProcessTarget.argocdAgentStatus}
                    isFresh={selectedProcessTarget.isFresh}
                    jobs={processJobs}
                    agentLogs={processAgentLogs}
                    loadingJobs={loadingProcessJobs}
                    bootstrapping={bootstrappingId === selectedProcessTarget.clusterId}
                    connectingArgoCd={argoCdLoadingId === selectedProcessTarget.clusterId}
                    onBootstrap={() => handleBootstrapCluster(selectedProcessTarget.clusterId)}
                    onConnectArgoCd={() => handleConnectArgoCdAgent(selectedProcessTarget.clusterId)}
                  />
                </div>
              </div>
            </div>
          </ViewportPortal>
        );
      })()}
    </div>
  );
}
