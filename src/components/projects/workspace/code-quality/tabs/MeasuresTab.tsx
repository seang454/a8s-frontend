"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  FileCode2,
  Folder,
  LayoutGrid,
  List,
  LoaderCircle,
  Network,
} from "lucide-react";
import { fetchCodeQualityMeasures, fetchCodeQualityTree } from "../api";
import {
  RatingBadge,
  formatLoc,
  formatMinutesToEffort,
  getRatingHex,
  ratingNumberToLetter,
  resolveMetric,
} from "../QualityBadges";
import type { DrilldownIntent, TreeComponentNode } from "../types";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

type MetricRowSpec = {
  key: string;
  fallbackKeys?: string[];
  label: string;
  format: "int" | "pct" | "rating" | "effort";
};

type DomainSpec = {
  id: string;
  label: string;
  hasOverview: boolean;
  newCode: MetricRowSpec[];
  overallCode: MetricRowSpec[];
};

const MEASURE_DOMAINS: DomainSpec[] = [
  {
    id: "security",
    label: "Security",
    hasOverview: true,
    newCode: [
      { key: "new_software_quality_security_issues", fallbackKeys: ["new_vulnerabilities"], label: "Issues", format: "int" },
      { key: "new_software_quality_security_rating", fallbackKeys: ["new_security_rating"], label: "Rating", format: "rating" },
      { key: "new_software_quality_security_remediation_effort", fallbackKeys: ["new_security_remediation_effort"], label: "Remediation Effort", format: "effort" },
    ],
    overallCode: [
      { key: "software_quality_security_issues", fallbackKeys: ["vulnerabilities"], label: "Issues", format: "int" },
      { key: "software_quality_security_rating", fallbackKeys: ["security_rating"], label: "Rating", format: "rating" },
      { key: "software_quality_security_remediation_effort", fallbackKeys: ["security_remediation_effort"], label: "Remediation Effort", format: "effort" },
    ],
  },
  {
    id: "reliability",
    label: "Reliability",
    hasOverview: true,
    newCode: [
      { key: "new_software_quality_reliability_issues", fallbackKeys: ["new_bugs"], label: "Issues", format: "int" },
      { key: "new_software_quality_reliability_rating", fallbackKeys: ["new_reliability_rating"], label: "Rating", format: "rating" },
      { key: "new_software_quality_reliability_remediation_effort", fallbackKeys: ["new_reliability_remediation_effort"], label: "Remediation Effort", format: "effort" },
    ],
    overallCode: [
      { key: "software_quality_reliability_issues", fallbackKeys: ["bugs"], label: "Issues", format: "int" },
      { key: "software_quality_reliability_rating", fallbackKeys: ["reliability_rating"], label: "Rating", format: "rating" },
      { key: "software_quality_reliability_remediation_effort", fallbackKeys: ["reliability_remediation_effort"], label: "Remediation Effort", format: "effort" },
    ],
  },
  {
    id: "maintainability",
    label: "Maintainability",
    hasOverview: true,
    newCode: [
      { key: "new_software_quality_maintainability_issues", fallbackKeys: ["new_code_smells"], label: "Issues", format: "int" },
      { key: "new_software_quality_maintainability_remediation_effort", fallbackKeys: ["new_technical_debt"], label: "Debt", format: "effort" },
      { key: "new_software_quality_maintainability_debt_ratio", fallbackKeys: ["new_sqale_debt_ratio"], label: "Debt Ratio", format: "pct" },
      { key: "new_software_quality_maintainability_rating", fallbackKeys: ["new_maintainability_rating"], label: "Rating", format: "rating" },
    ],
    overallCode: [
      { key: "software_quality_maintainability_issues", fallbackKeys: ["code_smells"], label: "Issues", format: "int" },
      { key: "software_quality_maintainability_remediation_effort", fallbackKeys: ["sqale_index"], label: "Debt", format: "effort" },
      { key: "software_quality_maintainability_debt_ratio", fallbackKeys: ["sqale_debt_ratio"], label: "Debt Ratio", format: "pct" },
      { key: "software_quality_maintainability_rating", fallbackKeys: ["sqale_rating"], label: "Rating", format: "rating" },
    ],
  },
  {
    id: "security_review",
    label: "Security Review",
    hasOverview: true,
    newCode: [
      { key: "new_security_hotspots", label: "Security Hotspots", format: "int" },
      { key: "new_security_hotspots_reviewed", label: "Hotspots Reviewed", format: "pct" },
      { key: "new_security_review_rating", label: "Rating", format: "rating" },
    ],
    overallCode: [
      { key: "security_hotspots", label: "Security Hotspots", format: "int" },
      { key: "security_hotspots_reviewed", label: "Hotspots Reviewed", format: "pct" },
      { key: "security_review_rating", label: "Rating", format: "rating" },
    ],
  },
  {
    id: "coverage",
    label: "Coverage",
    hasOverview: true,
    newCode: [
      { key: "new_coverage", label: "Coverage", format: "pct" },
      { key: "new_line_coverage", label: "Line Coverage", format: "pct" },
      { key: "new_lines_to_cover", label: "Lines to Cover", format: "int" },
      { key: "new_uncovered_lines", label: "Uncovered Lines", format: "int" },
    ],
    overallCode: [
      { key: "coverage", label: "Coverage", format: "pct" },
      { key: "line_coverage", label: "Line Coverage", format: "pct" },
      { key: "branch_coverage", label: "Condition Coverage", format: "pct" },
      { key: "lines_to_cover", label: "Lines to Cover", format: "int" },
      { key: "uncovered_lines", label: "Uncovered Lines", format: "int" },
      { key: "tests", label: "Unit Tests", format: "int" },
    ],
  },
  {
    id: "duplications",
    label: "Duplications",
    hasOverview: true,
    newCode: [
      { key: "new_duplicated_lines_density", label: "Duplicated Lines (%)", format: "pct" },
      { key: "new_duplicated_lines", label: "Duplicated Lines", format: "int" },
      { key: "new_duplicated_blocks", label: "Duplicated Blocks", format: "int" },
    ],
    overallCode: [
      { key: "duplicated_lines_density", label: "Duplicated Lines (%)", format: "pct" },
      { key: "duplicated_lines", label: "Duplicated Lines", format: "int" },
      { key: "duplicated_blocks", label: "Duplicated Blocks", format: "int" },
      { key: "duplicated_files", label: "Duplicated Files", format: "int" },
    ],
  },
  {
    id: "size",
    label: "Size",
    hasOverview: false,
    newCode: [{ key: "new_lines", label: "New Lines", format: "int" }],
    overallCode: [
      { key: "ncloc", label: "Lines of Code", format: "int" },
      { key: "lines", label: "Lines", format: "int" },
      { key: "statements", label: "Statements", format: "int" },
      { key: "functions", label: "Functions", format: "int" },
      { key: "classes", label: "Classes", format: "int" },
      { key: "files", label: "Files", format: "int" },
      { key: "comment_lines_density", label: "Comments (%)", format: "pct" },
      { key: "comment_lines", label: "Comment Lines", format: "int" },
    ],
  },
  {
    id: "complexity",
    label: "Complexity",
    hasOverview: false,
    newCode: [],
    overallCode: [
      { key: "complexity", label: "Cyclomatic Complexity", format: "int" },
      { key: "cognitive_complexity", label: "Cognitive Complexity", format: "int" },
    ],
  },
  {
    id: "issues",
    label: "Issues",
    hasOverview: false,
    newCode: [
      { key: "new_violations", label: "New Issues", format: "int" },
      { key: "new_accepted_issues", label: "New Accepted Issues", format: "int" },
    ],
    overallCode: [
      { key: "violations", label: "Total Issues", format: "int" },
      { key: "open_issues", label: "Open Issues", format: "int" },
      { key: "confirmed_issues", label: "Confirmed Issues", format: "int" },
      { key: "accepted_issues", label: "Accepted Issues", format: "int" },
      { key: "false_positive_issues", label: "False Positive", format: "int" },
      { key: "blocker_violations", label: "Blocker", format: "int" },
      { key: "critical_violations", label: "Critical", format: "int" },
      { key: "major_violations", label: "Major", format: "int" },
      { key: "minor_violations", label: "Minor", format: "int" },
      { key: "info_violations", label: "Info", format: "int" },
    ],
  },
];

