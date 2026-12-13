"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  ArrowLeft,
  BarChart3,
  Bug,
  Check,
  Code2,
  Copy,
  GitBranch,
  Info,
  LayoutDashboard,
  RefreshCw,
  ShieldAlert,
  X,
} from "lucide-react";
import { fetchCodeQualityInfo } from "./api";
import { QualityGateBadge, formatLoc, formatRelativeTime, resolveMetric } from "./QualityBadges";
import { ActivityTab } from "./tabs/ActivityTab";
import { CodeTab } from "./tabs/CodeTab";
import { HotspotsTab } from "./tabs/HotspotsTab";
import { IssuesTab } from "./tabs/IssuesTab";
import { MeasuresTab } from "./tabs/MeasuresTab";
import { OverviewTab } from "./tabs/OverviewTab";
import type {
  CodeQualityComponentSummary,
  CodeQualityDetailTabId,
  DrilldownIntent,
} from "./types";

const DETAIL_TABS: Array<{
  id: CodeQualityDetailTabId;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "issues", label: "Issues", icon: Bug },
  { id: "hotspots", label: "Security Hotspots", icon: ShieldAlert },
  { id: "code", label: "Code", icon: Code2 },
  { id: "measures", label: "Measures", icon: BarChart3 },
  { id: "activity", label: "Activity", icon: Activity },
];

