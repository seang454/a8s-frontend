"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { validateSshPublicKey } from "@/lib/sshKeyValidation";
import { evaluateClusterCapacity, type CapacityNodeAllocation, type CapacityQuickFix } from "@/lib/cluster-capacity";
import { ViewportPortal } from "@/components/ui/viewport-portal";
import { FormGridBackdrop } from "@/components/ui/form-grid-backdrop";
import { SearchableSelect } from "@/components/ui/SearchableSelect";
import { QRCodeSVG } from "qrcode.react";
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cloud,
  Dices,
  Globe,
  HardDrive,
  Info,
  Layers,
  Loader2,
  Network,
  Plus,
  QrCode,
  Scale,
  Shield,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { translateNow } from "@/lib/i18n/dashboardCopy";

const K3S_VERSION_OPTIONS: Array<{ value: string; label: string; description: string; badge?: string }> = [
  { value: "v1.34.3+k3s1", label: "v1.34.3+k3s1", description: "Kubernetes 1.34 (Latest K3s default)", badge: "Recommended" },
  { value: "v1.33.1+k3s1", label: "v1.33.1+k3s1", description: "Kubernetes 1.33 LTS" },
  { value: "v1.32.2+k3s1", label: "v1.32.2+k3s1", description: "Kubernetes 1.32" },
  { value: "v1.31.5+k3s1", label: "v1.31.5+k3s1", description: "Kubernetes 1.31 (Legacy compatible)" },
  { value: "__custom__", label: "Custom version...", description: "Enter any K3s release tag manually" },
];

const K8S_VERSION_OPTIONS: Array<{ value: string; label: string; description: string; badge?: string }> = [
  { value: "v1.30.4", label: "v1.30.4", description: "Kubernetes 1.30 (Kubespray v2.26 default)", badge: "Recommended" },
  { value: "v1.30.3", label: "v1.30.3", description: "Kubernetes 1.30.3" },
  { value: "v1.29.8", label: "v1.29.8", description: "Kubernetes 1.29" },
  { value: "v1.28.13", label: "v1.28.13", description: "Kubernetes 1.28" },
  { value: "__custom__", label: "Custom version...", description: "Enter any Kubespray-supported kube_version" },
];

type ClusterNodePlan = {
  id: string;
  providerId: string;
  planCode: string;
  displayName: string;
  vcpu: number;
  memoryGb: number;
  diskGb: number;
  providerInstanceType: string;
  priceMonthlyUsd: number;
  priceHourlyUsd: number;
};

type MetroProviderRegion = {
  providerId: string;
  providerCode: string;
  providerDisplayName: string;
  providerKind: string;
  regionId: string;
  regionCode: string;
  regionDisplayName: string;
  countryCode: string;
  zones: string[];
  plans: ClusterNodePlan[];
};

type MetroAvailability = {
  metroGroup: string;
  displayName: string;
  providerCount: number;
  totalZones: number;
  hybridCapable: boolean;
  regions: MetroProviderRegion[];
};

type ProviderRegionOption = {
  regionId: string;
  regionCode: string;
  displayName: string;
  countryCode: string;
  metroGroup: string;
  zones: string[];
};

type ProviderAvailability = {
  providerId: string;
  providerCode: string;
  providerDisplayName: string;
  providerKind: string;
  driverType: string;
  regions: ProviderRegionOption[];
  plans: ClusterNodePlan[];
};

type CatalogAvailability = {
  metros: MetroAvailability[];
  providers: ProviderAvailability[];
};

type PlacementTarget = {
  providerCode: string;
  regionCode: string;
  zoneCode: string;
  planCode?: string;
};

type CustomPlacementRow = {
  providerCode: string;
  regionCode: string;
  zoneCode: string;
  planCode: string;
  controlPlaneCount: number;
  workerCount: number;
};

type ResolvedNodePreview = {
  nodeName: string;
  role: string;
  providerCode: string;
  providerDisplayName: string;
  providerKind: string;
  metroGroup: string;
  regionCode: string;
  zoneCode: string;
  planCode: string;
  instanceType: string;
  publicIpEnabled?: boolean;
  hourlyUsd: number;
  monthlyUsd: number;
};

type QuorumInfo = {
  totalMasters: number;
  votingNodes: number;
  statelessControlPlanes: number;
  quorumRequired: number;
  faultTolerance: number;
  status: "SINGLE_NODE" | "OPTIMAL_HA" | "SUBOPTIMAL_EVEN";
  haCapable: boolean;
  recommendation: string;
};

type PlacementPlanPreview = {
  topologyMode: "SINGLE" | "HYBRID";
  clusterEngine: "K3S" | "K8S";
  placementStrategy: string;
  wireguardRequired: boolean;
  totalControlPlanes: number;
  totalWorkers: number;
  quorum?: QuorumInfo;
  nodes: ResolvedNodePreview[];
  placements: Array<{
    providerCode: string;
    regionCode: string;
    zoneCode: string;
    planCode: string;
    controlPlaneCount: number;
    workerCount: number;
  }>;
  estimatedHourlyUsd: number;
  estimatedMonthlyUsd: number;
  extraPublicIpCount?: number;
  publicIpHourlyUsd?: number;
  publicIpMonthlyUsd?: number;
  warnings: string[];
  securityFeatures: string[];
};

const QUORUM_REFERENCE_ROWS = [1, 2, 3, 4, 5, 6, 7].map((n) => {
  const isOdd = n % 2 === 1;
  const voters = isOdd ? n : Math.max(1, n - 1);
  const stateless = n - voters;
  const quorum = Math.floor(voters / 2) + 1;
  return {
    n,
    voters,
    stateless,
    quorum,
    faultTolerance: voters - quorum,
    status: n === 1 ? ("SINGLE_NODE" as const) : isOdd ? ("OPTIMAL_HA" as const) : ("SUBOPTIMAL_EVEN" as const),
  };
});

function computeLiveQuorum(rawMasterCount: number): QuorumInfo {
  const total = Math.max(1, rawMasterCount);
  const isOdd = total % 2 === 1;
  const voters = isOdd ? total : Math.max(1, total - 1);
  const stateless = total - voters;
  const quorum = Math.floor(voters / 2) + 1;
  const faultTolerance = voters - quorum;
  if (total === 1) {
    return {
      totalMasters: total,
      votingNodes: voters,
      statelessControlPlanes: stateless,
      quorumRequired: quorum,
      faultTolerance,
      status: "SINGLE_NODE",
      haCapable: false,
      recommendation:
        "Single master (0 fault tolerance). Ideal for Dev/Sandbox; increase to 3 masters for HA. Cluster creation is still allowed.",
    };
  }
  if (!isOdd) {
    const statelessName = `master${String(total).padStart(2, "0")}`;
    const rec =
      total === 2
        ? `Even count (2): A8S runs 1 etcd voter (master01) + 1 stateless API Master (${statelessName}) so K3s & K8s pass cleanly without split-brain, with 0 extra VMs. Still 0 etcd fault tolerance — use 3 masters for HA.`
        : `Even count (${total}): A8S automatically runs ${voters} odd etcd voters (${quorum}/${voters} quorum, survives ${faultTolerance} lost voter, zero split-brain tie) + 1 stateless API Master (${statelessName}) with 0 extra VMs. Use ${Math.min(7, total + 1)} masters for higher fault tolerance.`;
    return {
      totalMasters: total,
      votingNodes: voters,
      statelessControlPlanes: stateless,
      quorumRequired: quorum,
      faultTolerance,
      status: "SUBOPTIMAL_EVEN",
      haCapable: faultTolerance >= 1,
      recommendation: rec,
    };
  }
  return {
    totalMasters: total,
    votingNodes: voters,
    statelessControlPlanes: stateless,
    quorumRequired: quorum,
    faultTolerance,
    status: "OPTIMAL_HA",
    haCapable: true,
    recommendation: `Optimal odd Raft quorum: all ${total} masters vote in etcd and survive up to ${faultTolerance} lost master node${faultTolerance === 1 ? "" : "s"} (VM, zone, or cloud) with zero control-plane downtime.`,
  };
}

type KhqrCheckoutState = {
  orderId: string;
  md5: string;
  qrString: string;
  amount: number;
  currency: string;
  testMode?: boolean;
};

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
};

const STRATEGIES = [
  {
    key: "SAME_REGION_OR_ZONE" as const,
    label: "Same Region / Zone",
    descSingle: "Co-locate all nodes in 1 zone (<1ms)",
    descHybrid: "Different clouds in SAME metro (~3ms WG)",
  },
  {
    key: "CUSTOM_SPLIT" as const,
    label: "Custom Split",
    descSingle: "Choose exact counts per zone/region",
    descHybrid: "Mix exact counts across clouds & on-prem",
  },
  {
    key: "SPREAD_ACROSS_ZONES" as const,
    label: "Spread Across Zones",
    descSingle: "1 VM per selected zone (anti-affinity)",
    descHybrid: "1 VM per cloud/zone (multi-cloud HA)",
  },
  {
    key: "RANDOM_BALANCED" as const,
    label: "Random Balanced",
    descSingle: "Auto-randomize across healthy zones",
    descHybrid: "Auto-randomize across >= 2 providers",
  },
];

const SECURITY_PROFILES = [
  { key: "DEV" as const, title: "Dev / Sandbox", badge: "Fast", summary: "1 Master · Public API" },
  {
    key: "PRODUCTION_HA" as const,
    title: "Production HA",
    badge: "Recommended",
    summary: "3 Masters · Zero-SPOF HA LB · Encrypted Secrets · CIS · Drain",
  },
  {
    key: "ENTERPRISE" as const,
    title: "Enterprise Zero-Trust",
    badge: "Hardened",
    summary: "Private API (6443 closed) · WireGuard PSK · Strict CIS · HA LB",
  },
];

