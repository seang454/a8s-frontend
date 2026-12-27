"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, XAxis, YAxis } from "recharts";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Bug,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Gauge,
  LoaderCircle,
  PieChart as PieChartIcon,
  Search,
  ShieldAlert,
  ShieldCheck,
  Wrench,
  X,
  XCircle,
} from "lucide-react";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { NumberTicker } from "@/components/ui/number-ticker";
import { fetchCodeQualityOverview } from "../api";
import {
  CoverageDonut,
  DuplicationDot,
  RatingBadge,
  formatLanguageLabel,
  formatLoc,
  formatMinutesToEffort,
  formatRelativeTime,
  parseLanguages,
  resolveMetric,
} from "../QualityBadges";
import type { DrilldownIntent, OverviewResponse } from "../types";
import { ActivePill } from "@/components/ui/active-pill";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

const METRIC_LABELS: Record<string, string> = {
  new_violations: "New Issues",
  new_coverage: "Coverage on New Code",
  new_duplicated_lines_density: "Duplicated Lines on New Code",
  new_security_hotspots_reviewed: "Security Hotspots Reviewed",
  new_reliability_rating: "Reliability Rating on New Code",
  new_security_rating: "Security Rating on New Code",
  new_maintainability_rating: "Maintainability Rating on New Code",
  coverage: "Coverage",
  duplicated_lines_density: "Duplicated Lines (%)",
};

const LANG_COLORS = ["#2e4f6b", "#10b981", "#f59e0b", "#0ea5e9", "#6366f1", "#ec4899"];

const DIMENSION_CHART_CONFIG = {
  count: { label: "Issues", color: "#2e4f6b" },
} satisfies ChartConfig;

const HEALTH_CHART_CONFIG = {
  score: { label: "Score (%)", color: "#10b981" },
} satisfies ChartConfig;

const LANG_CHART_CONFIG = {
  loc: { label: "Lines of Code" },
} satisfies ChartConfig;

