"use client";

import { useEffect, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  FileCode2,
  LoaderCircle,
  MessageSquare,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Wrench,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  fetchSecurityFindingDetail,
  mutateAcceptRisk,
  mutateAddFindingNote,
  mutateTriageFinding,
} from "../api";
import {
  FindingStatusPill,
  SeverityPill,
  SlaPill,
} from "../SecurityBadges";
import type { SecurityFinding, SecurityFindingsResponse } from "../types";

const SEVERITY_ORDER = ["Critical", "High", "Medium", "Low", "Info"];
const STATUS_OPTIONS = [
  { key: "ACTIVE", label: "Active" },
  { key: "VERIFIED", label: "Verified" },
  { key: "MITIGATED", label: "Mitigated" },
  { key: "FALSE_POSITIVE", label: "False Positive" },
  { key: "RISK_ACCEPTED", label: "Risk Accepted" },
];

export function VulnerabilitiesTab({
  projectId,
  productName,
  fallbackProjectName,
  data,
  loading,
  severity,
  status,
  service,
  slaBreached,
  hasFix,
  query,
  page,
  onChangeFilter,
  onRefresh,
}: {
  projectId: string;
  productName: string;
  fallbackProjectName: string;
  data: SecurityFindingsResponse | null;
  loading: boolean;
  severity: string;
  status: string;
  service: string;
  slaBreached: boolean;
  hasFix: boolean;
  query: string;
  page: number;
  onChangeFilter: (patch: {
    severity?: string;
    status?: string;
    service?: string;
    slaBreached?: boolean;
    hasFix?: boolean;
    query?: string;
    page?: number;
  }) => void;
  onRefresh: () => void;
}) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<SecurityFinding | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [inspectorTab, setInspectorTab] = useState<"details" | "component" | "notes">("details");
  const [busyAction, setBusyAction] = useState(false);

  // Risk acceptance form state
  const [riskOpen, setRiskOpen] = useState(false);
  const [riskJustification, setRiskJustification] = useState("");
  const [riskDays, setRiskDays] = useState(30);

  // Note form state
  const [noteText, setNoteText] = useState("");

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return;
    }
    let active = true;
    setDetailLoading(true);
    fetchSecurityFindingDetail(projectId, selectedId, productName, fallbackProjectName)
      .then((res) => {
        if (active) setDetail(res);
      })
      .catch((err) => {
        if (active) toast.error(err instanceof Error ? err.message : "Failed to load finding details.");
      })
      .finally(() => {
        if (active) setDetailLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedId, projectId, productName, fallbackProjectName]);

  const handleTriage = async (
    triageAction: "verify" | "mitigate" | "false_positive" | "reopen",
  ) => {
    if (!detail || busyAction) return;
    setBusyAction(true);
    try {
      const updated = await mutateTriageFinding(projectId, {
        findingId: detail.id,
        productName,
        fallbackProjectName,
        triageAction,
      });
      setDetail(updated);
      toast.success(`Finding marked as ${triageAction.replace("_", " ")}.`);
      onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update finding.");
    } finally {
      setBusyAction(false);
    }
  };

  const handleAcceptRisk = async () => {
    if (!detail || busyAction) return;
    if (!riskJustification.trim()) {
      toast.error("Please enter a justification for accepting this risk.");
      return;
    }
    setBusyAction(true);
    try {
      const updated = await mutateAcceptRisk(projectId, {
        findingId: detail.id,
        productName,
        fallbackProjectName,
        justification: riskJustification.trim(),
        expirationDays: riskDays,
      });
      setDetail(updated);
      setRiskOpen(false);
      setRiskJustification("");
      toast.success(`Risk accepted for ${riskDays} days.`);
      onRefresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to accept risk.");
    } finally {
      setBusyAction(false);
    }
  };

  const handleAddNote = async () => {
    if (!detail || !noteText.trim() || busyAction) return;
    setBusyAction(true);
    try {
      const updated = await mutateAddFindingNote(projectId, {
        findingId: detail.id,
        productName,
        fallbackProjectName,
        text: noteText.trim(),
      });
      setDetail(updated);
      setNoteText("");
      toast.success("Audit note added.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add note.");
    } finally {
      setBusyAction(false);
    }
  };

  const findings = data?.findings ?? [];
  const total = data?.total ?? 0;
  const pageSize = data?.pageSize ?? 25;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const facets = data?.facets;

  const hasActiveFilters = Boolean(
    severity || status || service || slaBreached || hasFix || query.trim(),
  );

  const severityAccent = (sev: string) => {
    if (sev === "Critical") return "border-l-rose-500";
    if (sev === "High") return "border-l-orange-500";
    if (sev === "Medium") return "border-l-amber-400";
    if (sev === "Low") return "border-l-sky-400";
    return "border-l-slate-400";
  };

  return (
    <div className="grid w-full min-w-0 grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Left Sticky Facet Sidebar */}
      <aside className="min-w-0 lg:col-span-3">
        <div className="sticky top-24 grid gap-4 rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-(--dashboard-muted)">
              Filters
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() =>
                  onChangeFilter({
                    severity: "",
                    status: "",
                    service: "",
                    slaBreached: false,
                    hasFix: false,
                    query: "",
                    page: 1,
                  })
                }
                className="text-xs font-medium text-rose-600 hover:underline dark:text-rose-400"
              >
                Clear All
              </button>
            )}
          </div>

          {/* Quick Flags */}
          <div className="grid gap-2 border-b border-(--dashboard-border-soft) pb-3 text-xs">
            <label className="flex cursor-pointer items-center justify-between gap-2 text-(--dashboard-text)">
              <span>SLA Breached Only</span>
              <input
                type="checkbox"
                checked={slaBreached}
                onChange={(e) => onChangeFilter({ slaBreached: e.target.checked, page: 1 })}
                className="h-3.5 w-3.5 accent-(--dashboard-accent)"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between gap-2 text-(--dashboard-text)">
              <span>Fix Version Available</span>
              <input
                type="checkbox"
                checked={hasFix}
                onChange={(e) => onChangeFilter({ hasFix: e.target.checked, page: 1 })}
                className="h-3.5 w-3.5 accent-(--dashboard-accent)"
              />
            </label>
          </div>

          {/* Severity Facet */}
          <div className="grid gap-1 border-b border-(--dashboard-border-soft) pb-3">
            <div className="mb-1 text-xs font-semibold text-(--dashboard-text)">Severity</div>
            {SEVERITY_ORDER.map((sev) => {
              const count = facets?.severities?.[sev] ?? 0;
              const active = severity.toLowerCase() === sev.toLowerCase();
              return (
                <button
                  key={sev}
                  type="button"
                  onClick={() => onChangeFilter({ severity: active ? "" : sev, page: 1 })}
                  className={`flex items-center justify-between rounded-lg px-2 py-1.5 text-xs transition ${
                    active
                      ? "bg-(--dashboard-accent-soft) font-semibold text-(--dashboard-accent)"
                      : "text-(--dashboard-text) hover:bg-(--dashboard-panel-soft)"
                  }`}
                >
                  <span>{sev}</span>
                  <span className="text-[11px] text-(--dashboard-muted)">{count}</span>
                </button>
              );
            })}
          </div>

          {/* Status Facet */}
          <div className="grid gap-1 border-b border-(--dashboard-border-soft) pb-3">
            <div className="mb-1 text-xs font-semibold text-(--dashboard-text)">Status</div>
            {STATUS_OPTIONS.map((opt) => {
              const count = facets?.statuses?.[opt.key] ?? 0;
              const active = status.toUpperCase() === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => onChangeFilter({ status: active ? "" : opt.key, page: 1 })}
                  className={`flex items-center justify-between rounded-lg px-2 py-1.5 text-xs transition ${
                    active
                      ? "bg-(--dashboard-accent-soft) font-semibold text-(--dashboard-accent)"
                      : "text-(--dashboard-text) hover:bg-(--dashboard-panel-soft)"
                  }`}
                >
                  <span>{opt.label}</span>
                  <span className="text-[11px] text-(--dashboard-muted)">{count}</span>
                </button>
              );
            })}
          </div>

          {/* Service Facet */}
          {facets?.services && Object.keys(facets.services).length > 0 && (
            <div className="grid gap-1">
              <div className="mb-1 text-xs font-semibold text-(--dashboard-text)">Service</div>
              {Object.entries(facets.services).map(([svc, count]) => {
                const active = service.toLowerCase() === svc.toLowerCase();
                return (
                  <button
                    key={svc}
                    type="button"
                    onClick={() => onChangeFilter({ service: active ? "" : svc, page: 1 })}
                    className={`flex items-center justify-between rounded-lg px-2 py-1.5 text-xs transition ${
                      active
                        ? "bg-(--dashboard-accent-soft) font-semibold text-(--dashboard-accent)"
                        : "text-(--dashboard-text) hover:bg-(--dashboard-panel-soft)"
                    }`}
                  >
                    <span className="truncate pr-2">{svc}</span>
                    <span className="text-[11px] text-(--dashboard-muted)">{count}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </aside>

      {/* Main Findings List + Inspector */}
      <div className="grid min-w-0 gap-3 lg:col-span-9">
        {/* Search & Count Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) p-3.5 shadow-sm">
          <div className="relative min-w-60 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-(--dashboard-muted)" />
            <input
              type="text"
              value={query}
              onChange={(e) => onChangeFilter({ query: e.target.value, page: 1 })}
              placeholder="Search CVE, package, title, or file path..."
              className="w-full rounded-xl border border-(--dashboard-border) bg-(--dashboard-panel-soft) py-2 pl-9 pr-3 text-xs text-(--dashboard-text) outline-none focus:border-(--dashboard-accent)"
            />
          </div>
          <div className="text-xs font-medium text-(--dashboard-muted)">
            {total} finding{total === 1 ? "" : "s"}
          </div>
        </div>

        {/* Finding Rows */}
        {loading ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) py-12 text-xs text-(--dashboard-muted)">
            <LoaderCircle className="h-4 w-4 animate-spin" />
            Loading security findings...
          </div>
        ) : findings.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) py-12 text-center">
            <ShieldCheck className="h-8 w-8 text-emerald-500" />
            <p className="text-sm font-medium text-(--dashboard-text)">
              No vulnerabilities match the current filters
            </p>
            <p className="text-xs text-(--dashboard-muted)">
              Try clearing filters or deploy a service to generate new security scan findings.
            </p>
          </div>
        ) : (
          <div className="grid min-w-0 gap-2.5">
            {findings.map((finding) => {
              const isSelected = selectedId === finding.id;
              return (
                <div
                  key={finding.id}
                  className={`min-w-0 overflow-hidden rounded-2xl border border-l-4 transition ${severityAccent(finding.severity)} ${
                    isSelected
                      ? "border-(--dashboard-accent) bg-(--dashboard-panel)"
                      : "border-(--dashboard-border) bg-(--dashboard-panel) hover:border-(--dashboard-accent)/60"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedId(isSelected ? null : finding.id)}
                    className="flex w-full min-w-0 flex-col gap-2 p-4 text-left"
                  >
                    <div className="flex w-full min-w-0 flex-wrap items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <SeverityPill severity={finding.severity} />
                        <FindingStatusPill status={finding.status} />
                        {finding.cve && (
                          <span className="rounded-md border border-(--dashboard-border) bg-(--dashboard-panel-soft) px-1.5 py-0.5 font-mono text-[11px] font-semibold text-(--dashboard-text)">
                            {finding.cve}
                          </span>
                        )}
                        {finding.cvssv3Score !== null && finding.cvssv3Score !== undefined && (
                          <span className="text-[11px] font-semibold text-(--dashboard-muted)">
                            CVSS {finding.cvssv3Score}
                          </span>
                        )}
                        <SlaPill
                          daysRemaining={finding.slaDaysRemaining}
                          breached={finding.slaBreached}
                        />
                      </div>
                      <span className="max-w-full shrink-0 truncate rounded-md bg-(--dashboard-panel-soft) px-2 py-0.5 text-[11px] font-medium text-(--dashboard-muted)">
                        {finding.serviceName}
                      </span>
                    </div>

                    <div className="break-words text-sm font-semibold text-(--dashboard-text)">
                      {finding.title}
                    </div>

                    <div className="flex w-full min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-(--dashboard-muted)">
                      {finding.componentName && (
                        <span className="inline-flex max-w-full items-center gap-1 break-all font-mono">
                          <span>
                            {finding.componentName}@{finding.componentVersion || "—"}
                          </span>
                          {finding.fixVersion && (
                            <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-emerald-600 dark:text-emerald-400">
                              <ArrowRight className="h-3 w-3" />
                              {finding.fixVersion}
                            </span>
                          )}
                        </span>
                      )}
                      {finding.filePath && (
                        <span
                          title={finding.filePath}
                          className="flex min-w-0 max-w-full items-center gap-1 font-mono text-[11px]"
                        >
                          <FileCode2 className="h-3 w-3 shrink-0" />
                          <span className="min-w-0 truncate">{finding.filePath}</span>
                        </span>
                      )}
                    </div>
                  </button>

                  {/* Inline Finding Inspector */}
                  {isSelected && (
                    <div className="border-t border-(--dashboard-border-soft) bg-(--dashboard-panel-soft)/60 p-4">
                      {detailLoading || !detail ? (
                        <div className="flex items-center gap-2 py-4 text-xs text-(--dashboard-muted)">
                          <LoaderCircle className="h-4 w-4 animate-spin" />
                          Loading full vulnerability details...
                        </div>
                      ) : (
                        <div className="grid gap-4">
                          {/* Triage Action Bar */}
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-(--dashboard-border-soft) pb-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                disabled={busyAction}
                                onClick={() => void handleTriage("verify")}
                                className="inline-flex items-center gap-1 rounded-lg border border-(--dashboard-border) bg-(--dashboard-panel) px-2.5 py-1.5 text-xs font-medium text-(--dashboard-text) hover:border-orange-500 disabled:opacity-50"
                              >
                                <ShieldAlert className="h-3.5 w-3.5 text-orange-500" />
                                Verify
                              </button>
                              <button
                                type="button"
                                disabled={busyAction}
                                onClick={() => void handleTriage("mitigate")}
                                className="inline-flex items-center gap-1 rounded-lg border border-(--dashboard-border) bg-(--dashboard-panel) px-2.5 py-1.5 text-xs font-medium text-(--dashboard-text) hover:border-emerald-500 disabled:opacity-50"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                                Mark Mitigated
                              </button>
                              <button
                                type="button"
                                disabled={busyAction}
                                onClick={() => void handleTriage("false_positive")}
                                className="inline-flex items-center gap-1 rounded-lg border border-(--dashboard-border) bg-(--dashboard-panel) px-2.5 py-1.5 text-xs font-medium text-(--dashboard-text) hover:border-slate-500 disabled:opacity-50"
                              >
                                <ShieldOff className="h-3.5 w-3.5 text-slate-500" />
                                False Positive
                              </button>
                              <button
                                type="button"
                                disabled={busyAction}
                                onClick={() => setRiskOpen((prev) => !prev)}
                                className="inline-flex items-center gap-1 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-500/20 dark:text-amber-300 disabled:opacity-50"
                              >
                                Accept Risk
                              </button>
                              {!detail.active && (
                                <button
                                  type="button"
                                  disabled={busyAction}
                                  onClick={() => void handleTriage("reopen")}
                                  className="inline-flex items-center gap-1 rounded-lg border border-(--dashboard-border) bg-(--dashboard-panel) px-2.5 py-1.5 text-xs font-medium text-(--dashboard-text) hover:border-rose-500 disabled:opacity-50"
                                >
                                  Reopen
                                </button>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() => setSelectedId(null)}
                              className="rounded-lg p-1 text-(--dashboard-muted) hover:bg-(--dashboard-panel)"
                              aria-label="Close inspector"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>

                          {/* Risk Acceptance Drawer */}
                          {riskOpen && (
                            <div className="grid gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3">
                              <div className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                                Formal Risk Acceptance (Auto-reopens upon expiration)
                              </div>
                              <textarea
                                rows={2}
                                value={riskJustification}
                                onChange={(e) => setRiskJustification(e.target.value)}
                                placeholder="Explain why this vulnerability is temporarily accepted (e.g., mitigated by network policy, waiting for upstream patch)..."
                                className="w-full rounded-lg border border-(--dashboard-border) bg-(--dashboard-panel) p-2 text-xs text-(--dashboard-text) outline-none focus:border-amber-500"
                              />
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <label className="flex items-center gap-2 text-xs text-(--dashboard-text)">
                                  <span>Expires in:</span>
                                  <select
                                    value={riskDays}
                                    onChange={(e) => setRiskDays(Number(e.target.value))}
                                    className="rounded-lg border border-(--dashboard-border) bg-(--dashboard-panel) px-2 py-1 text-xs"
                                  >
                                    <option value={7}>7 days</option>
                                    <option value={30}>30 days</option>
                                    <option value={60}>60 days</option>
                                    <option value={90}>90 days</option>
                                  </select>
                                </label>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setRiskOpen(false)}
                                    className="rounded-lg px-2.5 py-1 text-xs text-(--dashboard-muted) hover:underline"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busyAction}
                                    onClick={() => void handleAcceptRisk()}
                                    className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                                  >
                                    Confirm Risk Acceptance
                                  </button>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Inspector Sub-tabs */}
                          <div className="flex items-center gap-2 border-b border-(--dashboard-border-soft) pb-2 text-xs">
                            {(
                              [
                                { id: "details", label: "Details & Remediation" },
                                { id: "component", label: "Affected Component" },
                                {
                                  id: "notes",
                                  label: `Audit Notes (${detail.notes?.length ?? 0})`,
                                },
                              ] as const
                            ).map((t) => (
                              <button
                                key={t.id}
                                type="button"
                                onClick={() => setInspectorTab(t.id)}
                                className={`rounded-lg px-2.5 py-1 font-medium transition ${
                                  inspectorTab === t.id
                                    ? "bg-(--dashboard-accent) text-white"
                                    : "text-(--dashboard-muted) hover:text-(--dashboard-text)"
                                }`}
                              >
                                {t.label}
                              </button>
                            ))}
                          </div>

                          {inspectorTab === "details" && (
                            <div className="grid gap-3 text-xs">
                              {detail.fixVersion && (
                                <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-emerald-800 dark:text-emerald-200">
                                  <Wrench className="h-4 w-4 shrink-0" />
                                  <span>
                                    Recommended Fix: Upgrade{" "}
                                    <code className="font-mono font-semibold">
                                      {detail.componentName}
                                    </code>{" "}
                                    to{" "}
                                    <code className="font-mono font-semibold">
                                      {detail.fixVersion}
                                    </code>
                                  </span>
                                </div>
                              )}
                              {detail.description && (
                                <div className="grid gap-1">
                                  <div className="font-semibold text-(--dashboard-text)">
                                    Description
                                  </div>
                                  <pre className="whitespace-pre-wrap rounded-xl border border-(--dashboard-border-soft) bg-(--dashboard-panel) p-3 font-sans text-xs leading-relaxed text-(--dashboard-text)">
                                    {detail.description}
                                  </pre>
                                </div>
                              )}
                              {detail.mitigation && (
                                <div className="grid gap-1">
                                  <div className="font-semibold text-(--dashboard-text)">
                                    Remediation Guidance
                                  </div>
                                  <pre className="whitespace-pre-wrap rounded-xl border border-(--dashboard-border-soft) bg-(--dashboard-panel) p-3 font-sans text-xs leading-relaxed text-(--dashboard-text)">
                                    {detail.mitigation}
                                  </pre>
                                </div>
                              )}
                            </div>
                          )}

                          {inspectorTab === "component" && (
                            <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                              <div className="rounded-xl border border-(--dashboard-border-soft) bg-(--dashboard-panel) p-3">
                                <div className="text-[11px] text-(--dashboard-muted)">Package</div>
                                <div className="mt-0.5 font-mono font-semibold text-(--dashboard-text)">
                                  {detail.componentName || "—"}
                                </div>
                              </div>
                              <div className="rounded-xl border border-(--dashboard-border-soft) bg-(--dashboard-panel) p-3">
                                <div className="text-[11px] text-(--dashboard-muted)">
                                  Installed Version
                                </div>
                                <div className="mt-0.5 font-mono font-semibold text-(--dashboard-text)">
                                  {detail.componentVersion || "—"}
                                </div>
                              </div>
                              <div className="rounded-xl border border-(--dashboard-border-soft) bg-(--dashboard-panel) p-3">
                                <div className="text-[11px] text-(--dashboard-muted)">
                                  CVSS v3 Vector
                                </div>
                                <div className="mt-0.5 break-all font-mono text-[11px] text-(--dashboard-text)">
                                  {detail.cvssv3 || "—"}
                                </div>
                              </div>
                              <div className="rounded-xl border border-(--dashboard-border-soft) bg-(--dashboard-panel) p-3">
                                <div className="text-[11px] text-(--dashboard-muted)">
                                  File / Artifact Path
                                </div>
                                <div className="mt-0.5 break-all font-mono text-[11px] text-(--dashboard-text)">
                                  {detail.filePath || "—"}
                                </div>
                              </div>
                            </div>
                          )}

                          {inspectorTab === "notes" && (
                            <div className="grid gap-3 text-xs">
                              <div className="flex gap-2">
                                <input
                                  type="text"
                                  value={noteText}
                                  onChange={(e) => setNoteText(e.target.value)}
                                  placeholder="Add an audit comment or triage note..."
                                  className="flex-1 rounded-xl border border-(--dashboard-border) bg-(--dashboard-panel) px-3 py-2 text-xs text-(--dashboard-text) outline-none focus:border-(--dashboard-accent)"
                                />
                                <button
                                  type="button"
                                  disabled={busyAction || !noteText.trim()}
                                  onClick={() => void handleAddNote()}
                                  className="inline-flex items-center gap-1 rounded-xl bg-(--dashboard-accent) px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                                >
                                  <MessageSquare className="h-3.5 w-3.5" />
                                  Add Note
                                </button>
                              </div>
                              {(detail.notes?.length ?? 0) === 0 ? (
                                <p className="text-(--dashboard-muted)">No audit notes yet.</p>
                              ) : (
                                <div className="grid gap-2">
                                  {detail.notes?.map((note) => (
                                    <div
                                      key={note.id}
                                      className="rounded-xl border border-(--dashboard-border-soft) bg-(--dashboard-panel) p-3"
                                    >
                                      <div className="flex items-center justify-between text-[11px] text-(--dashboard-muted)">
                                        <span className="font-semibold text-(--dashboard-text)">
                                          {note.author}
                                        </span>
                                        <span>{note.date}</span>
                                      </div>
                                      <p className="mt-1 text-(--dashboard-text)">{note.entry}</p>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) px-4 py-2.5 text-xs">
            <span className="text-(--dashboard-muted)">
              Page {page} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => onChangeFilter({ page: page - 1 })}
                className="rounded-lg border border-(--dashboard-border) px-2.5 py-1 font-medium text-(--dashboard-text) disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => onChangeFilter({ page: page + 1 })}
                className="rounded-lg border border-(--dashboard-border) px-2.5 py-1 font-medium text-(--dashboard-text) disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