export function BuyClusterModal({ isOpen, onClose, onSuccess }: Props) {
  const { t: translate } = useDashboardI18n();
  const [step, setStep] = useState<"CONFIGURE" | "CHECKOUT" | "PROVISIONING">("CONFIGURE");
  const [availability, setAvailability] = useState<CatalogAvailability | null>(null);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Cluster config
  const [clusterName, setClusterName] = useState("my-k8s-cluster");
  const [clusterEngine, setClusterEngine] = useState<"K3S" | "K8S">("K3S");
  const [k8sVersion, setK8sVersion] = useState("v1.34.3+k3s1");
  const [customVersionMode, setCustomVersionMode] = useState(false);
  const [topologyMode, setTopologyMode] = useState<"SINGLE" | "HYBRID">("SINGLE");
  const [provisionMode, setProvisionMode] = useState<"MANAGED" | "FRESH">("MANAGED");
  const [storageProvider, setStorageProvider] = useState<"LOCAL_STORAGE" | "LONGHORN">("LOCAL_STORAGE");
  const [strategy, setStrategy] = useState<
    "SAME_REGION_OR_ZONE" | "CUSTOM_SPLIT" | "SPREAD_ACROSS_ZONES" | "RANDOM_BALANCED"
  >("SAME_REGION_OR_ZONE");
  const [securityProfile, setSecurityProfile] = useState<"DEV" | "PRODUCTION_HA" | "ENTERPRISE">("PRODUCTION_HA");
  const [billingCycle, setBillingCycle] = useState<"HOURLY" | "MONTHLY">("HOURLY");
  const [sshPublicKey, setSshPublicKey] = useState("");
  const sshValidation = useMemo(() => validateSshPublicKey(sshPublicKey), [sshPublicKey]);

  const [controlPlaneCount, setControlPlaneCount] = useState(3);
  const [workerCount, setWorkerCount] = useState(2);

  const [selectedProviderCode, setSelectedProviderCode] = useState("");
  const [selectedMetroGroup, setSelectedMetroGroup] = useState("");
  const [defaultPlanCode, setDefaultPlanCode] = useState("");
  const [selectedTargets, setSelectedTargets] = useState<PlacementTarget[]>([]);
  const [customRows, setCustomRows] = useState<CustomPlacementRow[]>([]);
  const [allowCrossMetroRandom, setAllowCrossMetroRandom] = useState(false);
  const [randomSeed, setRandomSeed] = useState<number>(() => Date.now());
  const [publicIpNodes, setPublicIpNodes] = useState<string[]>(["master01"]);
  const [nodePlanMode, setNodePlanMode] = useState<"SAME" | "SPLIT_ROLE" | "PER_NODE">("SAME");
  const [masterPlanCode, setMasterPlanCode] = useState("");
  const [workerPlanCode, setWorkerPlanCode] = useState("");
  const [nodePlanOverrides, setNodePlanOverrides] = useState<Record<string, string>>({});

  const toggleNodePublicIp = (nodeName: string) => {
    setPublicIpNodes((prev) =>
      prev.includes(nodeName) ? prev.filter((n) => n !== nodeName) : [...prev, nodeName]
    );
  };

  const [preview, setPreview] = useState<PlacementPlanPreview | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [showQuorumTable, setShowQuorumTable] = useState(false);

  // Checkout state
  const [generatingQr, setGeneratingQr] = useState(false);
  const [checkout, setCheckout] = useState<KhqrCheckoutState | null>(null);
  const [provisioningTriggered, setProvisioningTriggered] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setStep("CONFIGURE");
    setCheckout(null);
    setProvisioningTriggered(false);
    setError(null);

    (async () => {
      setLoadingCatalog(true);
      try {
        const res = await fetch("/api/provisioner/catalog/availability", { cache: "no-store" });
        if (!res.ok) throw new Error(`Catalog unavailable (HTTP ${res.status})`);
        const data = (await res.json()) as CatalogAvailability;
        if (!active) return;
        setAvailability(data);
        const firstProv = data.providers.find((p) => p.driverType !== "MOCK") || data.providers[0];
        if (firstProv) {
          setSelectedProviderCode(firstProv.providerCode);
          setDefaultPlanCode(firstProv.plans[0]?.planCode || "");
          const r0 = firstProv.regions[0];
          if (r0) {
            setSelectedTargets([
              {
                providerCode: firstProv.providerCode,
                regionCode: r0.regionCode,
                zoneCode: r0.zones?.[0] || r0.regionCode,
                planCode: firstProv.plans[0]?.planCode,
              },
            ]);
            setCustomRows([
              {
                providerCode: firstProv.providerCode,
                regionCode: r0.regionCode,
                zoneCode: r0.zones?.[0] || r0.regionCode,
                planCode: firstProv.plans[0]?.planCode || "",
                controlPlaneCount: 3,
                workerCount: 2,
              },
            ]);
          }
        }
        const firstMetro = data.metros.find((m) => m.hybridCapable) || data.metros[0];
        if (firstMetro) setSelectedMetroGroup(firstMetro.metroGroup);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Could not load available regions");
      } finally {
        if (active) setLoadingCatalog(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [isOpen]);

  const buildPlanPayload = useCallback(() => {
    return {
      topologyMode,
      clusterEngine,
      placementStrategy: strategy,
      securityProfile,
      controlPlaneCount,
      workerCount,
      selectedProviderCode: topologyMode === "SINGLE" ? selectedProviderCode : null,
      selectedMetroGroup: topologyMode === "HYBRID" ? selectedMetroGroup || null : null,
      defaultPlanCode: defaultPlanCode || null,
      selectedTargets: strategy === "SAME_REGION_OR_ZONE" || strategy === "SPREAD_ACROSS_ZONES" ? selectedTargets : [],
      customPlacements:
        strategy === "CUSTOM_SPLIT"
          ? customRows.map((r) => ({
              providerCode: r.providerCode,
              regionCode: r.regionCode,
              zoneCode: r.zoneCode,
              planCode: r.planCode || defaultPlanCode,
              controlPlaneCount: r.controlPlaneCount,
              workerCount: r.workerCount,
              providerConfigOverrides: { zones: [r.zoneCode] },
            }))
          : [],
      allowCrossMetroRandom,
      randomSeed,
      publicIpNodes,
      masterPlanCode: nodePlanMode === "SPLIT_ROLE" ? (masterPlanCode || defaultPlanCode || null) : null,
      workerPlanCode: nodePlanMode === "SPLIT_ROLE" ? (workerPlanCode || defaultPlanCode || null) : null,
      nodePlanOverrides: nodePlanMode === "PER_NODE" ? nodePlanOverrides : null,
    };
  }, [
    topologyMode,
    clusterEngine,
    strategy,
    securityProfile,
    controlPlaneCount,
    workerCount,
    selectedProviderCode,
    selectedMetroGroup,
    defaultPlanCode,
    selectedTargets,
    customRows,
    allowCrossMetroRandom,
    randomSeed,
    publicIpNodes,
    nodePlanMode,
    masterPlanCode,
    workerPlanCode,
    nodePlanOverrides,
  ]);

  // Live placement preview
  useEffect(() => {
    if (!isOpen || !availability || availability.providers.length === 0) return;
    const timer = setTimeout(async () => {
      setPreviewLoading(true);
      try {
        const res = await fetch("/api/provisioner/clusters/plan-preview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(buildPlanPayload()),
        });
        if (res.ok) {
          setPreview((await res.json()) as PlacementPlanPreview);
          setError(null);
        }
      } catch {
        // transient
      } finally {
        setPreviewLoading(false);
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [isOpen, availability, buildPlanPayload]);

  const launchProvisioningAfterPayment = useCallback(
    async (orderId: string) => {
      if (!preview || provisioningTriggered) return;
      setProvisioningTriggered(true);
      setStep("PROVISIONING");
      try {
        // 1. Register dedicated cluster in a8s-cluster ONLY for Full + Argo CD (MANAGED) mode.
        // FRESH mode skips a8s-cluster completely (no agent, no bootstrap, no Argo CD, no Jenkins).
        const isManagedMode = provisionMode === "MANAGED";
        let registered: { id: string; workspaceId: string; manifestUrl: string } | null = null;
        if (isManagedMode) {
          const regRes = await fetch("/api/clusters/agent-token", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              workspaceId: "00000000-0000-0000-0000-000000000001",
              name: clusterName.trim(),
              provider: clusterEngine === "K3S" ? "K3S" : "KUBEADM",
              environment: securityProfile === "DEV" ? "DEV" : "PRODUCTION",
              defaultIngressDomain: "seang.shop",
              storageProvider,
              planTierTag: "SELL",
              autoBootstrap: true,
            }),
          });
          if (!regRes.ok) {
            const body = await regRes.json().catch(() => ({}));
            throw new Error(body.message || `Cluster registration failed (HTTP ${regRes.status})`);
          }
          registered = (await regRes.json()) as { id: string; workspaceId: string; manifestUrl: string };
        }

        // 2. Trigger real provisioning in a8s-provisioner-service
        const primary = preview.placements[0];
        const provRes = await fetch("/api/provisioner/clusters/customer-provision", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            clusterId: registered?.id,
            orderId,
            workspaceId: registered?.workspaceId || "00000000-0000-0000-0000-000000000001",
            clusterName: clusterName.trim(),
            providerCode: primary?.providerCode,
            regionCode: primary?.regionCode,
            planCode: primary?.planCode,
            k8sVersion: k8sVersion.trim(),
            nodeCount: preview.totalControlPlanes + preview.totalWorkers,
            highAvailability: preview.totalControlPlanes >= 3,
            billingCycle,
            sshPublicKey: sshPublicKey.trim() || undefined,
            agentManifestUrl: isManagedMode ? registered?.manifestUrl : undefined,
            provisionMode,
            topologyMode,
            clusterEngine,
            placementStrategy: strategy,
            securityProfile,
            placementPlan: buildPlanPayload(),
          }),
        });
        if (!provRes.ok) {
          const body = await provRes.json().catch(() => ({}));
          throw new Error(body.message || body.detail || `Provisioner failed (HTTP ${provRes.status})`);
        }
        toast.success(
          isManagedMode
            ? translateNow("Payment confirmed! \"{0}\" is provisioning and will auto-bootstrap & connect Argo CD.", [clusterName])
            : translateNow("Payment confirmed! \"{0}\" is provisioning as a fresh Kubernetes cluster (no bootstrap tools or Argo CD/Jenkins).", [clusterName])
        );
        onSuccess();
        onClose();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Provisioning launch failed");
        setStep("CONFIGURE");
        setProvisioningTriggered(false);
      }
    },
    [
      preview,
      provisioningTriggered,
      clusterName,
      clusterEngine,
      securityProfile,
      k8sVersion,
      billingCycle,
      sshPublicKey,
      topologyMode,
      provisionMode,
      storageProvider,
      strategy,
      buildPlanPayload,
      onSuccess,
      onClose,
    ]
  );

  // Poll Bakong KHQR payment status every 3s while on CHECKOUT step
  useEffect(() => {
    if (step !== "CHECKOUT" || !checkout?.md5 || provisioningTriggered) return;
    const interval = setInterval(async () => {
      try {
        const res = await fetch(
          `/api/billing/cluster-orders/payment-status?md5=${encodeURIComponent(checkout.md5)}`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const data = (await res.json()) as { status?: string; orderId?: string };
        if (data.status === "PAID") {
          clearInterval(interval);
          void launchProvisioningAfterPayment(data.orderId || checkout.orderId);
        }
      } catch {
        // retry on next tick
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [step, checkout, provisioningTriggered, launchProvisioningAfterPayment]);

  if (!isOpen) return null;

  const activeSingleProvider = availability?.providers.find((p) => p.providerCode === selectedProviderCode);
  const rawMasterCount =
    strategy === "CUSTOM_SPLIT"
      ? customRows.reduce((sum, r) => sum + Math.max(0, Number(r.controlPlaneCount) || 0), 0)
      : controlPlaneCount;
  const liveWorkerCount =
    strategy === "CUSTOM_SPLIT"
      ? customRows.reduce((sum, r) => sum + Math.max(0, Number(r.workerCount) || 0), 0)
      : workerCount;
  const liveQuorum = computeLiveQuorum(rawMasterCount);

  const availablePlans = activeSingleProvider?.plans || availability?.providers.flatMap((p) => p.plans) || [];
  const primaryPlan =
    availablePlans.find((p) => p.planCode === defaultPlanCode) || availablePlans[0];
  const resolvedMasterPlan =
    availablePlans.find((p) => p.planCode === (masterPlanCode || defaultPlanCode)) || primaryPlan;
  const resolvedWorkerPlan =
    availablePlans.find((p) => p.planCode === (workerPlanCode || defaultPlanCode)) || primaryPlan;

  const capacityAllocations: CapacityNodeAllocation[] =
    nodePlanMode === "PER_NODE" && preview && preview.nodes.length > 0
      ? preview.nodes.flatMap((n) => {
          const prov = availability?.providers.find((p) => p.providerCode === n.providerCode);
          const pool = prov?.plans || availablePlans;
          const code = nodePlanOverrides[n.nodeName] || n.planCode;
          const pl = pool.find((p) => p.planCode === code) || primaryPlan;
          return pl
            ? [{ role: n.role === "control_plane" ? ("MASTER" as const) : ("WORKER" as const), count: 1, plan: pl }]
            : [];
        })
      : strategy === "CUSTOM_SPLIT"
        ? customRows.flatMap((r) => {
            const prov = availability?.providers.find((p) => p.providerCode === r.providerCode);
            const pl = prov?.plans.find((p) => p.planCode === r.planCode) || primaryPlan;
            if (!pl) return [];
            const list: CapacityNodeAllocation[] = [];
            if (r.controlPlaneCount > 0) list.push({ role: "MASTER", count: r.controlPlaneCount, plan: pl });
            if (r.workerCount > 0) list.push({ role: "WORKER", count: r.workerCount, plan: pl });
            return list;
          })
        : primaryPlan
          ? [
              {
                role: "MASTER",
                count: rawMasterCount,
                plan: nodePlanMode === "SPLIT_ROLE" && resolvedMasterPlan ? resolvedMasterPlan : primaryPlan,
              },
              ...(liveWorkerCount > 0
                ? [
                    {
                      role: "WORKER" as const,
                      count: liveWorkerCount,
                      plan: nodePlanMode === "SPLIT_ROLE" && resolvedWorkerPlan ? resolvedWorkerPlan : primaryPlan,
                    },
                  ]
                : []),
            ]
          : [];

  const capacityCheck = evaluateClusterCapacity({
    masterCount: rawMasterCount,
    workerCount: liveWorkerCount,
    allocations: capacityAllocations,
    availablePlans,
    primaryPlan: nodePlanMode === "SPLIT_ROLE" ? resolvedMasterPlan : primaryPlan,
    engine: clusterEngine === "K8S" ? "KUBESPRAY" : "K3S",
    installType: provisionMode === "MANAGED" ? "MANAGED_A8S" : "FRESH_K8S",
    securityProfile,
  });

  const applyCapacityFix = (fix: CapacityQuickFix) => {
    if (fix.kind === "UPGRADE_PLAN") {
      setDefaultPlanCode(fix.targetPlanCode);
      setMasterPlanCode(fix.targetPlanCode);
      setWorkerPlanCode(fix.targetPlanCode);
      if (nodePlanMode === "PER_NODE") {
        setNodePlanOverrides({});
      }
      if (strategy === "CUSTOM_SPLIT") {
        setCustomRows((prev) => prev.map((r) => ({ ...r, planCode: fix.targetPlanCode })));
      }
    } else if (fix.kind === "ADD_WORKER") {
      if (strategy === "CUSTOM_SPLIT") {
        setCustomRows((prev) =>
          prev.length > 0
            ? prev.map((r, i) => (i === 0 ? { ...r, workerCount: Math.max(1, r.workerCount + 1) } : r))
            : prev
        );
      } else {
        setWorkerCount(fix.nextWorkerCount);
      }
    } else if (fix.kind === "SET_MASTERS") {
      if (strategy !== "CUSTOM_SPLIT") {
        setControlPlaneCount(fix.nextMasterCount);
      }
    } else if (fix.kind === "SWITCH_ENGINE") {
      setClusterEngine("K3S");
      setK8sVersion("v1.34.3+k3s1");
      setCustomVersionMode(false);
    }
  };
  const quorumTone =
    liveQuorum.status === "OPTIMAL_HA"
      ? {
          card: "border-emerald-500/30 bg-emerald-500/[0.08]",
          badge: "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
          accent: "text-emerald-700 dark:text-emerald-300",
          label: liveQuorum.votingNodes >= 5 ? "Ultra-HA Quorum Optimal" : "HA Quorum Optimal",
        }
      : liveQuorum.status === "SUBOPTIMAL_EVEN"
        ? {
            card: "border-amber-500/35 bg-amber-500/[0.08]",
            badge: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300",
            accent: "text-amber-700 dark:text-amber-300",
            label: "Even · Auto Odd etcd (No Split-Brain)",
          }
        : {
            card: "border-primary/30 bg-sky-500/[0.08]",
            badge: "border-primary/35 bg-sky-500/10 text-sky-700 dark:text-sky-300",
            accent: "text-sky-700 dark:text-sky-300",
            label: "Single Node · Non-HA (Allowed)",
          };
  const chargeUsd = preview
    ? billingCycle === "HOURLY"
      ? Number(preview.estimatedHourlyUsd)
      : Number(preview.estimatedMonthlyUsd)
    : 0;

  const handleStartCheckout = async () => {
    if (!preview) return;
    if (sshValidation.status === "invalid") {
      setError(sshValidation.message);
      return;
    }
    setGeneratingQr(true);
    setError(null);
    try {
      const res = await fetch("/api/billing/cluster-orders/khqr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clusterName: clusterName.trim(),
          billingCycle,
          amountUsd: Math.max(0.01, chargeUsd),
          placementPlan: buildPlanPayload(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || `Bakong KHQR checkout failed (HTTP ${res.status})`);
      }
      setCheckout({
        orderId: data.orderId,
        md5: data.md5,
        qrString: data.qrString,
        amount: Number(data.amount),
        currency: data.currency || "USD",
        testMode: Boolean(data.testMode),
      });
      setStep("CHECKOUT");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to initialize Bakong KHQR");
    } finally {
      setGeneratingQr(false);
    }
  };

  const toggleZoneChip = (providerCode: string, regionCode: string, zoneCode: string, planCode?: string) => {
    if (strategy === "SAME_REGION_OR_ZONE" && topologyMode === "SINGLE") {
      setSelectedTargets([{ providerCode, regionCode, zoneCode, planCode }]);
      return;
    }
    setSelectedTargets((prev) => {
      const exists = prev.some(
        (t) => t.providerCode === providerCode && t.regionCode === regionCode && t.zoneCode === zoneCode
      );
      if (exists) {
        return prev.length > 1
          ? prev.filter((t) => !(t.providerCode === providerCode && t.regionCode === regionCode && t.zoneCode === zoneCode))
          : prev;
      }
      return [...prev, { providerCode, regionCode, zoneCode, planCode }];
    });
  };

  const addCustomRow = () => {
    if (!availability) return;
    const pool =
      topologyMode === "SINGLE"
        ? availability.providers.filter((p) => p.providerCode === selectedProviderCode)
        : availability.providers;
    const p = pool[customRows.length % Math.max(1, pool.length)] || availability.providers[0];
    if (!p || !p.regions[0]) return;
    const r = p.regions[0];
    setCustomRows((prev) => [
      ...prev,
      {
        providerCode: p.providerCode,
        regionCode: r.regionCode,
        zoneCode: r.zones?.[0] || r.regionCode,
        planCode: p.plans[0]?.planCode || "",
        controlPlaneCount: 0,
        workerCount: 1,
      },
    ]);
  };

  const filteredPreviewWarnings = (preview?.warnings || []).filter(
    (w) => !w.toLowerCase().includes("even control-plane count")
  );
  const totalVms = liveQuorum.totalMasters + liveWorkerCount;
  const isWideStep = step === "CONFIGURE";

  return (
    <ViewportPortal>
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/20 dark:bg-black/55 p-3 sm:p-4">
      <div
        className={`${
          isWideStep
            ? "w-[95vw] lg:w-[92vw] max-w-[1680px] h-[92vh] lg:h-[90vh]"
            : "w-full max-w-xl max-h-[90vh]"
        } relative a8s-glass-panel flex flex-col overflow-hidden`}
        style={{
          borderRadius: 16,
          color: "var(--dashboard-text)",
        }}
      >
        <FormGridBackdrop />
        {/* Header (Image 1 spacious header + circular close button) */}
        <div
          className="relative z-10 flex items-center justify-between border-b px-6 py-4.5 shrink-0"
          style={{ borderColor: "var(--dashboard-border-soft)" }}
        >
          <div className="flex items-center gap-3.5">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
              style={{
                background: "rgb(var(--primary-rgb) / 0.12)",
                color: "var(--primary)",
                border: "1px solid rgb(var(--primary-rgb) / 0.28)",
              }}
            >
              <Layers size={20} />
            </div>
            <div>
              <h2 className="text-sm font-semibold m-0 tracking-tight">
                {step === "CHECKOUT"
                  ? translate("Scan Bakong KHQR to Launch Cluster")
                  : step === "PROVISIONING"
                    ? translate("Launching Your Dedicated Cluster...")
                    : translate("Buy Dedicated Kubernetes Cluster")}
              </h2>
              <p className="text-xs m-0 mt-0.5" style={{ color: "var(--dashboard-muted)" }}>
                {translate("Zero idle cost · Single-Cloud or Multi-Cloud / On-Premise Hybrid (WireGuard) · Auto-Bootstrap & Argo CD")}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="a8s-form-close-btn shrink-0"
            aria-label={translate("Close modal")}
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        {step === "PROVISIONING" ? (
          <div className="relative z-10 flex-1 overflow-y-auto p-8 flex flex-col items-center justify-center gap-3 text-center">
            <Loader2 size={36} className="animate-spin text-primary" />
            <h3 className="text-sm font-semibold">{translate("Payment Verified — Provisioning VMs!")}</h3>
            <p className="text-xs max-w-md" style={{ color: "var(--dashboard-muted)" }}>
              {provisionMode === "MANAGED"
                ? translate("OpenTofu is creating your nodes, configuring WireGuard & {0}, and automatically bootstrapping tools & connecting Argo CD.", [clusterEngine])
                : translate("OpenTofu is creating your nodes and configuring WireGuard & {0} as a clean, fresh Kubernetes cluster (no bootstrap tools or Argo CD/Jenkins).", [clusterEngine])}
            </p>
          </div>
        ) : step === "CHECKOUT" && checkout ? (
          <div className="relative z-10 flex-1 overflow-y-auto p-6 flex flex-col items-center justify-center gap-5">
            {error && (
              <div className="w-full rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-300">
                {translate(error)}
              </div>
            )}
            <div className="rounded-2xl bg-white p-5">
              <QRCodeSVG value={checkout.qrString} size={220} includeMargin />
            </div>
            <div className="text-center space-y-1">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 px-3 py-1 text-xs font-semibold text-primary">
                <QrCode size={14} />
                Bakong KHQR · ${checkout.amount.toFixed(2)} {checkout.currency}
                {checkout.testMode && translate(" (Test Mode)")}
              </div>
              <p className="text-xs pt-1" style={{ color: "var(--dashboard-muted)" }}>
                {translate("Open any Bakong / ABA / ACLEDA mobile banking app and scan to pay. Provisioning starts automatically the second payment confirms.")}
              </p>
              <div className="inline-flex items-center gap-2 text-[11px] text-emerald-700 dark:text-emerald-300 pt-2">
                <Loader2 size={13} className="animate-spin" />
                {translate("Waiting for Bakong payment confirmation (Order")}{" "}{checkout.orderId.slice(0, 8)})...
              </div>
            </div>
            <button
              type="button"
              onClick={() => setStep("CONFIGURE")}
              className="inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold"
              style={{ borderColor: "var(--dashboard-border)" }}
            >
              <ArrowLeft size={14} />
              {translate("Back to Configuration")}
            </button>
          </div>
        ) : loadingCatalog ? (
          <div className="flex-1 flex items-center justify-center p-8 text-xs" style={{ color: "var(--dashboard-muted)" }}>
            {translate("Loading available clouds, on-premise data centers & zones...")}
          </div>
        ) : !availability || availability.providers.length === 0 ? (
          <div className="flex-1 flex items-center justify-center p-8 text-xs text-amber-700 dark:text-amber-300">
            {translate("No enabled infrastructure providers are available yet. Ask your administrator to enable a provider in Infra Catalog.")}
          </div>
        ) : (
          <div className="relative z-10 flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-y-auto lg:overflow-hidden text-xs">
            {/* LEFT PANE: Cluster Configuration Studio (58%) */}
            <div
              className="lg:col-span-7 lg:overflow-y-auto a8s-dropdown-scroll p-5 sm:p-6 space-y-4 lg:border-r"
              style={{ borderColor: "var(--dashboard-border-soft)" }}
            >
              {error && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-rose-700 dark:text-rose-300 font-medium">
                  {translate(error)}
                </div>
              )}

              {/* Section 1: Cluster Identity & Runtime */}
              <div className="a8s-form-section space-y-4">
                <div className="flex items-center gap-2.5">
                  <span className="a8s-form-step-badge">1</span>
                  <h3 className="text-sm font-semibold m-0" style={{ color: "var(--dashboard-text)" }}>
                    {translate("Cluster Identity & Runtime")}
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
                  <div>
                    <label className="block text-[13px] font-semibold mb-1.5">
                      {translate("Cluster Name")}{" "}<span className="text-rose-700 dark:text-rose-300">*</span>
                    </label>
                    <input
                      required
                      value={clusterName}
                      onChange={(e) => setClusterName(e.target.value)}
                      placeholder="my-k8s-cluster"
                      className="a8s-form-input"
                    />
                  </div>
                  <div>
                    <label className="block text-[13px] font-semibold mb-1.5">{translate("Cluster Engine")}</label>
                    <div
                      className="grid grid-cols-2 gap-1 rounded-full p-1 min-h-[42px]"
                      style={{
                        background: "rgb(var(--primary-rgb) / 0.06)",
                        border: "1px solid var(--form-input-border)",
                      }}
                    >
                      {(["K3S", "K8S"] as const).map((eng) => (
                        <button
                          key={eng}
                          type="button"
                          onClick={() => {
                            setClusterEngine(eng);
                            setK8sVersion(eng === "K3S" ? "v1.34.3+k3s1" : "v1.30.4");
                            setCustomVersionMode(false);
                          }}
                          className="rounded-full py-1.5 text-xs font-semibold transition cursor-pointer"
                          style={{
                            backgroundImage: clusterEngine === eng ? "var(--brand-gradient)" : undefined,
                            color: clusterEngine === eng ? "#ffffff" : "var(--dashboard-muted)",
                          }}
                        >
                          {eng === "K3S" ? "K3s (~2m)" : "K8s (~15m)"}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-[13px] font-semibold">{translate("Version")}</label>
                      {customVersionMode ? (
                        <button
                          type="button"
                          onClick={() => {
                            setCustomVersionMode(false);
                            setK8sVersion(clusterEngine === "K3S" ? "v1.34.3+k3s1" : "v1.30.4");
                          }}
                          className="text-[11px] font-semibold text-(--dashboard-accent) hover:underline cursor-pointer"
                        >
                          {translate("Use preset")}
                        </button>
                      ) : null}
                    </div>
                    {customVersionMode ? (
                      <input
                        value={k8sVersion}
                        onChange={(e) => setK8sVersion(e.target.value)}
                        placeholder={clusterEngine === "K3S" ? "e.g. v1.34.3+k3s1" : "e.g. v1.30.4"}
                        className="a8s-form-input font-mono text-xs"
                      />
                    ) : (
                      <SearchableSelect
                        value={k8sVersion}
                        onChange={(val) => {
                          if (val === "__custom__") {
                            setCustomVersionMode(true);
                          } else {
                            setK8sVersion(val);
                          }
                        }}
                        options={clusterEngine === "K3S" ? K3S_VERSION_OPTIONS : K8S_VERSION_OPTIONS}
                        placeholder={translate("Select version...")}
                        searchPlaceholder={translate("Filter version...")}
                        mono
                        searchable={false}
                        aria-label={translate("Cluster Kubernetes version")}
                      />
                    )}
                  </div>
                  <div>
                    <label className="block text-[13px] font-semibold mb-1.5">Topology Mode</label>
                    <div
                      className="grid grid-cols-2 gap-1 rounded-full p-1 min-h-[42px]"
                      style={{
                        background: "rgb(var(--primary-rgb) / 0.06)",
                        border: "1px solid var(--form-input-border)",
                      }}
                    >
                      {(["SINGLE", "HYBRID"] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => {
                            setTopologyMode(m);
                            if (m === "HYBRID") setSelectedTargets([]);
                          }}
                          className="rounded-full py-1.5 text-xs font-semibold transition cursor-pointer"
                          style={{
                            backgroundImage: topologyMode === m ? "var(--brand-gradient)" : undefined,
                            color: topologyMode === m ? "#ffffff" : "var(--dashboard-muted)",
                          }}
                        >
                          {m === "SINGLE" ? translate("Single") : "Hybrid WG"}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Cluster Provisioning Mode Toggle (Fresh vs Full Managed + Argo CD) */}
                <div
                  className="rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  style={{
                    background: "rgb(var(--primary-rgb) / 0.05)",
                    border: "1px solid var(--form-input-border)",
                  }}
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-semibold" style={{ color: "var(--dashboard-text)" }}>
                        {translate("Cluster Setup Mode")}
                      </span>
                      <span
                        className="rounded-full px-2 py-0.5 text-[11px] font-semibold"
                        style={{
                          background: provisionMode === "MANAGED" ? "rgb(16 185 129 / 0.14)" : "rgb(var(--primary-rgb) / 0.14)",
                          color: provisionMode === "MANAGED" ? "#10b981" : "var(--primary)",
                        }}
                      >
                        {provisionMode === "MANAGED" ? translate("Full Managed + Argo CD") : translate("Fresh Cluster Only")}
                      </span>
                    </div>
                    <p className="text-[11px] m-0" style={{ color: "var(--dashboard-muted)" }}>
                      {provisionMode === "MANAGED"
                        ? translate("Installs bootstrapped tools (Ingress, storage, monitoring) and automatically connects to Argo CD.")
                        : translate("Provisions a clean, fresh Kubernetes cluster only — no bootstrap services, no Argo CD, no Jenkins connection.")}
                    </p>
                  </div>

                  <div
                    className="grid grid-cols-2 gap-1 rounded-full p-1 shrink-0"
                    role="group"
                    aria-label={translate("Cluster setup mode toggle")}
                    style={{
                      background: "var(--form-input-bg)",
                      border: "1px solid var(--form-input-border)",
                    }}
                  >
                    {(
                      [
                        { key: "FRESH", label: "Fresh K8s" },
                        { key: "MANAGED", label: "Full + Argo CD" },
                      ] as const
                    ).map((opt) => {
                      const active = provisionMode === opt.key;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setProvisionMode(opt.key)}
                          className="rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer whitespace-nowrap"
                          style={{
                            backgroundImage: active ? "var(--brand-gradient)" : undefined,
                            color: active ? "#ffffff" : "var(--dashboard-muted)",
                          }}
                        >
                          {translate(opt.label)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Persistent Storage Provider (Available in Full + Argo CD mode) */}
                {provisionMode === "MANAGED" && (
                  <div
                    className="rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    style={{
                      background: "rgb(var(--primary-rgb) / 0.05)",
                      border: "1px solid var(--form-input-border)",
                    }}
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <HardDrive size={14} className="text-primary shrink-0" />
                        <span className="text-[13px] font-semibold" style={{ color: "var(--dashboard-text)" }}>
                          {translate("Storage Provider")}
                        </span>
                        <span
                          className="rounded-full px-2 py-0.5 text-[11px] font-semibold"
                          style={{
                            background:
                              storageProvider === "LONGHORN"
                                ? "rgb(14 165 233 / 0.14)"
                                : "rgb(var(--primary-rgb) / 0.14)",
                            color: storageProvider === "LONGHORN" ? "#0284c7" : "var(--primary)",
                          }}
                        >
                          {storageProvider === "LONGHORN" ? translate("Distributed HA + UI") : translate("Lightweight Local Path")}
                        </span>
                      </div>
                      <p className="text-[11px] m-0" style={{ color: "var(--dashboard-muted)" }}>
                        {storageProvider === "LONGHORN"
                          ? translate("Installs Longhorn replicated block storage with snapshots, failover & UI (recommends 4GB+ RAM per worker).")
                          : translate("Uses lightweight Local Path Provisioner (single-node disk, zero storage overhead — ideal for smaller nodes).")}
                      </p>
                    </div>

                    <div
                      className="grid grid-cols-2 gap-1 rounded-full p-1 shrink-0"
                      role="group"
                      aria-label={translate("Storage provider toggle")}
                      style={{
                        background: "var(--form-input-bg)",
                        border: "1px solid var(--form-input-border)",
                      }}
                    >
                      {(
                        [
                          { key: "LOCAL_STORAGE", label: "Local Path" },
                          { key: "LONGHORN", label: "Longhorn HA" },
                        ] as const
                      ).map((opt) => {
                        const active = storageProvider === opt.key;
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setStorageProvider(opt.key)}
                            className="rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer whitespace-nowrap"
                            style={{
                              backgroundImage: active ? "var(--brand-gradient)" : undefined,
                              color: active ? "#ffffff" : "var(--dashboard-muted)",
                            }}
                          >
                            {translate(opt.label)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Section 2: Security & Node Placement Strategy */}
              <div className="a8s-form-section space-y-4">
                <div className="flex items-center gap-2.5">
                  <span className="a8s-form-step-badge">2</span>
                  <h3 className="text-sm font-semibold m-0" style={{ color: "var(--dashboard-text)" }}>
                    {translate("Security Tier & Placement Strategy")}
                  </h3>
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-[13px] font-semibold mb-2">
                    <Shield size={14} className="text-primary" />
                    {translate("Security & High-Availability Tier")}
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                    {SECURITY_PROFILES.map((sp) => {
                      const active = securityProfile === sp.key;
                      return (
                        <button
                          key={sp.key}
                          type="button"
                          onClick={() => {
                            setSecurityProfile(sp.key);
                            if (sp.key === "DEV") {
                              setControlPlaneCount(1);
                              setWorkerCount(1);
                            } else if (controlPlaneCount < 3) {
                              setControlPlaneCount(3);
                            }
                          }}
                          className="text-left rounded-xl p-3.5 transition-all cursor-pointer"
                          style={{
                            background: "var(--form-input-bg)",
                            border: active
                              ? "2px solid var(--primary)"
                              : "1px solid var(--form-input-border)",
                            boxShadow: active ? "0 0 0 3px rgb(var(--primary-rgb) / 0.14)" : "none",
                          }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[13px] font-semibold">{translate(sp.title)}</span>
                            <span
                              className="rounded-full px-2 py-0.5 text-[11px] font-semibold shrink-0"
                              style={{
                                background: "rgb(var(--primary-rgb) / 0.13)",
                                color: "var(--primary)",
                              }}
                            >
                              {translate(sp.badge)}
                            </span>
                          </div>
                          <p className="text-[11px] mt-1.5 m-0 leading-snug" style={{ color: "var(--dashboard-muted)" }}>
                            {translate(sp.summary)}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-[13px] font-semibold mb-2">
                    <Globe size={14} className="text-primary" />
                    {translate("Node Placement Strategy")}
                  </label>
                  <div className="grid grid-cols-2 xl:grid-cols-4 gap-2.5">
                    {STRATEGIES.map((st) => {
                      const active = strategy === st.key;
                      return (
                        <button
                          key={st.key}
                          type="button"
                          onClick={() => setStrategy(st.key)}
                          className="text-left rounded-xl p-3 transition-all cursor-pointer"
                          style={{
                            background: "var(--form-input-bg)",
                            border: active
                              ? "2px solid var(--primary)"
                              : "1px solid var(--form-input-border)",
                            boxShadow: active ? "0 0 0 3px rgb(var(--primary-rgb) / 0.14)" : "none",
                          }}
                        >
                          <div className="text-xs font-semibold">{translate(st.label)}</div>
                          <div className="text-[11px] mt-1 leading-snug" style={{ color: "var(--dashboard-muted)" }}>
                            {topologyMode === "HYBRID" ? translate(st.descHybrid) : translate(st.descSingle)}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Section 3: Nodes, Provider / Metro & Zone Controls */}
              <div className="a8s-form-section space-y-4">
                <div className="flex items-center gap-2.5">
                  <span className="a8s-form-step-badge">3</span>
                  <h3 className="text-sm font-semibold m-0" style={{ color: "var(--dashboard-text)" }}>
                    {translate("Capacity, Provider & Region")}
                  </h3>
                </div>

                <div
                  className="flex flex-wrap items-end justify-between gap-3 pb-3.5 border-b"
                  style={{ borderColor: "var(--dashboard-border-soft)" }}
                >
                  {strategy !== "CUSTOM_SPLIT" ? (
                    <div className="flex flex-wrap items-end gap-4">
                      <div>
                        <label className="block text-[13px] font-semibold mb-1.5">Masters</label>
                        <div
                          className="inline-flex items-center gap-2 rounded-xl px-3.5 py-1.5"
                          style={{
                            background: "var(--form-input-bg)",
                            border: "1px solid var(--form-input-border)",
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => setControlPlaneCount((n) => Math.max(1, n - 1))}
                            className="h-7 w-7 rounded-full font-semibold transition cursor-pointer"
                            style={{ background: "rgb(var(--primary-rgb) / 0.10)", color: "var(--app-text)" }}
                          >
                            -
                          </button>
                          <span className="w-7 text-center text-sm font-semibold">{controlPlaneCount}</span>
                          <button
                            type="button"
                            onClick={() => setControlPlaneCount((n) => Math.min(7, n + 1))}
                            className="h-7 w-7 rounded-full font-semibold transition cursor-pointer"
                            style={{ background: "rgb(var(--primary-rgb) / 0.10)", color: "var(--app-text)" }}
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <div>
                        <label className="block text-[13px] font-semibold mb-1.5">Workers</label>
                        <div
                          className="inline-flex items-center gap-2 rounded-xl px-3.5 py-1.5"
                          style={{
                            background: "var(--form-input-bg)",
                            border: "1px solid var(--form-input-border)",
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => setWorkerCount((n) => Math.max(0, n - 1))}
                            className="h-7 w-7 rounded-full font-semibold transition cursor-pointer"
                            style={{ background: "rgb(var(--primary-rgb) / 0.10)", color: "var(--app-text)" }}
                          >
                            -
                          </button>
                          <span className="w-7 text-center text-sm font-semibold">{workerCount}</span>
                          <button
                            type="button"
                            onClick={() => setWorkerCount((n) => Math.min(10, n + 1))}
                            className="h-7 w-7 rounded-full font-semibold transition cursor-pointer"
                            style={{ background: "rgb(var(--primary-rgb) / 0.10)", color: "var(--app-text)" }}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="text-[13px] font-semibold">{translate("Custom Placement Groups")}</div>
                      <div className="text-[11px] mt-0.5" style={{ color: "var(--dashboard-muted)" }}>
                        {translate("Use")}{" "}<span className="font-mono font-semibold" style={{ color: "var(--dashboard-text)" }}>- / +</span>{" "}{translate("per row below · Total:")}{" "}
                        <span className="font-semibold text-primary">{rawMasterCount} Master(s)</span> ·{" "}
                        <span className="font-semibold">{liveWorkerCount} Worker(s)</span>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    {strategy === "RANDOM_BALANCED" && (
                      <>
                        {topologyMode === "HYBRID" && (
                          <label className="inline-flex items-center gap-1.5 cursor-pointer mr-1 font-medium">
                            <input type="checkbox" checked={allowCrossMetroRandom} onChange={(e) => setAllowCrossMetroRandom(e.target.checked)} />
                            {translate("Global")}
                          </label>
                        )}
                        <button
                          type="button"
                          onClick={() => setRandomSeed(Date.now())}
                          className="inline-flex items-center gap-1.5 rounded-full border border-primary/35 bg-primary/10 px-3 py-1.5 font-semibold text-primary cursor-pointer"
                        >
                          <Dices size={14} />{" "}{translate("Re-roll")}
                        </button>
                      </>
                    )}
                    <div
                      className="grid grid-cols-2 gap-1 rounded-full p-1"
                      style={{
                        background: "rgb(var(--primary-rgb) / 0.06)",
                        border: "1px solid var(--form-input-border)",
                      }}
                    >
                      {(["HOURLY", "MONTHLY"] as const).map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setBillingCycle(c)}
                          className="rounded-full px-3 py-1.5 text-xs font-semibold transition cursor-pointer"
                          style={{
                            backgroundImage: billingCycle === c ? "var(--brand-gradient)" : undefined,
                            color: billingCycle === c ? "#ffffff" : "var(--dashboard-muted)",
                          }}
                        >
                          {c === "HOURLY" ? translate("Hourly") : translate("Monthly")}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {topologyMode === "SINGLE" && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-[13px] font-semibold mb-1.5">{translate("Cloud / On-Premise Provider")}</label>
                      <SearchableSelect
                        value={selectedProviderCode}
                        placeholder={translate("Select provider...")}
                        searchPlaceholder={translate("Search cloud or DC...")}
                        onChange={(next) => {
                          setSelectedProviderCode(next);
                          const prov = availability.providers.find((p) => p.providerCode === next);
                          const firstPlan = prov?.plans[0]?.planCode || "";
                          setDefaultPlanCode(firstPlan);
                          setMasterPlanCode(firstPlan);
                          setWorkerPlanCode(firstPlan);
                          setNodePlanOverrides({});
                          if (prov?.regions[0]) {
                            const r = prov.regions[0];
                            setSelectedTargets([{ providerCode: prov.providerCode, regionCode: r.regionCode, zoneCode: r.zones?.[0] || r.regionCode, planCode: prov.plans[0]?.planCode }]);
                            setCustomRows((prev) =>
                              prev.map((row) => ({
                                ...row,
                                providerCode: prov.providerCode,
                                regionCode: r.regionCode,
                                zoneCode: r.zones?.[0] || r.regionCode,
                                planCode: prov.plans[0]?.planCode || "",
                              }))
                            );
                          }
                        }}
                        options={availability.providers.map((p) => ({
                          value: p.providerCode,
                          label: p.providerDisplayName,
                          badge: p.providerKind === "ON_PREMISE_DC" ? "On-Prem DC" : "Cloud",
                        }))}
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
                        <label className="text-[13px] font-semibold">{translate("Node Plan")}</label>
                        <div
                          className="inline-flex rounded-full p-0.5 text-[11px] font-semibold"
                          style={{
                            background: "rgb(var(--primary-rgb) / 0.06)",
                            border: "1px solid var(--form-input-border)",
                          }}
                        >
                          {(
                            [
                              { id: "SAME", label: "Same Plan" },
                              { id: "SPLIT_ROLE", label: "Master / Worker" },
                              { id: "PER_NODE", label: "Per-Node" },
                            ] as const
                          ).map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => setNodePlanMode(m.id)}
                              className="rounded-full px-2.5 py-0.5 transition cursor-pointer"
                              style={{
                                backgroundImage: nodePlanMode === m.id ? "var(--brand-gradient)" : undefined,
                                color: nodePlanMode === m.id ? "#ffffff" : "var(--dashboard-muted)",
                              }}
                            >
                              {translate(m.label)}
                            </button>
                          ))}
                        </div>
                      </div>

                      {nodePlanMode === "SAME" && (
                        <SearchableSelect
                          value={defaultPlanCode}
                          onChange={setDefaultPlanCode}
                          placeholder={translate("Select node plan...")}
                          searchPlaceholder={translate("Search plan, CPU, RAM...")}
                          options={(activeSingleProvider?.plans || []).map((pl) => ({
                            value: pl.planCode,
                            label: `${pl.planCode} — ${pl.vcpu}C/${pl.memoryGb}G/${pl.diskGb}G`,
                            description: `${pl.providerInstanceType} · $${Number(pl.priceHourlyUsd).toFixed(2)}/hr`,
                            badge: `$${Number(pl.priceMonthlyUsd).toFixed(0)}/mo`,
                          }))}
                        />
                      )}

                      {nodePlanMode === "SPLIT_ROLE" && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <SearchableSelect
                            value={masterPlanCode || defaultPlanCode}
                            onChange={setMasterPlanCode}
                            placeholder={translate("Master plan...")}
                            searchPlaceholder={translate("Search master plan...")}
                            options={(activeSingleProvider?.plans || []).map((pl) => ({
                              value: pl.planCode,
                              label: `M: ${pl.vcpu}C/${pl.memoryGb}G/${pl.diskGb}G`,
                              description: `${pl.planCode} · $${Number(pl.priceHourlyUsd).toFixed(2)}/hr`,
                              badge: `$${Number(pl.priceMonthlyUsd).toFixed(0)}/mo`,
                            }))}
                          />
                          <SearchableSelect
                            value={workerPlanCode || defaultPlanCode}
                            onChange={setWorkerPlanCode}
                            placeholder={translate("Worker plan...")}
                            searchPlaceholder={translate("Search worker plan...")}
                            options={(activeSingleProvider?.plans || []).map((pl) => ({
                              value: pl.planCode,
                              label: `W: ${pl.vcpu}C/${pl.memoryGb}G/${pl.diskGb}G`,
                              description: `${pl.planCode} · $${Number(pl.priceHourlyUsd).toFixed(2)}/hr`,
                              badge: `$${Number(pl.priceMonthlyUsd).toFixed(0)}/mo`,
                            }))}
                          />
                        </div>
                      )}

                      {nodePlanMode === "PER_NODE" && (
                        <div
                          className="rounded-xl px-3 py-2 text-[11px] leading-snug"
                          style={{
                            background: "var(--form-input-bg)",
                            border: "1px solid var(--form-input-border)",
                            color: "var(--dashboard-muted)",
                          }}
                        >
                          {translate("Custom Per-Node active: pick each node's exact plan in the")}{" "}
                          <strong className="text-content">{translate("Live VM Preview")}</strong>{" "}{translate("table on the right.")}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {capacityCheck.status !== "OK" && (
                  <div
                    className={`rounded-xl border p-3.5 space-y-2.5 text-xs ${
                      capacityCheck.status === "UNSUPPORTED"
                        ? "border-rose-500/40 bg-rose-500/[0.08] text-rose-700 dark:text-rose-300"
                        : "border-amber-500/35 bg-amber-500/[0.08] text-amber-700 dark:text-amber-300"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 font-semibold">
                        <AlertTriangle
                          size={15}
                          className={capacityCheck.status === "UNSUPPORTED" ? "text-rose-700 dark:text-rose-300 shrink-0" : "text-amber-700 dark:text-amber-300 shrink-0"}
                        />
                        <span>
                          {capacityCheck.status === "UNSUPPORTED"
                            ? translate("Insufficient Resources for Kubernetes")
                            : translate("Tight Resource Capacity Alert")}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] opacity-85">
                        {translate("Total:")}{" "}{capacityCheck.summary.totalVcpu}C / {capacityCheck.summary.totalMemoryGb}{translate("G RAM · Allocatable: ~")}{capacityCheck.summary.allocatableRamGb}G
                      </span>
                    </div>
                    <div className="space-y-1">
                      {capacityCheck.issues.map((issue) => (
                        <div key={issue.code} className="leading-relaxed">
                          <span className="font-semibold">{issue.title}:</span> {issue.message}
                        </div>
                      ))}
                    </div>
                    {capacityCheck.quickFixes.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        <span className="text-[11px] font-semibold opacity-80 mr-1">{translate("Quick fix:")}</span>
                        {capacityCheck.quickFixes.map((fix) => (
                          <button
                            key={fix.kind}
                            type="button"
                            onClick={() => applyCapacityFix(fix)}
                            className="rounded-full border border-current/25 bg-white/70 dark:bg-black/25 px-3 py-1 text-[11px] font-semibold hover:opacity-90 transition cursor-pointer"
                          >
                            {translate(fix.label)}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {topologyMode === "HYBRID" && strategy !== "CUSTOM_SPLIT" && (
                  <div>
                    <label className="block text-[13px] font-semibold mb-1.5">
                      {translate("Metro Hub Filter (Hybrid)")}
                    </label>
                    <SearchableSelect
                      value={selectedMetroGroup}
                      onChange={setSelectedMetroGroup}
                      placeholder={translate("All Metros")}
                      searchPlaceholder={translate("Search city or metro...")}
                      options={[
                        {
                          value: "",
                          label: `All Metros (${availability.metros.length})`,
                          description: "Show regions across all cities & providers",
                        },
                        ...availability.metros.map((m) => ({
                          value: m.metroGroup,
                          label: m.displayName,
                          description: `${m.providerCount} provider(s) · ${m.totalZones} zone(s)`,
                          badge: m.hybridCapable ? "Hybrid Ready" : undefined,
                        })),
                      ]}
                    />
                  </div>
                )}

                {(strategy === "SAME_REGION_OR_ZONE" || strategy === "SPREAD_ACROSS_ZONES") && (
                  <div className="space-y-2.5 max-h-52 overflow-y-auto a8s-dropdown-scroll pr-1">
                    {topologyMode === "SINGLE"
                      ? (activeSingleProvider?.regions || []).map((r) => (
                          <div
                            key={r.regionId}
                            className="rounded-xl p-3"
                            style={{
                              background: "var(--form-input-bg)",
                              border: "1px solid var(--form-input-border)",
                            }}
                          >
                            <div className="text-xs font-semibold mb-2">{r.displayName} <span className="font-mono font-normal opacity-75">({r.regionCode})</span></div>
                            <div className="flex flex-wrap gap-1.5">
                              {(r.zones?.length ? r.zones : [r.regionCode]).map((z) => {
                                const selected = selectedTargets.some((t) => t.providerCode === activeSingleProvider?.providerCode && t.regionCode === r.regionCode && t.zoneCode === z);
                                return (
                                  <button
                                    key={z}
                                    type="button"
                                    onClick={() => toggleZoneChip(activeSingleProvider!.providerCode, r.regionCode, z, defaultPlanCode)}
                                    className="rounded-full px-3 py-1.5 font-mono text-[11px] font-semibold transition cursor-pointer"
                                    style={{
                                      backgroundImage: selected ? "var(--brand-gradient)" : "none",
                                      backgroundColor: selected ? "var(--primary)" : "rgb(var(--primary-rgb) / 0.06)",
                                      border: selected ? "1px solid #0284c7" : "1px solid var(--form-input-border)",
                                      color: selected ? "#ffffff" : "var(--dashboard-text)",
                                    }}
                                  >
                                    {z}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))
                      : availability.metros
                          .filter((m) => !selectedMetroGroup || m.metroGroup === selectedMetroGroup)
                          .map((m) => (
                            <div
                              key={m.metroGroup}
                              className="rounded-xl p-3 space-y-2"
                              style={{
                                background: "var(--form-input-bg)",
                                border: "1px solid var(--form-input-border)",
                              }}
                            >
                              <div className="text-xs font-semibold text-primary">{m.displayName}</div>
                              {m.regions.map((mr) => (
                                <div key={mr.regionId} className="flex flex-wrap items-center gap-1.5">
                                  <span className="inline-flex items-center gap-1 font-semibold min-w-[140px]">
                                    {mr.providerKind === "ON_PREMISE_DC" ? <Building2 size={12} /> : <Cloud size={12} />}
                                    {mr.providerDisplayName}
                                  </span>
                                  {(mr.zones?.length ? mr.zones : [mr.regionCode]).map((z) => {
                                    const selected = selectedTargets.some((t) => t.providerCode === mr.providerCode && t.regionCode === mr.regionCode && t.zoneCode === z);
                                    return (
                                      <button
                                        key={`${mr.providerCode}-${z}`}
                                        type="button"
                                        onClick={() => toggleZoneChip(mr.providerCode, mr.regionCode, z, mr.plans[0]?.planCode)}
                                        className="rounded-full px-2.5 py-1 font-mono text-[11px] font-semibold transition cursor-pointer"
                                        style={{
                                          backgroundImage: selected ? "var(--brand-gradient)" : "none",
                                          backgroundColor: selected ? "var(--primary)" : "rgb(var(--primary-rgb) / 0.06)",
                                          border: selected ? "1px solid #0284c7" : "1px solid var(--form-input-border)",
                                          color: selected ? "#ffffff" : "var(--dashboard-text)",
                                        }}
                                      >
                                        {z}
                                      </button>
                                    );
                                  })}
                                </div>
                              ))}
                            </div>
                          ))}
                  </div>
                )}

                {strategy === "CUSTOM_SPLIT" && (
                  <div className="space-y-2.5">
                    <div
                      className="hidden sm:grid sm:grid-cols-12 gap-2 px-2 text-[11px] font-semibold"
                      style={{ color: "var(--dashboard-muted)" }}
                    >
                      <span className="col-span-3">{translate("Provider")}</span>
                      <span className="col-span-2">Region</span>
                      <span className="col-span-2">Zone</span>
                      <span className="col-span-2 text-center">Masters</span>
                      <span className="col-span-2 text-center">Workers</span>
                      <span className="col-span-1" />
                    </div>
                    {customRows.map((row, idx) => {
                      const rowProv = availability.providers.find((p) => p.providerCode === row.providerCode);
                      const rowReg = rowProv?.regions.find((r) => r.regionCode === row.regionCode);
                      const rowZones = rowReg?.zones?.length ? rowReg.zones : [row.regionCode];
                      return (
                        <div
                          key={idx}
                          className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-xl p-2.5"
                          style={{
                            background: "var(--form-input-bg)",
                            border: "1px solid var(--form-input-border)",
                          }}
                        >
                          <div className="sm:col-span-3">
                            <SearchableSelect
                              size="sm"
                              value={row.providerCode}
                              onChange={(val) => {
                                const np = availability.providers.find((p) => p.providerCode === val);
                                const r0 = np?.regions[0];
                                setCustomRows((prev) =>
                                  prev.map((r, i) => (i === idx ? { ...r, providerCode: val, regionCode: r0?.regionCode || "", zoneCode: r0?.zones?.[0] || r0?.regionCode || "", planCode: np?.plans[0]?.planCode || "" } : r))
                                );
                              }}
                              options={(topologyMode === "SINGLE" ? availability.providers.filter((p) => p.providerCode === selectedProviderCode) : availability.providers).map((p) => ({
                                value: p.providerCode,
                                label: p.providerDisplayName,
                              }))}
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <SearchableSelect
                              size="sm"
                              value={row.regionCode}
                              onChange={(val) => {
                                const nr = rowProv?.regions.find((r) => r.regionCode === val);
                                setCustomRows((prev) => prev.map((r, i) => (i === idx ? { ...r, regionCode: val, zoneCode: nr?.zones?.[0] || val } : r)));
                              }}
                              options={(rowProv?.regions || []).map((rg) => ({
                                value: rg.regionCode,
                                label: rg.regionCode,
                              }))}
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <SearchableSelect
                              size="sm"
                              mono
                              value={row.zoneCode}
                              onChange={(val) => setCustomRows((prev) => prev.map((r, i) => (i === idx ? { ...r, zoneCode: val } : r)))}
                              options={rowZones.map((z) => ({ value: z, label: z }))}
                            />
                          </div>

                          <div className="sm:col-span-2 flex items-center justify-center">
                            <div
                              className="inline-flex items-center gap-1.5 rounded-xl px-1.5 py-0.5"
                              style={{
                                background: "rgb(var(--primary-rgb) / 0.05)",
                                border: "1px solid var(--form-input-border)",
                              }}
                            >
                              <button
                                type="button"
                                onClick={() => setCustomRows((prev) => prev.map((r, i) => (i === idx ? { ...r, controlPlaneCount: Math.max(0, r.controlPlaneCount - 1) } : r)))}
                                className="h-6 w-6 rounded-full font-semibold cursor-pointer"
                                style={{ background: "rgb(var(--primary-rgb) / 0.10)" }}
                              >
                                -
                              </button>
                              <span className="w-5 text-center text-xs font-semibold">{row.controlPlaneCount}</span>
                              <button
                                type="button"
                                onClick={() => setCustomRows((prev) => prev.map((r, i) => (i === idx ? { ...r, controlPlaneCount: Math.min(7, r.controlPlaneCount + 1) } : r)))}
                                className="h-6 w-6 rounded-full font-semibold cursor-pointer"
                                style={{ background: "rgb(var(--primary-rgb) / 0.10)" }}
                              >
                                +
                              </button>
                            </div>
                          </div>

                          <div className="sm:col-span-2 flex items-center justify-center">
                            <div
                              className="inline-flex items-center gap-1.5 rounded-xl px-1.5 py-0.5"
                              style={{
                                background: "rgb(var(--primary-rgb) / 0.05)",
                                border: "1px solid var(--form-input-border)",
                              }}
                            >
                              <button
                                type="button"
                                onClick={() => setCustomRows((prev) => prev.map((r, i) => (i === idx ? { ...r, workerCount: Math.max(0, r.workerCount - 1) } : r)))}
                                className="h-6 w-6 rounded-full font-semibold cursor-pointer"
                                style={{ background: "rgb(var(--primary-rgb) / 0.10)" }}
                              >
                                -
                              </button>
                              <span className="w-5 text-center text-xs font-semibold">{row.workerCount}</span>
                              <button
                                type="button"
                                onClick={() => setCustomRows((prev) => prev.map((r, i) => (i === idx ? { ...r, workerCount: Math.min(10, r.workerCount + 1) } : r)))}
                                className="h-6 w-6 rounded-full font-semibold cursor-pointer"
                                style={{ background: "rgb(var(--primary-rgb) / 0.10)" }}
                              >
                                +
                              </button>
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={customRows.length <= 1}
                            onClick={() => setCustomRows((prev) => prev.filter((_, i) => i !== idx))}
                            className="sm:col-span-1 text-rose-700 dark:text-rose-300 justify-self-end disabled:opacity-30 p-1 cursor-pointer"
                            title={translate("Remove placement row")}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      );
                    })}
                    <button
                      type="button"
                      onClick={addCustomRow}
                      className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-primary/40 bg-primary/5 px-3.5 py-2 text-primary font-semibold hover:bg-primary/10 cursor-pointer"
                    >
                      <Plus size={14} />{" "}{translate("Add Placement Row")}
                    </button>
                  </div>
                )}

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <label className="block text-[13px] font-semibold">{translate("SSH Public Key (Optional)")}</label>
                    {sshValidation.status === "valid" && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 size={11} />
                        {translate("Valid {0} public key", [sshValidation.label])}
                      </span>
                    )}
                    {sshValidation.status === "invalid" && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/35 bg-rose-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                        <AlertTriangle size={11} />
                        {translate("Invalid SSH key")}
                      </span>
                    )}
                  </div>
                  <input
                    value={sshPublicKey}
                    onChange={(e) => setSshPublicKey(e.target.value)}
                    aria-invalid={sshValidation.status === "invalid"}
                    placeholder={translate("ssh-ed25519 AAAA... (leave empty for auto-generated encrypted cluster key)")}
                    className="a8s-form-input font-mono text-xs"
                    style={
                      sshValidation.status === "invalid"
                        ? { borderColor: "#e11d48", boxShadow: "0 0 0 3px rgb(225 29 72 / 0.14)" }
                        : sshValidation.status === "valid"
                          ? { borderColor: "#10b981", boxShadow: "0 0 0 3px rgb(16 185 129 / 0.14)" }
                          : undefined
                    }
                  />
                  {sshValidation.status === "invalid" ? (
                    <p className="text-[11px] font-medium text-rose-700 dark:text-rose-300 mt-1.5 m-0">
                      {translate(sshValidation.message)}
                    </p>
                  ) : sshValidation.status === "valid" ? (
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-300 mt-1.5 m-0">
                      {translate("Verified")}{" "}<span className="font-mono">{sshValidation.keyType}</span>{" "}{translate("public key")}
                      {sshValidation.comment ? ` (${sshValidation.comment})` : ""}.
                    </p>
                  ) : (
                    <p className="text-[11px] mt-1.5 m-0" style={{ color: "var(--dashboard-muted)" }}>
                      {translate("Supports")}{" "}<span className="font-mono">ssh-ed25519</span>, <span className="font-mono">ssh-rsa</span>{translate(", and")}{" "}<span className="font-mono">ecdsa-sha2-nistp256</span>{translate(". Leave empty to auto-generate an encrypted cluster key.")}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* RIGHT PANE: Live Quorum & VM Placement Inspector (42%) */}
            <div
              className="lg:col-span-5 lg:overflow-y-auto a8s-dropdown-scroll p-5 sm:p-6 space-y-4"
              style={{ background: "rgb(var(--primary-rgb) / 0.03)" }}
            >
              {/* Card 1: Real-Time Non-Blocking etcd Raft Quorum */}
              <div className={`rounded-2xl border p-4.5 space-y-3.5 transition-colors ${quorumTone.card}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Scale size={16} className={quorumTone.accent} />
                    <span className="text-[13px] font-semibold">{translate("Real-Time etcd Raft Quorum")}</span>
                  </div>
                  <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${quorumTone.badge}`}>
                    {liveQuorum.status === "OPTIMAL_HA" ? (
                      <CheckCircle2 size={12} />
                    ) : liveQuorum.status === "SUBOPTIMAL_EVEN" ? (
                      <AlertTriangle size={12} />
                    ) : (
                      <Info size={12} />
                    )}
                    {translate(quorumTone.label)}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div
                    className="rounded-xl px-3 py-2.5"
                    style={{ background: "var(--form-input-bg)", border: "1px solid var(--form-section-border)" }}
                  >
                    <div className="text-[11px] font-semibold" style={{ color: "var(--dashboard-muted)" }}>
                      {liveQuorum.statelessControlPlanes > 0 ? "etcd + API" : "etcd Voters"}
                    </div>
                    <div className="text-sm font-semibold mt-0.5">
                      {liveQuorum.statelessControlPlanes > 0 ? (
                        <>
                          {liveQuorum.votingNodes}{" "}
                          <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">+ {liveQuorum.statelessControlPlanes} API</span>
                        </>
                      ) : (
                        liveQuorum.votingNodes
                      )}
                      {strategy === "CUSTOM_SPLIT" && rawMasterCount === 0 && (
                        <span className="ml-1 text-[11px] font-normal text-amber-700 dark:text-amber-300">{translate("(auto)")}</span>
                      )}
                    </div>
                    <div className="text-[11px] truncate" style={{ color: "var(--dashboard-muted)" }}>
                      {liveQuorum.statelessControlPlanes > 0
                        ? `master${String(liveQuorum.totalMasters).padStart(2, "0")} stateless`
                        : translate("Workers ({0}) non-voting", [liveWorkerCount])}
                    </div>
                  </div>
                  <div
                    className="rounded-xl px-3 py-2.5"
                    style={{ background: "var(--form-input-bg)", border: "1px solid var(--form-section-border)" }}
                  >
                    <div className="text-[11px] font-semibold" style={{ color: "var(--dashboard-muted)" }}>
                      {translate("Min Quorum")}
                    </div>
                    <div className={`text-sm font-semibold mt-0.5 ${quorumTone.accent}`}>
                      {liveQuorum.quorumRequired} / {liveQuorum.votingNodes}
                    </div>
                    <div className="text-[11px]" style={{ color: "var(--dashboard-muted)" }}>
                      {translate("⌊N/2⌋ + 1 formula")}
                    </div>
                  </div>
                  <div
                    className="rounded-xl px-3 py-2.5"
                    style={{ background: "var(--form-input-bg)", border: "1px solid var(--form-section-border)" }}
                  >
                    <div className="text-[11px] font-semibold" style={{ color: "var(--dashboard-muted)" }}>
                      {translate("Fault Tolerance")}
                    </div>
                    <div className={`text-sm font-semibold mt-0.5 ${quorumTone.accent}`}>
                      {liveQuorum.faultTolerance} {translate(liveQuorum.faultTolerance === 1 ? "node" : "nodes")}
                    </div>
                    <div className="text-[11px]" style={{ color: "var(--dashboard-muted)" }}>
                      {translate("Max voters lost")}
                    </div>
                  </div>
                </div>

                <p className="text-[11px] leading-relaxed m-0" style={{ color: "var(--dashboard-muted)" }}>
                  {translate(liveQuorum.recommendation)}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {strategy !== "CUSTOM_SPLIT" && liveQuorum.status === "SUBOPTIMAL_EVEN" && (
                      <>
                        {liveQuorum.totalMasters > 2 && (
                          <button
                            type="button"
                            onClick={() => setControlPlaneCount(liveQuorum.totalMasters - 1)}
                            className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-500/25 cursor-pointer"
                          >
                            {translate("Use")}{" "}{liveQuorum.totalMasters - 1} Masters
                          </button>
                        )}
                        {liveQuorum.totalMasters < 7 && (
                          <button
                            type="button"
                            onClick={() => setControlPlaneCount(liveQuorum.totalMasters + 1)}
                            className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
                          >
                            {translate("Use")}{" "}{liveQuorum.totalMasters + 1} Masters
                          </button>
                        )}
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowQuorumTable((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold transition cursor-pointer"
                    style={{ background: "var(--form-input-bg)", border: "1px solid var(--form-input-border)" }}
                  >
                    {translate("Quorum Table (1–7)")}
                    {showQuorumTable ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                  </button>
                </div>

                {showQuorumTable && (
                  <div className="a8s-table-card">
                    <div className="overflow-x-auto">
                      <table className="a8s-table text-[11px]">
                        <thead>
                          <tr>
                            <th>N</th>
                            <th>{translate("A8S Layout")}</th>
                            <th>Quorum</th>
                            <th>{translate("Lost")}</th>
                            <th className="!text-right">{translate("Status")}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {QUORUM_REFERENCE_ROWS.map((row) => {
                            const active = row.n === liveQuorum.totalMasters;
                            return (
                              <tr
                                key={row.n}
                                data-selected={active ? "true" : undefined}
                                onClick={() => {
                                  if (strategy !== "CUSTOM_SPLIT") setControlPlaneCount(row.n);
                                }}
                                className={`${
                                  strategy !== "CUSTOM_SPLIT" ? "cursor-pointer" : ""
                                } ${
                                  active
                                    ? row.status === "OPTIMAL_HA"
                                      ? "bg-emerald-500/10 font-semibold"
                                      : row.status === "SUBOPTIMAL_EVEN"
                                        ? "bg-amber-500/10 font-semibold"
                                        : "bg-sky-500/10 font-semibold"
                                    : ""
                                }`}
                              >
                                <td className="font-mono tabular-nums">
                                  {row.n}
                                  {active && (
                                    <span className="ml-1 rounded-full bg-primary/15 px-1 py-0.5 text-[11px] font-semibold text-primary">
                                      NOW
                                    </span>
                                  )}
                                </td>
                                <td className="font-mono tabular-nums opacity-80">
                                  {row.stateless > 0 ? `${row.voters} etcd + 1 API` : `${row.voters} etcd`}
                                </td>
                                <td className="font-mono tabular-nums">
                                  {row.quorum}/{row.voters}
                                </td>
                                <td className="font-mono tabular-nums">{row.faultTolerance}</td>
                                <td className="text-right text-[11px]">
                                  {row.status === "OPTIMAL_HA" ? (
                                    <span className="text-emerald-700 dark:text-emerald-300 font-semibold">{translate("Optimal HA")}</span>
                                  ) : row.status === "SUBOPTIMAL_EVEN" ? (
                                    <span className="text-amber-700 dark:text-amber-300 font-semibold">{translate("Auto Odd")}</span>
                                  ) : (
                                    <span className="text-sky-700 dark:text-sky-300 font-semibold">{translate("Single")}</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>

              {/* Card 2: Live VM Placement Preview */}
              {preview ? (
                <div className="a8s-form-section space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[13px] font-semibold">
                      <Sparkles size={15} className="text-primary" />
                      {translate("Live VM Preview (")}{preview.totalControlPlanes}M · {preview.totalWorkers}W)
                      {previewLoading && <span className="text-[11px] opacity-60 font-normal">{translate("updating...")}</span>}
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${
                        preview.wireguardRequired
                          ? "border-primary/35 bg-primary/12 text-primary"
                          : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                      }`}
                    >
                      <Network size={12} />
                      {preview.wireguardRequired ? "WireGuard Mesh" : "Native VPC / LAN"}
                    </span>
                  </div>

                  {filteredPreviewWarnings.length > 0 && (
                    <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5 space-y-1 text-[11px] text-amber-700 dark:text-amber-300">
                      {filteredPreviewWarnings.map((w, i) => (
                        <div key={i} className="flex items-start gap-1.5">
                          <AlertTriangle size={13} className="text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" />
                          <span>{w}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="a8s-table-card">
                    <div className="overflow-x-auto">
                      <table className="a8s-table text-[11px]">
                        <thead>
                          <tr>
                            <th>Node</th>
                            <th>{translate("Role")}</th>
                            <th>{translate("Location")}</th>
                            <th>Public IP</th>
                            <th className="!text-right">{translate("Price")}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(() => {
                            let cpRank = 0;
                            const firstPublicNode = preview.nodes.find((node) =>
                              publicIpNodes.includes(node.nodeName)
                            )?.nodeName;
                            return preview.nodes.map((n) => {
                              const isCp = n.role === "control_plane";
                              const isStatelessMaster = isCp && cpRank >= liveQuorum.votingNodes;
                              if (isCp) cpRank++;
                              const isPublic = publicIpNodes.includes(n.nodeName);
                              const isIncludedIp = isPublic && n.nodeName === firstPublicNode;
                              return (
                                <tr key={n.nodeName}>
                                  <td>
                                    <div className="font-mono font-semibold">{n.nodeName}</div>
                                    {nodePlanMode === "PER_NODE" ? (
                                      <div className="mt-1 min-w-[175px]">
                                        <SearchableSelect
                                          size="sm"
                                          mono
                                          value={nodePlanOverrides[n.nodeName] || n.planCode}
                                          onChange={(val) =>
                                            setNodePlanOverrides((prev) => ({
                                              ...prev,
                                              [n.nodeName]: val,
                                            }))
                                          }
                                          options={(
                                            availability?.providers.find((p) => p.providerCode === n.providerCode)?.plans ||
                                            availablePlans
                                          ).map((pl) => ({
                                            value: pl.planCode,
                                            label: `${pl.vcpu}C/${pl.memoryGb}G (${pl.planCode})`,
                                          }))}
                                        />
                                      </div>
                                    ) : (
                                      <div className="font-mono text-[11px]" style={{ color: "var(--dashboard-muted)" }}>
                                        {n.instanceType}
                                      </div>
                                    )}
                                  </td>
                                  <td>
                                    <span
                                      className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                        isStatelessMaster
                                          ? "bg-amber-500/10 text-amber-700 dark:text-amber-300"
                                          : isCp
                                            ? "bg-primary/14 text-primary"
                                            : "bg-slate-500/12 text-slate-600 dark:text-slate-300"
                                      }`}
                                    >
                                      {isStatelessMaster ? "MASTER · API" : isCp ? "MASTER · etcd" : "WORKER"}
                                    </span>
                                  </td>
                                  <td>
                                    <div className="font-medium">{n.providerDisplayName}</div>
                                    <div className="font-mono text-[11px]" style={{ color: "var(--dashboard-muted)" }}>
                                      {n.zoneCode}
                                    </div>
                                  </td>
                                  <td>
                                    <button
                                      type="button"
                                      onClick={() => toggleNodePublicIp(n.nodeName)}
                                      title={
                                        isIncludedIp
                                          ? translate("1st Public IP included free (click to disable)")
                                          : isPublic
                                            ? translate("Extra Public IP (+$0.01/hr or +$5/mo) — click to make private")
                                            : translate("Private IP + Cloud NAT — click to enable Public IP (+$0.01/hr or +$5/mo)")
                                      }
                                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold border transition cursor-pointer ${
                                        isIncludedIp
                                          ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                          : isPublic
                                            ? "border-primary/40 bg-primary/12 text-primary"
                                            : "border-slate-400/30 bg-slate-500/10 text-slate-600 dark:text-slate-400"
                                      }`}
                                    >
                                      <Globe size={11} />
                                      {isIncludedIp
                                        ? translate("Public · Free")
                                        : isPublic
                                          ? billingCycle === "HOURLY"
                                            ? translate("Public · +$0.01")
                                            : translate("Public · +$5")
                                          : translate("Private")}
                                    </button>
                                  </td>
                                  <td className="text-right font-mono tabular-nums font-semibold whitespace-nowrap">
                                    {billingCycle === "HOURLY" ? `$${Number(n.hourlyUsd).toFixed(2)}/hr` : `$${Number(n.monthlyUsd).toFixed(2)}/mo`}
                                  </td>
                                </tr>
                              );
                            });
                          })()}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {(preview.extraPublicIpCount ?? 0) > 0 && (
                    <div className="flex items-center justify-between text-[11px] rounded-xl border border-primary/25 bg-primary/[0.06] px-3 py-2">
                      <span className="font-semibold text-content">
                        {translate("Extra Public IPs (")}{preview.extraPublicIpCount} × {billingCycle === "HOURLY" ? "$0.01/hr" : "$5.00/mo"})
                      </span>
                      <span className="font-mono font-semibold text-primary">
                        +${billingCycle === "HOURLY"
                          ? `${Number(preview.publicIpHourlyUsd || 0).toFixed(2)}/hr`
                          : `${Number(preview.publicIpMonthlyUsd || 0).toFixed(2)}/mo`}
                      </span>
                    </div>
                  )}

                  {preview.securityFeatures.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {preview.securityFeatures.map((feat, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300"
                        >
                          <ShieldCheck size={12} /> {translate(feat)}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="a8s-form-section text-center py-8" style={{ color: "var(--dashboard-muted)" }}>
                  {translate("Calculating live VM placement preview...")}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Footer (Image 1 bordered Cancel + primary Arctic Harbor submit button) */}
        {step === "CONFIGURE" && (
          <div
            className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-t px-6 py-4 shrink-0"
            style={{ borderColor: "var(--dashboard-border-soft)" }}
          >
            <div className="flex items-center gap-4">
              <div>
                <span className="text-[11px] font-semibold block" style={{ color: "var(--dashboard-muted)" }}>
                  {translate("Estimated Total")}
                </span>
                <div className="flex items-baseline gap-1.5 mt-0.5">
                  <span className="text-lg font-semibold">${chargeUsd.toFixed(2)}</span>
                  <span className="text-xs" style={{ color: "var(--dashboard-muted)" }}>
                    {billingCycle === "HOURLY" ? translate("/ hour (PAYG)") : translate("/ month")}
                  </span>
                </div>
              </div>
              <div
                className="hidden sm:flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-[11px]"
                style={{ border: "1px solid var(--form-input-border)", background: "var(--form-input-bg)" }}
              >
                <span className="font-semibold">{totalVms} VMs</span>
                <span className="opacity-45">·</span>
                <span>{liveQuorum.totalMasters} Master</span>
                <span className="opacity-45">·</span>
                <span>{liveWorkerCount} Worker</span>
                <span className="opacity-45">·</span>
                <span className="text-primary font-semibold">
                  {clusterEngine} / {topologyMode} ·{" "}
                  {provisionMode === "MANAGED"
                    ? translate("Full + Argo CD · {0}", [storageProvider === "LONGHORN" ? "Longhorn HA" : "Local Path"])
                    : translate("Fresh K8s")}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="a8s-form-cancel-btn"
              >
                {translate("Cancel")}
              </button>
              <button
                type="button"
                disabled={generatingQr || !preview || !clusterName.trim() || sshValidation.status === "invalid" || capacityCheck.status === "UNSUPPORTED"}
                onClick={() => void handleStartCheckout()}
                className="a8s-form-submit-btn"
              >
                {generatingQr ? <Loader2 size={15} className="animate-spin" /> : <CheckCircle2 size={15} />}
                {generatingQr ? translate("Generating KHQR...") : translate("Pay with Bakong KHQR & Launch")}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
    </ViewportPortal>
  );
}