export function OverviewTab({
  projectId,
  componentKey,
  refreshTick,
  onNavigate,
}: {
  projectId: string;
  componentKey: string;
  refreshTick: number;
  onNavigate: (intent: DrilldownIntent) => void;
}) {
  const { t } = useDashboardI18n();
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [scopeTab, setScopeTab] = useState<"overall" | "new">("overall");
  const [showWarnings, setShowWarnings] = useState(false);
  const [showConditions, setShowConditions] = useState(false);
  const [conditionSearch, setConditionSearch] = useState("");
  const [conditionStatusFilter, setConditionStatusFilter] = useState<"all" | "OK" | "ERROR">("all");

  const filteredConditions = useMemo(() => {
    const list = data?.qualityGate?.conditions || [];
    const q = conditionSearch.trim().toLowerCase();
    return list.filter((c) => {
      if (conditionStatusFilter === "OK" && c.status !== "OK") return false;
      if (conditionStatusFilter === "ERROR" && c.status === "OK") return false;
      if (!q) return true;
      const label = (METRIC_LABELS[c.metricKey] || c.metricKey).toLowerCase();
      return label.includes(q) || c.metricKey.toLowerCase().includes(q);
    });
  }, [data?.qualityGate?.conditions, conditionSearch, conditionStatusFilter]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    void fetchCodeQualityOverview(projectId, componentKey).then((res) => {
      if (!active) return;
      setData(res);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [projectId, componentKey, refreshTick]);

  if (loading) {
    return (
      <div className="a8s-glass-card flex items-center justify-center gap-2 rounded-2xl border border-[var(--app-border)] p-12 text-xs font-semibold text-muted">
        <LoaderCircle size={16} className="animate-spin text-primary" />
        {t("Loading quality overview...")}
      </div>
    );
  }

  if (!data?.available) {
    return (
      <div className="a8s-glass-card rounded-2xl border border-[var(--app-border)] p-8 text-center">
        <p className="text-sm font-semibold text-content">
          {t(data?.message) || t("Overview metrics are not available yet.")}
        </p>
      </div>
    );
  }

  const m = data.measures || {};
  const qgStatus = (data.qualityGate?.status || resolveMetric(m, "alert_status") || "NONE").toUpperCase();
  const isPassed = qgStatus === "OK";
  const isFailed = qgStatus === "ERROR";
  const conditions = data.qualityGate?.conditions || [];
  const warnings = data.lastAnalysis?.warnings || [];

  const isNew = scopeTab === "new";
  const secRating = isNew
    ? resolveMetric(m, "new_software_quality_security_rating", "new_security_rating", "software_quality_security_rating", "security_rating")
    : resolveMetric(m, "software_quality_security_rating", "security_rating");
  const relRating = isNew
    ? resolveMetric(m, "new_software_quality_reliability_rating", "new_reliability_rating", "software_quality_reliability_rating", "reliability_rating")
    : resolveMetric(m, "software_quality_reliability_rating", "reliability_rating");
  const maintRating = isNew
    ? resolveMetric(m, "new_software_quality_maintainability_rating", "new_maintainability_rating", "software_quality_maintainability_rating", "sqale_rating")
    : resolveMetric(m, "software_quality_maintainability_rating", "sqale_rating");

  const secCount = isNew
    ? resolveMetric(m, "new_software_quality_security_issues", "new_vulnerabilities") ?? "0"
    : resolveMetric(m, "software_quality_security_issues", "vulnerabilities") ?? "0";
  const relCount = isNew
    ? resolveMetric(m, "new_software_quality_reliability_issues", "new_bugs") ?? "0"
    : resolveMetric(m, "software_quality_reliability_issues", "bugs") ?? "0";
  const maintCount = isNew
    ? resolveMetric(m, "new_software_quality_maintainability_issues", "new_code_smells") ?? "0"
    : resolveMetric(m, "software_quality_maintainability_issues", "code_smells") ?? "0";
  const maintDebt = isNew
    ? resolveMetric(m, "new_software_quality_maintainability_remediation_effort", "new_technical_debt")
    : resolveMetric(m, "software_quality_maintainability_remediation_effort", "sqale_index");

  const accepted = isNew
    ? resolveMetric(m, "new_accepted_issues") ?? "0"
    : resolveMetric(m, "accepted_issues") ?? "0";
  const newIssuesTotal = resolveMetric(m, "new_violations") ?? "0";
  const coverage = isNew ? resolveMetric(m, "new_coverage") : resolveMetric(m, "coverage");
  const duplications = isNew
    ? resolveMetric(m, "new_duplicated_lines_density")
    : resolveMetric(m, "duplicated_lines_density");
  const hotspots = isNew
    ? resolveMetric(m, "new_security_hotspots") ?? "0"
    : resolveMetric(m, "security_hotspots") ?? "0";
  const hotspotsReviewed = isNew
    ? resolveMetric(m, "new_security_hotspots_reviewed")
    : resolveMetric(m, "security_hotspots_reviewed");

  const langs = parseLanguages(resolveMetric(m, "ncloc_language_distribution"));
  const totalLoc = langs.reduce((acc, l) => acc + l.loc, 0) || Number(resolveMetric(m, "ncloc") || 0);

  const dimensionBarData = [
    { name: "Security", count: Number(secCount) || 0, fill: "#e11d48" },
    { name: "Reliability", count: Number(relCount) || 0, fill: "#f59e0b" },
    { name: "Maintainability", count: Number(maintCount) || 0, fill: "#2e4f6b" },
    { name: "Hotspots", count: Number(hotspots) || 0, fill: "#0ea5e9" },
  ];

  const covNum = coverage !== undefined ? Math.min(100, Math.max(0, Number(coverage) || 0)) : 0;
  const dupNum = duplications !== undefined ? Math.min(100, Math.max(0, Number(duplications) || 0)) : 0;
  const cleanPct = Number((100 - dupNum).toFixed(1));
  const reviewedPct =
    hotspotsReviewed !== undefined
      ? Math.min(100, Math.max(0, Number(hotspotsReviewed) || 0))
      : Number(hotspots) === 0
        ? 100
        : 0;

  const healthBarData = [
    { metric: "Duplication-Free", score: cleanPct, fill: "#10b981" },
    { metric: "Hotspots Reviewed", score: reviewedPct, fill: "#0ea5e9" },
    { metric: "Test Coverage", score: covNum, fill: covNum >= 60 ? "#10b981" : "#f59e0b" },
  ];

  const langPieData = langs.slice(0, 6).map((l, idx) => ({
    name: formatLanguageLabel(l.lang),
    loc: l.loc,
    fill: LANG_COLORS[idx % LANG_COLORS.length],
  }));

  const rawProfileName = data.navigation?.qualityGate?.name || "";
  const profileLabel = rawProfileName
    ? rawProfileName.replace(/sonar\s*way/gi, "A8S Standard").replace(/sonarqube/gi, "A8S Quality")
    : "";

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-4"
    >
      {/* Quality Gate Hero Banner */}
      <div className="a8s-glass-card rounded-2xl border border-[var(--app-border)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className={`flex h-14 w-14 items-center justify-center rounded-xl border ${
                isPassed
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : isFailed
                    ? "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                    : "border-[var(--app-border)] bg-[var(--app-surface-subtle)] text-muted"
              }`}
            >
              {isPassed ? (
                <CheckCircle2 size={28} />
              ) : isFailed ? (
                <XCircle size={28} />
              ) : (
                <Clock size={28} />
              )}
            </div>
            <div>
              <p className="text-[11px] font-semibold text-muted">
                Quality Gate
              </p>
              <h2 className="text-2xl font-semibold tracking-tight text-content">
                {isPassed ? t("Passed") : isFailed ? t("Failed") : t("Not Computed")}
              </h2>
              {profileLabel ? (
                <p className="text-xs text-muted">
                  Profile: <span className="font-semibold text-content">{t(profileLabel)}</span>
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex flex-col items-end gap-2">
            <span className="text-xs text-muted">
              {t("Last analysis")}{" "}
              <span className="font-semibold text-content">
                {t(formatRelativeTime(data.navigation?.analysisDate || data.lastAnalysis?.executedAt))}
              </span>
            </span>
            {conditions.length > 0 ? (
              <button
                type="button"
                onClick={() => setShowConditions((p) => !p)}
                className="a8s-btn-glass h-8 px-3 text-xs font-semibold"
              >
                {conditions.length}{" "}{t("gate condition")}{conditions.length === 1 ? "" : t("s")}
                {showConditions ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>
            ) : null}
          </div>
        </div>

        {/* Warnings */}
        {warnings.length > 0 ? (
          <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
            <button
              type="button"
              onClick={() => setShowWarnings((p) => !p)}
              className="flex w-full items-center justify-between text-left text-xs font-semibold text-amber-700 dark:text-amber-300"
            >
              <span className="inline-flex items-center gap-2">
                <AlertTriangle size={14} />
                {t("The last analysis has")}{" "}{warnings.length}{" "}{t("warning")}{warnings.length === 1 ? "" : t("s")}.
              </span>
              <span className="underline">{showWarnings ? t("Hide details") : t("See details")}</span>
            </button>
            {showWarnings ? (
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-amber-700 dark:text-amber-300">
                {warnings.map((w, i) => (
                  <li key={i}>{w.replace(/<[^>]+>/g, "")}</li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}

        {/* Expandable Quality Gate Conditions */}
        {showConditions && conditions.length > 0 ? (
          <div className="mt-4 a8s-table-card">
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--app-border)] px-4 py-3">
              <div className="relative min-w-[200px] flex-1 sm:max-w-[260px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                <input
                  type="text"
                  value={conditionSearch}
                  onChange={(e) => setConditionSearch(e.target.value)}
                  placeholder={t("Search condition...")}
                  className="h-9 w-full rounded-full border border-[var(--form-input-border)] bg-[var(--form-input-bg)] pl-9 pr-8 text-xs text-content placeholder:text-muted outline-none transition focus:border-[var(--form-input-focus-border)]"
                />
                {conditionSearch ? (
                  <button
                    type="button"
                    onClick={() => setConditionSearch("")}
                    aria-label={t("Clear condition search")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-content cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>

              <div className="a8s-glass-tray inline-flex items-center gap-1 rounded-full p-1">
                {(
                  [
                    { id: "all", label: "All" },
                    { id: "OK", label: "Passed" },
                    { id: "ERROR", label: "Failed" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setConditionStatusFilter(opt.id)}
                    className={`relative isolate rounded-full px-2.5 py-1 text-xs font-semibold transition-[color,scale] duration-200 active:scale-[0.98] cursor-pointer ${
                      conditionStatusFilter === opt.id ? "text-white" : "text-muted hover:text-content"
                    }`}
                  >
                    {conditionStatusFilter === opt.id ? <ActivePill layoutId="overview-tab-1" /> : null}
                    {t(opt.label)}
                  </button>
                ))}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="a8s-table">
                <thead>
                  <tr>
                    <th>{t("Condition")}</th>
                    <th>{t("Actual")}</th>
                    <th>{t("Threshold")}</th>
                    <th>{t("Status")}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredConditions.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-xs text-muted">
                        {t("No gate conditions match your filter.")}
                      </td>
                    </tr>
                  ) : (
                    filteredConditions.map((c, idx) => (
                      <tr key={idx}>
                        <td className="font-semibold text-content">
                          {t(METRIC_LABELS[c.metricKey]) || c.metricKey}
                        </td>
                        <td className="font-mono tabular-nums">{c.actualValue ?? "—"}</td>
                        <td className="font-mono tabular-nums text-muted">
                          {c.comparator === "LT" ? "<" : ">"} {c.errorThreshold ?? "—"}
                        </td>
                        <td>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              c.status === "OK"
                                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                : "bg-rose-500/10 text-rose-700 dark:text-rose-300"
                            }`}
                          >
                            {c.status === "OK" ? t("Passed") : t("Failed")}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </div>

      {/* Scope Toggle: New Code / Overall Code */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full border border-[var(--app-border)] bg-[var(--app-surface)] p-1">
          <button
            type="button"
            onClick={() => setScopeTab("overall")}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              scopeTab === "overall"
                ? "bg-primary text-white "
                : "text-muted hover:text-content"
            }`}
          >
            {t("Overall Code")}
          </button>
          <button
            type="button"
            onClick={() => setScopeTab("new")}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              scopeTab === "new"
                ? "bg-primary text-white "
                : "text-muted hover:text-content"
            }`}
          >
            {t("New Code")}
          </button>
        </div>
        {scopeTab === "new" && data.period?.date ? (
          <span className="text-xs text-muted">
            {t("New code since")}{" "}
            <span className="font-semibold text-content">
              {new Date(data.period.date).toLocaleDateString()}
            </span>
          </span>
        ) : null}
      </div>

      {/* Software Qualities Cards (Clickable -> Issues) */}
      <div className="grid gap-3 md:grid-cols-3">
        {[
          {
            title: "Security",
            quality: "SECURITY",
            icon: ShieldAlert,
            accent: "#e11d48",
            count: secCount,
            rating: secRating,
            hint: "Vulnerabilities & security weaknesses",
          },
          {
            title: "Reliability",
            quality: "RELIABILITY",
            icon: Bug,
            accent: "#f59e0b",
            count: relCount,
            rating: relRating,
            hint: "Bugs & runtime reliability defects",
          },
          {
            title: "Maintainability",
            quality: "MAINTAINABILITY",
            icon: Wrench,
            accent: "#3b82f6",
            count: maintCount,
            rating: maintRating,
            hint: maintDebt ? `Estimated debt: ${formatMinutesToEffort(maintDebt)}` : "Code smells & technical debt",
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.title}
              type="button"
              onClick={() =>
                onNavigate({
                  tab: "issues",
                  issueFilters: {
                    impactSoftwareQualities: card.quality,
                    ...(isNew ? { inNewCodePeriod: "true" } : {}),
                  },
                })
              }
              className="a8s-glass-card group flex flex-col justify-between rounded-2xl border border-[var(--app-border)] p-4.5 text-left transition hover:border-primary/40"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-muted">
                  <span
                    className="flex h-6 w-6 items-center justify-center rounded-lg"
                    style={{ background: `${card.accent}15`, color: card.accent }}
                  >
                    <Icon size={13} />
                  </span>
                  {t(card.title)}
                </span>
                <RatingBadge value={card.rating} size="md" />
              </div>
              <div className="mt-3.5 flex items-baseline gap-2">
                <span className="text-3xl font-semibold tabular-nums text-content">
                  <NumberTicker value={Number(card.count) || 0} />
                </span>
                <span className="text-xs text-muted">{t("open issue")}{card.count === "1" ? "" : t("s")}</span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-muted">
                <span className="truncate">{t(card.hint)}</span>
                <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-primary opacity-0 transition group-hover:opacity-100">
                  {t("Inspect")}{" "}<ArrowRight size={11} />
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Secondary Metric Cards (Accepted, Coverage, Duplications, Hotspots) */}
      <div className="a8s-stagger grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() =>
            onNavigate({
              tab: "issues",
              issueFilters: isNew ? { inNewCodePeriod: "true" } : { issueStatuses: "ACCEPTED" },
            })
          }
          className="a8s-glass-card rounded-2xl border border-[var(--app-border)] p-4 text-left transition hover:border-primary/40"
        >
          <p className="text-xs font-semibold text-muted">
            {isNew ? t("New Issues") : t("Accepted Issues")}
          </p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-content">
            {isNew ? newIssuesTotal : accepted}
          </p>
          <p className="mt-1 text-[11px] text-muted">
            {isNew ? t("Total issues introduced in new code") : t("Valid issues deferred by team")}
          </p>
        </button>

        <button
          type="button"
          onClick={() =>
            onNavigate({
              tab: "measures",
              measureDomain: "coverage",
              measureMetric: isNew ? "new_coverage" : "coverage",
            })
          }
          className="a8s-glass-card rounded-2xl border border-[var(--app-border)] p-4 text-left transition hover:border-primary/40"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-muted">{t("Coverage")}</p>
            <CoverageDonut value={coverage} size={22} />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-content">
            {coverage !== undefined ? `${Number(coverage).toFixed(1)}%` : "—"}
          </p>
          <p className="mt-1 text-[11px] text-muted">
            {resolveMetric(m, isNew ? "new_uncovered_lines" : "uncovered_lines")
              ? t("{0} uncovered lines", [resolveMetric(m, isNew ? "new_uncovered_lines" : "uncovered_lines")])
              : t("Test coverage ratio")}
          </p>
        </button>

        <button
          type="button"
          onClick={() =>
            onNavigate({
              tab: "measures",
              measureDomain: "duplications",
              measureMetric: isNew ? "new_duplicated_lines_density" : "duplicated_lines_density",
            })
          }
          className="a8s-glass-card rounded-2xl border border-[var(--app-border)] p-4 text-left transition hover:border-primary/40"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-muted">{t("Duplications")}</p>
            <DuplicationDot value={duplications} />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-content">
            {duplications !== undefined ? `${Number(duplications).toFixed(1)}%` : "—"}
          </p>
          <p className="mt-1 text-[11px] text-muted">
            {resolveMetric(m, isNew ? "new_duplicated_blocks" : "duplicated_blocks")
              ? t("{0} duplicated blocks", [resolveMetric(m, isNew ? "new_duplicated_blocks" : "duplicated_blocks")])
              : t("Duplicated lines density")}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate({ tab: "hotspots" })}
          className="a8s-glass-card rounded-2xl border border-[var(--app-border)] p-4 text-left transition hover:border-primary/40"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-muted">{t("Security Hotspots")}</p>
            <ShieldCheck size={18} className="text-emerald-700 dark:text-emerald-300" />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-content">{hotspots}</p>
          <p className="mt-1 text-[11px] text-muted">
            {hotspotsReviewed !== undefined
              ? t("{0}% reviewed", [Number(hotspotsReviewed).toFixed(0)])
              : t("No hotspots pending review")}
          </p>
        </button>
      </div>

      {/* 3 Interactive shadcn/ui Visual Analytics Charts */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Chart 1: Bar Chart — Open Issues by Quality Dimension */}
        <div className="a8s-glass-card rounded-2xl border border-[var(--app-border)] p-4 lg:col-span-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 size={15} className="text-primary" />
              <h3 className="text-xs font-semibold text-content">{t("Issues by Quality Dimension")}</h3>
            </div>
            <span className="text-[11px] text-muted">
              {Number(secCount) + Number(relCount) + Number(maintCount)}{" "}{t("total")}
            </span>
          </div>
          <ChartContainer config={DIMENSION_CHART_CONFIG} className="h-48 w-full aspect-auto">
            <BarChart data={dimensionBarData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.25} />
              <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={8} fontSize={10.5} />
              <YAxis tickLine={false} axisLine={false} fontSize={10.5} allowDecimals={false} />
              <ChartTooltip content={<ChartTooltipContent hideLabel />} />
              <Bar dataKey="count" radius={[8, 8, 0, 0]} maxBarSize={36}>
                {dimensionBarData.map((entry) => (
                  <Cell key={entry.name} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ChartContainer>
        </div>

        {/* Chart 2: Horizontal Bar Chart — Code Health Indicators (%) */}
        <div className="a8s-glass-card rounded-2xl border border-[var(--app-border)] p-4 lg:col-span-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Gauge size={15} className="text-emerald-700 dark:text-emerald-300" />
              <h3 className="text-xs font-semibold text-content">{t("Code Health Indicators")}</h3>
            </div>
            <span className="text-[11px] text-muted">0 – 100%</span>
          </div>
          <ChartContainer config={HEALTH_CHART_CONFIG} className="h-48 w-full aspect-auto">
            <BarChart
              data={healthBarData}
              layout="vertical"
              margin={{ top: 6, right: 16, left: 6, bottom: 6 }}
            >
              <CartesianGrid horizontal={false} strokeDasharray="3 3" opacity={0.25} />
              <XAxis type="number" domain={[0, 100]} tickLine={false} axisLine={false} fontSize={10.5} unit="%" />
              <YAxis
                dataKey="metric"
                type="category"
                tickLine={false}
                axisLine={false}
                width={106}
                fontSize={10.5}
              />
              <ChartTooltip content={<ChartTooltipContent hideLabel />} />
              <Bar dataKey="score" radius={[0, 8, 8, 0]} barSize={22}>
                {healthBarData.map((entry) => (
                  <Cell key={entry.metric} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ChartContainer>
        </div>

        {/* Chart 3: Donut Pie Chart — Codebase Language Mix */}
        <div className="a8s-glass-card rounded-2xl border border-[var(--app-border)] p-4 lg:col-span-4">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <PieChartIcon size={15} className="text-sky-700 dark:text-sky-300" />
              <h3 className="text-xs font-semibold text-content">{t("Language Distribution")}</h3>
            </div>
            <span className="text-[11px] font-semibold text-muted">{formatLoc(totalLoc)} LOC</span>
          </div>
          {langPieData.length === 0 ? (
            <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-[var(--app-border)] text-xs text-muted">
              {t("No language metrics yet")}
            </div>
          ) : (
            <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-2">
              <ChartContainer config={LANG_CHART_CONFIG} className="mx-auto h-44 w-full aspect-auto">
                <PieChart>
                  <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                  <Pie
                    data={langPieData}
                    dataKey="loc"
                    nameKey="name"
                    innerRadius={38}
                    outerRadius={66}
                    paddingAngle={3}
                    strokeWidth={2}
                  >
                    {langPieData.map((entry) => (
                      <Cell key={entry.name} fill={entry.fill} />
                    ))}
                  </Pie>
                </PieChart>
              </ChartContainer>
              <div className="space-y-1.5 text-xs">
                {langPieData.map((l) => {
                  const pct = totalLoc > 0 ? Math.round((l.loc / totalLoc) * 100) : 0;
                  return (
                    <div key={l.name} className="flex items-center justify-between gap-2">
                      <span className="inline-flex min-w-0 items-center gap-1.5 text-muted">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: l.fill }}
                        />
                        <span className="truncate font-semibold text-content">{l.name}</span>
                      </span>
                      <span className="shrink-0 font-mono text-[11px] text-muted">
                        {formatLoc(l.loc)} ({pct}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