function formatMeasureVal(raw: string | undefined, format: MetricRowSpec["format"]) {
  if (raw === undefined || raw === "") return "—";
  if (format === "pct") {
    const n = Number(raw);
    return Number.isFinite(n) ? `${n.toFixed(1)}%` : raw;
  }
  if (format === "effort") return formatMinutesToEffort(raw);
  if (format === "int") return formatLoc(raw);
  return raw;
}

function getTreeVal(node: TreeComponentNode, ...keys: string[]): string | undefined {
  for (const k of keys) {
    const m = node.measures?.find((item) => item.metric === k);
    if (m) return m.value ?? m.period?.value;
  }
  return undefined;
}

export function MeasuresTab({
  projectId,
  componentKey,
  initialDomain,
  initialMetric,
  refreshTick,
  onNavigate,
}: {
  projectId: string;
  componentKey: string;
  initialDomain?: string | null;
  initialMetric?: string | null;
  refreshTick: number;
  onNavigate: (intent: DrilldownIntent) => void;
}) {
  const { t: translate } = useDashboardI18n();
  const [measures, setMeasures] = useState<Record<string, string>>({});
  const [leaves, setLeaves] = useState<TreeComponentNode[]>([]);
  const [treeNodes, setTreeNodes] = useState<TreeComponentNode[]>([]);
  const [loading, setLoading] = useState(true);

  const [expandedDomains, setExpandedDomains] = useState<Record<string, boolean>>({
    [initialDomain || "reliability"]: true,
  });
  const [selectedDomain, setSelectedDomain] = useState<string>(initialDomain || "overview");
  const [selectedMetric, setSelectedMetric] = useState<string>(initialMetric || "__overview__");
  const [viewMode, setViewMode] = useState<"chart" | "list" | "tree" | "treemap">("chart");
  const [enabledRatings, setEnabledRatings] = useState<Record<string, boolean>>({
    A: true,
    B: true,
    C: true,
    D: true,
    E: true,
  });
  const [hoveredBubble, setHoveredBubble] = useState<TreeComponentNode | null>(null);

  useEffect(() => {
    if (initialDomain) {
      setSelectedDomain(initialDomain);
      setExpandedDomains((prev) => ({ ...prev, [initialDomain]: true }));
    }
    if (initialMetric) {
      setSelectedMetric(initialMetric);
      setViewMode("list");
    }
  }, [initialDomain, initialMetric]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    void Promise.all([
      fetchCodeQualityMeasures(projectId, componentKey),
      fetchCodeQualityTree(projectId, componentKey, { strategy: "leaves", ps: 200 }),
      fetchCodeQualityTree(projectId, componentKey, { strategy: "children", ps: 200 }),
    ]).then(([mRes, leafRes, childRes]) => {
      if (!active) return;
      setMeasures(mRes.measures || {});
      setLeaves(leafRes.components || []);
      setTreeNodes(childRes.components || []);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [projectId, componentKey, refreshTick]);

  const bubblePoints = useMemo(() => {
    return leaves
      .map((node) => {
        const ncloc = Number(getTreeVal(node, "ncloc") || 0);
        const debt = Number(getTreeVal(node, "sqale_index") || 0);
        const cov = Number(getTreeVal(node, "coverage") || 0);
        const rel = Number(getTreeVal(node, "reliability_rating") || 1);
        const sec = Number(getTreeVal(node, "security_rating") || 1);
        const worse = Math.max(rel, sec);
        const rating = ratingNumberToLetter(String(worse)) || "A";
        return { node, ncloc, debt, cov, rating };
      })
      .filter((p) => enabledRatings[p.rating]);
  }, [leaves, enabledRatings]);

  const maxDebt = Math.max(30, ...bubblePoints.map((p) => p.debt));
  const maxLoc = Math.max(100, ...bubblePoints.map((p) => p.ncloc));

  const isBubbleMode = selectedMetric === "__overview__" && viewMode === "chart";

  return (
    <div className="grid gap-4 lg:grid-cols-[290px_minmax(0,1fr)]">
      {/* Left 9-Domain Expandable Accordion Sidebar (Sticky) */}
      <aside className="a8s-glass-card h-fit max-h-[calc(100vh-16rem)] space-y-1.5 overflow-y-auto rounded-2xl border border-[var(--app-border)] p-3 lg:sticky lg:top-[calc(var(--a8s-bar-h,0px)+160px)]">
        <button
          type="button"
          onClick={() => {
            setSelectedDomain("overview");
            setSelectedMetric("__overview__");
            setViewMode("chart");
          }}
          className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
            selectedDomain === "overview" && selectedMetric === "__overview__"
              ? "border-primary/40 bg-primary/10 text-primary"
              : "border-[var(--app-border)] text-content hover:bg-[var(--app-surface-subtle)]"
          }`}
        >
          <span>{translate("Overview (Risk)")}</span>
          <ChevronRight size={14} />
        </button>

        {MEASURE_DOMAINS.map((domain) => {
          const isExpanded = Boolean(expandedDomains[domain.id]);
          return (
            <div
              key={domain.id}
              className="overflow-hidden rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)]"
            >
              <button
                type="button"
                onClick={() =>
                  setExpandedDomains((prev) => ({ ...prev, [domain.id]: !prev[domain.id] }))
                }
                className={`flex w-full items-center justify-between px-3 py-2.5 text-left text-xs font-semibold transition ${
                  selectedDomain === domain.id
                    ? "bg-primary/8 text-primary"
                    : "text-content hover:bg-[var(--app-surface-subtle)]"
                }`}
              >
                <span>{translate(domain.label)}</span>
                {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              </button>

              {isExpanded ? (
                <div className="divide-y divide-[var(--app-border)] border-t border-[var(--app-border)]">
                  {domain.hasOverview ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDomain(domain.id);
                        setSelectedMetric("__overview__");
                        setViewMode("chart");
                      }}
                      className={`block w-full px-3 py-2 text-left text-xs font-semibold transition ${
                        selectedDomain === domain.id && selectedMetric === "__overview__"
                          ? "bg-primary/12 text-primary"
                          : "text-content hover:bg-[var(--app-surface-subtle)]"
                      }`}
                    >
                      {translate("Overview")}
                    </button>
                  ) : null}

                  {domain.newCode.length > 0 ? (
                    <div className="py-1.5">
                      <p className="px-3 py-1 text-[11px] font-semibold text-muted">
                        {translate("New Code")}
                      </p>
                      {domain.newCode.map((row) => {
                        const raw = resolveMetric(measures, row.key, ...(row.fallbackKeys || []));
                        const active = selectedMetric === row.key;
                        return (
                          <button
                            key={row.key}
                            type="button"
                            onClick={() => {
                              setSelectedDomain(domain.id);
                              setSelectedMetric(row.key);
                              if (viewMode === "chart") setViewMode("list");
                            }}
                            className={`flex w-full items-center justify-between px-3 py-1.5 text-left text-xs transition ${
                              active
                                ? "bg-primary/12 font-semibold text-primary"
                                : "text-content hover:bg-[var(--app-surface-subtle)]"
                            }`}
                          >
                            <span>{translate(row.label)}</span>
                            {row.format === "rating" ? (
                              <RatingBadge value={raw} size="xs" />
                            ) : (
                              <span className="font-mono text-[11px] font-semibold tabular-nums text-muted">
                                {formatMeasureVal(raw, row.format)}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ) : null}

                  {domain.overallCode.length > 0 ? (
                    <div className="py-1.5">
                      <p className="px-3 py-1 text-[11px] font-semibold text-muted">
                        {translate("Overall Code")}
                      </p>
                      {domain.overallCode.map((row) => {
                        const raw = resolveMetric(measures, row.key, ...(row.fallbackKeys || []));
                        const active = selectedMetric === row.key;
                        return (
                          <button
                            key={row.key}
                            type="button"
                            onClick={() => {
                              setSelectedDomain(domain.id);
                              setSelectedMetric(row.key);
                              if (viewMode === "chart") setViewMode("list");
                            }}
                            className={`flex w-full items-center justify-between px-3 py-1.5 text-left text-xs transition ${
                              active
                                ? "bg-primary/12 font-semibold text-primary"
                                : "text-content hover:bg-[var(--app-surface-subtle)]"
                            }`}
                          >
                            <span>{translate(row.label)}</span>
                            {row.format === "rating" ? (
                              <RatingBadge value={raw} size="xs" />
                            ) : (
                              <span className="font-mono text-[11px] font-semibold tabular-nums text-muted">
                                {formatMeasureVal(raw, row.format)}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          );
        })}
      </aside>

      {/* Right Visualization Pane */}
      <div className="a8s-glass-card min-w-0 rounded-2xl border border-[var(--app-border)] p-5">
        {loading ? (
          <div className="flex items-center justify-center gap-2 p-12 text-xs text-muted">
            <LoaderCircle size={15} className="animate-spin text-primary" />{" "}{translate("Loading measures...")}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--app-border)] pb-3">
              <div>
                <h3 className="text-sm font-semibold capitalize text-content">
                  {selectedMetric === "__overview__"
                    ? translate("{0} — Risk Overview", [selectedDomain.replace(/_/g, " ")])
                    : selectedMetric.replace(/_/g, " ")}
                </h3>
                <p className="text-[11px] text-muted">
                  {translate("Color: Worse of Reliability & Security Rating · Size: Lines of Code")}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {selectedMetric === "__overview__" ? (
                  <button
                    type="button"
                    onClick={() => setViewMode(viewMode === "chart" ? "list" : "chart")}
                    className="a8s-btn-glass h-8 px-2.5 text-xs font-semibold"
                  >
                    {viewMode === "chart" ? translate("View as list") : translate("View bubble chart")}
                  </button>
                ) : (
                  <div className="inline-flex rounded-full border border-[var(--app-border)] bg-[var(--app-surface)] p-0.5 text-xs">
                    {[
                      { id: "list", label: "List", icon: List },
                      { id: "tree", label: "Tree", icon: Network },
                      { id: "treemap", label: "Treemap", icon: LayoutGrid },
                    ].map((v) => {
                      const Icon = v.icon;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setViewMode(v.id as "list" | "tree" | "treemap")}
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold ${
                            viewMode === v.id ? "bg-primary text-white" : "text-muted"
                          }`}
                        >
                          <Icon size={12} /> {translate(v.label)}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {isBubbleMode ? (
              <div className="space-y-3">
                {/* A-E Filter Checkboxes */}
                <div className="flex flex-wrap items-center justify-end gap-2.5">
                  {(["A", "B", "C", "D", "E"] as const).map((grade) => (
                    <label
                      key={grade}
                      className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold"
                    >
                      <input
                        type="checkbox"
                        checked={enabledRatings[grade]}
                        onChange={(e) =>
                          setEnabledRatings((prev) => ({ ...prev, [grade]: e.target.checked }))
                        }
                        className="accent-primary"
                      />
                      <RatingBadge value={grade} size="xs" />
                    </label>
                  ))}
                </div>

                {/* Interactive SVG Risk Bubble Chart */}
                <div className="relative rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-3">
                  <svg viewBox="0 0 680 340" className="h-80 w-full">
                    {[0, 20, 40, 60, 80, 100].map((covTick) => {
                      const y = 30 + (covTick / 100) * 260;
                      return (
                        <g key={covTick}>
                          <line x1={60} x2={650} y1={y} y2={y} stroke="currentColor" strokeOpacity={0.09} />
                          <text x={50} y={y + 4} textAnchor="end" fontSize={10} fill="currentColor" opacity={0.6}>
                            {covTick.toFixed(1)}%
                          </text>
                        </g>
                      );
                    })}
                    {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                      const x = 60 + t * 570;
                      const mins = Math.round(maxDebt * t);
                      return (
                        <g key={t}>
                          <line x1={x} x2={x} y1={30} y2={295} stroke="currentColor" strokeOpacity={0.09} />
                          <text x={x} y={316} textAnchor="middle" fontSize={10} fill="currentColor" opacity={0.6}>
                            {formatMinutesToEffort(mins)}
                          </text>
                        </g>
                      );
                    })}
                    <text
                      x={16}
                      y={165}
                      transform="rotate(-90 16 165)"
                      textAnchor="middle"
                      fontSize={11}
                      fill="currentColor"
                      opacity={0.65}
                    >
                      {translate("Coverage")}
                    </text>

                    {bubblePoints.map((pt) => {
                      const cx = 68 + (pt.debt / maxDebt) * 555;
                      const cy = 36 + (pt.cov / 100) * 250;
                      const r = Math.max(8, Math.min(34, 8 + Math.sqrt(pt.ncloc / maxLoc) * 26));
                      const color = getRatingHex(pt.rating);
                      return (
                        <circle
                          key={pt.node.key}
                          cx={cx}
                          cy={cy}
                          r={r}
                          fill={color}
                          fillOpacity={0.32}
                          stroke={color}
                          strokeWidth={1.6}
                          className="cursor-pointer transition hover:fill-opacity-60"
                          onMouseEnter={() => setHoveredBubble(pt.node)}
                          onMouseLeave={() => setHoveredBubble(null)}
                          onClick={() =>
                            onNavigate({ tab: "code", fileKey: pt.node.key })
                          }
                        />
                      );
                    })}
                  </svg>

                  {hoveredBubble ? (
                    <div className="a8s-glass-card pointer-events-none absolute right-5 top-5 rounded-2xl p-3 text-xs">
                      <p className="font-mono font-semibold text-content">
                        {hoveredBubble.path || hoveredBubble.name}
                      </p>
                      <p className="mt-1 text-muted">
                        LOC: <strong className="text-content">{formatLoc(getTreeVal(hoveredBubble, "ncloc"))}</strong> ·
                        Debt: <strong className="text-content">{formatMinutesToEffort(getTreeVal(hoveredBubble, "sqale_index"))}</strong> ·
                        Coverage: <strong className="text-content">{Number(getTreeVal(hoveredBubble, "coverage") || 0).toFixed(1)}%</strong>
                      </p>
                      <p className="mt-1 text-[11px] text-primary">{translate("Click bubble to inspect file")}</p>
                    </div>
                  ) : null}
                </div>
              </div>
            ) : viewMode === "treemap" ? (
              <div className="a8s-stagger grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                {leaves.map((node) => {
                  const loc = Number(getTreeVal(node, "ncloc") || 1);
                  const val = getTreeVal(node, selectedMetric) ?? "0";
                  const rating =
                    ratingNumberToLetter(getTreeVal(node, "sqale_rating", "reliability_rating")) || "A";
                  const hex = getRatingHex(rating);
                  return (
                    <button
                      key={node.key}
                      type="button"
                      onClick={() => onNavigate({ tab: "code", fileKey: node.key })}
                      style={{
                        borderColor: `${hex}66`,
                        background: `${hex}18`,
                        minHeight: `${Math.min(130, 64 + Math.round((loc / maxLoc) * 66))}px`,
                      }}
                      className="flex flex-col justify-between rounded-xl border p-3 text-left transition"
                    >
                      <span className="truncate font-mono text-[11px] font-semibold text-content">
                        {node.name}
                      </span>
                      <div className="mt-2 flex items-center justify-between text-[11px]">
                        <span className="text-muted">{formatLoc(loc)} LOC</span>
                        <span className="font-semibold text-content">{val}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="divide-y divide-[var(--app-border)] rounded-2xl border border-[var(--app-border)]">
                {(viewMode === "tree" ? treeNodes : leaves).map((node) => {
                  const isFile = node.qualifier === "FIL" || node.qualifier === "UTS";
                  const val =
                    selectedMetric === "__overview__"
                      ? `${formatLoc(getTreeVal(node, "ncloc"))} LOC`
                      : getTreeVal(node, selectedMetric) ?? "—";
                  return (
                    <button
                      key={node.key}
                      type="button"
                      onClick={() =>
                        isFile
                          ? onNavigate({ tab: "code", fileKey: node.key })
                          : onNavigate({ tab: "code" })
                      }
                      className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-xs transition hover:bg-primary/5"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        {isFile ? (
                          <FileCode2 size={14} className="shrink-0 text-soft" />
                        ) : (
                          <Folder size={14} className="shrink-0 text-amber-700 dark:text-amber-300" />
                        )}
                        <span className="truncate font-mono font-semibold text-content">
                          {node.path || node.name}
                        </span>
                      </span>
                      <span className="shrink-0 font-mono font-semibold tabular-nums text-content">
                        {val}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
