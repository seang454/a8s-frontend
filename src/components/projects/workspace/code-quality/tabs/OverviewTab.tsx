"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bug,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  LoaderCircle,
  ShieldAlert,
  ShieldCheck,
  Wrench,
  XCircle,
} from "lucide-react";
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

const LANG_COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#06b6d4"];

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
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [scopeTab, setScopeTab] = useState<"overall" | "new">("overall");
  const [showWarnings, setShowWarnings] = useState(false);
  const [showConditions, setShowConditions] = useState(false);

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
        Loading quality overview...
      </div>
    );
  }

  if (!data?.available) {
    return (
      <div className="a8s-glass-card rounded-2xl border border-[var(--app-border)] p-8 text-center">
        <p className="text-sm font-semibold text-content">
          {data?.message || "Overview metrics are not available yet."}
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

  return (
    <div className="space-y-4">
      {/* Quality Gate Hero Banner */}
      <div className="a8s-glass-card rounded-2xl border border-[var(--app-border)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className={`flex h-14 w-14 items-center justify-center rounded-2xl border ${
                isPassed
                  ? "border-emerald-500/30 bg-emerald-500/12 text-emerald-500"
                  : isFailed
                    ? "border-rose-500/30 bg-rose-500/12 text-rose-500"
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
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
                Quality Gate
              </p>
              <h2 className="text-2xl font-extrabold tracking-tight text-content">
                {isPassed ? "Passed" : isFailed ? "Failed" : "Not Computed"}
              </h2>
              {data.navigation?.qualityGate?.name ? (
                <p className="text-xs text-muted">
                  Profile: <span className="font-semibold text-content">{data.navigation.qualityGate.name}</span>
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex flex-col items-end gap-2">
            <span className="text-xs text-muted">
              Last analysis{" "}
              <span className="font-semibold text-content">
                {formatRelativeTime(data.navigation?.analysisDate || data.lastAnalysis?.executedAt)}
              </span>
            </span>
            {conditions.length > 0 ? (
              <button
                type="button"
                onClick={() => setShowConditions((p) => !p)}
                className="a8s-btn-glass h-8 px-3 text-xs font-semibold"
              >
                {conditions.length} gate condition{conditions.length === 1 ? "" : "s"}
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
                The last analysis has {warnings.length} warning{warnings.length === 1 ? "" : "s"}.
              </span>
              <span className="underline">{showWarnings ? "Hide details" : "See details"}</span>
            </button>
            {showWarnings ? (
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-amber-800 dark:text-amber-200">
                {warnings.map((w, i) => (
                  <li key={i}>{w.replace(/<[^>]+>/g, "")}</li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}

        {/* Expandable Quality Gate Conditions */}
        {showConditions && conditions.length > 0 ? (
          <div className="mt-4 overflow-x-auto rounded-xl border border-[var(--app-border)]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--app-border)] bg-[var(--app-surface-subtle)] text-[11px] uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-3 py-2">Condition</th>
                  <th className="px-3 py-2">Actual</th>
                  <th className="px-3 py-2">Threshold</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--app-border)]">
                {conditions.map((c, idx) => (
                  <tr key={idx}>
                    <td className="px-3 py-2 font-semibold text-content">
                      {METRIC_LABELS[c.metricKey] || c.metricKey}
                    </td>
                    <td className="px-3 py-2 font-mono">{c.actualValue ?? "—"}</td>
                    <td className="px-3 py-2 font-mono text-muted">
                      {c.comparator === "LT" ? "<" : ">"} {c.errorThreshold ?? "—"}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          c.status === "OK"
                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                            : "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {c.status === "OK" ? "Passed" : "Failed"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>

      {/* Scope Toggle: New Code / Overall Code */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-1">
          <button
            type="button"
            onClick={() => setScopeTab("overall")}
            className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${
              scopeTab === "overall"
                ? "bg-primary text-white shadow-sm"
                : "text-muted hover:text-content"
            }`}
          >
            Overall Code
          </button>
          <button
            type="button"
            onClick={() => setScopeTab("new")}
            className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${
              scopeTab === "new"
                ? "bg-primary text-white shadow-sm"
                : "text-muted hover:text-content"
            }`}
          >
            New Code
          </button>
        </div>
        {scopeTab === "new" && data.period?.date ? (
          <span className="text-xs text-muted">
            New code since{" "}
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
            accent: "#ef4444",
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
              className="a8s-glass-card group flex flex-col justify-between rounded-2xl border border-[var(--app-border)] p-4.5 text-left transition hover:border-primary/40 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted">
                  <span
                    className="flex h-6 w-6 items-center justify-center rounded-lg"
                    style={{ background: `${card.accent}15`, color: card.accent }}
                  >
                    <Icon size={13} />
                  </span>
                  {card.title}
                </span>
                <RatingBadge value={card.rating} size="md" />
              </div>
              <div className="mt-3.5 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold tabular-nums text-content">
                  {card.count}
                </span>
                <span className="text-xs text-muted">open issue{card.count === "1" ? "" : "s"}</span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-muted">
                <span className="truncate">{card.hint}</span>
                <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-primary opacity-0 transition group-hover:opacity-100">
                  Inspect <ArrowRight size={11} />
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Secondary Metric Cards (Accepted, Coverage, Duplications, Hotspots) */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
          <p className="text-xs font-bold text-muted">
            {isNew ? "New Issues" : "Accepted Issues"}
          </p>
          <p className="mt-2 text-2xl font-extrabold tabular-nums text-content">
            {isNew ? newIssuesTotal : accepted}
          </p>
          <p className="mt-1 text-[11px] text-muted">
            {isNew ? "Total issues introduced in new code" : "Valid issues deferred by team"}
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
            <p className="text-xs font-bold text-muted">Coverage</p>
            <CoverageDonut value={coverage} size={22} />
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums text-content">
            {coverage !== undefined ? `${Number(coverage).toFixed(1)}%` : "—"}
          </p>
          <p className="mt-1 text-[11px] text-muted">
            {resolveMetric(m, isNew ? "new_uncovered_lines" : "uncovered_lines")
              ? `${resolveMetric(m, isNew ? "new_uncovered_lines" : "uncovered_lines")} uncovered lines`
              : "Test coverage ratio"}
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
            <p className="text-xs font-bold text-muted">Duplications</p>
            <DuplicationDot value={duplications} />
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums text-content">
            {duplications !== undefined ? `${Number(duplications).toFixed(1)}%` : "—"}
          </p>
          <p className="mt-1 text-[11px] text-muted">
            {resolveMetric(m, isNew ? "new_duplicated_blocks" : "duplicated_blocks")
              ? `${resolveMetric(m, isNew ? "new_duplicated_blocks" : "duplicated_blocks")} duplicated blocks`
              : "Duplicated lines density"}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate({ tab: "hotspots" })}
          className="a8s-glass-card rounded-2xl border border-[var(--app-border)] p-4 text-left transition hover:border-primary/40"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-muted">Security Hotspots</p>
            <ShieldCheck size={18} className="text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums text-content">{hotspots}</p>
          <p className="mt-1 text-[11px] text-muted">
            {hotspotsReviewed !== undefined
              ? `${Number(hotspotsReviewed).toFixed(0)}% reviewed`
              : "No hotspots pending review"}
          </p>
        </button>
      </div>

      {/* Language Breakdown Bar */}
      {langs.length > 0 ? (
        <div className="a8s-glass-card rounded-2xl border border-[var(--app-border)] p-4">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-xs font-bold text-content">Codebase Language Breakdown</span>
            <span className="text-xs font-semibold text-muted">
              {formatLoc(totalLoc)} Lines of Code
            </span>
          </div>
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--app-border)]">
            {langs.map((l, idx) => (
              <div
                key={l.lang}
                style={{
                  width: `${totalLoc > 0 ? (l.loc / totalLoc) * 100 : 0}%`,
                  backgroundColor: LANG_COLORS[idx % LANG_COLORS.length],
                }}
                title={`${formatLanguageLabel(l.lang)}: ${formatLoc(l.loc)} lines`}
              />
            ))}
          </div>
          <div className="mt-2.5 flex flex-wrap gap-3 text-xs">
            {langs.map((l, idx) => (
              <span key={l.lang} className="inline-flex items-center gap-1.5 text-muted">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: LANG_COLORS[idx % LANG_COLORS.length] }}
                />
                <span className="font-semibold text-content">{formatLanguageLabel(l.lang)}</span>
                <span>{formatLoc(l.loc)}</span>
              </span>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
