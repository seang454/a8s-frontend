"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  FileSpreadsheet,
  History,
  LayoutGrid,
  LoaderCircle,
  Package,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { fetchLiveDefectDojoDashboardAccess } from "@/lib/live-project-client";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";
import { WorkspaceErrorState } from "./ProjectWorkspaceShared";
import { toast } from "sonner";
import type { LiveDefectDojoDashboardAccessRecord } from "@/types/live-project";
import {
  fetchSecurityDependencies,
  fetchSecurityFindings,
  fetchSecurityOverview,
  fetchSecurityPosture,
  fetchSecurityRiskAcceptances,
  fetchSecurityScans,
  requestClusterSecurityAddon,
} from "./security-report/api";
import { SecurityGradeBadge } from "./security-report/SecurityBadges";
import { DependenciesTab } from "./security-report/tabs/DependenciesTab";
import { OverviewTab } from "./security-report/tabs/OverviewTab";
import { RiskAndExportTab } from "./security-report/tabs/RiskAndExportTab";
import { ScanHistoryTab } from "./security-report/tabs/ScanHistoryTab";
import { VulnerabilitiesTab } from "./security-report/tabs/VulnerabilitiesTab";
import type {
  SecurityDependenciesResponse,
  SecurityFindingsResponse,
  SecurityOverviewResponse,
  SecurityPostureResponse,
  SecurityReportTab,
  SecurityRiskAcceptancesResponse,
  SecurityScansResponse,
} from "./security-report/types";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { translateNow } from "@/lib/i18n/dashboardCopy";

const TABS: Array<{
  id: SecurityReportTab;
  label: string;
  icon: typeof LayoutGrid;
}> = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "vulnerabilities", label: "Vulnerabilities", icon: ShieldAlert },
  { id: "dependencies", label: "Dependencies", icon: Package },
  { id: "scans", label: "Scan History", icon: History },
  { id: "risk-export", label: "Risk & Export", icon: FileSpreadsheet },
];

