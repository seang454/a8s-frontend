"use client";

import { ViewportPortal } from "@/components/ui/viewport-portal";

import { useEffect, useState, useCallback, useRef } from "react";
import {
  ArrowLeft,
  Server,
  RefreshCw,
  AlertTriangle,
  Trash2,
  Unplug,
  ExternalLink,
  PlugZap,
  Loader2,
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
import { K8sClusterDashboard } from "@/components/clusters/K8sClusterDashboard";
import { ClusterHealthOverviewSection } from "@/components/clusters/ClusterHealthOverviewSection";
import {
  enterClusterDashboard,
  exitClusterDashboard,
  useK8sSidebarStore,
} from "@/lib/k8sSidebarStore";
import type { ActionMenuItem } from "@/components/ui/action-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { ClusterRow, PortForwardLine } from "@/components/clusters/ClusterRow";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { translateNow } from "@/lib/i18n/dashboardCopy";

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

/** "ON_PREMISE" reads as "On premise"; provider names keep their usual casing. */
function formatClusterLabel(value: string) {
  const known: Record<string, string> = {
    DIGITALOCEAN: "DigitalOcean",
    AWS: "AWS",
    EKS: "Amazon EKS",
    GKE: "Google GKE",
    GCP: "Google Cloud",
    K3S: "K3s",
    PRODUCTION_HA: "Production HA",
    BYOK: "BYOK",
  };
  if (known[value]) return known[value];
  const words = value.replace(/_/g, " ").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export default function ClustersPage() {
  const { t } = useDashboardI18n();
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
        toast.success(translateNow("Cluster \"{0}\" removed.", [name]));
        setClusterToDelete(null);
        fetchClusters();
      } else {
        const data = await res.json().catch(() => null);
        toast.error(data?.message || translateNow("Failed to delete cluster."));
      }
    } catch {
      toast.error(translateNow("Network error while deleting cluster."));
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
        toast.error(data.message || translateNow("Failed to start Longhorn port-forward."));
        return;
      }
      const info = data as PortForwardInfo;
      setPortForwards((prev) => ({ ...prev, [clusterId]: info }));
      toast.success(translateNow("Longhorn UI ready at {0}", [info.url]));
      window.open(info.url, "_blank", "noopener,noreferrer");
    } catch {
      toast.error(translateNow("Network error starting Longhorn port-forward."));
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
      toast.success(translateNow("Longhorn port-forward stopped."));
    } catch {
      toast.error(translateNow("Failed to stop port-forward."));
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
        toast.error(data.message || translateNow("Failed to start Argo CD port-forward."));
        return;
      }
      const info = data as ArgoCdPortForwardInfo;
      setArgoCdPortForwards((prev) => ({ ...prev, [clusterId]: info }));
      toast.success(translateNow("Local Argo CD UI ready at {0}", [info.url]));
      window.open(info.url, "_blank", "noopener,noreferrer");
    } catch {
      toast.error(translateNow("Network error starting Argo CD port-forward."));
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
      toast.success(translateNow("Argo CD port-forward stopped."));
    } catch {
      toast.error(translateNow("Failed to stop Argo CD port-forward."));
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
        toast.error(data.message || translateNow("Failed to start cluster bootstrap."));
        return;
      }
      toast.success(translateNow("Cluster bootstrap started! Check Logs & Process for live progress."));
      await fetchClusters();
    } catch {
      toast.error(translateNow("Network error starting cluster bootstrap."));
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
        toast.error(data.message || translateNow("Failed to connect cluster to Central Argo CD."));
        return;
      }
      toast.success(data.message || translateNow("argocd-agent deployed for Central Argo CD Hub."));
      fetchClusters();
    } catch {
      toast.error(translateNow("Network error connecting to Central Argo CD."));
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
        toast.error(data.message || translateNow("Failed to disconnect Argo CD agent."));
        return;
      }
      toast.success(data.message || translateNow("Disconnected from Central Argo CD Hub."));
      fetchClusters();
    } catch {
      toast.error(translateNow("Network error disconnecting Argo CD agent."));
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
        toast.error(err.message || translateNow("Failed to destroy fresh cluster."));
        return;
      }
      toast.success(translateNow("Destroying fresh cluster \"{0}\"...", [p.clusterName]));
      void fetchClusters();
    } catch {
      toast.error(translateNow("Network error destroying fresh cluster."));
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
        toast.info(translateNow("SSH private key is not available yet (still provisioning or custom public key was used)."));
        return;
      }
      if (!res.ok) {
        toast.error(translateNow("Failed to download SSH private key."));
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
      toast.success(translateNow("SSH private key downloaded! Run: chmod 600 <file>.pem"));
    } catch {
      toast.error(translateNow("Network error downloading SSH private key."));
    } finally {
      setDownloadingSshId(null);
    }
  };

  const platformFullClusters = clusters.filter((c) => c.planTierTag === "SELL");
  const importedByocClusters = clusters.filter((c) => c.planTierTag !== "SELL");

  const renderConnectedCluster = (c: ClusterItem) => {
    const isActive = c.status === "ACTIVE";
    const isPending = c.status === "PENDING";
    const isWorking = c.status === "CONNECTED" || c.status === "BOOTSTRAPPING";
    const isLonghorn = c.storageProvider === "LONGHORN";
    const argoConnected = c.argocdAgentStatus === "CONNECTED";
    const argoConnecting = c.argocdAgentStatus === "CONNECTING";
    const needsBootstrap = c.status === "CONNECTED" || c.status === "DEGRADED";
    const argoForward = argoCdPortForwards[c.id]?.active ? argoCdPortForwards[c.id] : null;
    const longhornForward = portForwards[c.id]?.active ? portForwards[c.id] : null;

    const status = isActive
      ? t("Active · Ready for deployments")
      : c.status === "CONNECTED"
        ? t("Connected · Waiting for bootstrap")
        : c.status === "BOOTSTRAPPING"
          ? t("Bootstrapping · Installing tools...")
          : isPending
            ? t("Pending · Waiting for agent")
            : c.status === "DEGRADED"
              ? t("Degraded")
              : t(c.status || "Unknown");

    const menuItems: ActionMenuItem[] = [
      ...(argoForward
        ? []
        : [
            {
              key: "argocd-ui",
              label: t("Open Argo CD UI"),
              icon: ExternalLink,
              loading: argoCdPortForwardingId === c.id,
              onSelect: () => void handleOpenArgoCdPortForward(c.id),
            },
          ]),
      ...(isLonghorn && !longhornForward
        ? [
            {
              key: "longhorn-ui",
              label: t("Open Longhorn UI"),
              icon: ExternalLink,
              loading: portForwardingId === c.id,
              onSelect: () => void handleOpenLonghornPortForward(c.id),
            },
          ]
        : []),
      {
        key: "logs",
        label: t("Logs & Process"),
        icon: Terminal,
        onSelect: () =>
          openProcessModal({
            clusterId: c.id,
            clusterName: c.name,
            status: c.status,
            argocdAgentStatus: c.argocdAgentStatus,
            provider: c.provider,
            isFresh: false,
          }),
      },
      {
        key: "alerts",
        label: t("Email Alerts"),
        icon: Mail,
        onSelect: () =>
          setEmailAlertTarget({
            clusterId: c.id,
            workspaceId: c.workspaceId,
            clusterName: c.name,
            clusterMode:
              c.planTierTag?.toUpperCase() === "SELL" || Boolean(provisionedByClusterId[c.id])
                ? "FULL_BOOTSTRAPPED"
                : "IMPORTED_BYOC",
          }),
      },
      ...(provisionedByClusterId[c.id]
        ? [
            {
              key: "ssh",
              label: t("Download SSH key"),
              icon: KeyRound,
              loading: downloadingSshId === c.id,
              onSelect: () => void handleDownloadSshKey(c.id, c.name),
            },
          ]
        : []),
      { key: "divider", separator: true },
      argoConnected || argoConnecting
        ? {
            key: "argocd-disconnect",
            label: t("Disconnect Argo CD"),
            icon: Unplug,
            loading: argoCdLoadingId === c.id,
            onSelect: () => void handleDisconnectArgoCdAgent(c.id),
          }
        : {
            key: "argocd-connect",
            label: t("Connect Argo CD"),
            icon: PlugZap,
            loading: argoCdLoadingId === c.id,
            onSelect: () => void handleConnectArgoCdAgent(c.id),
          },
      {
        key: "remove",
        label: t("Remove Cluster"),
        icon: Trash2,
        tone: "danger",
        onSelect: () => setClusterToDelete(c),
      },
    ];

    return (
      <ClusterRow
        key={c.id}
        name={c.name}
        tag={formatClusterLabel(c.environment || "PRODUCTION")}
        status={status}
        tone={isActive ? "success" : isWorking ? "progress" : isPending || c.status === "DEGRADED" ? "warning" : "danger"}
        busy={argoCdLoadingId === c.id || argoCdPortForwardingId === c.id || portForwardingId === c.id}
        menuLabel={t("Actions for {0}", [c.name])}
        menuItems={menuItems}
        facts={[
          { label: t("Provider"), value: formatClusterLabel(c.provider || "CUSTOM") },
          { label: t("Storage"), value: isLonghorn ? "Longhorn HA" : "Local Path" },
          {
            label: "Argo CD",
            value: (
              <span
                className={
                  argoConnected
                    ? "text-emerald-700 dark:text-emerald-300"
                    : argoConnecting
                      ? "text-amber-700 dark:text-amber-300"
                      : "text-muted"
                }
              >
                {argoConnected ? t("Connected") : argoConnecting ? t("Connecting") : t("Offline")}
              </span>
            ),
          },
          {
            label: "API endpoint",
            mono: true,
            value: <span title={c.apiServerEndpoint}>{c.apiServerEndpoint}</span>,
          },
          {
            label: "Ingress domain",
            mono: true,
            value: c.defaultIngressDomain || "seang.shop",
          },
        ]}
        action={
          <>
            {needsBootstrap ? (
              <button
                type="button"
                onClick={() => void handleBootstrapCluster(c.id)}
                disabled={bootstrappingId === c.id}
                className="a8s-btn-primary h-9 px-4 text-[13px]"
                title={t("Install Ingress, Storage, Database Operators, and Argo CD")}
              >
                {bootstrappingId === c.id ? <Loader2 size={14} className="animate-spin" /> : null}
                {t("Bootstrap Cluster")}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => enterClusterDashboard(c.id, c.name, c.status === "ACTIVE" || argoConnected)}
              className="a8s-btn-glass h-9 px-4 text-[13px]"
              title={t("Open Kubernetes Resource Explorer for this cluster")}
            >
              K8s Explorer
            </button>
          </>
        }
      >
        {argoForward ? (
          <PortForwardLine>
            <span className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 text-muted">
              <a
                href={argoForward.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
              >
                Argo CD UI <ExternalLink size={12} />
              </a>
              <span>
                {t("Username:")}{" "}
                <span className="font-mono text-content">{argoForward.username || "admin"}</span>
              </span>
              <span>
                {t("Password:")}{" "}
                <span className="font-mono text-content">
                  {argoForward.password || t("(initial secret not found)")}
                </span>
              </span>
            </span>
            <span className="flex items-center gap-2">
              {argoForward.password ? (
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(argoForward.password || "");
                    toast.success(translateNow("Argo CD password copied!"));
                  }}
                  className="a8s-btn-glass h-8 px-3 text-xs"
                >
                  <Copy size={12} />
                  {t("Copy Password")}
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => handleStopArgoCdPortForward(c.id)}
                className="a8s-btn-glass h-8 px-3 text-xs"
                title={t("Stop Argo CD Port-Forward")}
              >
                {t("Stop")}
              </button>
            </span>
          </PortForwardLine>
        ) : null}
        {longhornForward ? (
          <PortForwardLine>
            <a
              href={longhornForward.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
            >
              Longhorn UI <ExternalLink size={12} />
            </a>
            <button
              type="button"
              onClick={() => handleStopLonghornPortForward(c.id)}
              className="a8s-btn-glass h-8 px-3 text-xs"
              title={t("Stop Port-Forward")}
            >
              {t("Stop")}
            </button>
          </PortForwardLine>
        ) : null}
      </ClusterRow>
    );
  };

  const renderFreshCluster = (p: ProvisionedClusterItem) => {
    const isBusy = p.status === "PROVISIONING" || p.status === "DESTROYING";
    const nodes = Array.isArray(p.provisionedNodes) ? p.provisionedNodes : [];

    return (
      <ClusterRow
        key={p.id}
        name={p.clusterName}
        tag={t("Fresh K8s")}
        status={
          p.status === "RUNNING"
            ? t("Running · Not connected to A8S")
            : p.status === "PROVISIONING"
              ? t("Provisioning · Creating VMs and Kubernetes")
              : t(p.status)
        }
        tone={p.status === "RUNNING" ? "success" : isBusy ? "progress" : "danger"}
        busy={destroyingFreshId === p.clusterId || downloadingSshId === p.clusterId}
        menuLabel={t("Actions for {0}", [p.clusterName])}
        menuItems={[
          {
            key: "logs",
            label: t("Logs & Process"),
            icon: Terminal,
            onSelect: () =>
              openProcessModal({
                clusterId: p.clusterId,
                clusterName: p.clusterName,
                status: p.status,
                provider: p.clusterEngine,
                isFresh: true,
              }),
          },
          {
            key: "alerts",
            label: t("Email Alerts"),
            icon: Mail,
            onSelect: () =>
              setEmailAlertTarget({
                clusterId: p.clusterId,
                workspaceId: clusters[0]?.workspaceId || null,
                clusterName: p.clusterName,
                clusterMode: "FRESH_K8S",
              }),
          },
          {
            key: "ssh",
            label: t("Download SSH key"),
            icon: KeyRound,
            loading: downloadingSshId === p.clusterId,
            onSelect: () => void handleDownloadSshKey(p.clusterId, p.clusterName),
          },
          { key: "divider", separator: true },
          {
            key: "destroy",
            label: t("Destroy Fresh Cluster VMs"),
            icon: Trash2,
            tone: "danger",
            loading: destroyingFreshId === p.clusterId,
            onSelect: () => void handleDestroyFreshCluster(p),
          },
        ]}
        facts={[
          { label: t("Cluster Engine"), value: `${p.clusterEngine || "K3S"} ${p.k8sVersion || "latest"}` },
          { label: t("Nodes"), value: p.nodeCount },
          { label: t("Topology Mode"), value: formatClusterLabel(p.topologyMode || "SINGLE") },
          { label: t("Security"), value: formatClusterLabel(p.securityProfile || "PRODUCTION_HA") },
          {
            label: t("Paid until"),
            value: p.paidUntil ? (
              <span
                className={
                  p.billingStatus === "PAST_DUE" || p.billingStatus === "ARCHIVED_SUSPENDED"
                    ? "text-rose-700 dark:text-rose-300"
                    : p.billingStatus === "DUE_SOON"
                      ? "text-amber-700 dark:text-amber-300"
                      : undefined
                }
              >
                {new Date(p.paidUntil).toLocaleDateString()}
              </span>
            ) : (
              "—"
            ),
          },
        ]}
        action={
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
            className="a8s-btn-primary h-9 px-4 text-[13px]"
          >
            {t("Import & Bootstrap")}
          </button>
        }
      >
        {nodes.length > 0 ? (
          <details className="group border-t border-(--app-border) px-5 py-3 text-[13px]">
            <summary className="cursor-pointer font-medium text-soft">
              {t("Node IPs")} ({nodes.length})
            </summary>
            <ul className="m-0 mt-2.5 grid list-none gap-x-8 gap-y-1.5 p-0 sm:grid-cols-2">
              {nodes.map((n, idx) => (
                <li key={idx} className="flex items-center justify-between gap-3">
                  <span className="truncate text-muted">
                    {n.name || `node-${idx + 1}`} · {n.role || "node"}
                  </span>
                  <span className="font-mono text-xs text-content">
                    {n.public_ip || n.private_ip || "pending"}
                  </span>
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </ClusterRow>
    );
  };

  const clusterGroups = [
    {
      key: "platform",
      title: t("Full Bootstrapped Platform Clusters"),
      description: t("Platform-purchased clusters (Full + Argo CD) & imported Fresh clusters"),
      count: platformFullClusters.length,
      rows: platformFullClusters.map(renderConnectedCluster),
    },
    {
      key: "imported",
      title: t("Imported / BYOC Clusters"),
      description: t("External Kubernetes clusters connected via agent or kubeconfig"),
      count: importedByocClusters.length,
      rows: importedByocClusters.map(renderConnectedCluster),
    },
    {
      key: "fresh",
      title: t("Fresh Kubernetes Clusters (Unmanaged)"),
      description: t("Clean K3s/K8s clusters without agent, bootstrap tools, Argo CD, or Jenkins. Import one to promote it to Full Bootstrapped Platform Clusters."),
      count: freshClusters.length,
      rows: freshClusters.map(renderFreshCluster),
    },
  ];

  const k8sSidebar = useK8sSidebarStore();
  const activeExplorerCluster = k8sSidebar.clusterId
    ? clusters.find((item) => item.id === k8sSidebar.clusterId) ?? null
    : null;

  if (k8sSidebar.clusterId) {
    return (
      <div className="grid gap-5 w-full">
        <div className="a8s-glass-card rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => exitClusterDashboard(false)}
              className="a8s-btn-glass h-9 px-3.5 text-xs font-semibold cursor-pointer"
            >
              <ArrowLeft size={14} />
              {t("Back to Clusters")}
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg font-semibold text-content m-0 truncate">
                  {activeExplorerCluster?.name || k8sSidebar.clusterName || "Kubernetes Cluster"}
                </h1>
                <span className="a8s-glass-tray rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                  {activeExplorerCluster?.planTierTag?.toUpperCase() === "SELL" ||
                  (activeExplorerCluster && Boolean(provisionedByClusterId[activeExplorerCluster.id]))
                    ? t("Bought Managed")
                    : t("Imported BYOC")}
                </span>
              </div>
              <p className="text-xs text-muted font-mono m-0 mt-0.5 truncate">
                ID: {k8sSidebar.clusterId}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={fetchClusters}
            className="a8s-btn-glass h-9 px-3.5 text-xs font-semibold cursor-pointer"
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
            {t("Refresh")}
          </button>
        </div>

        {k8sSidebar.activeKind === "overview" && (
          <ClusterHealthOverviewSection
            cluster={{
              id: k8sSidebar.clusterId,
              name: activeExplorerCluster?.name || k8sSidebar.clusterName || "Kubernetes Cluster",
              status: activeExplorerCluster?.status,
              argocdAgentStatus: activeExplorerCluster?.argocdAgentStatus,
              provider: activeExplorerCluster?.provider,
              environment: activeExplorerCluster?.environment,
              defaultIngressDomain: activeExplorerCluster?.defaultIngressDomain,
              storageProvider: activeExplorerCluster?.storageProvider,
              workspaceId: activeExplorerCluster?.workspaceId,
              agentConnected: k8sSidebar.connected,
            }}
          />
        )}

        <K8sClusterDashboard clusterId={k8sSidebar.clusterId} />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 w-full">
      <WorkspaceBillingBanner />
      <PageHeader
        title={t("Kubernetes Infrastructure Clusters")}
        description={t("Connect and manage external Kubernetes clusters for microservice and database deployments.")}
        actions={
          <>
            <button
              type="button"
              onClick={fetchClusters}
              className="a8s-btn-glass size-9 p-0"
              aria-label={t("Refresh")}
              title={t("Refresh")}
            >
              <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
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
              className="a8s-btn-glass h-9 px-4 text-[13px]"
              title={t("Configure default email alerts for all clusters in this workspace")}
            >
              {t("Email Alerts")}
            </button>
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="a8s-btn-glass h-9 px-4 text-[13px]"
            >
              {t("Connect Cluster")}
            </button>
            <button
              type="button"
              onClick={() => setIsBuyModalOpen(true)}
              className="a8s-btn-primary h-9 px-4 text-[13px]"
            >
              {t("Buy Managed Cluster")}
            </button>
          </>
        }
      />

      {loading ? (
        <div role="status" aria-label={t("Loading clusters")} className="grid grid-cols-1 gap-4">
          {[0, 1, 2].map((row) => (
            <div key={row} className="a8s-glass-card rounded-2xl p-5">
              <div className="flex items-center gap-3.5">
                <Skeleton className="size-10 rounded-xl" />
                <div className="grid flex-1 gap-2">
                  <Skeleton className="h-4 w-44" />
                  <Skeleton className="h-3 w-60" />
                </div>
                <Skeleton className="h-9 w-28" />
              </div>
              <Skeleton className="mt-6 h-3 w-full" />
            </div>
          ))}
        </div>
      ) : clusters.length === 0 && freshClusters.length === 0 ? (
        <EmptyState
          framed
          icon={Server}
          title={t("No Kubernetes Clusters Yet")}
          description={t("Buy a dedicated managed/fresh cluster or import your existing kubeconfig / agent cluster.")}
          action={
            <>
              <button
                type="button"
                onClick={() => {
                  setFreshImportTarget(null);
                  setIsModalOpen(true);
                }}
                className="a8s-btn-primary h-9 px-4 text-[13px]"
              >
                {t("Import Your First Cluster")}
              </button>
              <button
                type="button"
                onClick={() => setIsBuyModalOpen(true)}
                className="a8s-btn-glass h-9 px-4 text-[13px]"
              >
                {t("Buy Managed Cluster")}
              </button>
            </>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-8">
          {clusterGroups
            .filter((group) => group.count > 0)
            .map((group) => (
              <section key={group.key} className="grid min-w-0 grid-cols-1 gap-3.5">
                <div className="grid grid-cols-1 gap-0.5">
                  <h3 className="m-0 flex items-baseline gap-2 text-[15px] font-semibold text-content">
                    {group.title}
                    <span className="text-[13px] font-medium tabular-nums text-muted">{group.count}</span>
                  </h3>
                  <p className="m-0 text-[13px] text-muted">{group.description}</p>
                </div>
                <div className="a8s-stagger grid min-w-0 grid-cols-1 gap-3.5">{group.rows}</div>
              </section>
            ))}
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
          className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-900/20 dark:bg-black/55"
          onClick={() => {
            if (!deletingClusterId) setClusterToDelete(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-cluster-title"
            className="w-full max-w-md rounded-2xl a8s-glass-panel p-6 grid gap-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-rose-500/10 text-rose-700 dark:text-rose-300 flex items-center justify-center shrink-0">
                <AlertTriangle size={22} />
              </div>
              <div className="grid grid-cols-1 gap-1">
                <h3
                  id="delete-cluster-title"
                  className="text-sm font-semibold text-content m-0"
                >
                  {t("Remove Cluster")}
                </h3>
                <p
                  className="text-xs leading-relaxed text-muted m-0"
                >
                  {t("Are you sure you want to remove")}{" "}
                  <span className="font-semibold text-content">
                    {clusterToDelete.name}
                  </span>
                  {t("? This will disconnect the cluster and trigger teardown of its agent resources.")}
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
                {t("Cancel")}
              </button>
              <button
                type="button"
                disabled={Boolean(deletingClusterId)}
                onClick={handleConfirmDelete}
                className="h-10 px-4 rounded-full text-xs font-semibold text-white bg-rose-600 hover:bg-rose-800 transition flex items-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {deletingClusterId ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    {t("Removing...")}
                  </>
                ) : (
                  <>
                    <Trash2 size={14} />
                    {t("Remove Cluster")}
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
            <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/25 dark:bg-black/60 p-4">
              <div className="relative w-full max-w-[80vw] max-h-[88vh] overflow-hidden rounded-2xl a8s-glass-panel p-6 flex flex-col gap-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="a8s-glass-elevated w-9 h-9 rounded-xl flex items-center justify-center text-primary">
                      <Terminal size={16} />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-content m-0">
                        {selectedProcessTarget.clusterName}{" "}{t("— Logs & Process")}
                      </h3>
                      <p className="text-[11px] font-mono text-muted m-0">
                        {t("Status:")}{" "}{t(clusterStatus)} {selectedProcessTarget.provider ? `· ${selectedProcessTarget.provider}` : ""}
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
                      {t("Refresh")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedProcessTarget(null)}
                      className="a8s-form-close-btn"
                      aria-label={t("Close")}
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto pr-1">
                  <ClusterProcessTracer
                    clusterId={selectedProcessTarget.clusterId}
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
