"use client";

import { useCallback, useEffect, useState } from "react";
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
import type { LiveDefectDojoDashboardAccessRecord } from "@/types/live-project";
import {
  fetchSecurityDependencies,
  fetchSecurityFindings,
  fetchSecurityOverview,
  fetchSecurityRiskAcceptances,
  fetchSecurityScans,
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
  SecurityReportTab,
  SecurityRiskAcceptancesResponse,
  SecurityScansResponse,
} from "./security-report/types";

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
  const [slaBreached, setSlaBreached] = useState(searchParams.get("slaBreached") === "true");
  const [hasFix, setHasFix] = useState(searchParams.get("hasFix") === "true");
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [page, setPage] = useState(Number(searchParams.get("page") || "1") || 1);

  const [access, setAccess] = useState<LiveDefectDojoDashboardAccessRecord | null>(null);
  const [productName, setProductName] = useState("");
  const [overview, setOverview] = useState<SecurityOverviewResponse | null>(null);
  const [findingsData, setFindingsData] = useState<SecurityFindingsResponse | null>(null);
  const [depsData, setDepsData] = useState<SecurityDependenciesResponse | null>(null);
  const [scansData, setScansData] = useState<SecurityScansResponse | null>(null);
  const [riskData, setRiskData] = useState<SecurityRiskAcceptancesResponse | null>(null);

  const [loadingOverview, setLoadingOverview] = useState(true);
  const [loadingTab, setLoadingTab] = useState(false);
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
    slaBreached,
    hasFix,
    query,
    page,
    refreshTick,
  ]);

  const jumpToVulnerabilities = (patch: {
    severity?: string;
    service?: string;
    slaBreached?: boolean;
    query?: string;
  }) => {
    setSeverity(patch.severity ?? "");
    setService(patch.service ?? "");
    setSlaBreached(Boolean(patch.slaBreached));
    setQuery(patch.query ?? "");
    setStatus("");
    setHasFix(false);
    setPage(1);
    handleTabSelect("vulnerabilities");
  };

  return (
    <section className="grid w-full min-w-0 gap-4">
      {/* Sticky Top Header & Navigation */}
      <div className="sticky top-0 z-20 rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel)/95 p-4 shadow-sm backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-(--dashboard-border) bg-(--dashboard-accent-soft) text-(--dashboard-accent)">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-(--dashboard-text)">
                  Security Report
                </h2>
                {overview?.configured && (
                  <SecurityGradeBadge grade={overview.grade} size="sm" />
                )}
              </div>
              <p className="text-xs text-(--dashboard-muted)">
                {projectName || "Workspace"} · Container, Dependency & Secret Security Posture
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setRefreshTick((t) => t + 1)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-(--dashboard-border) bg-(--dashboard-panel-soft) px-3 py-1.5 text-xs font-medium text-(--dashboard-text) transition hover:border-(--dashboard-accent)"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingOverview || loadingTab ? "animate-spin" : ""}`} />
            Refresh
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
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                  isActive
                    ? "bg-(--dashboard-accent) text-white shadow-sm"
                    : "text-(--dashboard-muted) hover:bg-(--dashboard-panel-soft) hover:text-(--dashboard-text)"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
                {typeof badgeCount === "number" && badgeCount > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[10px] font-semibold ${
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
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-center text-xs text-rose-700 dark:text-rose-300">
          {errorMessage}
        </div>
      ) : loadingOverview && !overview ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) py-16 text-xs text-(--dashboard-muted)">
          <LoaderCircle className="h-4 w-4 animate-spin" />
          Loading real-time security posture...
        </div>
      ) : overview && !overview.configured ? (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-6 text-center text-xs text-amber-800 dark:text-amber-200">
          {overview.message ||
            "Security Report Engine is not configured yet. Set DEFECTDOJO_URL and DEFECTDOJO_TOKEN in your backend secrets."}
        </div>
      ) : (
        <>
          {activeTab === "overview" && overview && (
            <OverviewTab
              overview={overview}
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
              slaBreached={slaBreached}
              hasFix={hasFix}
              query={query}
              page={page}
              onChangeFilter={(patch) => {
                if (patch.severity !== undefined) setSeverity(patch.severity);
                if (patch.status !== undefined) setStatus(patch.status);
                if (patch.service !== undefined) setService(patch.service);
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