export function ProjectSecurityReportSection({
  projectId,
  projectName,
}: {
  projectId: string;
  projectName: string;
}) {
  const { t: translate } = useDashboardI18n();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const initialTab = (searchParams.get("tab") as SecurityReportTab) || "overview";
  const [activeTab, setActiveTab] = useState<SecurityReportTab>(
    TABS.some((t) => t.id === initialTab) ? initialTab : "overview",
  );

  // Filters synced for Vulnerabilities tab
  const [severity, setSeverity] = useState(searchParams.get("severity") || "");
  const [status, setStatus] = useState(searchParams.get("status") || "");
  const [service, setService] = useState(searchParams.get("service") || "");
  const [version, setVersion] = useState(searchParams.get("version") || "");
  const [slaBreached, setSlaBreached] = useState(searchParams.get("slaBreached") === "true");
  const [hasFix, setHasFix] = useState(searchParams.get("hasFix") === "true");
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [page, setPage] = useState(Number(searchParams.get("page") || "1") || 1);

  const [access, setAccess] = useState<LiveDefectDojoDashboardAccessRecord | null>(null);
  const [productName, setProductName] = useState("");
  const [overview, setOverview] = useState<SecurityOverviewResponse | null>(null);
  const [posture, setPosture] = useState<SecurityPostureResponse | null>(null);
  const [findingsData, setFindingsData] = useState<SecurityFindingsResponse | null>(null);
  const [depsData, setDepsData] = useState<SecurityDependenciesResponse | null>(null);
  const [scansData, setScansData] = useState<SecurityScansResponse | null>(null);
  const [riskData, setRiskData] = useState<SecurityRiskAcceptancesResponse | null>(null);

  const [loadingOverview, setLoadingOverview] = useState(true);
  const [loadingTab, setLoadingTab] = useState(false);
  const [requestingAddon, setRequestingAddon] = useState(false);
  const [availableClusters, setAvailableClusters] = useState<
    Array<{ id: string; name: string; clusterType: string }>
  >([]);
  const [selectedClusterId, setSelectedClusterId] = useState("");
  const [clustersLoaded, setClustersLoaded] = useState(false);
  // Also true when the clusters could not be loaded: then the state of the workspace is shown.
  const [clustersAsked, setClustersAsked] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const syncUrl = useCallback(
    (nextTab: SecurityReportTab) => {
      const next = new URLSearchParams(searchParams.toString());
      next.set("tab", nextTab);
      router.replace(`${pathname}?${next.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const handleTabSelect = (tab: SecurityReportTab) => {
    setActiveTab(tab);
    syncUrl(tab);
  };

  // Resolve workspace product name from access record (if provisioned)
  useEffect(() => {
    let active = true;
    fetchLiveDefectDojoDashboardAccess(projectId)
      .then((res) => {
        if (!active) return;
        if (res.ok && res.data) {
          setAccess(res.data);
          if (res.data.projectName) {
            setProductName(res.data.projectName);
          }
        }
      })
      .catch(() => {
        // Non-blocking: backend also resolves via fallbackProjectName
      });
    return () => {
      active = false;
    };
  }, [projectId]);

  // Only the user's own clusters: a shared one can be deployed to, but its security is up to A8S
  useEffect(() => {
    let active = true;
    fetch("/api/clusters", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (!active || !payload) return;
        const list: Array<Record<string, unknown>> = Array.isArray(payload)
          ? payload
          : Array.isArray(payload.clusters)
            ? payload.clusters
            : Array.isArray(payload.content)
              ? payload.content
              : [];
        const normalized = list
          .map((c) => ({
            id: String(c.id ?? c.clusterId ?? "").trim(),
            name: String(c.name ?? c.clusterName ?? "").trim(),
            clusterType: String(c.clusterType ?? c.source ?? c.provider ?? "IMPORTED").toUpperCase(),
          }))
          .filter((c) => c.id && c.name);
        setAvailableClusters(normalized);
        setClustersLoaded(true);
        if (normalized.length > 0) {
          setSelectedClusterId((prev) => prev || normalized[0].id);
        }
      })
      .catch(() => {
        // Non-blocking fallback
      })
      .finally(() => {
        if (active) setClustersAsked(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const effectiveProductName = productName || projectName || "";

  // Load Overview
  useEffect(() => {
    let active = true;
    setLoadingOverview(true);
    setErrorMessage(null);
    fetchSecurityOverview(projectId, effectiveProductName, projectName)
      .then((res) => {
        if (active) setOverview(res);
      })
      .catch((err) => {
        if (active) {
          setErrorMessage(
            err instanceof Error ? err.message : "Could not load security overview.",
          );
        }
      })
      .finally(() => {
        if (active) setLoadingOverview(false);
      });
    return () => {
      active = false;
    };
  }, [projectId, effectiveProductName, projectName, refreshTick]);

  // Load the posture of the selected cluster, so a user sees the same state as the admin does
  useEffect(() => {
    if (!clustersAsked) return;
    let active = true;
    fetchSecurityPosture(projectId, effectiveProductName, projectName, selectedClusterId)
      .then((res) => {
        if (active) setPosture(res);
      })
      .catch(() => {
        // Optional posture telemetry (signatures + pod policy compliance)
      });
    return () => {
      active = false;
    };
  }, [projectId, effectiveProductName, projectName, selectedClusterId, clustersAsked, refreshTick]);

  // Silent real-time refresh for Security Posture & Overview (WebSocket + focus + adaptive polling)
  const silentSyncPostureAndOverview = useCallback(async () => {
    try {
      const [nextPosture, nextOverview] = await Promise.all([
        clustersAsked
          ? fetchSecurityPosture(projectId, effectiveProductName, projectName, selectedClusterId).catch(() => null)
          : null,
        fetchSecurityOverview(projectId, effectiveProductName, projectName).catch(() => null),
      ]);
      if (nextPosture) setPosture(nextPosture);
      if (nextOverview) setOverview(nextOverview);
    } catch {
      // Non-blocking silent sync
    }
  }, [projectId, effectiveProductName, projectName, selectedClusterId, clustersAsked]);

  const addonStatus = posture?.addonState?.status?.toUpperCase() || "";
  const isWaitingForAdminOrAgent =
    addonStatus === "REQUESTED" ||
    addonStatus === "INSTALLING" ||
    addonStatus === "INSTALLED_HIDDEN";

  useLiveRefresh(silentSyncPostureAndOverview, {
    intervalMs: isWaitingForAdminOrAgent ? 5000 : 20000,
    enabled: Boolean(projectId),
    refreshOnFocus: true,
    listenToNotifications: true,
  });

  // Load active tab data on demand
  useEffect(() => {
    let active = true;
    if (activeTab === "overview") return;
    setLoadingTab(true);

    if (activeTab === "vulnerabilities") {
      fetchSecurityFindings(projectId, {
        productName: effectiveProductName,
        fallbackProjectName: projectName,
        severity,
        status,
        service,
        version,
        slaBreached: slaBreached || undefined,
        hasFix: hasFix || undefined,
        query,
        page,
        pageSize: 25,
      })
        .then((res) => {
          if (active) setFindingsData(res);
        })
        .catch(() => {})
        .finally(() => {
          if (active) setLoadingTab(false);
        });
    } else if (activeTab === "dependencies") {
      fetchSecurityDependencies(projectId, effectiveProductName, projectName)
        .then((res) => {
          if (active) setDepsData(res);
        })
        .catch(() => {})
        .finally(() => {
          if (active) setLoadingTab(false);
        });
    } else if (activeTab === "scans") {
      fetchSecurityScans(projectId, effectiveProductName, projectName)
        .then((res) => {
          if (active) setScansData(res);
        })
        .catch(() => {})
        .finally(() => {
          if (active) setLoadingTab(false);
        });
    } else if (activeTab === "risk-export") {
      Promise.all([
        fetchSecurityRiskAcceptances(projectId, effectiveProductName, projectName),
        depsData
          ? Promise.resolve(depsData)
          : fetchSecurityDependencies(projectId, effectiveProductName, projectName),
      ])
        .then(([risks, deps]) => {
          if (!active) return;
          setRiskData(risks);
          setDepsData(deps);
        })
        .catch(() => {})
        .finally(() => {
          if (active) setLoadingTab(false);
        });
    }

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    activeTab,
    projectId,
    effectiveProductName,
    projectName,
    severity,
    status,
    service,
    version,
    slaBreached,
    hasFix,
    query,
    page,
    refreshTick,
  ]);

  const jumpToVulnerabilities = (patch: {
    severity?: string;
    service?: string;
    version?: string;
    slaBreached?: boolean;
    query?: string;
  }) => {
    setSeverity(patch.severity ?? "");
    setService(patch.service ?? "");
    setVersion(patch.version ?? "");
    setSlaBreached(Boolean(patch.slaBreached));
    setQuery(patch.query ?? "");
    setStatus("");
    setHasFix(false);
    setPage(1);
    handleTabSelect("vulnerabilities");
  };

  // The tab bar wraps on narrow screens, so panels that stick below it need its
  // real height.
  const sectionRef = useRef<HTMLElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const toolbar = toolbarRef.current;
    if (!toolbar) return;
    const observer = new ResizeObserver(() => {
      sectionRef.current?.style.setProperty("--report-bar-h", `${toolbar.offsetHeight}px`);
    });
    observer.observe(toolbar);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={sectionRef} className="grid w-full min-w-0 gap-4">
      {/* Sticky Top Header & Navigation */}
      <div ref={toolbarRef} className="a8s-frost-toolbar sticky top-[calc(var(--a8s-bar-h,0px)+8px)] z-20 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-(--dashboard-border) bg-(--dashboard-accent-soft) text-(--dashboard-accent)">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-(--dashboard-text)">
                  {translate("Security Report")}
                </h2>
                {overview?.configured && (
                  <SecurityGradeBadge grade={overview.grade} size="sm" />
                )}
              </div>
              <p className="text-xs text-(--dashboard-muted)">
                {projectName || "Workspace"}{" "}{translate("· Container, Dependency & Secret Security Posture")}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setRefreshTick((t) => t + 1)}
            className="inline-flex items-center gap-1.5 rounded-full border border-(--dashboard-border) bg-(--dashboard-panel-soft) px-3 py-1.5 text-xs font-medium text-(--dashboard-text) transition hover:border-(--dashboard-accent)"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingOverview || loadingTab ? "animate-spin" : ""}`} />
            {translate("Refresh")}
          </button>
        </div>

        {/* Tab Bar */}
        <div className="mt-3.5 flex flex-wrap items-center gap-1.5 border-t border-(--dashboard-border-soft) pt-3">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            const badgeCount =
              tab.id === "vulnerabilities"
                ? overview?.summary?.active
                : tab.id === "dependencies"
                  ? depsData?.totalPackages
                  : undefined;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabSelect(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  isActive
                    ? "bg-(--dashboard-accent) text-white "
                    : "text-(--dashboard-muted) hover:bg-(--dashboard-panel-soft) hover:text-(--dashboard-text)"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{translate(tab.label)}</span>
                {typeof badgeCount === "number" && badgeCount > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[11px] font-semibold ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-(--dashboard-panel-soft) text-(--dashboard-text)"
                    }`}
                  >
                    {badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content */}
      {errorMessage ? (
        <WorkspaceErrorState
          title={translate("Could not load security report")}
          message={errorMessage}
          onRetry={() => setRefreshTick((t) => t + 1)}
        />
      ) : loadingOverview && !overview ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-(--dashboard-border) bg-(--dashboard-panel) py-16 text-xs text-(--dashboard-muted)">
          <LoaderCircle className="h-4 w-4 animate-spin" />
          {translate("Loading real-time security posture...")}
        </div>
      ) : overview && !overview.configured ? (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-6 text-center text-xs text-amber-700 dark:text-amber-300">
          {translate(overview.message) ||
            translate("Security Report Engine is not configured yet. Set DEFECTDOJO_URL and DEFECTDOJO_TOKEN in your backend secrets.")}
        </div>
      ) : (
        <>
          {activeTab === "overview" && overview && (
            <OverviewTab
              overview={overview}
              posture={posture}
              availableClusters={availableClusters}
              hasNoOwnCluster={clustersLoaded && availableClusters.length === 0}
              selectedClusterId={selectedClusterId}
              onSelectClusterId={setSelectedClusterId}
              requestingAddon={requestingAddon}
              onRequestAddon={async () => {
                setRequestingAddon(true);
                try {
                  const chosen = availableClusters.find((c) => c.id === selectedClusterId);
                  const targetName = chosen?.name ?? projectName ?? effectiveProductName;
                  await requestClusterSecurityAddon(projectId, {
                    productName: effectiveProductName,
                    clusterId: chosen?.id ?? "",
                    clusterName: targetName,
                    clusterType: chosen?.clusterType ?? "IMPORTED",
                  });
                  toast.success(translateNow("Security monitoring request submitted"), {
                    description: translateNow("Requested cluster security for {0}. A platform admin will dispatch installation and activate access.", [targetName]),
                  });
                } catch (err) {
                  toast.error(translateNow("Could not submit security request"), {
                    description:
                      err instanceof Error ? translateNow(err.message) : translateNow("Please try again in a moment."),
                  });
                } finally {
                  setRequestingAddon(false);
                  // Also after a refusal: the page may still have shown an older state
                  setRefreshTick((t) => t + 1);
                }
              }}
              onSelectSeverity={(sev) => jumpToVulnerabilities({ severity: sev })}
              onSelectService={(svc) => jumpToVulnerabilities({ service: svc })}
              onSelectSlaBreached={() => jumpToVulnerabilities({ slaBreached: true })}
            />
          )}

          {activeTab === "vulnerabilities" && (
            <VulnerabilitiesTab
              projectId={projectId}
              productName={effectiveProductName}
              fallbackProjectName={projectName}
              data={findingsData}
              loading={loadingTab}
              severity={severity}
              status={status}
              service={service}
              version={version}
              slaBreached={slaBreached}
              hasFix={hasFix}
              query={query}
              page={page}
              onChangeFilter={(patch) => {
                if (patch.severity !== undefined) setSeverity(patch.severity);
                if (patch.status !== undefined) setStatus(patch.status);
                if (patch.service !== undefined) setService(patch.service);
                if (patch.version !== undefined) setVersion(patch.version);
                if (patch.slaBreached !== undefined) setSlaBreached(patch.slaBreached);
                if (patch.hasFix !== undefined) setHasFix(patch.hasFix);
                if (patch.query !== undefined) setQuery(patch.query);
                if (patch.page !== undefined) setPage(patch.page);
              }}
              onRefresh={() => setRefreshTick((t) => t + 1)}
            />
          )}

          {activeTab === "dependencies" && (
            <DependenciesTab
              projectName={projectName}
              dependencies={depsData?.dependencies ?? []}
              loading={loadingTab}
              onInspectPackage={(pkg) => jumpToVulnerabilities({ query: pkg })}
            />
          )}

          {activeTab === "scans" && (
            <ScanHistoryTab
              scans={scansData?.scans ?? []}
              signedServices={posture?.signedImages?.services}
              loading={loadingTab}
              onInspectService={(svc) => jumpToVulnerabilities({ service: svc })}
            />
          )}

          {activeTab === "risk-export" && (
            <RiskAndExportTab
              projectId={projectId}
              projectName={projectName}
              riskAcceptances={riskData?.riskAcceptances ?? []}
              dependencies={depsData?.dependencies ?? []}
              access={access}
            />
          )}
        </>
      )}
    </section>
  );
}