export function CodeQualityDetailView({
  projectId,
  components,
  selectedComponent,
  activeTab,
  initialIntent,
  initialIssueKey,
  onBackToList,
  onSelectComponent,
  onChangeTab,
  onSelectIssueKey,
}: {
  projectId: string;
  components: CodeQualityComponentSummary[];
  selectedComponent: CodeQualityComponentSummary;
  activeTab: CodeQualityDetailTabId;
  initialIntent?: DrilldownIntent | null;
  initialIssueKey?: string | null;
  onBackToList: () => void;
  onSelectComponent: (componentKey: string) => void;
  onChangeTab: (tab: CodeQualityDetailTabId) => void;
  onSelectIssueKey?: (issueKey: string | null) => void;
}) {
  const [refreshTick, setRefreshTick] = useState(0);
  const [issueFilters, setIssueFilters] = useState<Record<string, string>>(
    initialIntent?.issueFilters || {},
  );
  const [measureDomain, setMeasureDomain] = useState<string | null>(
    initialIntent?.measureDomain || null,
  );
  const [measureMetric, setMeasureMetric] = useState<string | null>(
    initialIntent?.measureMetric || null,
  );
  const [codeFileKey, setCodeFileKey] = useState<string | null>(
    initialIntent?.fileKey || null,
  );

  const [infoOpen, setInfoOpen] = useState(false);
  const [infoData, setInfoData] = useState<Record<string, unknown> | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);

  useEffect(() => {
    if (!infoOpen) return;
    let active = true;
    void fetchCodeQualityInfo(projectId, selectedComponent.key).then((res) => {
      if (active) setInfoData(res);
    });
    return () => {
      active = false;
    };
  }, [infoOpen, projectId, selectedComponent.key]);

  const handleDrilldown = (intent: DrilldownIntent) => {
    if (intent.issueFilters) setIssueFilters(intent.issueFilters);
    if (intent.measureDomain !== undefined) setMeasureDomain(intent.measureDomain || null);
    if (intent.measureMetric !== undefined) setMeasureMetric(intent.measureMetric || null);
    if (intent.fileKey !== undefined) setCodeFileKey(intent.fileKey || null);
    onChangeTab(intent.tab);
  };

  const ncloc = resolveMetric(selectedComponent.measures, "ncloc") ?? "0";
  const qgStatus = resolveMetric(selectedComponent.measures, "alert_status");
  const totalOpenIssues =
    Number(resolveMetric(selectedComponent.measures, "software_quality_security_issues", "vulnerabilities") || 0) +
    Number(resolveMetric(selectedComponent.measures, "software_quality_reliability_issues", "bugs") || 0) +
    Number(resolveMetric(selectedComponent.measures, "software_quality_maintainability_issues", "code_smells") || 0);
  const hotspotsCount = Number(resolveMetric(selectedComponent.measures, "security_hotspots") || 0);

  return (
    <div className="space-y-4">
      {/* Top Service Context Header (Sticky) */}
      <div className="a8s-glass-card sticky top-0 z-20 rounded-2xl border border-[var(--app-border)] bg-white/92 p-4 shadow-sm backdrop-blur-md dark:bg-[#0f172a]/92">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {components.length > 1 ? (
              <button
                type="button"
                onClick={onBackToList}
                className="a8s-btn-glass h-8.5 px-3 text-xs font-semibold"
              >
                <ArrowLeft size={13} /> All Services
              </button>
            ) : null}

            {/* Service Switcher Dropdown */}
            {components.length > 1 ? (
              <select
                value={selectedComponent.key}
                onChange={(e) => onSelectComponent(e.target.value)}
                className="h-8.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3 text-xs font-bold text-content outline-none focus:border-primary/50"
              >
                {components.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.name}
                  </option>
                ))}
              </select>
            ) : (
              <span className="text-sm font-extrabold text-content">
                {selectedComponent.name}
              </span>
            )}

            <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--app-border)] bg-[var(--app-surface-subtle)] px-2.5 py-1 text-xs font-semibold text-content">
              <GitBranch size={12} className="text-primary" /> main
            </span>

            <QualityGateBadge status={qgStatus} />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs text-muted">
            <span>
              <strong className="text-content">{formatLoc(ncloc)}</strong> Lines of Code
            </span>
            <span>·</span>
            <span>{formatRelativeTime(selectedComponent.lastAnalysisDate)}</span>

            <button
              type="button"
              onClick={() => setInfoOpen(true)}
              className="a8s-btn-glass h-8 px-2.5 text-xs font-semibold"
            >
              <Info size={13} /> Project Info
            </button>

            <button
              type="button"
              onClick={() => setRefreshTick((t) => t + 1)}
              className="a8s-btn-glass h-8 px-2.5 text-xs font-semibold"
            >
              <RefreshCw size={13} /> Refresh
            </button>
          </div>
        </div>

        {/* 6 Inner Navigation Sub-Tabs */}
        <div className="mt-4 flex flex-wrap gap-1 border-t border-[var(--app-border)] pt-3">
          {DETAIL_TABS.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onChangeTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  active
                    ? "bg-primary text-white shadow-sm"
                    : "text-muted hover:bg-[var(--app-surface-subtle)] hover:text-content"
                }`}
              >
                <Icon size={14} />
                <span>{t.label}</span>
                {t.id === "issues" && totalOpenIssues > 0 ? (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-[var(--app-surface-subtle)] text-muted"
                    }`}
                  >
                    {totalOpenIssues}
                  </span>
                ) : null}
                {t.id === "hotspots" && hotspotsCount > 0 ? (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                    }`}
                  >
                    {hotspotsCount}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Sub-Tab Body */}
      {activeTab === "overview" ? (
        <OverviewTab
          projectId={projectId}
          componentKey={selectedComponent.key}
          refreshTick={refreshTick}
          onNavigate={handleDrilldown}
        />
      ) : activeTab === "issues" ? (
        <IssuesTab
          projectId={projectId}
          componentKey={selectedComponent.key}
          initialFilters={issueFilters}
          initialIssueKey={initialIssueKey}
          refreshTick={refreshTick}
          onSelectIssueKey={onSelectIssueKey}
        />
      ) : activeTab === "hotspots" ? (
        <HotspotsTab
          projectId={projectId}
          componentKey={selectedComponent.key}
          refreshTick={refreshTick}
        />
      ) : activeTab === "code" ? (
        <CodeTab
          projectId={projectId}
          componentKey={selectedComponent.key}
          initialFileKey={codeFileKey}
          refreshTick={refreshTick}
        />
      ) : activeTab === "measures" ? (
        <MeasuresTab
          projectId={projectId}
          componentKey={selectedComponent.key}
          initialDomain={measureDomain}
          initialMetric={measureMetric}
          refreshTick={refreshTick}
          onNavigate={handleDrilldown}
        />
      ) : (
        <ActivityTab
          projectId={projectId}
          componentKey={selectedComponent.key}
          refreshTick={refreshTick}
        />
      )}

      {/* Project Information Modal */}
      {infoOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm"
          onClick={() => setInfoOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-[var(--app-border)] bg-white p-5 shadow-2xl dark:bg-[#0f172a]"
          >
            <div className="flex items-center justify-between border-b border-[var(--app-border)] pb-3">
              <h3 className="text-sm font-bold text-content">Service Quality Information</h3>
              <button
                type="button"
                onClick={() => setInfoOpen(false)}
                className="text-muted hover:text-content"
              >
                <X size={16} />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs">
              <div className="flex justify-between">
                <span className="text-muted">Component Name</span>
                <span className="font-bold text-content">{selectedComponent.name}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted">Component Key</span>
                <span className="inline-flex items-center gap-1.5 font-mono text-content">
                  <span className="max-w-[260px] truncate">{selectedComponent.key}</span>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard.writeText(selectedComponent.key);
                      setCopiedKey(true);
                      window.setTimeout(() => setCopiedKey(false), 1500);
                    }}
                    className="rounded-md border border-[var(--app-border)] p-1 text-muted hover:text-content"
                    title="Copy component key"
                  >
                    {copiedKey ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                  </button>
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Lines of Code</span>
                <span className="font-bold text-content">{formatLoc(ncloc)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Quality Gate</span>
                <span className="font-bold text-content">
                  {String(
                    ((infoData?.qualityGate as Record<string, unknown> | undefined)?.name) ||
                      "Platform Default",
                  )}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Last Analysis</span>
                <span className="font-semibold text-content">
                  {formatRelativeTime(selectedComponent.lastAnalysisDate)}
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
