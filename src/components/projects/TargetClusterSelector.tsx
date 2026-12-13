"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Cloud,
  ExternalLink,
  Globe,
  Layers,
  Loader2,
  Plus,
  Search,
  Server,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import { useWorkspaceEntitlements } from "@/hooks/use-workspace-entitlements";
import {
  selectProjectSetupTargetClusterDomain,
  selectProjectSetupTargetClusterId,
  selectProjectSetupTargetClusterMode,
  selectProjectSetupTargetClusterName,
} from "@/store/selectors/project-setup-selectors";
import {
  setProjectSetupTargetCluster,
  type TargetClusterMode,
} from "@/store/slices/project-setup-slice";

const LAST_CLUSTER_STORAGE_KEY = "a8s:last-target-cluster";

export type ClusterOptionItem = {
  id: string;
  agentName: string;
  name: string;
  mode: TargetClusterMode;
  status: string;
  provider?: string;
  environment?: string;
  ingressDomain?: string;
  argocdAgentStatus?: string;
  ready: boolean;
  warning?: string;
};

type ClusterFilterTab = "ALL" | "PLATFORM_QUOTA" | "BOUGHT_DEDICATED" | "IMPORTED_BYOC";

export type TargetClusterSelectorProps = {
  variant?: "panel" | "compact";
  workloadKind?: "monolith" | "microservice" | "database" | "database-cluster";
  /** Optional controlled value (if omitted, reads/writes Redux projectSetup.targetCluster*) */
  value?: string | null;
  onChange?: (selection: {
    clusterId: string | null;
    clusterName: string | null;
    agentName: string | null;
    clusterDomain: string | null;
    mode: TargetClusterMode;
  }) => void;
};

function toAgentClusterName(id: string): string {
  return id.startsWith("cluster-") ? id : `cluster-${id}`;
}

