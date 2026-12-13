"use client";

import { useMemo, useState } from "react";
import {
  ArrowDownAZ,
  ArrowRight,
  ArrowUpAZ,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Code2,
  Download,
  Layers,
  RefreshCw,
  Search,
  ShieldCheck,
  Star,
  X,
  XCircle,
} from "lucide-react";
import {
  CoverageDonut,
  DuplicationDot,
  QualityGateBadge,
  RatingBadge,
  SizeBadge,
  formatLanguageLabel,
  formatLoc,
  formatRelativeTime,
  parseLanguages,
  ratingNumberToLetter,
  resolveMetric,
} from "./QualityBadges";
import type {
  CodeQualityComponentSummary,
  DrilldownIntent,
  QualityPerspective,
} from "./types";

type PortfolioFilters = {
  qualityGate: string | null;
  security: string | null;
  reliability: string | null;
  maintainability: string | null;
  securityReview: string | null;
  coverage: string | null;
  duplications: string | null;
  size: string | null;
  language: string | null;
  tag: string | null;
};

const EMPTY_FILTERS: PortfolioFilters = {
  qualityGate: null,
  security: null,
  reliability: null,
  maintainability: null,
  securityReview: null,
  coverage: null,
  duplications: null,
  size: null,
  language: null,
  tag: null,
};

function coverageBucket(raw?: string): string {
  if (raw === undefined || raw === "") return "none";
  const v = Number(raw);
  if (Number.isNaN(v)) return "none";
  if (v >= 80) return "80+";
  if (v >= 70) return "70-80";
  if (v >= 50) return "50-70";
  if (v >= 30) return "30-50";
  return "<30";
}

function duplicationBucket(raw?: string): string {
  if (raw === undefined || raw === "") return "none";
  const v = Number(raw);
  if (Number.isNaN(v)) return "none";
  if (v < 3) return "<3";
  if (v < 5) return "3-5";
  if (v < 10) return "5-10";
  if (v < 20) return "10-20";
  return "20+";
}

function sizeBucket(raw?: string): string {
  const n = Number(raw || 0);
  if (n >= 500_000) return "XL";
  if (n >= 100_000) return "L";
  if (n >= 10_000) return "M";
  if (n >= 1_000) return "S";
  return "XS";
}

function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function FacetSection({
  title,
  subtitle,
  defaultOpen = true,
  children,
}: {
  title: string;
  subtitle?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-[var(--app-border)] py-3 last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between text-left"
      >
        <span className="text-xs font-bold tracking-tight text-content">{title}</span>
        {open ? (
          <ChevronDown size={14} className="text-muted" />
        ) : (
          <ChevronRight size={14} className="text-muted" />
        )}
      </button>
      {open ? (
        <div className="mt-2 space-y-1">
          {subtitle ? (
            <p className="mb-2 text-[11px] leading-snug text-muted">{subtitle}</p>
          ) : null}
          {children}
        </div>
      ) : null}
    </div>
  );
}

