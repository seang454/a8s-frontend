"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Check, ChevronDown, Cloud, ExternalLink, Loader2, Search } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Skeleton } from "@/components/ui/skeleton";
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
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { cn } from "@/lib/utils";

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
  const { t } = useDashboardI18n();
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

  const renderRow = (opt: ClusterOptionItem) => {
    const isSelected = opt.id === selectedOption.id;
    const isShared = opt.mode === "PLATFORM_QUOTA";
    const details = isShared
      ? [
          `${t("Plan:")} ${planTier}`,
          typeof maxProjects === "number"
            ? `${t("Projects:")} ${maxProjects > 0 ? maxProjects : t("Unlimited")}`
            : null,
          typeof maxClusters === "number"
            ? `${t("Clusters:")} ${maxClusters > 0 ? maxClusters : t("Unlimited")}`
            : null,
        ]
      : [
          opt.mode === "BOUGHT_DEDICATED" ? t("Bought Dedicated") : t("Imported / BYOC"),
          opt.ingressDomain ? `*.${opt.ingressDomain}` : opt.provider,
        ];

    return (
      <button
        key={opt.id}
        type="button"
        role="radio"
        aria-checked={isSelected}
        onClick={() => handleSelect(opt)}
        className={cn(
          "flex w-full cursor-pointer items-center gap-4 border-0 border-b border-solid border-(--app-border) bg-transparent px-5 py-3.5 text-left transition-colors last:border-b-0",
          isSelected ? "bg-(--app-surface-strong)" : "hover:bg-(--glass-tray-bg)",
        )}
      >
        <RadioDot checked={isSelected} />
        <span className="grid min-w-0 flex-1 gap-0.5">
          <span className="truncate text-[13.5px] font-medium text-content">{opt.name}</span>
          <span className="truncate text-[13px] text-muted">{details.filter(Boolean).join(" · ")}</span>
          {opt.warning ? (
            <span className="text-[13px] text-amber-700 dark:text-amber-300">{t(opt.warning)}</span>
          ) : null}
        </span>
        <span
          className={cn(
            "inline-flex shrink-0 items-center gap-1.5 text-[13px] font-medium",
            opt.ready ? "text-emerald-700 dark:text-emerald-300" : "text-amber-700 dark:text-amber-300",
          )}
        >
          <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
          {opt.ready ? t("Ready") : t("Not ready")}
        </span>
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
          className="a8s-btn-glass h-9 max-w-[300px] gap-2 px-4 text-[13px]"
          title={t("Switch target Kubernetes cluster for this deployment")}
        >
          <Cloud size={13} className="text-primary shrink-0" />
          <span className="truncate font-semibold text-content">{t(label)}</span>
          {subDomain && (
            <span className="hidden sm:inline text-[11px] font-mono text-muted truncate">
              ({subDomain})
            </span>
          )}
          <ChevronDown size={13} className="text-muted shrink-0" />
        </button>

        {popoverOpen && (
          <div className="absolute right-0 mt-2 z-[900] w-[380px] max-w-[92vw] rounded-xl a8s-glass-panel p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-semibold text-content">{t("Select Target Cluster")}</div>
              <Link
                href="/clusters"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary no-underline hover:underline"
              >
                {t("Manage")}{" "}<ExternalLink size={10} />
              </Link>
            </div>

            {options.length > 3 && (
              <div className="relative">
                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t("Search clusters...")}
                  className="a8s-form-input w-full pl-8 py-1.5 text-xs"
                />
              </div>
            )}

            <div role="radiogroup" aria-label={t("Select Target Cluster")} className="-mx-4 max-h-[300px] overflow-y-auto border-y border-(--app-border)">
              {loading ? (
                <div className="py-6 flex items-center justify-center gap-2 text-xs text-muted">
                  <Loader2 size={14} className="animate-spin text-primary" />
                  {t("Loading clusters...")}
                </div>
              ) : filteredOptions.length === 0 ? (
                <div className="py-4 text-center text-xs text-muted">{t("No matching clusters.")}</div>
              ) : (
                filteredOptions.map(renderRow)
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Full Panel Variant
  return (
    <div className="a8s-glass-card overflow-hidden rounded-2xl">
      {options.length > 3 ? (
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-(--app-border) px-5 py-3.5">
          <SegmentedControl
            label={t("Cluster type")}
            value={filterTab}
            onChange={setFilterTab}
            options={[
              { value: "ALL", label: t("All"), count: counts.ALL },
              { value: "PLATFORM_QUOTA", label: "A8S Quota", count: counts.PLATFORM_QUOTA },
              { value: "BOUGHT_DEDICATED", label: t("Bought"), count: counts.BOUGHT_DEDICATED },
              { value: "IMPORTED_BYOC", label: t("Imported"), count: counts.IMPORTED_BYOC },
            ]}
          />
          <label className="relative w-full sm:w-60">
            <span className="sr-only">{t("Search cluster name or domain...")}</span>
            <Search
              size={14}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("Search clusters...")}
              className="a8s-form-input pl-9"
            />
          </label>
        </div>
      ) : null}

      {loading ? (
        <div role="status" aria-label={t("Loading your clusters & A8S quota...")} className="grid grid-cols-1 gap-5 p-5">
          {[0, 1].map((row) => (
            <div key={row} className="flex items-center gap-4">
              <Skeleton className="size-5 rounded-full" />
              <div className="grid flex-1 gap-2">
                <Skeleton className="h-3.5 w-52" />
                <Skeleton className="h-3 w-36" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredOptions.length === 0 ? (
        <EmptyState
          compact
          title={t("No clusters match this filter.")}
          action={
            <Link href="/clusters" className="a8s-btn-glass h-9 px-4 text-[13px] no-underline">
              {t("Buy or connect a cluster")}
            </Link>
          }
        />
      ) : (
        <div role="radiogroup" aria-label={t("Deployment Target Cluster")} className="max-h-[340px] overflow-y-auto">
          {filteredOptions.map(renderRow)}
        </div>
      )}
    </div>
  );
}

/** The mark at the start of a selectable row. */
export function RadioDot({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex size-5 shrink-0 items-center justify-center rounded-full border",
        checked
          ? "border-transparent bg-(--primary-fill) text-white"
          : "border-(--app-border-strong) bg-(--glass-elevated-bg)",
      )}
    >
      {checked ? <Check size={12} /> : null}
    </span>
  );
}