export function TargetClusterSelector({
  variant = "panel",
  workloadKind = "microservice",
  value,
  onChange,
}: TargetClusterSelectorProps) {
  const dispatch = useAppDispatch();
  const reduxClusterId = useAppSelector(selectProjectSetupTargetClusterId);
  const reduxClusterName = useAppSelector(selectProjectSetupTargetClusterName);
  const reduxClusterDomain = useAppSelector(selectProjectSetupTargetClusterDomain);
  const reduxClusterMode = useAppSelector(selectProjectSetupTargetClusterMode);
  const { data: entitlements } = useWorkspaceEntitlements();

  const [rawClusters, setRawClusters] = useState<
    Array<{
      id: string;
      name: string;
      status?: string;
      provider?: string;
      environment?: string;
      defaultIngressDomain?: string;
      ownershipType?: string;
      planTierTag?: string;
      argocdAgentStatus?: string;
    }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterTab, setFilterTab] = useState<ClusterFilterTab>("ALL");
  const [popoverOpen, setPopoverOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const initializedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch("/api/clusters?includeManaged=true", { cache: "no-store" })
      .then(async (res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (cancelled) return;
        const list = Array.isArray(data)
          ? data
          : Array.isArray(data?.content)
            ? data.content
            : [];
        setRawClusters(list);
      })
      .catch(() => {
        if (!cancelled) setRawClusters([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!popoverOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!popoverRef.current?.contains(event.target as Node)) {
        setPopoverOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [popoverOpen]);

  const options = useMemo<ClusterOptionItem[]>(() => {
    const sharedOption: ClusterOptionItem = {
      id: "a8s-shared-quota",
      agentName: "",
      name: "A8S Shared Platform Cluster",
      mode: "PLATFORM_QUOTA",
      status: "ACTIVE",
      provider: "A8S MANAGED",
      environment: "SHARED QUOTA",
      ingressDomain: "seang.shop",
      argocdAgentStatus: "CONNECTED",
      ready: true,
    };

    const userClusters: ClusterOptionItem[] = rawClusters
      .filter((c) => c && typeof c.id === "string" && c.id.trim().length > 0)
      .filter((c) => {
        const ownership = (c.ownershipType || "").toUpperCase();
        const tier = (c.planTierTag || "").toUpperCase();
        // Exclude internal shared managed cluster duplicates if already represented by A8S Shared Quota
        if (ownership === "MANAGED" && tier !== "SELL") {
          return false;
        }
        return true;
      })
      .map((c) => {
        const tier = (c.planTierTag || "").toUpperCase();
        const status = (c.status || "PENDING").toUpperCase();
        const mode: TargetClusterMode =
          tier === "SELL" ? "BOUGHT_DEDICATED" : "IMPORTED_BYOC";
        const isActive = status === "ACTIVE" || status === "CONNECTED";
        const argoStatus = (c.argocdAgentStatus || "").toUpperCase();
        let warning: string | undefined;
        if (!isActive) {
          warning = `Cluster is ${status}. Connect or bootstrap it in Clusters first.`;
        } else if (
          (workloadKind === "monolith" || workloadKind === "microservice") &&
          argoStatus &&
          argoStatus !== "CONNECTED"
        ) {
          warning = `Argo CD Agent is ${argoStatus}. Connect Argo CD for automated GitOps sync.`;
        }
        return {
          id: c.id,
          agentName: toAgentClusterName(c.id),
          name: c.name || c.id,
          mode,
          status,
          provider: c.provider,
          environment: c.environment,
          ingressDomain: c.defaultIngressDomain,
          argocdAgentStatus: argoStatus || undefined,
          ready: isActive,
          warning,
        };
      });

    return [sharedOption, ...userClusters];
  }, [rawClusters, workloadKind]);

  // Restore last-used healthy cluster once if none selected yet
  useEffect(() => {
    if (loading || initializedRef.current) return;
    initializedRef.current = true;
    if (value !== undefined || reduxClusterId) return;
    try {
      const savedId = window.localStorage.getItem(LAST_CLUSTER_STORAGE_KEY);
      if (!savedId) return;
      const match = options.find((o) => o.id === savedId && o.ready);
      if (match) {
        dispatch(
          setProjectSetupTargetCluster({
            clusterId: match.mode === "PLATFORM_QUOTA" ? null : match.id,
            clusterName: match.mode === "PLATFORM_QUOTA" ? null : match.name,
            clusterDomain: match.ingressDomain ?? null,
            mode: match.mode,
          })
        );
      }
    } catch {
      // ignore storage errors
    }
  }, [loading, options, value, reduxClusterId, dispatch]);

  const activeSelectionId = useMemo(() => {
    if (value !== undefined) {
      if (!value || value === "a8s-shared-quota") return "a8s-shared-quota";
      const byAgent = options.find((o) => o.agentName === value || o.id === value);
      return byAgent?.id ?? "a8s-shared-quota";
    }
    if (!reduxClusterId) return "a8s-shared-quota";
    return reduxClusterId;
  }, [value, reduxClusterId, options]);

  const selectedOption = useMemo(
    () => options.find((o) => o.id === activeSelectionId) ?? options[0],
    [options, activeSelectionId]
  );

  const handleSelect = (opt: ClusterOptionItem) => {
    try {
      window.localStorage.setItem(LAST_CLUSTER_STORAGE_KEY, opt.id);
    } catch {
      // ignore
    }
    const isShared = opt.mode === "PLATFORM_QUOTA";
    const payload = {
      clusterId: isShared ? null : opt.id,
      clusterName: isShared ? null : opt.name,
      agentName: isShared ? null : opt.agentName,
      clusterDomain: opt.ingressDomain ?? null,
      mode: opt.mode,
    };
    dispatch(
      setProjectSetupTargetCluster({
        clusterId: payload.clusterId,
        clusterName: payload.clusterName,
        clusterDomain: payload.clusterDomain,
        mode: payload.mode,
      })
    );
    onChange?.(payload);
    setPopoverOpen(false);
  };

  const filteredOptions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return options.filter((o) => {
      if (filterTab !== "ALL" && o.mode !== filterTab) return false;
      if (!q) return true;
      return (
        o.name.toLowerCase().includes(q) ||
        (o.provider || "").toLowerCase().includes(q) ||
        (o.ingressDomain || "").toLowerCase().includes(q) ||
        o.id.toLowerCase().includes(q)
      );
    });
  }, [options, search, filterTab]);

  const counts = useMemo(
    () => ({
      ALL: options.length,
      PLATFORM_QUOTA: 1,
      BOUGHT_DEDICATED: options.filter((o) => o.mode === "BOUGHT_DEDICATED").length,
      IMPORTED_BYOC: options.filter((o) => o.mode === "IMPORTED_BYOC").length,
    }),
    [options]
  );

  const planTier = entitlements?.planTier || "FREE";
  const maxProjects = entitlements?.limits?.maxProjects;
  const maxClusters = entitlements?.limits?.maxClusters;

  const renderCard = (opt: ClusterOptionItem) => {
    const isSelected = opt.id === selectedOption.id;
    const isShared = opt.mode === "PLATFORM_QUOTA";
    const isBought = opt.mode === "BOUGHT_DEDICATED";

    return (
      <button
        key={opt.id}
        type="button"
        onClick={() => handleSelect(opt)}
        className={`w-full text-left rounded-[16px] p-4 transition-all cursor-pointer border ${
          isSelected
            ? "a8s-card-selected"
            : "a8s-glass-subcard hover:border-primary/40"
        } ${!opt.ready ? "opacity-75" : ""}`}
      >
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-start gap-3 min-w-0">
            <div
              className={`w-9 h-9 rounded-[11px] flex items-center justify-center shrink-0 mt-0.5 ${
                isSelected
                  ? "bg-primary text-white"
                  : "a8s-glass-elevated text-primary"
              }`}
            >
              {isShared ? <Sparkles size={16} /> : isBought ? <Layers size={16} /> : <Server size={16} />}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-bold text-content truncate">{opt.name}</span>
                <span
                  className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                    isShared
                      ? "bg-primary/12 text-primary"
                      : isBought
                        ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400"
                        : "bg-sky-500/12 text-sky-700 dark:text-sky-400"
                  }`}
                >
                  {isShared ? "A8S Shared Quota" : isBought ? "Bought Dedicated" : "Imported / BYOC"}
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                    opt.ready ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      opt.ready ? "bg-emerald-500" : "bg-amber-500"
                    }`}
                  />
                  {opt.status}
                </span>
              </div>

              <div className="flex items-center gap-2.5 flex-wrap mt-1 text-[13px] text-muted">
                {isShared ? (
                  <>
                    <span>Plan: <strong className="text-content">{planTier}</strong></span>
                    {typeof maxProjects === "number" && (
                      <span>· Max Projects: <strong className="text-content">{maxProjects > 0 ? maxProjects : "Unlimited"}</strong></span>
                    )}
                    {typeof maxClusters === "number" && (
                      <span>· Max Clusters: <strong className="text-content">{maxClusters > 0 ? maxClusters : "Unlimited"}</strong></span>
                    )}
                  </>
                ) : (
                  <>
                    {opt.provider && <span>{opt.provider}</span>}
                    {opt.ingressDomain && (
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Globe size={10} />
                        *.{opt.ingressDomain}
                      </span>
                    )}
                    <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                      · Dedicated Capacity
                    </span>
                    {opt.argocdAgentStatus === "CONNECTED" && (
                      <span className="inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400">
                        <ShieldCheck size={11} /> Argo CD
                      </span>
                    )}
                  </>
                )}
              </div>

              {opt.warning && (
                <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-amber-600 dark:text-amber-400">
                  <AlertTriangle size={11} className="shrink-0" />
                  <span>{opt.warning}</span>
                </div>
              )}
            </div>
          </div>

          <div
            className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 border ${
              isSelected
                ? "bg-primary border-primary text-white"
                : "border-[var(--app-border)]"
            }`}
          >
            {isSelected && <Check size={12} />}
          </div>
        </div>
      </button>
    );
  };

  if (variant === "compact") {
    const label =
      reduxClusterMode === "PLATFORM_QUOTA" || selectedOption.mode === "PLATFORM_QUOTA"
        ? "A8S Shared Quota"
        : reduxClusterName || selectedOption.name;
    const subDomain = reduxClusterDomain || selectedOption.ingressDomain;

    return (
      <div className="relative" ref={popoverRef}>
        <button
          type="button"
          onClick={() => setPopoverOpen((prev) => !prev)}
          className="a8s-btn-glass h-9 px-3 text-xs gap-2 max-w-[300px]"
          title="Switch target Kubernetes cluster for this deployment"
        >
          <Cloud size={13} className="text-primary shrink-0" />
          <span className="truncate font-semibold text-content">{label}</span>
          {subDomain && (
            <span className="hidden sm:inline text-[10px] font-mono text-muted truncate">
              ({subDomain})
            </span>
          )}
          <ChevronDown size={13} className="text-muted shrink-0" />
        </button>

        {popoverOpen && (
          <div className="absolute right-0 mt-2 z-[900] w-[380px] max-w-[92vw] rounded-[20px] a8s-glass-panel p-4 shadow-2xl space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold text-content">Select Target Cluster</div>
              <Link
                href="/clusters"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary no-underline hover:underline"
              >
                Manage <ExternalLink size={10} />
              </Link>
            </div>

            {options.length > 3 && (
              <div className="relative">
                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search clusters..."
                  className="a8s-form-input w-full pl-8 py-1.5 text-xs"
                />
              </div>
            )}

            <div className="max-h-[300px] overflow-y-auto space-y-2 pr-0.5">
              {loading ? (
                <div className="py-6 flex items-center justify-center gap-2 text-xs text-muted">
                  <Loader2 size={14} className="animate-spin text-primary" />
                  Loading clusters...
                </div>
              ) : filteredOptions.length === 0 ? (
                <div className="py-4 text-center text-xs text-muted">No matching clusters.</div>
              ) : (
                filteredOptions.map(renderCard)
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Full Panel Variant
  return (
    <div className="a8s-glass-card rounded-[24px] p-6 space-y-4">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <div className="flex items-center gap-2">
            <Cloud size={17} className="text-primary" />
            <h3 className="text-[18px] font-bold text-content m-0">
              Deployment Target Cluster
            </h3>
          </div>
          <p className="text-[13px] text-muted m-0 mt-1">
            Deploy using your <strong>A8S Platform Quota</strong>, or target any of your{" "}
            <strong>Bought Dedicated</strong> or <strong>Imported / BYOC</strong> clusters.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/clusters"
            className="a8s-btn-glass px-3.5 py-2 text-[13px] no-underline"
          >
            <Plus size={13} className="text-primary" />
            Buy / Connect Cluster
          </Link>
        </div>
      </div>

      {/* Filter Pills + Search */}
      <div className="flex items-center justify-between gap-2.5 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          {(
            [
              { id: "ALL", label: `All (${counts.ALL})` },
              { id: "PLATFORM_QUOTA", label: `A8S Quota (${counts.PLATFORM_QUOTA})` },
              { id: "BOUGHT_DEDICATED", label: `Bought (${counts.BOUGHT_DEDICATED})` },
              { id: "IMPORTED_BYOC", label: `Imported / BYOC (${counts.IMPORTED_BYOC})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterTab(tab.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                filterTab === tab.id
                  ? "bg-primary text-white"
                  : "a8s-glass-subcard text-muted hover:text-content"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {options.length > 3 && (
          <div className="relative min-w-[200px]">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search cluster name or domain..."
              className="a8s-form-input w-full pl-8 py-1.5 text-xs"
            />
          </div>
        )}
      </div>

      {/* Cluster Grid */}
      {loading ? (
        <div className="py-8 flex items-center justify-center gap-2 text-xs text-muted">
          <Loader2 size={15} className="animate-spin text-primary" />
          Loading your clusters &amp; A8S quota...
        </div>
      ) : filteredOptions.length === 0 ? (
        <div className="py-6 text-center text-xs text-muted">
          No clusters match this filter.{" "}
          <Link href="/clusters" className="text-primary font-semibold no-underline hover:underline">
            Buy or connect a cluster
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[300px] overflow-y-auto pr-1">
          {filteredOptions.map(renderCard)}
        </div>
      )}
    </div>
  );
}
