"use client";

import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ChevronRight,
  FileCode2,
  Folder,
  LoaderCircle,
  Pin,
  Search,
} from "lucide-react";
import {
  fetchCodeQualityIssues,
  fetchCodeQualitySource,
  fetchCodeQualityTree,
} from "../api";
import { formatLoc } from "../QualityBadges";
import type { CodeQualityIssue, SourceLine, TreeComponentNode } from "../types";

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
  const [pathStack, setPathStack] = useState<Array<{ key: string; name: string }>>([]);
  const [search, setSearch] = useState("");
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
              <ArrowLeft size={13} /> Back to Code Tree
            </button>
            <FileCode2 size={15} className="text-primary" />
            <span className="font-mono text-xs font-bold text-content">{openFile.name}</span>
          </div>
          <span className="text-xs font-semibold text-muted">
            {sourceLines.length} lines · {fileIssues.length} issue{fileIssues.length === 1 ? "" : "s"}
          </span>
        </div>

        <div className="a8s-glass-card overflow-hidden rounded-2xl border border-[var(--app-border)]">
          {loadingFile ? (
            <div className="flex items-center justify-center gap-2 p-12 text-xs text-muted">
              <LoaderCircle size={15} className="animate-spin text-primary" /> Loading source file...
            </div>
          ) : sourceLines.length === 0 ? (
            <p className="p-8 text-center text-xs text-muted">
              Source code is not available for this file.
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
                      <span className="w-12 shrink-0 select-none border-r border-slate-800 px-2 py-0.5 text-right text-slate-500">
                        {line.line}
                      </span>
                      <span
                        className={`w-1 shrink-0 ${covColor}`}
                        title={
                          line.lineHits !== undefined
                            ? line.lineHits > 0
                              ? `Covered (${line.lineHits} hits)`
                              : "Uncovered"
                            : undefined
                        }
                      />
                      <span
                        className={`w-1 shrink-0 ${line.duplicated ? "bg-amber-400" : "bg-transparent"}`}
                        title={line.duplicated ? "Duplicated line" : undefined}
                      />
                      <span
                        className="flex-1 whitespace-pre px-3 py-0.5"
                        dangerouslySetInnerHTML={{ __html: line.code }}
                      />
                    </div>
                    {lineIssues.map((iss) => (
                      <div
                        key={iss.key}
                        className="mx-14 my-1 rounded-lg border border-rose-500/40 bg-rose-950/70 px-3 py-2 font-sans text-xs text-rose-100"
                      >
                        <span className="font-bold">{iss.message}</span>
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
            className="font-bold text-primary hover:underline"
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

        <div className="relative min-w-[220px]">
          <Search size={13} className="pointer-events-none absolute left-3 top-2.5 text-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search files or directories..."
            className="w-full rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] py-1.5 pl-8 pr-3 text-xs text-content outline-none focus:border-primary/50"
          />
        </div>
      </div>

      {/* Code Metrics Table */}
      <div className="a8s-glass-card overflow-x-auto rounded-2xl border border-[var(--app-border)]">
        {loading ? (
          <div className="flex items-center justify-center gap-2 p-12 text-xs text-muted">
            <LoaderCircle size={15} className="animate-spin text-primary" /> Loading code tree...
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--app-border)] bg-[var(--app-surface-subtle)] text-[11px] font-bold text-muted">
              <tr>
                <th className="px-4 py-3">Component</th>
                <th className="px-3 py-3 text-right">Lines of Code</th>
                <th className="px-3 py-3 text-right">Security</th>
                <th className="px-3 py-3 text-right">Reliability</th>
                <th className="px-3 py-3 text-right">Maintainability</th>
                <th className="px-3 py-3 text-right">Security Hotspots</th>
                <th className="px-3 py-3 text-right">Coverage</th>
                <th className="px-3 py-3 text-right">Duplications</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--app-border)]">
              {baseComponent ? (
                <tr className="bg-[var(--app-surface-subtle)]/60 font-bold">
                  <td className="px-4 py-3 text-content">{baseComponent.name}</td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {formatLoc(getNodeMeasure(baseComponent, "ncloc"))}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {getNodeMeasure(baseComponent, "software_quality_security_issues", "vulnerabilities")}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {getNodeMeasure(baseComponent, "software_quality_reliability_issues", "bugs")}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {getNodeMeasure(baseComponent, "software_quality_maintainability_issues", "code_smells")}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {getNodeMeasure(baseComponent, "security_hotspots")}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {fmtPct(getNodeMeasure(baseComponent, "coverage"))}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {fmtPct(getNodeMeasure(baseComponent, "duplicated_lines_density"))}
                  </td>
                </tr>
              ) : null}

              {children.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-muted">
                    No files or directories found.
                  </td>
                </tr>
              ) : (
                children.map((node) => {
                  const isFile = node.qualifier === "FIL" || node.qualifier === "UTS";
                  return (
                    <tr
                      key={node.key}
                      onClick={() => handleClickNode(node)}
                      className="cursor-pointer transition hover:bg-primary/5"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {isFile ? (
                            <>
                              <Pin size={12} className="text-muted/60" />
                              <FileCode2 size={15} className="shrink-0 text-slate-500" />
                            </>
                          ) : (
                            <Folder size={15} className="shrink-0 text-amber-500" />
                          )}
                          <span className="font-semibold text-content hover:text-primary">
                            {search.trim() ? node.path || node.name : node.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums text-content">
                        {formatLoc(getNodeMeasure(node, "ncloc"))}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums text-content">
                        {getNodeMeasure(node, "software_quality_security_issues", "vulnerabilities")}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums text-content">
                        {getNodeMeasure(node, "software_quality_reliability_issues", "bugs")}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums text-content">
                        {getNodeMeasure(node, "software_quality_maintainability_issues", "code_smells")}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums text-content">
                        {getNodeMeasure(node, "security_hotspots")}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums text-content">
                        {fmtPct(getNodeMeasure(node, "coverage"))}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums text-content">
                        {fmtPct(getNodeMeasure(node, "duplicated_lines_density"))}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
