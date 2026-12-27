"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  FileCode2,
  Folder,
  LoaderCircle,
  MessageSquarePlus,
  Search,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  fetchCodeQualityIssues,
  fetchCodeQualityRule,
  fetchCodeQualitySource,
  fetchIssueChangelog,
  postCodeQualityMutation,
} from "../api";
import {
  SeverityPill,
  formatLanguageLabel,
  formatMinutesToEffort,
  formatRelativeTime,
} from "../QualityBadges";
import type {
  CodeQualityIssue,
  IssueFacet,
  IssuesSearchResponse,
  RuleDetailsResponse,
  SourceLine,
} from "../types";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { translateNow } from "@/lib/i18n/dashboardCopy";

function getFacetValues(facets: IssueFacet[] | undefined, prop: string) {
  return facets?.find((f) => f.property === prop)?.values || [];
}

function downloadBlob(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function CollapsibleFacet({
  title,
  activeCount = 0,
  onClear,
  defaultOpen = true,
  children,
}: {
  title: string;
  activeCount?: number;
  onClear?: () => void;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const { t: translate } = useDashboardI18n();
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-[var(--app-border)] py-2.5 last:border-b-0">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setOpen((p) => !p)}
          className="flex flex-1 items-center gap-1.5 text-left text-xs font-semibold text-content"
        >
          {open ? <ChevronDown size={13} className="text-muted" /> : <ChevronRight size={13} className="text-muted" />}
          <span>{translate(title)}</span>
        </button>
        {activeCount > 0 ? (
          <div className="flex items-center gap-1">
            <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary/15 px-1 text-[11px] font-semibold text-primary">
              {activeCount}
            </span>
            {onClear ? (
              <button
                type="button"
                onClick={onClear}
                className="text-muted hover:text-rose-500"
                title={translate("Clear")}
              >
                <X size={12} />
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
      {open ? <div className="mt-2 space-y-1">{children}</div> : null}
    </div>
  );
}

export function IssuesTab({
  projectId,
  componentKey,
  initialFilters,
  initialIssueKey,
  refreshTick,
  onSelectIssueKey,
}: {
  projectId: string;
  componentKey: string;
  initialFilters?: Record<string, string>;
  initialIssueKey?: string | null;
  refreshTick: number;
  onSelectIssueKey?: (issueKey: string | null) => void;
}) {
  const { t: translate } = useDashboardI18n();
  const [filters, setFilters] = useState<Record<string, string>>(() => ({
    issueStatuses: "OPEN,CONFIRMED",
    ...(initialFilters || {}),
  }));
  const [myIssuesOnly, setMyIssuesOnly] = useState(false);
  const [datePreset, setDatePreset] = useState<"all" | "week" | "month" | "year">("all");
  const [facetSearch, setFacetSearch] = useState<Record<string, string>>({});
  const [openSecStandard, setOpenSecStandard] = useState<string | null>(null);

  const [data, setData] = useState<IssuesSearchResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkTransition, setBulkTransition] = useState("confirm");
  const [bulkTags, setBulkTags] = useState("");
  const [exportOpen, setExportOpen] = useState(false);

  const [focusedIssueKey, setFocusedIssueKey] = useState<string | null>(initialIssueKey || null);
  const [activeLocationIdx, setActiveLocationIdx] = useState(0);
  const [inspectorTab, setInspectorTab] = useState<"where" | "why" | "fix" | "activity">("where");
  const [sourceLines, setSourceLines] = useState<SourceLine[]>([]);
  const [loadingSource, setLoadingSource] = useState(false);
  const [ruleDetail, setRuleDetail] = useState<RuleDetailsResponse["rule"] | null>(null);
  const [changelog, setChangelog] = useState<Array<Record<string, unknown>>>([]);
  const [commentText, setCommentText] = useState("");
  const [mutating, setMutating] = useState(false);

  useEffect(() => {
    if (initialFilters && Object.keys(initialFilters).length > 0) {
      setFilters((prev) => ({ ...prev, ...initialFilters }));
    }
  }, [initialFilters]);

  const loadIssues = async () => {
    setLoading(true);
    const query: Record<string, string> = { ...filters };
    if (myIssuesOnly) {
      query.assignees = "__me__";
    }
    const res = await fetchCodeQualityIssues(projectId, componentKey, query);
    setData(res);
    setLoading(false);
  };

  useEffect(() => {
    void loadIssues();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, componentKey, JSON.stringify(filters), myIssuesOnly, refreshTick]);

  const issues = useMemo(() => data?.issues || [], [data]);
  const facets = data?.facets || [];
  const rulesMap = useMemo(() => {
    const m = new Map<string, string>();
    (data?.rules || []).forEach((r) => m.set(r.key, r.name));
    return m;
  }, [data]);
  const componentPathMap = useMemo(() => {
    const m = new Map<string, string>();
    (data?.components || []).forEach((c) => m.set(c.key, c.path || c.longName || c.name || c.key));
    return m;
  }, [data]);

  const focusedIssue = useMemo(
    () => issues.find((i) => i.key === focusedIssueKey) || null,
    [issues, focusedIssueKey],
  );

  const focusedLocations = useMemo(() => {
    if (!focusedIssue) return [];
    const locs: Array<{ component: string; startLine: number; endLine: number; startOffset?: number; endOffset?: number; msg: string }> = [];
    (focusedIssue.flows || []).forEach((flow) => {
      (flow.locations || []).forEach((loc) => {
        if (loc.textRange) {
          locs.push({
            component: loc.component || focusedIssue.component,
            startLine: loc.textRange.startLine,
            endLine: loc.textRange.endLine,
            startOffset: loc.textRange.startOffset,
            endOffset: loc.textRange.endOffset,
            msg: loc.msg || "Related location",
          });
        }
      });
    });
    return locs;
  }, [focusedIssue]);

  useEffect(() => {
    onSelectIssueKey?.(focusedIssueKey);
    setActiveLocationIdx(0);
    if (!focusedIssue) {
      setSourceLines([]);
      setRuleDetail(null);
      setChangelog([]);
      return;
    }

    let active = true;
    const targetLoc = focusedLocations[0];
    const targetFile = targetLoc?.component || focusedIssue.component;
    const targetLine = targetLoc?.startLine || focusedIssue.line || focusedIssue.textRange?.startLine || 1;

    setLoadingSource(true);
    void Promise.all([
      fetchCodeQualitySource(projectId, targetFile, Math.max(1, targetLine - 12), targetLine + 18),
      fetchCodeQualityRule(projectId, focusedIssue.rule),
      fetchIssueChangelog(projectId, focusedIssue.key),
    ]).then(([srcRes, ruleRes, logRes]) => {
      if (!active) return;
      setSourceLines(srcRes.sources || []);
      setRuleDetail(ruleRes.rule || null);
      setChangelog(logRes.changelog || []);
      setLoadingSource(false);
    });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusedIssue?.key, projectId]);

  const jumpToLocation = async (idx: number) => {
    if (!focusedIssue || !focusedLocations[idx]) return;
    setActiveLocationIdx(idx);
    const loc = focusedLocations[idx];
    setLoadingSource(true);
    const res = await fetchCodeQualitySource(
      projectId,
      loc.component,
      Math.max(1, loc.startLine - 12),
      loc.startLine + 18,
    );
    setSourceLines(res.sources || []);
    setLoadingSource(false);
  };

  const toggleMultiFilter = (key: string, val: string) => {
    setFilters((prev) => {
      const current = (prev[key] || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const next = current.includes(val)
        ? current.filter((v) => v !== val)
        : [...current, val];
      const copy = { ...prev };
      if (next.length === 0) delete copy[key];
      else copy[key] = next.join(",");
      return copy;
    });
  };

  const isSelectedVal = (key: string, val: string) =>
    (filters[key] || "").split(",").includes(val);

  const clearFilterKey = (key: string) => {
    setFilters((prev) => {
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  };

  const applyDatePreset = (preset: "all" | "week" | "month" | "year") => {
    setDatePreset(preset);
    if (preset === "all") {
      setFilters((prev) => {
        const copy = { ...prev };
        delete copy.createdAfter;
        delete copy.createdBefore;
        return copy;
      });
      return;
    }
    const days = preset === "week" ? 7 : preset === "month" ? 30 : 365;
    const after = new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
    setFilters((prev) => ({ ...prev, createdAfter: after }));
  };

  const handleTransition = async (issueKey: string, transition: string) => {
    setMutating(true);
    const res = await postCodeQualityMutation(projectId, {
      action: "transition",
      issueKey,
      transition,
    });
    setMutating(false);
    if (res.ok) {
      toast.success(translateNow("Issue status updated."));
      void loadIssues();
    } else {
      toast.error(res.message || translateNow("Could not update issue status."));
    }
  };

  const handleAddComment = async () => {
    if (!focusedIssue || !commentText.trim()) return;
    setMutating(true);
    const res = await postCodeQualityMutation(projectId, {
      action: "comment",
      issueKey: focusedIssue.key,
      text: commentText.trim(),
    });
    setMutating(false);
    if (res.ok) {
      setCommentText("");
      toast.success(translateNow("Comment added."));
      void loadIssues();
    } else {
      toast.error(res.message || translateNow("Could not post comment."));
    }
  };

  const handleBulkApply = async () => {
    if (selectedKeys.length === 0) return;
    setMutating(true);
    const res = await postCodeQualityMutation(projectId, {
      action: "bulk-change",
      issueKeys: selectedKeys,
      transition: bulkTransition,
      addTags: bulkTags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    });
    setMutating(false);
    if (res.ok) {
      toast.success(translateNow("Updated {0} issue(s).", [selectedKeys.length]));
      setSelectedKeys([]);
      setBulkOpen(false);
      void loadIssues();
    } else {
      toast.error(res.message || translateNow("Bulk update failed."));
    }
  };

  const handleExport = (format: "csv" | "json") => {
    setExportOpen(false);
    if (format === "json") {
      downloadBlob(`${componentKey}-issues.json`, JSON.stringify(issues, null, 2), "application/json");
      return;
    }
    const header = ["File", "Line", "Rule", "Quality", "Severity", "Status", "Effort", "Message"];
    const rows = issues.map((iss) => [
      componentPathMap.get(iss.component) || iss.component,
      iss.line || iss.textRange?.startLine || "",
      iss.rule,
      iss.impacts?.[0]?.softwareQuality || iss.type || "",
      iss.impacts?.[0]?.severity || iss.severity || "",
      iss.issueStatus || iss.status || "",
      iss.effort || "",
      iss.message,
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    downloadBlob(`${componentKey}-issues.csv`, csv, "text/csv;charset=utf-8");
  };

  const navigateIssue = (delta: number) => {
    if (issues.length === 0) return;
    const idx = issues.findIndex((i) => i.key === focusedIssueKey);
    const nextIdx = idx === -1 ? 0 : Math.max(0, Math.min(issues.length - 1, idx + delta));
    setFocusedIssueKey(issues[nextIdx].key);
  };

  const activeLine =
    focusedLocations[activeLocationIdx]?.startLine ||
    focusedIssue?.line ||
    focusedIssue?.textRange?.startLine ||
    0;

  const whySections = (ruleDetail?.descriptionSections || []).filter(
    (s) => s.key === "root_cause" || s.key === "introduction" || s.key === "default",
  );
  const fixSections = (ruleDetail?.descriptionSections || []).filter(
    (s) => s.key === "how_to_fix" || s.key === "resources",
  );

  return (
    <div className="grid gap-4 lg:grid-cols-[290px_minmax(0,1fr)]">
      {/* Left Column: Either Full Facet Sidebar OR Compact Focused Issue List */}
      {focusedIssue ? (
        <aside className="a8s-glass-card flex max-h-[calc(100vh-16rem)] flex-col rounded-2xl border border-[var(--app-border)] p-3 lg:sticky lg:top-[calc(var(--a8s-bar-h,0px)+160px)]">
          <div className="mb-2.5 flex items-center justify-between border-b border-[var(--app-border)] pb-2">
            <button
              type="button"
              onClick={() => setFocusedIssueKey(null)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              <ArrowLeft size={13} />{" "}{translate("Back to Filters")}
            </button>
            <span className="text-xs font-semibold text-muted">{issues.length}{" "}{translate("issues")}</span>
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto pr-1">
            {issues.map((iss) => {
              const isCurrent = iss.key === focusedIssue.key;
              const filePath = componentPathMap.get(iss.component) || iss.component;
              return (
                <div
                  key={iss.key}
                  className={`rounded-xl border p-2.5 transition ${
                    isCurrent
                      ? "border-primary/50 bg-primary/10"
                      : "border-[var(--app-border)] hover:bg-[var(--app-surface-subtle)]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setFocusedIssueKey(iss.key)}
                    className="w-full text-left"
                  >
                    <p className="truncate font-mono text-[11px] text-muted" title={filePath}>
                      {filePath}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs font-semibold text-content">
                      {translate(iss.message)}
                    </p>
                  </button>

                  {isCurrent && focusedLocations.length > 0 ? (
                    <div className="mt-2.5 space-y-1 border-t border-[var(--app-border)] pt-2">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-muted">
                        <span>{focusedLocations.length}{" "}{translate("locations")}</span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => void jumpToLocation(Math.max(0, activeLocationIdx - 1))}
                            className="rounded-full border border-[var(--app-border)] p-0.5 hover:text-content"
                          >
                            <ChevronUp size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void jumpToLocation(
                                Math.min(focusedLocations.length - 1, activeLocationIdx + 1),
                              )
                            }
                            className="rounded-full border border-[var(--app-border)] p-0.5 hover:text-content"
                          >
                            <ChevronDown size={12} />
                          </button>
                        </div>
                      </div>
                      {focusedLocations.map((loc, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => void jumpToLocation(idx)}
                          className={`flex w-full items-center gap-2 rounded-xl px-2 py-1 text-left text-[11px] transition ${
                            idx === activeLocationIdx
                              ? "bg-rose-500/10 font-semibold text-rose-700 dark:text-rose-300"
                              : "text-muted hover:bg-[var(--app-surface-subtle)]"
                          }`}
                        >
                          <span className="h-2 w-2 shrink-0 rounded-full bg-rose-500" />
                          <span className="truncate">{loc.msg}</span>
                          <span className="ml-auto font-mono text-[11px]">L{loc.startLine}</span>
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </aside>
      ) : (
        <aside className="a8s-glass-card h-fit max-h-[calc(100vh-16rem)] overflow-y-auto rounded-2xl border border-[var(--app-border)] p-3.5 lg:sticky lg:top-[calc(var(--a8s-bar-h,0px)+160px)] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-400/35 hover:[&::-webkit-scrollbar-thumb]:bg-slate-400/55">
          {/* My Issues / All + Clear All */}
          <div className="mb-3 flex items-center justify-between gap-2 border-b border-[var(--app-border)] pb-3">
            <div className="inline-flex rounded-full border border-[var(--app-border)] bg-[var(--app-surface)] p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setMyIssuesOnly(true)}
                className={`rounded-full px-2 py-1 font-semibold ${
                  myIssuesOnly ? "bg-primary text-white" : "text-muted"
                }`}
              >
                {translate("My Issues")}
              </button>
              <button
                type="button"
                onClick={() => setMyIssuesOnly(false)}
                className={`rounded-full px-2 py-1 font-semibold ${
                  !myIssuesOnly ? "bg-primary text-white" : "text-muted"
                }`}
              >
                {translate("All")}
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setFilters({});
                setMyIssuesOnly(false);
                setDatePreset("all");
              }}
              className="rounded-full border border-rose-500/30 px-2 py-1 text-[11px] font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-500/10"
            >
              {translate("Clear All")}
            </button>
          </div>

          <label className="mb-2 flex cursor-pointer items-center justify-between rounded-xl px-1 py-1.5 text-xs font-semibold text-content hover:bg-[var(--app-surface-subtle)]">
            <span>{translate("Issues in new code")}</span>
            <input
              type="checkbox"
              checked={filters.inNewCodePeriod === "true"}
              onChange={(e) => {
                if (e.target.checked) setFilters((p) => ({ ...p, inNewCodePeriod: "true" }));
                else clearFilterKey("inNewCodePeriod");
              }}
              className="accent-primary"
            />
          </label>

          <CollapsibleFacet
            title={translate("Software Quality")}
            activeCount={(filters.impactSoftwareQualities || "").split(",").filter(Boolean).length}
            onClear={() => clearFilterKey("impactSoftwareQualities")}
          >
            {["SECURITY", "RELIABILITY", "MAINTAINABILITY"].map((q) => {
              const count =
                getFacetValues(facets, "impactSoftwareQualities").find((v) => v.val === q)?.count || 0;
              return (
                <button
                  key={q}
                  type="button"
                  onClick={() => toggleMultiFilter("impactSoftwareQualities", q)}
                  className={`flex w-full items-center justify-between rounded-xl px-2 py-1 text-xs ${
                    isSelectedVal("impactSoftwareQualities", q)
                      ? "bg-primary/12 font-semibold text-primary"
                      : "text-content hover:bg-[var(--app-surface-subtle)]"
                  }`}
                >
                  <span className="capitalize">{q.toLowerCase()}</span>
                  <span className="tabular-nums text-muted">{count}</span>
                </button>
              );
            })}
          </CollapsibleFacet>

          <CollapsibleFacet
            title={translate("Severity")}
            activeCount={(filters.impactSeverities || "").split(",").filter(Boolean).length}
            onClear={() => clearFilterKey("impactSeverities")}
          >
            {["BLOCKER", "HIGH", "MEDIUM", "LOW", "INFO"].map((sev) => {
              const count =
                getFacetValues(facets, "impactSeverities").find((v) => v.val === sev)?.count || 0;
              return (
                <button
                  key={sev}
                  type="button"
                  onClick={() => toggleMultiFilter("impactSeverities", sev)}
                  className={`flex w-full items-center justify-between rounded-xl px-2 py-1 text-xs ${
                    isSelectedVal("impactSeverities", sev)
                      ? "bg-primary/12 font-semibold text-primary"
                      : "text-content hover:bg-[var(--app-surface-subtle)]"
                  }`}
                >
                  <span className="capitalize">{sev.toLowerCase()}</span>
                  <span className="tabular-nums text-muted">{count}</span>
                </button>
              );
            })}
          </CollapsibleFacet>

          <CollapsibleFacet
            title={translate("Code attribute")}
            activeCount={(filters.cleanCodeAttributeCategories || "").split(",").filter(Boolean).length}
            onClear={() => clearFilterKey("cleanCodeAttributeCategories")}
          >
            {["CONSISTENT", "INTENTIONAL", "ADAPTABLE", "RESPONSIBLE"].map((attr) => {
              const count =
                getFacetValues(facets, "cleanCodeAttributeCategories").find((v) => v.val === attr)
                  ?.count || 0;
              return (
                <button
                  key={attr}
                  type="button"
                  onClick={() => toggleMultiFilter("cleanCodeAttributeCategories", attr)}
                  className={`flex w-full items-center justify-between rounded-xl px-2 py-1 text-xs ${
                    isSelectedVal("cleanCodeAttributeCategories", attr)
                      ? "bg-primary/12 font-semibold text-primary"
                      : "text-content hover:bg-[var(--app-surface-subtle)]"
                  }`}
                >
                  <span className="capitalize">{attr.toLowerCase()}</span>
                  <span className="tabular-nums text-muted">{count}</span>
                </button>
              );
            })}
          </CollapsibleFacet>

          <CollapsibleFacet
            title={translate("Scope")}
            activeCount={(filters.scopes || "").split(",").filter(Boolean).length}
            onClear={() => clearFilterKey("scopes")}
          >
            {[
              { id: "MAIN", label: "Main code" },
              { id: "TEST", label: "Test code" },
            ].map((sc) => {
              const count = getFacetValues(facets, "scopes").find((v) => v.val === sc.id)?.count || 0;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => toggleMultiFilter("scopes", sc.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-2 py-1 text-xs ${
                    isSelectedVal("scopes", sc.id)
                      ? "bg-primary/12 font-semibold text-primary"
                      : "text-content hover:bg-[var(--app-surface-subtle)]"
                  }`}
                >
                  <span>{translate(sc.label)}</span>
                  <span className="tabular-nums text-muted">{count}</span>
                </button>
              );
            })}
          </CollapsibleFacet>

          <CollapsibleFacet
            title={translate("Status")}
            activeCount={(filters.issueStatuses || "").split(",").filter(Boolean).length}
            onClear={() => clearFilterKey("issueStatuses")}
          >
            {[
              { id: "OPEN", label: "Open" },
              { id: "FIXED", label: "Fixed" },
              { id: "CONFIRMED", label: "Confirmed" },
              { id: "ACCEPTED", label: "Accepted" },
              { id: "FALSE_POSITIVE", label: "False Positive" },
            ].map((st) => {
              const count =
                getFacetValues(facets, "issueStatuses").find((v) => v.val === st.id)?.count || 0;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => toggleMultiFilter("issueStatuses", st.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-2 py-1 text-xs ${
                    isSelectedVal("issueStatuses", st.id)
                      ? "bg-primary/12 font-semibold text-primary"
                      : "text-content hover:bg-[var(--app-surface-subtle)]"
                  }`}
                >
                  <span>{translate(st.label)}</span>
                  <span className="tabular-nums text-muted">{count}</span>
                </button>
              );
            })}
          </CollapsibleFacet>

          <CollapsibleFacet title={translate("Security Category")} defaultOpen={false}>
            {[
              { id: "platformSecurity", param: "sonarsourceSecurity", label: "Platform Security" },
              { id: "owaspTop10-2021", param: "owaspTop10-2021", label: "OWASP Top 10 2021" },
              { id: "owaspTop10", param: "owaspTop10", label: "OWASP Top 10 2017" },
              { id: "cwe", param: "cwe", label: "CWE" },
            ].map((std) => {
              const vals = getFacetValues(facets, std.id);
              const expanded = openSecStandard === std.id;
              return (
                <div key={std.id} className="pl-1">
                  <button
                    type="button"
                    onClick={() => setOpenSecStandard(expanded ? null : std.id)}
                    className="flex w-full items-center gap-1.5 py-1 text-left text-xs font-semibold text-content"
                  >
                    {expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                    <span>{translate(std.label)}</span>
                  </button>
                  {expanded ? (
                    vals.length === 0 ? (
                      <p className="pl-5 text-[11px] text-muted">{translate("No results")}</p>
                    ) : (
                      vals.map((v) => (
                        <button
                          key={v.val}
                          type="button"
                          onClick={() => toggleMultiFilter(std.param, v.val)}
                          className={`flex w-full items-center justify-between rounded-xl px-2 py-1 pl-5 text-[11px] ${
                            isSelectedVal(std.param, v.val)
                              ? "bg-primary/12 font-semibold text-primary"
                              : "text-muted hover:text-content"
                          }`}
                        >
                          <span className="truncate">{v.val}</span>
                          <span>{v.count}</span>
                        </button>
                      ))
                    )
                  ) : null}
                </div>
              );
            })}
          </CollapsibleFacet>

          <CollapsibleFacet title={translate("Creation Date")} defaultOpen={false}>
            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="date"
                value={filters.createdAfter || ""}
                onChange={(e) => setFilters((p) => ({ ...p, createdAfter: e.target.value }))}
                className="rounded-full border border-[var(--app-border)] bg-[var(--app-surface)] px-2 py-1 text-[11px] text-content"
              />
              <input
                type="date"
                value={filters.createdBefore || ""}
                onChange={(e) => setFilters((p) => ({ ...p, createdBefore: e.target.value }))}
                className="rounded-full border border-[var(--app-border)] bg-[var(--app-surface)] px-2 py-1 text-[11px] text-content"
              />
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {(["all", "week", "month", "year"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => applyDatePreset(p)}
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    datePreset === p
                      ? "bg-primary/15 text-primary"
                      : "text-muted hover:bg-[var(--app-surface-subtle)]"
                  }`}
                >
                  {p === "all" ? translate("All") : translate("Last {0}", [p])}
                </button>
              ))}
            </div>
          </CollapsibleFacet>

          {/* Searchable Facets: Language, Rule, Tag, Directory, File, Assignee, Author */}
          {[
            { key: "languages", title: "Language", placeholder: "Search languages...", icon: null },
            { key: "rules", title: "Rule", placeholder: "Search rules...", icon: null },
            { key: "tags", title: "Tag", placeholder: "Search tags...", icon: null },
            { key: "directories", title: "Directory", placeholder: "Search directories...", icon: Folder },
            { key: "files", title: "File", placeholder: "Search files...", icon: FileCode2 },
            { key: "assignees", title: "Assignee", placeholder: "Search assignees...", icon: null },
            { key: "authors", title: "Author", placeholder: "Search authors...", icon: null },
          ].map((cfg) => {
            const rawVals = getFacetValues(facets, cfg.key);
            const q = (facetSearch[cfg.key] || "").trim().toLowerCase();
            const shown = rawVals.filter((v) => {
              const display =
                cfg.key === "languages"
                  ? formatLanguageLabel(v.val)
                  : cfg.key === "rules"
                    ? rulesMap.get(v.val) || v.val
                    : v.val;
              return display.toLowerCase().includes(q);
            });
            const Icon = cfg.icon;
            return (
              <CollapsibleFacet
                key={cfg.key}
                title={cfg.title}
                defaultOpen={cfg.key === "languages" || cfg.key === "rules"}
                activeCount={(filters[cfg.key] || "").split(",").filter(Boolean).length}
                onClear={() => clearFilterKey(cfg.key)}
              >
                <div className="relative mb-1.5">
                  <Search size={11} className="pointer-events-none absolute left-2.5 top-2 text-muted" />
                  <input
                    type="text"
                    value={facetSearch[cfg.key] || ""}
                    onChange={(e) =>
                      setFacetSearch((prev) => ({ ...prev, [cfg.key]: e.target.value }))
                    }
                    placeholder={translate(cfg.placeholder)}
                    className="w-full rounded-full border border-[var(--app-border)] bg-[var(--app-surface)] py-1 pl-7 pr-2 text-[11px] text-content outline-none"
                  />
                </div>
                {shown.length === 0 ? (
                  <p className="py-1 text-center text-[11px] text-muted">{translate("0 shown")}</p>
                ) : (
                  shown.slice(0, 15).map((v) => {
                    const display =
                      cfg.key === "languages"
                        ? formatLanguageLabel(v.val)
                        : cfg.key === "rules"
                          ? rulesMap.get(v.val) || v.val
                          : v.val;
                    return (
                      <button
                        key={v.val}
                        type="button"
                        title={display}
                        onClick={() => toggleMultiFilter(cfg.key, v.val)}
                        className={`flex w-full items-center justify-between gap-2 rounded-xl px-2 py-1 text-left text-[11px] ${
                          isSelectedVal(cfg.key, v.val)
                            ? "bg-primary/12 font-semibold text-primary"
                            : "text-content hover:bg-[var(--app-surface-subtle)]"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-1.5">
                          {Icon ? <Icon size={12} className="shrink-0 text-amber-700 dark:text-amber-300" /> : null}
                          <span className="truncate">{display}</span>
                        </span>
                        <span className="shrink-0 tabular-nums text-muted">{v.count}</span>
                      </button>
                    );
                  })
                )}
              </CollapsibleFacet>
            );
          })}
        </aside>
      )}

      {/* Right Column: Issue List OR Focused 4-Tab Issue Inspector */}
      <div className="min-w-0 space-y-3">
        {focusedIssue ? (
          <div className="a8s-glass-card rounded-2xl border border-[var(--app-border)] p-5">
            {/* Inspector Header */}
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--app-border)] pb-4">
              <div className="min-w-0 flex-1 space-y-1.5">
                <h3 className="text-sm font-semibold text-content">{translate(focusedIssue.message)}</h3>
                <p className="text-xs text-muted">
                  {rulesMap.get(focusedIssue.rule) || focusedIssue.rule}{" "}
                  <span className="rounded-full bg-[var(--app-surface-subtle)] px-1.5 py-0.5 font-mono text-[11px] text-primary">
                    {focusedIssue.rule}
                  </span>
                </p>
                <p className="text-xs text-muted">
                  {translate("Line affected:")}{" "}<strong className="text-content">L{activeLine || 1}</strong>{" "}{translate("· Effort:")}{" "}<strong className="text-content">{focusedIssue.effort || "5min"}</strong>{" "}{translate("· Introduced:")}{" "}<strong className="text-content">{translate(formatRelativeTime(focusedIssue.creationDate))}</strong>
                </p>
              </div>

              <div className="flex flex-col items-end gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(focusedIssue.impacts || []).map((imp, idx) => (
                    <span key={idx} className="inline-flex items-center gap-1.5">
                      <span className="rounded-full border border-[var(--app-border)] bg-[var(--app-surface-subtle)] px-2 py-0.5 text-[11px] font-semibold capitalize text-content">
                        {imp.softwareQuality.toLowerCase()}
                      </span>
                      <SeverityPill severity={imp.severity} />
                    </span>
                  ))}
                </div>
                {focusedIssue.cleanCodeAttributeCategory ? (
                  <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[11px] font-semibold capitalize text-sky-700 dark:text-sky-300">
                    {focusedIssue.cleanCodeAttributeCategory.toLowerCase()}
                    {focusedIssue.cleanCodeAttribute
                      ? ` | ${focusedIssue.cleanCodeAttribute.replace(/_/g, " ").toLowerCase()}`
                      : ""}
                  </span>
                ) : null}
              </div>
            </div>

            {/* Triage Row */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <Select
                  disabled={mutating}
                  value=""
                  onValueChange={(val) => {
                    if (val) void handleTransition(focusedIssue.key, val);
                  }}
                >
                  <SelectTrigger size="sm" className="font-semibold">
                    <SelectValue
                      placeholder={translate("Status: {0}", [focusedIssue.issueStatus || focusedIssue.status || "OPEN"])}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="confirm">{translate("Confirm")}</SelectItem>
                    <SelectItem value="accept">{translate("Accept")}</SelectItem>
                    <SelectItem value="falsepositive">{translate("Mark as False Positive")}</SelectItem>
                    <SelectItem value="reopen">{translate("Reopen")}</SelectItem>
                  </SelectContent>
                </Select>

                {(focusedIssue.tags || []).map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-[var(--app-border)] bg-[var(--app-surface-subtle)] px-2 py-1 text-[11px] font-semibold text-muted"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => navigateIssue(-1)}
                  className="a8s-btn-glass h-7.5 w-7.5 justify-center p-0"
                  title={translate("Previous issue")}
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => navigateIssue(1)}
                  className="a8s-btn-glass h-7.5 w-7.5 justify-center p-0"
                  title={translate("Next issue")}
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>

            {/* 4 Inner Inspector Tabs */}
            <div className="mt-4 flex flex-wrap gap-1 border-b border-[var(--app-border)] pb-2">
              {[
                { id: "where", label: "Where is the issue?" },
                { id: "why", label: "Why is this an issue?" },
                { id: "fix", label: "How can I fix it?" },
                { id: "activity", label: "Activity" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setInspectorTab(t.id as "where" | "why" | "fix" | "activity")}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    inspectorTab === t.id
                      ? "bg-primary text-white"
                      : "text-muted hover:bg-[var(--app-surface-subtle)] hover:text-content"
                  }`}
                >
                  {translate(t.label)}
                </button>
              ))}
            </div>

            {/* Inspector Tab Content */}
            <div className="mt-4">
              {inspectorTab === "where" ? (
                loadingSource ? (
                  <div className="flex items-center justify-center gap-2 p-10 text-xs text-muted">
                    <LoaderCircle size={15} className="animate-spin text-primary" />{" "}{translate("Loading source code...")}
                  </div>
                ) : (
                  <div className="max-h-[460px] overflow-auto rounded-xl border border-[var(--app-border)] bg-slate-950 font-mono text-xs text-slate-200">
                    <div className="border-b border-slate-800 bg-slate-900/80 px-3 py-2 font-sans text-[11px] font-semibold text-slate-300">
                      {componentPathMap.get(focusedIssue.component) || focusedIssue.component}
                    </div>
                    {sourceLines.length === 0 ? (
                      <p className="p-6 text-slate-400">{translate("Source lines unavailable for this file.")}</p>
                    ) : (
                      sourceLines.map((line) => {
                        const isHit = line.line === activeLine;
                        return (
                          <div key={line.line}>
                            <div
                              className={`flex items-stretch ${
                                isHit ? "bg-rose-500/10" : ""
                              }`}
                            >
                              <span className="w-12 shrink-0 select-none border-r border-slate-800 px-2 py-0.5 text-right text-soft">
                                {line.line}
                              </span>
                              <span
                                className="flex-1 whitespace-pre px-3 py-0.5"
                                dangerouslySetInnerHTML={{ __html: line.code }}
                              />
                            </div>
                            {isHit ? (
                              <div className="mx-12 my-1 rounded-xl border border-rose-500/40 bg-rose-950/80 px-3 py-1.5 font-sans text-xs text-rose-100">
                                {focusedLocations[activeLocationIdx]?.msg || translate(focusedIssue.message)}
                              </div>
                            ) : null}
                          </div>
                        );
                      })
                    )}
                  </div>
                )
              ) : inspectorTab === "why" ? (
                <div className="space-y-4 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 text-xs leading-relaxed text-content">
                  {whySections.length > 0 ? (
                    whySections.map((sec, idx) => (
                      <div
                        key={idx}
                        className="space-y-2.5 [&_h2]:mt-4 [&_h2]:mb-1.5 [&_h2]:text-sm [&_h2]:font-semibold [&_h3]:mt-3 [&_h3]:mb-1 [&_h3]:text-xs [&_h3]:font-semibold [&_p]:leading-6 [&_ul]:list-disc [&_ul]:pl-5 [&_li]:my-1 [&_pre]:my-2.5 [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:border [&_pre]:border-slate-800 [&_pre]:bg-slate-950 [&_pre]:p-3.5 [&_pre]:font-mono [&_pre]:text-[11px] [&_pre]:text-slate-100 [&_code]:rounded [&_code]:bg-[var(--app-surface-subtle)] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[11px] [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_a]:text-primary [&_a]:underline"
                        dangerouslySetInnerHTML={{ __html: sec.content }}
                      />
                    ))
                  ) : ruleDetail?.htmlDesc ? (
                    <div
                      className="space-y-2.5 [&_h2]:mt-4 [&_h2]:mb-1.5 [&_h2]:text-sm [&_h2]:font-semibold [&_h3]:mt-3 [&_h3]:mb-1 [&_h3]:text-xs [&_h3]:font-semibold [&_p]:leading-6 [&_ul]:list-disc [&_ul]:pl-5 [&_li]:my-1 [&_pre]:my-2.5 [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:border [&_pre]:border-slate-800 [&_pre]:bg-slate-950 [&_pre]:p-3.5 [&_pre]:font-mono [&_pre]:text-[11px] [&_pre]:text-slate-100 [&_code]:rounded [&_code]:bg-[var(--app-surface-subtle)] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[11px] [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_a]:text-primary [&_a]:underline"
                      dangerouslySetInnerHTML={{ __html: ruleDetail.htmlDesc }}
                    />
                  ) : (
                    <p className="text-muted">{translate("No rule explanation available.")}</p>
                  )}
                </div>
              ) : inspectorTab === "fix" ? (
                <div className="space-y-4 rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 text-xs leading-relaxed text-content">
                  {fixSections.length > 0 ? (
                    fixSections.map((sec, idx) => (
                      <div key={idx} className="space-y-2">
                        {sec.context?.displayName ? (
                          <span className="inline-block rounded-full bg-primary/12 px-2 py-0.5 text-[11px] font-semibold text-primary">
                            {sec.context.displayName}
                          </span>
                        ) : null}
                        <div
                          className="space-y-2.5 [&_h2]:mt-4 [&_h2]:mb-1.5 [&_h2]:text-sm [&_h2]:font-semibold [&_h3]:mt-3 [&_h3]:mb-1 [&_h3]:text-xs [&_h3]:font-semibold [&_p]:leading-6 [&_ul]:list-disc [&_ul]:pl-5 [&_li]:my-1 [&_pre]:my-2.5 [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:border [&_pre]:border-slate-800 [&_pre]:bg-slate-950 [&_pre]:p-3.5 [&_pre]:font-mono [&_pre]:text-[11px] [&_pre]:text-slate-100 [&_code]:rounded [&_code]:bg-[var(--app-surface-subtle)] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[11px] [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_a]:text-primary [&_a]:underline"
                          dangerouslySetInnerHTML={{ __html: sec.content }}
                        />
                      </div>
                    ))
                  ) : ruleDetail?.htmlDesc ? (
                    <div
                      className="space-y-2.5 [&_h2]:mt-4 [&_h2]:mb-1.5 [&_h2]:text-sm [&_h2]:font-semibold [&_h3]:mt-3 [&_h3]:mb-1 [&_h3]:text-xs [&_h3]:font-semibold [&_p]:leading-6 [&_ul]:list-disc [&_ul]:pl-5 [&_li]:my-1 [&_pre]:my-2.5 [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:border [&_pre]:border-slate-800 [&_pre]:bg-slate-950 [&_pre]:p-3.5 [&_pre]:font-mono [&_pre]:text-[11px] [&_pre]:text-slate-100 [&_code]:rounded [&_code]:bg-[var(--app-surface-subtle)] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[11px] [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_a]:text-primary [&_a]:underline"
                      dangerouslySetInnerHTML={{ __html: ruleDetail.htmlDesc }}
                    />
                  ) : (
                    <p className="text-muted">
                      {translate("Refactor the highlighted code to follow the rule's recommended pattern.")}
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      placeholder={translate("Add a review comment...")}
                      className="flex-1 rounded-full border border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-2 text-xs text-content outline-none focus:border-primary/50"
                    />
                    <button
                      type="button"
                      disabled={mutating || !commentText.trim()}
                      onClick={() => void handleAddComment()}
                      className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-50"
                    >
                      <MessageSquarePlus size={14} />{" "}{translate("Comment")}
                    </button>
                  </div>

                  <div className="space-y-2">
                    {(focusedIssue.comments || []).map((c) => (
                      <div
                        key={c.key}
                        className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-subtle)] p-3 text-xs"
                      >
                        <p className="font-semibold text-content">
                          {c.login || translate("Reviewer")}{" "}
                          <span className="font-normal text-muted">
                            · {translate(formatRelativeTime(c.createdAt))}
                          </span>
                        </p>
                        <div
                          className="mt-1 text-content"
                          dangerouslySetInnerHTML={{ __html: c.htmlText || c.markdown || "" }}
                        />
                      </div>
                    ))}
                    {changelog.map((entry, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-[var(--app-border)] p-2.5 text-xs text-muted"
                      >
                        <strong className="text-content">{String(entry.userName || entry.user || "System")}</strong>{" "}
                        {translate("updated this issue ·")}{" "}{translate(formatRelativeTime(String(entry.creationDate || "")))}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Top Action Bar */}
            <div className="a8s-glass-card flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--app-border)] p-3.5">
              <div className="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={issues.length > 0 && selectedKeys.length === issues.length}
                  onChange={(e) =>
                    setSelectedKeys(e.target.checked ? issues.map((i) => i.key) : [])
                  }
                  className="h-4 w-4 accent-primary"
                />
                <button
                  type="button"
                  disabled={selectedKeys.length === 0}
                  onClick={() => setBulkOpen((p) => !p)}
                  className="a8s-btn-glass h-8 px-3 text-xs font-semibold disabled:opacity-45"
                >
                  {translate("Bulk Change")}{" "}{selectedKeys.length > 0 ? `(${selectedKeys.length})` : ""}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="font-semibold text-content">{data?.total ?? issues.length}{" "}{translate("issues")}</span>
                <span className="font-semibold text-muted">
                  {formatMinutesToEffort(data?.effortTotal)}{" "}{translate("effort")}
                </span>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setExportOpen((p) => !p)}
                    className="a8s-btn-glass h-8 px-2.5 text-xs font-semibold"
                  >
                    <Download size={13} />{" "}{translate("Export")}
                  </button>
                  {exportOpen ? (
                    <div className="a8s-pop absolute right-0 top-[calc(100%+6px)] z-40 w-36 rounded-xl border border-[var(--app-border)] bg-white p-1.5 shadow-[var(--glass-panel-shadow)] dark:bg-[#0f172a]">
                      <button
                        type="button"
                        onClick={() => handleExport("csv")}
                        className="block w-full rounded-xl px-3 py-1.5 text-left text-xs font-semibold text-content hover:bg-[var(--app-surface-subtle)]"
                      >
                        CSV
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExport("json")}
                        className="block w-full rounded-xl px-3 py-1.5 text-left text-xs font-semibold text-content hover:bg-[var(--app-surface-subtle)]"
                      >
                        JSON
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Bulk Change Panel */}
            {bulkOpen && selectedKeys.length > 0 ? (
              <div className="a8s-glass-card flex flex-wrap items-center gap-2.5 rounded-2xl border border-primary/40 p-3.5 text-xs">
                <span className="font-semibold text-content">
                  {translate("Apply to")}{" "}{selectedKeys.length}{" "}{translate("issue(s):")}
                </span>
                <Select value={bulkTransition} onValueChange={setBulkTransition}>
                  <SelectTrigger size="sm" className="font-semibold">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="confirm">{translate("Confirm")}</SelectItem>
                    <SelectItem value="accept">{translate("Accept")}</SelectItem>
                    <SelectItem value="falsepositive">{translate("False Positive")}</SelectItem>
                    <SelectItem value="reopen">{translate("Reopen")}</SelectItem>
                  </SelectContent>
                </Select>
                <input
                  type="text"
                  value={bulkTags}
                  onChange={(e) => setBulkTags(e.target.value)}
                  placeholder={translate("Add tags (comma-separated)...")}
                  className="rounded-full border border-[var(--app-border)] bg-[var(--app-surface)] px-2.5 py-1.5 text-xs text-content"
                />
                <button
                  type="button"
                  disabled={mutating}
                  onClick={() => void handleBulkApply()}
                  className="rounded-full bg-primary px-3 py-1.5 font-semibold text-white"
                >
                  {translate("Apply")}
                </button>
              </div>
            ) : null}

            {/* Issues List */}
            {loading ? (
              <div className="space-y-2.5">
                {[0, 1, 2, 3].map((s) => (
                  <div
                    key={s}
                    className="a8s-glass-card grid gap-2.5 rounded-2xl border border-[var(--app-border)] p-4"
                  >
                    <div className="h-3 w-52 a8s-skeleton rounded-full" />
                    <div className="h-4 w-3/4 a8s-skeleton rounded-full" />
                    <div className="flex gap-2">
                      <div className="h-5 w-20 a8s-skeleton rounded-full" />
                      <div className="h-5 w-16 a8s-skeleton rounded-full" />
                    </div>
                  </div>
                ))}
              </div>
            ) : issues.length === 0 ? (
              <div className="a8s-glass-card rounded-2xl border border-[var(--app-border)] p-10 text-center">
                <p className="text-sm font-semibold text-content">{translate("No issues match the current filters.")}</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {issues.map((iss, idx) => {
                  const filePath = componentPathMap.get(iss.component) || iss.component;
                  const locCount = (iss.flows || []).reduce(
                    (acc, fl) => acc + (fl.locations?.length || 0),
                    0,
                  );
                  const checked = selectedKeys.includes(iss.key);
                  const topSev = (iss.impacts?.[0]?.severity || iss.severity || "").toUpperCase();
                  const sevBorder =
                    topSev === "BLOCKER" || topSev === "HIGH" || topSev === "CRITICAL"
                      ? "border-rose-500/40"
                      : topSev === "MEDIUM" || topSev === "MAJOR"
                        ? "border-amber-500/40"
                        : "border-sky-500/40";
                  return (
                    <motion.div
                      key={iss.key}
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, delay: Math.min(idx * 0.025, 0.15) }}
                      className={`a8s-glass-card group rounded-2xl border border-[var(--app-border)] p-4 transition-all hover:border-primary/40 ${sevBorder}`}
                    >
                      <div className="mb-2 inline-flex max-w-full items-center gap-1.5 rounded-full border border-[var(--app-border)] bg-[var(--app-surface)] px-2 py-0.5 font-mono text-[11px] text-muted">
                        <FileCode2 size={11} className="shrink-0 text-primary/80" />
                        <span className="truncate" title={filePath}>
                          {filePath}
                        </span>
                      </div>
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setSelectedKeys((prev) =>
                              e.target.checked
                                ? [...prev, iss.key]
                                : prev.filter((k) => k !== iss.key),
                            )
                          }
                          className="mt-1 h-4 w-4 cursor-pointer accent-primary"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => setFocusedIssueKey(iss.key)}
                              className="text-left text-sm font-semibold text-content transition group-hover:text-primary hover:underline"
                            >
                              {translate(iss.message)}
                            </button>
                            {iss.cleanCodeAttributeCategory ? (
                              <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-sky-700 dark:text-sky-300">
                                {iss.cleanCodeAttributeCategory.toLowerCase()}
                              </span>
                            ) : null}
                          </div>

                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            {(iss.impacts || []).map((imp, idx) => (
                              <span key={idx} className="inline-flex items-center gap-1.5">
                                <span className="rounded-full border border-[var(--app-border)] bg-[var(--app-surface-subtle)] px-2 py-0.5 text-[11px] font-semibold capitalize text-content">
                                  {imp.softwareQuality.toLowerCase()}
                                </span>
                                <SeverityPill severity={imp.severity} />
                              </span>
                            ))}
                            {(iss.tags || []).map((tag) => (
                              <span
                                key={tag}
                                className="rounded-full border border-[var(--app-border)] bg-[var(--app-surface)] px-2 py-0.5 text-[11px] font-semibold text-muted"
                              >
                                #{tag}
                              </span>
                            ))}
                          </div>

                          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--app-border)] pt-2 text-[11px] text-muted">
                            <div className="flex items-center gap-2.5">
                              <span className="rounded-full border border-[var(--app-border)] bg-[var(--app-surface-subtle)] px-2 py-0.5 text-[11px] font-semibold text-content">
                                {translate(iss.issueStatus) || translate(iss.status) || "OPEN"}
                              </span>
                              <span>{iss.assignee || translate("Not assigned")}</span>
                              {locCount > 0 ? (
                                <span className="font-semibold text-primary">
                                  {locCount}{" "}{translate("location")}{locCount === 1 ? "" : translate("s")}
                                </span>
                              ) : null}
                            </div>
                            <span className="font-mono text-[11px]">
                              L{iss.line || iss.textRange?.startLine || 1} · {iss.effort || "5min"}{" "}{translate("effort ·")}{" "}
                              {translate(formatRelativeTime(iss.creationDate))}
                            </span>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
