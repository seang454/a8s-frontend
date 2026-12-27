"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Code2, RefreshCw, ShieldCheck } from "lucide-react";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";
import { fetchCodeQualityComponents } from "./code-quality/api";
import { CodeQualityDetailView } from "./code-quality/CodeQualityDetailView";
import { CodeQualityServicesList } from "./code-quality/CodeQualityServicesList";
import type {
  CodeQualityComponentSummary,
  CodeQualityDetailTabId,
  DrilldownIntent,
} from "./code-quality/types";
import { Skeleton } from "@/components/ui/skeleton";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

const VALID_TABS: CodeQualityDetailTabId[] = [
  "overview",
  "issues",
  "hotspots",
  "code",
  "measures",
  "activity",
];

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function ProjectCodeQualitySection({
  projectId,
  projectName,
  workspaceNamespace,
}: {
  projectId: string;
  projectName: string;
  workspaceNamespace?: string | null;
}) {
  const { t } = useDashboardI18n();
  const [components, setComponents] = useState<CodeQualityComponentSummary[]>([]);
  const [available, setAvailable] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<CodeQualityDetailTabId>("overview");
  const [activeIssueKey, setActiveIssueKey] = useState<string | null>(null);
  const [pendingIntent, setPendingIntent] = useState<DrilldownIntent | null>(null);

  const projectSlug = slugify(projectName);
  const prefix = workspaceNamespace ? `${slugify(workspaceNamespace)}-${projectSlug}` : projectSlug;

  // Hydrate URL query params on mount
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const svc = params.get("service");
      const tab = params.get("tab") as CodeQualityDetailTabId | null;
      const iss = params.get("issue");
      if (svc) setSelectedKey(svc);
      if (tab && VALID_TABS.includes(tab)) setActiveTab(tab);
      if (iss) setActiveIssueKey(iss);
    } catch {
      // ignore
    }
  }, []);

  // Sync selection state to URL query params without reloading
  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      if (selectedKey) url.searchParams.set("service", selectedKey);
      else url.searchParams.delete("service");
      if (selectedKey && activeTab !== "overview") url.searchParams.set("tab", activeTab);
      else url.searchParams.delete("tab");
      if (selectedKey && activeTab === "issues" && activeIssueKey) {
        url.searchParams.set("issue", activeIssueKey);
      } else {
        url.searchParams.delete("issue");
      }
      window.history.replaceState({}, "", url.toString());
    } catch {
      // ignore
    }
  }, [selectedKey, activeTab, activeIssueKey]);

  const loadComponents = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    const res = await fetchCodeQualityComponents(projectId, prefix, projectSlug);
    const list = res.components || [];
    setComponents(list);
    setAvailable(Boolean(res.available ?? list.length > 0));
    setMessage(res.message || null);

    // If only 1 component exists (e.g. monolith), open it directly
    if (list.length === 1) {
      setSelectedKey((prev) => prev || list[0].key);
    }
    if (!silent) setLoading(false);
  }, [projectId, prefix, projectSlug]);

  useEffect(() => {
    void loadComponents(false);
  }, [loadComponents]);

  // Silent real-time background sync (20s interval + tab focus + WebSocket notification bridge)
  useLiveRefresh(() => loadComponents(true), {
    intervalMs: 20000,
    enabled: Boolean(projectId),
    refreshOnFocus: true,
    listenToNotifications: true,
  });

  const selectedComponent = useMemo(
    () => components.find((c) => c.key === selectedKey) || null,
    [components, selectedKey],
  );

  const handleSelectFromList = (componentKey: string, intent?: DrilldownIntent) => {
    setSelectedKey(componentKey);
    setPendingIntent(intent || null);
    setActiveTab(intent?.tab || "overview");
    setActiveIssueKey(null);
  };

  if (loading && components.length === 0) {
    return (
      <div role="status" aria-label={t("Loading real-time code quality analysis...")} className="grid grid-cols-1 gap-6">
        <Skeleton className="h-20 w-full rounded-2xl" />
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    );
  }

  if (!available || components.length === 0) {
    return (
      <div className="a8s-glass-card flex flex-col items-center justify-center gap-3 rounded-2xl border border-[var(--app-border)] p-12 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
          <Code2 size={22} />
        </div>
        <h3 className="text-sm font-semibold text-content">
          {available ? t("No Code Quality Analysis Yet") : t("Code Quality Temporarily Unavailable")}
        </h3>
        <p className="max-w-md text-xs leading-relaxed text-muted">
          {t(message) ||
            t("Enable Code Quality & Static Analysis in Architecture → Checks and trigger a deployment to inspect quality gates, issues, code coverage, and fix recommendations in real time.")}
        </p>
        <div className="mt-1 flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadComponents()}
            className="a8s-btn-glass h-9 px-3.5 text-xs font-semibold"
          >
            <RefreshCw size={13} />{" "}{t("Retry")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {!selectedComponent ? (
        <>
          <div className="a8s-glass-card flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--app-border)] p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                <ShieldCheck size={20} />
              </div>
              <div>
                <h2 className="text-sm font-semibold tracking-tight text-content">
                  {t("Code Quality")}
                </h2>
                <p className="text-xs text-muted">
                  {t("Real-time static analysis, quality gates, and remediation guidance for")}{" "}
                  <strong className="text-content">{projectName}</strong>.
                </p>
              </div>
            </div>
          </div>

          <CodeQualityServicesList
            projectName={projectName}
            components={components}
            loading={loading}
            onRefresh={() => void loadComponents()}
            onSelectComponent={handleSelectFromList}
          />
        </>
      ) : (
        <CodeQualityDetailView
          projectId={projectId}
          components={components}
          selectedComponent={selectedComponent}
          activeTab={activeTab}
          initialIntent={pendingIntent}
          initialIssueKey={activeIssueKey}
          onBackToList={() => {
            setSelectedKey(null);
            setActiveIssueKey(null);
            setPendingIntent(null);
          }}
          onSelectComponent={(key) => {
            setSelectedKey(key);
            setActiveIssueKey(null);
          }}
          onChangeTab={(tab) => {
            setActiveTab(tab);
            if (tab !== "issues") setActiveIssueKey(null);
          }}
          onSelectIssueKey={setActiveIssueKey}
        />
      )}
    </div>
  );
}