function FacetRow({
  active,
  icon,
  label,
  count,
  maxCount,
  onClick,
}: {
  active: boolean;
  icon?: React.ReactNode;
  label: string;
  count: number;
  maxCount: number;
  onClick: () => void;
}) {
  const widthPct = maxCount > 0 ? Math.max(count > 0 ? 8 : 0, Math.round((count / maxCount) * 100)) : 0;
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition ${
        active
          ? "border border-primary/40 bg-primary/10 font-semibold text-primary"
          : "border border-transparent text-content hover:bg-[var(--app-surface-subtle)]"
      }`}
    >
      <span className="flex min-w-0 items-center gap-2">
        {icon}
        <span className="truncate">{label}</span>
      </span>
      <span className="flex shrink-0 items-center gap-2">
        <span className="text-[11px] font-semibold tabular-nums text-muted">{count}</span>
        <span className="h-1.5 w-10 overflow-hidden rounded-full bg-[var(--app-border)]">
          <span
            className="block h-full rounded-full bg-primary/55 transition-all"
            style={{ width: `${widthPct}%` }}
          />
        </span>
      </span>
    </button>
  );
}

export function CodeQualityServicesList({
  projectName,
  components,
  loading,
  onRefresh,
  onSelectComponent,
}: {
  projectName: string;
  components: CodeQualityComponentSummary[];
  loading: boolean;
  onRefresh: () => void;
  onSelectComponent: (componentKey: string, intent?: DrilldownIntent) => void;
}) {
  const [search, setSearch] = useState("");
  const [perspective, setPerspective] = useState<QualityPerspective>("overall");
  const [sortBy, setSortBy] = useState<
    "name" | "lastAnalysis" | "ncloc" | "maintainability" | "coverage"
  >("name");
  const [sortAsc, setSortAsc] = useState(true);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem("a8s:code-quality:favorites");
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [filters, setFilters] = useState<PortfolioFilters>(EMPTY_FILTERS);
  const [langQuery, setLangQuery] = useState("");
  const [tagQuery, setTagQuery] = useState("");
  const [exportOpen, setExportOpen] = useState(false);

  const toggleFavorite = (key: string) => {
    setFavorites((prev) => {
      const next = prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key];
      try {
        window.localStorage.setItem("a8s:code-quality:favorites", JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const toggleFilter = <K extends keyof PortfolioFilters>(field: K, value: string) => {
    setFilters((prev) => ({
      ...prev,
      [field]: prev[field] === value ? null : value,
    }));
  };

  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  const normalized = useMemo(() => {
    return components.map((comp) => {
      const m = comp.measures || {};
      const isNew = perspective === "new";
      const qg = (resolveMetric(m, "alert_status") || "PENDING").toUpperCase();
      const secRating = ratingNumberToLetter(
        isNew
          ? resolveMetric(m, "new_security_rating", "software_quality_security_rating", "security_rating")
          : resolveMetric(m, "software_quality_security_rating", "security_rating"),
      ) || "A";
      const relRating = ratingNumberToLetter(
        isNew
          ? resolveMetric(m, "new_reliability_rating", "software_quality_reliability_rating", "reliability_rating")
          : resolveMetric(m, "software_quality_reliability_rating", "reliability_rating"),
      ) || "A";
      const maintRating = ratingNumberToLetter(
        isNew
          ? resolveMetric(m, "new_maintainability_rating", "software_quality_maintainability_rating", "sqale_rating")
          : resolveMetric(m, "software_quality_maintainability_rating", "sqale_rating"),
      ) || "A";
      const reviewRating = ratingNumberToLetter(
        resolveMetric(m, "security_review_rating"),
      ) || "A";

      const secIssues = resolveMetric(m, "software_quality_security_issues", "vulnerabilities") ?? "0";
      const relIssues = resolveMetric(m, "software_quality_reliability_issues", "bugs") ?? "0";
      const maintIssues = resolveMetric(m, "software_quality_maintainability_issues", "code_smells") ?? "0";
      const hotspots = resolveMetric(m, isNew ? "new_security_hotspots" : "security_hotspots") ?? "0";
      const hotspotsReviewed = resolveMetric(
        m,
        isNew ? "new_security_hotspots_reviewed" : "security_hotspots_reviewed",
      );
      const coverage = resolveMetric(m, isNew ? "new_coverage" : "coverage");
      const duplications = resolveMetric(
        m,
        isNew ? "new_duplicated_lines_density" : "duplicated_lines_density",
      );
      const ncloc = resolveMetric(m, "ncloc") ?? "0";
      const langs = parseLanguages(resolveMetric(m, "ncloc_language_distribution"));

      return {
        ...comp,
        qg,
        secRating,
        relRating,
        maintRating,
        reviewRating,
        secIssues,
        relIssues,
        maintIssues,
        hotspots,
        hotspotsReviewed,
        coverage,
        duplications,
        ncloc,
        langs,
        covBucket: coverageBucket(coverage),
        dupBucket: duplicationBucket(duplications),
        szBucket: sizeBucket(ncloc),
      };
    });
  }, [components, perspective]);

  const facetCounts = useMemo(() => {
    const countBy = (fn: (item: (typeof normalized)[number]) => string) => {
      const map: Record<string, number> = {};
      normalized.forEach((item) => {
        const k = fn(item);
        map[k] = (map[k] || 0) + 1;
      });
      return map;
    };
    const langCounts: Record<string, number> = {};
    const tagCounts: Record<string, number> = {};
    normalized.forEach((item) => {
      item.langs.forEach((l) => {
        langCounts[l.lang] = (langCounts[l.lang] || 0) + 1;
      });
      (item.tags || []).forEach((t) => {
        tagCounts[t] = (tagCounts[t] || 0) + 1;
      });
    });

    return {
      qg: countBy((i) => (i.qg === "OK" ? "OK" : "ERROR")),
      sec: countBy((i) => i.secRating),
      rel: countBy((i) => i.relRating),
      maint: countBy((i) => i.maintRating),
      review: countBy((i) => i.reviewRating),
      cov: countBy((i) => i.covBucket),
      dup: countBy((i) => i.dupBucket),
      size: countBy((i) => i.szBucket),
      langs: Object.entries(langCounts).sort((a, b) => b[1] - a[1]),
      tags: Object.entries(tagCounts).sort((a, b) => b[1] - a[1]),
    };
  }, [normalized]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return normalized
      .filter((item) => {
        if (onlyFavorites && !favorites.includes(item.key)) return false;
        if (q && !item.name.toLowerCase().includes(q) && !item.key.toLowerCase().includes(q)) {
          return false;
        }
        if (filters.qualityGate && (item.qg === "OK" ? "OK" : "ERROR") !== filters.qualityGate) {
          return false;
        }
        if (filters.security && item.secRating !== filters.security) return false;
        if (filters.reliability && item.relRating !== filters.reliability) return false;
        if (filters.maintainability && item.maintRating !== filters.maintainability) return false;
        if (filters.securityReview && item.reviewRating !== filters.securityReview) return false;
        if (filters.coverage && item.covBucket !== filters.coverage) return false;
        if (filters.duplications && item.dupBucket !== filters.duplications) return false;
        if (filters.size && item.szBucket !== filters.size) return false;
        if (filters.language && !item.langs.some((l) => l.lang === filters.language)) return false;
        if (filters.tag && !(item.tags || []).includes(filters.tag)) return false;
        return true;
      })
      .sort((a, b) => {
        let cmp = 0;
        if (sortBy === "name") cmp = a.name.localeCompare(b.name);
        else if (sortBy === "lastAnalysis") {
          cmp = Date.parse(a.lastAnalysisDate || "0") - Date.parse(b.lastAnalysisDate || "0");
        } else if (sortBy === "ncloc") cmp = Number(a.ncloc) - Number(b.ncloc);
        else if (sortBy === "maintainability") cmp = Number(a.maintIssues) - Number(b.maintIssues);
        else if (sortBy === "coverage") cmp = Number(a.coverage || 0) - Number(b.coverage || 0);
        return sortAsc ? cmp : -cmp;
      });
  }, [normalized, search, onlyFavorites, favorites, filters, sortBy, sortAsc]);

  const maxCount = Math.max(1, normalized.length);

  const portfolioStats = useMemo(() => {
    const passed = normalized.filter((i) => i.qg === "OK").length;
    const totalIssues = normalized.reduce(
      (sum, i) => sum + Number(i.secIssues || 0) + Number(i.relIssues || 0) + Number(i.maintIssues || 0),
      0,
    );
    const totalLoc = normalized.reduce((sum, i) => sum + Number(i.ncloc || 0), 0);
    const covItems = normalized.filter((i) => i.coverage !== undefined);
    const avgCov =
      covItems.length > 0
        ? covItems.reduce((sum, i) => sum + Number(i.coverage || 0), 0) / covItems.length
        : null;
    return { passed, total: normalized.length, totalIssues, totalLoc, avgCov };
  }, [normalized]);

  const handleExport = (format: "csv" | "json") => {
    setExportOpen(false);
    if (format === "json") {
      downloadFile(
        `${projectName}-code-quality.json`,
        JSON.stringify(filtered, null, 2),
        "application/json",
      );
      return;
    }
    const header = [
      "Service",
      "Quality Gate",
      "Security",
      "Reliability",
      "Maintainability",
      "Coverage %",
      "Duplications %",
      "Lines of Code",
      "Last Analysis",
    ];
    const rows = filtered.map((item) => [
      item.name,
      item.qg === "OK" ? "Passed" : "Failed",
      `${item.secRating} (${item.secIssues})`,
      `${item.relRating} (${item.relIssues})`,
      `${item.maintRating} (${item.maintIssues})`,
      item.coverage ?? "N/A",
      item.duplications ?? "N/A",
      item.ncloc,
      item.lastAnalysisDate || "",
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    downloadFile(`${projectName}-code-quality.csv`, csv, "text/csv;charset=utf-8");
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[270px_minmax(0,1fr)]">
      {/* Left Facet Sidebar (Sticky) */}
      <aside className="a8s-glass-card h-fit max-h-[calc(100vh-8.5rem)] overflow-y-auto rounded-2xl border border-[var(--app-border)] p-4 lg:sticky lg:top-4">
        <div className="mb-2 flex items-center justify-between border-b border-[var(--app-border)] pb-2.5">
          <span className="text-xs font-extrabold uppercase tracking-wider text-muted">
            Filters
          </span>
          {activeFilterCount > 0 ? (
            <button
              type="button"
              onClick={() => setFilters(EMPTY_FILTERS)}
              className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold text-rose-500 hover:bg-rose-500/10"
            >
              <X size={12} /> Clear ({activeFilterCount})
            </button>
          ) : null}
        </div>

        <FacetSection title="Quality Gate">
          <FacetRow
            active={filters.qualityGate === "OK"}
            icon={<CheckCircle2 size={13} className="text-emerald-500" />}
            label="Passed"
            count={facetCounts.qg.OK || 0}
            maxCount={maxCount}
            onClick={() => toggleFilter("qualityGate", "OK")}
          />
          <FacetRow
            active={filters.qualityGate === "ERROR"}
            icon={<XCircle size={13} className="text-rose-500" />}
            label="Failed"
            count={facetCounts.qg.ERROR || 0}
            maxCount={maxCount}
            onClick={() => toggleFilter("qualityGate", "ERROR")}
          />
        </FacetSection>

        <FacetSection title="Security">
          {(["A", "B", "C", "D", "E"] as const).map((grade, idx) => (
            <FacetRow
              key={grade}
              active={filters.security === grade}
              icon={<RatingBadge value={grade} size="xs" />}
              label={
                ["≥ 0 info issues", "≥ 1 low issue", "≥ 1 medium issue", "≥ 1 high issue", "≥ 1 blocker issue"][idx]
              }
              count={facetCounts.sec[grade] || 0}
              maxCount={maxCount}
              onClick={() => toggleFilter("security", grade)}
            />
          ))}
        </FacetSection>

        <FacetSection title="Reliability">
          {(["A", "B", "C", "D", "E"] as const).map((grade, idx) => (
            <FacetRow
              key={grade}
              active={filters.reliability === grade}
              icon={<RatingBadge value={grade} size="xs" />}
              label={
                ["≥ 0 info issues", "≥ 1 low issue", "≥ 1 medium issue", "≥ 1 high issue", "≥ 1 blocker issue"][idx]
              }
              count={facetCounts.rel[grade] || 0}
              maxCount={maxCount}
              onClick={() => toggleFilter("reliability", grade)}
            />
          ))}
        </FacetSection>

        <FacetSection
          title="Maintainability"
          subtitle="Ratio of estimated time needed to fix maintainability issues to project size"
        >
          {(["A", "B", "C", "D", "E"] as const).map((grade, idx) => (
            <FacetRow
              key={grade}
              active={filters.maintainability === grade}
              icon={<RatingBadge value={grade} size="xs" />}
              label={["≤ 5% to 0%", "≥ 5% to <10%", "≥ 10% to <20%", "≥ 20% to <50%", "≥ 50%"][idx]}
              count={facetCounts.maint[grade] || 0}
              maxCount={maxCount}
              onClick={() => toggleFilter("maintainability", grade)}
            />
          ))}
        </FacetSection>

        <FacetSection
          title="Security Review"
          subtitle="Percentage of reviewed (fixed or safe) security hotspots"
        >
          {(["A", "B", "C", "D", "E"] as const).map((grade, idx) => (
            <FacetRow
              key={grade}
              active={filters.securityReview === grade}
              icon={<RatingBadge value={grade} size="xs" />}
              label={["≥ 80%", "≥ 70% to <80%", "≥ 50% to <70%", "≥ 30% to <50%", "< 30%"][idx]}
              count={facetCounts.review[grade] || 0}
              maxCount={maxCount}
              onClick={() => toggleFilter("securityReview", grade)}
            />
          ))}
        </FacetSection>

        <FacetSection title="Coverage">
          {[
            { id: "80+", label: "≥ 80%", sample: 90 },
            { id: "70-80", label: "70% - 80%", sample: 75 },
            { id: "50-70", label: "50% - 70%", sample: 60 },
            { id: "30-50", label: "30% - 50%", sample: 40 },
            { id: "<30", label: "< 30%", sample: 10 },
            { id: "none", label: "No data", sample: null },
          ].map((b) => (
            <FacetRow
              key={b.id}
              active={filters.coverage === b.id}
              icon={<CoverageDonut value={b.sample} size={15} />}
              label={b.label}
              count={facetCounts.cov[b.id] || 0}
              maxCount={maxCount}
              onClick={() => toggleFilter("coverage", b.id)}
            />
          ))}
        </FacetSection>

        <FacetSection title="Duplications">
          {[
            { id: "<3", label: "< 3%", sample: 1 },
            { id: "3-5", label: "3% - 5%", sample: 4 },
            { id: "5-10", label: "5% - 10%", sample: 7 },
            { id: "10-20", label: "10% - 20%", sample: 15 },
            { id: "20+", label: "> 20%", sample: 25 },
            { id: "none", label: "No data", sample: null },
          ].map((b) => (
            <FacetRow
              key={b.id}
              active={filters.duplications === b.id}
              icon={<DuplicationDot value={b.sample} />}
              label={b.label}
              count={facetCounts.dup[b.id] || 0}
              maxCount={maxCount}
              onClick={() => toggleFilter("duplications", b.id)}
            />
          ))}
        </FacetSection>

        <FacetSection title="Size">
          {[
            { id: "XS", label: "< 1k", sample: 500 },
            { id: "S", label: "1k - 10k", sample: 2500 },
            { id: "M", label: "10k - 100k", sample: 25000 },
            { id: "L", label: "100k - 500k", sample: 200000 },
            { id: "XL", label: "> 500k", sample: 600000 },
          ].map((b) => (
            <FacetRow
              key={b.id}
              active={filters.size === b.id}
              icon={<SizeBadge ncloc={b.sample} />}
              label={b.label}
              count={facetCounts.size[b.id] || 0}
              maxCount={maxCount}
              onClick={() => toggleFilter("size", b.id)}
            />
          ))}
        </FacetSection>

        <FacetSection title="Languages">
          <div className="relative mb-2">
            <Search size={12} className="pointer-events-none absolute left-2.5 top-2.5 text-muted" />
            <input
              type="text"
              value={langQuery}
              onChange={(e) => setLangQuery(e.target.value)}
              placeholder="Search languages..."
              className="w-full rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] py-1.5 pl-7 pr-2 text-xs text-content outline-none focus:border-primary/50"
            />
          </div>
          {facetCounts.langs
            .filter(([lang]) =>
              formatLanguageLabel(lang).toLowerCase().includes(langQuery.trim().toLowerCase()),
            )
            .map(([lang, count]) => (
              <FacetRow
                key={lang}
                active={filters.language === lang}
                label={formatLanguageLabel(lang)}
                count={count}
                maxCount={maxCount}
                onClick={() => toggleFilter("language", lang)}
              />
            ))}
        </FacetSection>

        <FacetSection title="Tags" defaultOpen={false}>
          <div className="relative mb-2">
            <Search size={12} className="pointer-events-none absolute left-2.5 top-2.5 text-muted" />
            <input
              type="text"
              value={tagQuery}
              onChange={(e) => setTagQuery(e.target.value)}
              placeholder="Search tags..."
              className="w-full rounded-lg border border-[var(--app-border)] bg-[var(--app-surface)] py-1.5 pl-7 pr-2 text-xs text-content outline-none focus:border-primary/50"
            />
          </div>
          {facetCounts.tags.length === 0 ? (
            <p className="py-1 text-center text-[11px] text-muted">0 shown</p>
          ) : (
            facetCounts.tags
              .filter(([t]) => t.toLowerCase().includes(tagQuery.trim().toLowerCase()))
              .map(([tag, count]) => (
                <FacetRow
                  key={tag}
                  active={filters.tag === tag}
                  label={tag}
                  count={count}
                  maxCount={maxCount}
                  onClick={() => toggleFilter("tag", tag)}
                />
              ))
          )}
        </FacetSection>
      </aside>

      {/* Right Main Area */}
      <div className="min-w-0 space-y-4">
        {/* Portfolio KPI Summary Strip */}
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <div className="a8s-glass-card rounded-2xl border border-[var(--app-border)] p-4">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-muted">
              <span>Quality Gates</span>
              <ShieldCheck size={15} className="text-emerald-500" />
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold tabular-nums text-content">
                {portfolioStats.passed}
              </span>
              <span className="text-xs font-semibold text-muted">
                / {portfolioStats.total} passed
              </span>
            </div>
            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--app-border)]">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{
                  width: `${portfolioStats.total > 0 ? Math.round((portfolioStats.passed / portfolioStats.total) * 100) : 0}%`,
                }}
              />
            </div>
          </div>

          <div className="a8s-glass-card rounded-2xl border border-[var(--app-border)] p-4">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-muted">
              <span>Open Issues</span>
              <Layers size={15} className="text-amber-500" />
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold tabular-nums text-content">
                {portfolioStats.totalIssues}
              </span>
              <span className="text-xs text-muted">across {portfolioStats.total} services</span>
            </div>
            <p className="mt-2 text-[11px] text-muted">Security · Reliability · Maintainability</p>
          </div>

          <div className="a8s-glass-card rounded-2xl border border-[var(--app-border)] p-4">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-muted">
              <span>Avg Coverage</span>
              <CoverageDonut value={portfolioStats.avgCov} size={18} />
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold tabular-nums text-content">
                {portfolioStats.avgCov !== null ? `${portfolioStats.avgCov.toFixed(1)}%` : "—"}
              </span>
            </div>
            <p className="mt-2 text-[11px] text-muted">Automated test line coverage</p>
          </div>

          <div className="a8s-glass-card rounded-2xl border border-[var(--app-border)] p-4">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-muted">
              <span>Analyzed Code</span>
              <Code2 size={15} className="text-primary" />
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold tabular-nums text-content">
                {formatLoc(portfolioStats.totalLoc)}
              </span>
              <span className="text-xs text-muted">Lines of Code</span>
            </div>
            <p className="mt-2 text-[11px] text-muted">
              {facetCounts.langs
                .slice(0, 3)
                .map(([l]) => formatLanguageLabel(l))
                .join(" · ") || "Multi-language"}
            </p>
          </div>
        </div>

        {/* Toolbar */}
        <div className="a8s-glass-card flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--app-border)] p-3.5">
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
            <div className="relative min-w-[200px] flex-1">
              <Search size={14} className="pointer-events-none absolute left-3 top-2.5 text-muted" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search services..."
                className="w-full rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] py-2 pl-9 pr-3 text-xs text-content outline-none focus:border-primary/50"
              />
            </div>

            <div className="flex items-center gap-1.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setOnlyFavorites(false)}
                className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                  !onlyFavorites ? "bg-primary text-white" : "text-muted hover:text-content"
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setOnlyFavorites(true)}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold transition ${
                  onlyFavorites ? "bg-primary text-white" : "text-muted hover:text-content"
                }`}
              >
                <Star size={12} /> Favorites
              </button>
            </div>

            <select
              value={perspective}
              onChange={(e) => setPerspective(e.target.value as QualityPerspective)}
              className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-2.5 py-2 text-xs font-semibold text-content outline-none"
            >
              <option value="overall">Perspective: Overall Status</option>
              <option value="new">Perspective: New Code</option>
            </select>

            <div className="flex items-center gap-1">
              <select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(
                    e.target.value as
                      | "name"
                      | "lastAnalysis"
                      | "ncloc"
                      | "maintainability"
                      | "coverage",
                  )
                }
                className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-2.5 py-2 text-xs font-semibold text-content outline-none"
              >
                <option value="name">Sort: Name</option>
                <option value="lastAnalysis">Sort: Last Analysis</option>
                <option value="ncloc">Sort: Lines of Code</option>
                <option value="maintainability">Sort: Maintainability</option>
                <option value="coverage">Sort: Coverage</option>
              </select>
              <button
                type="button"
                onClick={() => setSortAsc((p) => !p)}
                title={sortAsc ? "Ascending" : "Descending"}
                className="a8s-btn-glass h-8.5 w-8.5 justify-center p-0"
              >
                {sortAsc ? <ArrowDownAZ size={14} /> : <ArrowUpAZ size={14} />}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-muted">
              {filtered.length} service{filtered.length === 1 ? "" : "s"}
            </span>

            <div className="relative">
              <button
                type="button"
                onClick={() => setExportOpen((p) => !p)}
                className="a8s-btn-glass h-8.5 px-2.5 text-xs font-semibold"
              >
                <Download size={13} /> Export
              </button>
              {exportOpen ? (
                <div className="absolute right-0 top-[calc(100%+6px)] z-40 w-40 rounded-xl border border-[var(--app-border)] bg-white p-1.5 shadow-xl dark:bg-[#0f172a]">
                  <button
                    type="button"
                    onClick={() => handleExport("csv")}
                    className="block w-full rounded-lg px-3 py-1.5 text-left text-xs font-semibold text-content hover:bg-[var(--app-surface-subtle)]"
                  >
                    Download CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExport("json")}
                    className="block w-full rounded-lg px-3 py-1.5 text-left text-xs font-semibold text-content hover:bg-[var(--app-surface-subtle)]"
                  >
                    Download JSON
                  </button>
                </div>
              ) : null}
            </div>

            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="a8s-btn-glass h-8.5 px-2.5 text-xs font-semibold"
            >
              <RefreshCw size={13} className={loading ? "animate-spin" : ""} /> Refresh
            </button>
          </div>
        </div>

        {/* Service Cards */}
        {filtered.length === 0 ? (
          <div className="a8s-glass-card rounded-2xl border border-[var(--app-border)] p-8 text-center">
            <p className="text-sm font-semibold text-content">
              No services match the current filters.
            </p>
            {activeFilterCount > 0 || search ? (
              <button
                type="button"
                onClick={() => {
                  setFilters(EMPTY_FILTERS);
                  setSearch("");
                  setOnlyFavorites(false);
                }}
                className="mt-3 rounded-xl bg-primary px-3.5 py-1.5 text-xs font-semibold text-white"
              >
                Reset filters
              </button>
            ) : null}
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((item) => {
              const isFav = favorites.includes(item.key);
              const langSummary = item.langs
                .slice(0, 3)
                .map((l) => formatLanguageLabel(l.lang))
                .join(", ");

              return (
                <div
                  key={item.key}
                  className="a8s-glass-card group rounded-2xl border border-[var(--app-border)] p-4 transition hover:border-primary/40 hover:shadow-md"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => toggleFavorite(item.key)}
                        className="text-muted transition hover:text-amber-500"
                        title={isFav ? "Remove favorite" : "Add favorite"}
                      >
                        <Star
                          size={15}
                          className={isFav ? "fill-amber-400 text-amber-400" : ""}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectComponent(item.key, { tab: "overview" })}
                        className="inline-flex items-center gap-1.5 truncate text-left text-[15px] font-bold text-content transition hover:text-primary"
                      >
                        <span className="truncate">{item.name}</span>
                        <ArrowRight size={13} className="shrink-0 opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100 text-primary" />
                      </button>
                      {item.visibility ? (
                        <span className="rounded-md border border-[var(--app-border)] bg-[var(--app-surface-subtle)] px-2 py-0.5 text-[10px] font-semibold capitalize text-muted">
                          {item.visibility}
                        </span>
                      ) : null}
                    </div>

                    <QualityGateBadge status={item.qg} />
                  </div>

                  <p className="mt-1.5 text-xs text-muted">
                    Last analysis:{" "}
                    <span className="font-semibold text-content">
                      {formatRelativeTime(item.lastAnalysisDate)}
                    </span>{" "}
                    · <span className="font-semibold text-content">{formatLoc(item.ncloc)}</span>{" "}
                    Lines of Code
                    {langSummary ? ` · ${langSummary}` : ""}
                  </p>

                  {/* 6 Clickable Inline Metrics */}
                  <div className="mt-3.5 grid grid-cols-2 gap-2.5 border-t border-[var(--app-border)] pt-3 sm:grid-cols-3 xl:grid-cols-6">
                    <button
                      type="button"
                      onClick={() =>
                        onSelectComponent(item.key, {
                          tab: "issues",
                          issueFilters: { impactSoftwareQualities: "SECURITY" },
                        })
                      }
                      className="flex flex-col items-start gap-1 rounded-xl p-2 text-left transition hover:bg-[var(--app-surface-subtle)]"
                    >
                      <div className="flex items-center gap-2">
                        <RatingBadge value={item.secRating} size="sm" />
                        <span className="text-sm font-bold tabular-nums text-content">
                          {item.secIssues}
                        </span>
                      </div>
                      <span className="text-[11px] text-muted">Security</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onSelectComponent(item.key, {
                          tab: "issues",
                          issueFilters: { impactSoftwareQualities: "RELIABILITY" },
                        })
                      }
                      className="flex flex-col items-start gap-1 rounded-xl p-2 text-left transition hover:bg-[var(--app-surface-subtle)]"
                    >
                      <div className="flex items-center gap-2">
                        <RatingBadge value={item.relRating} size="sm" />
                        <span className="text-sm font-bold tabular-nums text-content">
                          {item.relIssues}
                        </span>
                      </div>
                      <span className="text-[11px] text-muted">Reliability</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onSelectComponent(item.key, {
                          tab: "issues",
                          issueFilters: { impactSoftwareQualities: "MAINTAINABILITY" },
                        })
                      }
                      className="flex flex-col items-start gap-1 rounded-xl p-2 text-left transition hover:bg-[var(--app-surface-subtle)]"
                    >
                      <div className="flex items-center gap-2">
                        <RatingBadge value={item.maintRating} size="sm" />
                        <span className="text-sm font-bold tabular-nums text-content">
                          {item.maintIssues}
                        </span>
                      </div>
                      <span className="text-[11px] text-muted">Maintainability</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onSelectComponent(item.key, { tab: "hotspots" })}
                      className="flex flex-col items-start gap-1 rounded-xl p-2 text-left transition hover:bg-[var(--app-surface-subtle)]"
                    >
                      <div className="flex items-center gap-2">
                        <RatingBadge value={item.reviewRating} size="sm" />
                        <span className="text-sm font-bold tabular-nums text-content">
                          {item.hotspotsReviewed ? `${Number(item.hotspotsReviewed).toFixed(0)}%` : "—"}
                        </span>
                      </div>
                      <span className="text-[11px] text-muted">Hotspots Reviewed</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onSelectComponent(item.key, {
                          tab: "measures",
                          measureDomain: "coverage",
                          measureMetric: "coverage",
                        })
                      }
                      className="flex flex-col items-start gap-1 rounded-xl p-2 text-left transition hover:bg-[var(--app-surface-subtle)]"
                    >
                      <div className="flex items-center gap-2">
                        <CoverageDonut value={item.coverage} />
                        <span className="text-sm font-bold tabular-nums text-content">
                          {item.coverage !== undefined ? `${Number(item.coverage).toFixed(1)}%` : "—"}
                        </span>
                      </div>
                      <span className="text-[11px] text-muted">Coverage</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onSelectComponent(item.key, {
                          tab: "measures",
                          measureDomain: "duplications",
                          measureMetric: "duplicated_lines_density",
                        })
                      }
                      className="flex flex-col items-start gap-1 rounded-xl p-2 text-left transition hover:bg-[var(--app-surface-subtle)]"
                    >
                      <div className="flex items-center gap-2">
                        <DuplicationDot value={item.duplications} />
                        <span className="text-sm font-bold tabular-nums text-content">
                          {item.duplications !== undefined
                            ? `${Number(item.duplications).toFixed(1)}%`
                            : "—"}
                        </span>
                      </div>
                      <span className="text-[11px] text-muted">Duplications</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
