"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ChevronRight,
  FileCode2,
  Folder,
  LoaderCircle,
  Pin,
  Search,
  X,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  fetchCodeQualityIssues,
  fetchCodeQualitySource,
  fetchCodeQualityTree,
} from "../api";
import { formatLoc } from "../QualityBadges";
import type { CodeQualityIssue, SourceLine, TreeComponentNode } from "../types";
import { ActivePill } from "@/components/ui/active-pill";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

function getNodeMeasure(node: TreeComponentNode | undefined, ...keys: string[]): string {
  if (!node?.measures) return "—";
  for (const k of keys) {
    const found = node.measures.find((m) => m.metric === k);
    if (found) {
      const val = found.value ?? found.period?.value;
      if (val !== undefined && val !== "") return val;
    }
  }
  return "—";
}

function fmtPct(raw: string): string {
  if (raw === "—") return "—";
  const n = Number(raw);
  return Number.isFinite(n) ? `${n.toFixed(1)}%` : raw;
}

export function CodeTab({
  projectId,
  componentKey,
  initialFileKey,
  refreshTick,
}: {
  projectId: string;
  componentKey: string;
  initialFileKey?: string | null;
  refreshTick: number;
}) {
  const { t } = useDashboardI18n();
  const [pathStack, setPathStack] = useState<Array<{ key: string; name: string }>>([]);
  const [search, setSearch] = useState("");
  const [qualifierFilter, setQualifierFilter] = useState<"all" | "files" | "dirs">("all");
  const [healthFilter, setHealthFilter] = useState<"all" | "with-issues" | "low-coverage">("all");
  const [baseComponent, setBaseComponent] = useState<TreeComponentNode | null>(null);
  const [children, setChildren] = useState<TreeComponentNode[]>([]);
  const [loading, setLoading] = useState(true);

  const [openFile, setOpenFile] = useState<{ key: string; name: string } | null>(
    initialFileKey ? { key: initialFileKey, name: initialFileKey.split(":").pop() || initialFileKey } : null,
  );
  const [sourceLines, setSourceLines] = useState<SourceLine[]>([]);
  const [fileIssues, setFileIssues] = useState<CodeQualityIssue[]>([]);
  const [loadingFile, setLoadingFile] = useState(false);

  const activeKey = pathStack.length > 0 ? pathStack[pathStack.length - 1].key : componentKey;

  useEffect(() => {
    if (initialFileKey) {
      setOpenFile({ key: initialFileKey, name: initialFileKey.split(":").pop() || initialFileKey });
    }
  }, [initialFileKey]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    void fetchCodeQualityTree(projectId, activeKey, {
      strategy: search.trim() ? "leaves" : "children",
      q: search.trim() || undefined,
      ps: 200,
    }).then((res) => {
      if (!active) return;
      setBaseComponent(res.baseComponent || null);
      setChildren(res.components || []);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [projectId, activeKey, search, refreshTick]);

  useEffect(() => {
    if (!openFile) {
      setSourceLines([]);
      setFileIssues([]);
      return;
    }
    let active = true;
    setLoadingFile(true);
    void Promise.all([
      fetchCodeQualitySource(projectId, openFile.key, 1, 500),
      fetchCodeQualityIssues(projectId, openFile.key, { ps: "100" }),
    ]).then(([srcRes, issueRes]) => {
      if (!active) return;
      setSourceLines(srcRes.sources || []);
      setFileIssues(issueRes.issues || []);
      setLoadingFile(false);
    });
    return () => {
      active = false;
    };
  }, [projectId, openFile]);

  const handleClickNode = (node: TreeComponentNode) => {
    if (node.qualifier === "FIL" || node.qualifier === "UTS") {
      setOpenFile({ key: node.key, name: node.path || node.name });
      return;
    }
    setOpenFile(null);
    setSearch("");
    setPathStack((prev) => [...prev, { key: node.key, name: node.name }]);
  };

  const filteredChildren = useMemo(() => {
    return children.filter((node) => {
      const isFile = node.qualifier === "FIL" || node.qualifier === "UTS";
      if (qualifierFilter === "files" && !isFile) return false;
      if (qualifierFilter === "dirs" && isFile) return false;
      if (healthFilter === "with-issues") {
        const sec = Number(getNodeMeasure(node, "software_quality_security_issues", "vulnerabilities")) || 0;
        const rel = Number(getNodeMeasure(node, "software_quality_reliability_issues", "bugs")) || 0;
        const maint = Number(getNodeMeasure(node, "software_quality_maintainability_issues", "code_smells")) || 0;
        const hotspots = Number(getNodeMeasure(node, "security_hotspots")) || 0;
        if (sec + rel + maint + hotspots === 0) return false;
      } else if (healthFilter === "low-coverage") {
        const rawCov = getNodeMeasure(node, "coverage");
        const cov = Number(rawCov);
        if (rawCov === "—" || !Number.isFinite(cov) || cov >= 80) return false;
      }
      return true;
    });
  }, [children, qualifierFilter, healthFilter]);

  const issuesByLine = new Map<number, CodeQualityIssue[]>();
  fileIssues.forEach((iss) => {
    const l = iss.line || iss.textRange?.startLine || 1;
    const arr = issuesByLine.get(l) || [];
    arr.push(iss);
    issuesByLine.set(l, arr);
  });

  if (openFile) {
    return (
      <div className="space-y-3">
        <div className="a8s-glass-card flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--app-border)] p-3.5">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setOpenFile(null)}
              className="a8s-btn-glass h-8 px-2.5 text-xs font-semibold"
            >
              <ArrowLeft size={13} />{" "}{t("Back to Code Tree")}
            </button>
            <FileCode2 size={15} className="text-primary" />
            <span className="font-mono text-xs font-semibold text-content">{openFile.name}</span>
          </div>
          <span className="text-xs font-semibold text-muted">
            {sourceLines.length}{" "}{t("lines ·")}{" "}{fileIssues.length}{" "}{t("issue")}{fileIssues.length === 1 ? "" : t("s")}
          </span>
        </div>

        <div className="a8s-glass-card overflow-hidden rounded-2xl border border-[var(--app-border)]">
          {loadingFile ? (
            <div className="flex items-center justify-center gap-2 p-12 text-xs text-muted">
              <LoaderCircle size={15} className="animate-spin text-primary" />{" "}{t("Loading source file...")}
            </div>
          ) : sourceLines.length === 0 ? (
            <p className="p-8 text-center text-xs text-muted">
              {t("Source code is not available for this file.")}
            </p>
          ) : (
            <div className="max-h-[650px] overflow-auto bg-slate-950 font-mono text-xs text-slate-200">
              {sourceLines.map((line) => {
                const lineIssues = issuesByLine.get(line.line) || [];
                const covColor =
                  line.lineHits === undefined
                    ? "bg-transparent"
                    : line.lineHits > 0
                      ? "bg-emerald-500"
                      : "bg-rose-500";
                return (
                  <div key={line.line}>
                    <div
                      className={`flex items-stretch hover:bg-white/5 ${
                        lineIssues.length > 0 ? "bg-rose-500/10" : ""
                      }`}
                    >
                      <span className="w-12 shrink-0 select-none border-r border-slate-800 px-2 py-0.5 text-right text-soft">
                        {line.line}
                      </span>
                      <span
                        className={`w-1 shrink-0 ${covColor}`}
                        title={
                          line.lineHits !== undefined
                            ? line.lineHits > 0
                              ? t("Covered ({0} hits)", [line.lineHits])
                              : t("Uncovered")
                            : undefined
                        }
                      />
                      <span
                        className={`w-1 shrink-0 ${line.duplicated ? "bg-amber-400" : "bg-transparent"}`}
                        title={line.duplicated ? t("Duplicated line") : undefined}
                      />
                      <span
                        className="flex-1 whitespace-pre px-3 py-0.5"
                        dangerouslySetInnerHTML={{ __html: line.code }}
                      />
                    </div>
                    {lineIssues.map((iss) => (
                      <div
                        key={iss.key}
                        className="mx-14 my-1 rounded-xl border border-rose-500/40 bg-rose-950/70 px-3 py-2 font-sans text-xs text-rose-100"
                      >
                        <span className="font-semibold">{t(iss.message)}</span>
                        <span className="ml-2 font-mono text-[11px] text-rose-300">
                          {iss.rule} · {iss.effort || "5min"}
                        </span>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Breadcrumb + Search */}
      <div className="a8s-glass-card flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--app-border)] p-3.5">
        <div className="flex flex-wrap items-center gap-1 text-xs">
          <button
            type="button"
            onClick={() => setPathStack([])}
            className="font-semibold text-primary hover:underline"
          >
            {baseComponent?.name && pathStack.length === 0 ? baseComponent.name : "Root"}
          </button>
          {pathStack.map((crumb, idx) => (
            <span key={crumb.key} className="inline-flex items-center gap-1">
              <ChevronRight size={13} className="text-muted" />
              <button
                type="button"
                onClick={() => setPathStack((prev) => prev.slice(0, idx + 1))}
                className="font-semibold text-content hover:text-primary hover:underline"
              >
                {crumb.name}
              </button>
            </span>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1 sm:flex-initial">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("Search files or directories...")}
              className="h-9 w-full rounded-full border border-[var(--form-input-border)] bg-[var(--form-input-bg)] pl-9 pr-8 text-xs text-content placeholder:text-muted outline-none transition focus:border-[var(--form-input-focus-border)]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label={t("Clear file search")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-content cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="a8s-glass-tray inline-flex items-center gap-1 rounded-full p-1">
            {(
              [
                { id: "all", label: "All" },
                { id: "files", label: "Files" },
                { id: "dirs", label: "Dirs" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setQualifierFilter(opt.id)}
                className={`relative isolate rounded-full px-2.5 py-1 text-xs font-semibold transition-[color,scale] duration-200 active:scale-[0.98] cursor-pointer ${
                  qualifierFilter === opt.id ? "text-white" : "text-muted hover:text-content"
                }`}
              >
                {qualifierFilter === opt.id ? <ActivePill layoutId="code-tab-1" /> : null}
                {t(opt.label)}
              </button>
            ))}
          </div>

          <Select
            value={healthFilter}
            onValueChange={(v) => setHealthFilter(v as "all" | "with-issues" | "low-coverage")}
          >
            <SelectTrigger size="sm" aria-label={t("Filter code tree by metric")} className="min-w-[150px]">
              <SelectValue placeholder={t("All Components")} />
            </SelectTrigger>
            <SelectContent align="end">
              <SelectItem value="all">{t("All Components")}</SelectItem>
              <SelectItem value="with-issues">{t("With Issues")}</SelectItem>
              <SelectItem value="low-coverage">Coverage &lt; 80%</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Code Metrics Table */}
      <div className="a8s-table-card">
        {loading ? (
          <div className="flex items-center justify-center gap-2 p-12 text-xs text-muted">
            <LoaderCircle size={15} className="animate-spin text-primary" />{" "}{t("Loading code tree...")}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="a8s-table">
              <thead>
                <tr>
                  <th>Component</th>
                  <th className="!text-right">{t("Lines of Code")}</th>
                  <th className="!text-right">{t("Security")}</th>
                  <th className="!text-right">{t("Reliability")}</th>
                  <th className="!text-right">{t("Maintainability")}</th>
                  <th className="!text-right">{t("Security Hotspots")}</th>
                  <th className="!text-right">{t("Coverage")}</th>
                  <th className="!text-right">{t("Duplications")}</th>
                </tr>
              </thead>
              <tbody>
                {baseComponent ? (
                  <tr className="bg-primary/[0.04] font-semibold">
                    <td className="text-content">{baseComponent.name}</td>
                    <td className="text-right font-mono tabular-nums">
                      {formatLoc(getNodeMeasure(baseComponent, "ncloc"))}
                    </td>
                    <td className="text-right font-mono tabular-nums">
                      {getNodeMeasure(baseComponent, "software_quality_security_issues", "vulnerabilities")}
                    </td>
                    <td className="text-right font-mono tabular-nums">
                      {getNodeMeasure(baseComponent, "software_quality_reliability_issues", "bugs")}
                    </td>
                    <td className="text-right font-mono tabular-nums">
                      {getNodeMeasure(baseComponent, "software_quality_maintainability_issues", "code_smells")}
                    </td>
                    <td className="text-right font-mono tabular-nums">
                      {getNodeMeasure(baseComponent, "security_hotspots")}
                    </td>
                    <td className="text-right font-mono tabular-nums">
                      {fmtPct(getNodeMeasure(baseComponent, "coverage"))}
                    </td>
                    <td className="text-right font-mono tabular-nums">
                      {fmtPct(getNodeMeasure(baseComponent, "duplicated_lines_density"))}
                    </td>
                  </tr>
                ) : null}

                {filteredChildren.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-muted">
                      {t("No files or directories match your filter.")}
                    </td>
                  </tr>
                ) : (
                  filteredChildren.map((node) => {
                    const isFile = node.qualifier === "FIL" || node.qualifier === "UTS";
                    return (
                      <tr
                        key={node.key}
                        onClick={() => handleClickNode(node)}
                        className="cursor-pointer"
                      >
                        <td>
                          <div className="flex items-center gap-2">
                            {isFile ? (
                              <>
                                <Pin size={12} className="text-muted/60" />
                                <FileCode2 size={15} className="shrink-0 text-soft" />
                              </>
                            ) : (
                              <Folder size={15} className="shrink-0 text-amber-700 dark:text-amber-300" />
                            )}
                            <span className="font-semibold text-content hover:text-primary">
                              {search.trim() ? node.path || node.name : node.name}
                            </span>
                          </div>
                        </td>
                        <td className="text-right font-mono tabular-nums text-content">
                          {formatLoc(getNodeMeasure(node, "ncloc"))}
                        </td>
                        <td className="text-right font-mono tabular-nums text-content">
                          {getNodeMeasure(node, "software_quality_security_issues", "vulnerabilities")}
                        </td>
                        <td className="text-right font-mono tabular-nums text-content">
                          {getNodeMeasure(node, "software_quality_reliability_issues", "bugs")}
                        </td>
                        <td className="text-right font-mono tabular-nums text-content">
                          {getNodeMeasure(node, "software_quality_maintainability_issues", "code_smells")}
                        </td>
                        <td className="text-right font-mono tabular-nums text-content">
                          {getNodeMeasure(node, "security_hotspots")}
                        </td>
                        <td className="text-right font-mono tabular-nums text-content">
                          {fmtPct(getNodeMeasure(node, "coverage"))}
                        </td>
                        <td className="text-right font-mono tabular-nums text-content">
                          {fmtPct(getNodeMeasure(node, "duplicated_lines_density"))}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
