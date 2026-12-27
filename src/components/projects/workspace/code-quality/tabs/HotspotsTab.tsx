"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, LoaderCircle, ShieldAlert, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import {
  fetchCodeQualityHotspots,
  fetchCodeQualitySource,
  fetchHotspotDetail,
  postCodeQualityMutation,
} from "../api";
import type { HotspotDetailResponse, SecurityHotspot, SourceLine } from "../types";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { translateNow } from "@/lib/i18n/dashboardCopy";

export function HotspotsTab({
  projectId,
  componentKey,
  refreshTick,
}: {
  projectId: string;
  componentKey: string;
  refreshTick: number;
}) {
  const { t: translate } = useDashboardI18n();
  const [statusFilter, setStatusFilter] = useState<"TO_REVIEW" | "REVIEWED">("TO_REVIEW");
  const [inNewCode, setInNewCode] = useState(false);
  const [hotspots, setHotspots] = useState<SecurityHotspot[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [detail, setDetail] = useState<HotspotDetailResponse["hotspot"] | null>(null);
  const [sourceLines, setSourceLines] = useState<SourceLine[]>([]);
  const [inspectorTab, setInspectorTab] = useState<"code" | "risk" | "vulnerable" | "fix">("code");
  const [updating, setUpdating] = useState(false);

  const loadList = async () => {
    setLoading(true);
    const res = await fetchCodeQualityHotspots(projectId, componentKey, {
      status: statusFilter,
      ...(inNewCode ? { inNewCodePeriod: "true" } : {}),
    });
    const list = res.hotspots || [];
    setHotspots(list);
    setSelectedKey((prev) =>
      prev && list.some((h) => h.key === prev) ? prev : list[0]?.key || null,
    );
    setLoading(false);
  };

  useEffect(() => {
    void loadList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, componentKey, statusFilter, inNewCode, refreshTick]);

  useEffect(() => {
    if (!selectedKey) {
      setDetail(null);
      setSourceLines([]);
      return;
    }
    let active = true;
    void fetchHotspotDetail(projectId, selectedKey).then(async (res) => {
      if (!active) return;
      const h = res.hotspot || null;
      setDetail(h);
      const fileKey = h?.component?.key;
      const line = h?.line || 1;
      if (fileKey) {
        const src = await fetchCodeQualitySource(
          projectId,
          fileKey,
          Math.max(1, line - 10),
          line + 15,
        );
        if (active) setSourceLines(src.sources || []);
      }
    });
    return () => {
      active = false;
    };
  }, [projectId, selectedKey]);

  const handleStatusChange = async (status: string, resolution?: string) => {
    if (!selectedKey) return;
    setUpdating(true);
    const res = await postCodeQualityMutation(projectId, {
      action: "hotspot-status",
      hotspotKey: selectedKey,
      status,
      resolution,
    });
    setUpdating(false);
    if (res.ok) {
      toast.success(translateNow("Security hotspot status updated."));
      void loadList();
    } else {
      toast.error(res.message || translateNow("Could not update security hotspot status."));
    }
  };

  const grouped = {
    HIGH: hotspots.filter((h) => h.vulnerabilityProbability === "HIGH"),
    MEDIUM: hotspots.filter((h) => h.vulnerabilityProbability === "MEDIUM"),
    LOW: hotspots.filter((h) => h.vulnerabilityProbability === "LOW"),
  };

  return (
    <div className="space-y-4">
      <div className="a8s-glass-card flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--app-border)] p-3.5">
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-full border border-[var(--app-border)] bg-[var(--app-surface)] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setStatusFilter("TO_REVIEW")}
              className={`rounded-full px-3 py-1 font-semibold ${
                statusFilter === "TO_REVIEW" ? "bg-primary text-white" : "text-muted"
              }`}
            >
              {translate("To Review")}
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("REVIEWED")}
              className={`rounded-full px-3 py-1 font-semibold ${
                statusFilter === "REVIEWED" ? "bg-primary text-white" : "text-muted"
              }`}
            >
              {translate("Reviewed")}
            </button>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--app-border)] px-3 py-1.5 text-xs font-semibold text-content">
            <input
              type="checkbox"
              checked={inNewCode}
              onChange={(e) => setInNewCode(e.target.checked)}
              className="accent-primary"
            />
            {translate("New Code Only")}
          </label>
        </div>
        <span className="text-xs font-semibold text-muted">{hotspots.length} hotspot(s)</span>
      </div>

      {loading ? (
        <div className="a8s-glass-card flex items-center justify-center gap-2 rounded-2xl border border-[var(--app-border)] p-12 text-xs text-muted">
          <LoaderCircle size={15} className="animate-spin text-primary" />{" "}{translate("Loading security hotspots...")}
        </div>
      ) : hotspots.length === 0 ? (
        <div className="a8s-glass-card flex flex-col items-center justify-center gap-2 rounded-2xl border border-[var(--app-border)] p-12 text-center">
          <ShieldCheck size={32} className="text-emerald-700 dark:text-emerald-300" />
          <p className="text-sm font-semibold text-content">
            {translate(
              statusFilter === "TO_REVIEW"
                ? "No unreviewed security hotspots found."
                : "No reviewed security hotspots found.",
            )}
          </p>
          <p className="text-xs text-muted">
            {translate("Security-sensitive code patterns requiring manual review will appear here.")}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
          {/* Left Risk-Grouped List (Sticky) */}
          <div className="a8s-glass-card h-fit max-h-[calc(100vh-16rem)] space-y-4 overflow-y-auto rounded-2xl border border-[var(--app-border)] p-3.5 lg:sticky lg:top-[calc(var(--a8s-bar-h,0px)+160px)]">
            {(["HIGH", "MEDIUM", "LOW"] as const).map((prob) => {
              const items = grouped[prob];
              if (items.length === 0) return null;
              return (
                <div key={prob} className="space-y-1.5">
                  <div className="flex items-center justify-between px-1">
                    <span
                      className={`text-[11px] font-semibold ${
                        prob === "HIGH"
                          ? "text-rose-700 dark:text-rose-300"
                          : prob === "MEDIUM"
                            ? "text-amber-700 dark:text-amber-300"
                            : "text-sky-700 dark:text-sky-300"
                      }`}
                    >
                      {prob}{" "}{translate("Priority")}
                    </span>
                    <span className="text-[11px] font-semibold text-muted">{items.length}</span>
                  </div>
                  {items.map((h) => (
                    <button
                      key={h.key}
                      type="button"
                      onClick={() => setSelectedKey(h.key)}
                      className={`w-full rounded-xl border p-2.5 text-left transition ${
                        selectedKey === h.key
                          ? "border-primary/50 bg-primary/10"
                          : "border-[var(--app-border)] hover:bg-[var(--app-surface-subtle)]"
                      }`}
                    >
                      <p className="line-clamp-2 text-xs font-semibold text-content">{translate(h.message)}</p>
                      <p className="mt-1 truncate text-[11px] text-muted">
                        {h.securityCategory} · L{h.line ?? 1}
                      </p>
                    </button>
                  ))}
                </div>
              );
            })}
          </div>

          {/* Right Detail Panel */}
          <div className="a8s-glass-card rounded-2xl border border-[var(--app-border)] p-5">
            {detail ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--app-border)] pb-3.5">
                  <div>
                    <div className="flex items-center gap-2">
                      <ShieldAlert size={16} className="text-amber-700 dark:text-amber-300" />
                      <h3 className="text-sm font-semibold text-content">{detail.message}</h3>
                    </div>
                    <p className="mt-1 text-xs text-muted">
                      {detail.component?.path || detail.component?.name}{" "}{translate("· Line")}{" "}{detail.line ?? 1} ·{" "}
                      <span className="font-mono">{detail.rule?.key}</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={updating}
                      onClick={() => handleStatusChange("REVIEWED", "ACKNOWLEDGED")}
                      className="a8s-btn-glass h-8 px-2.5 text-xs font-semibold"
                    >
                      {translate("Acknowledge")}
                    </button>
                    <button
                      type="button"
                      disabled={updating}
                      onClick={() => handleStatusChange("REVIEWED", "SAFE")}
                      className="inline-flex h-8 items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
                    >
                      <CheckCircle2 size={13} />{" "}{translate("Mark Safe")}
                    </button>
                    <button
                      type="button"
                      disabled={updating}
                      onClick={() => handleStatusChange("REVIEWED", "FIXED")}
                      className="inline-flex h-8 items-center gap-1 rounded-full bg-primary px-2.5 text-xs font-semibold text-white"
                    >
                      {translate("Mark Fixed")}
                    </button>
                  </div>
                </div>

                {/* 4 Inspector Sub-Tabs */}
                <div className="flex flex-wrap gap-1 border-b border-[var(--app-border)] pb-2">
                  {[
                    { id: "code", label: "Code" },
                    { id: "risk", label: "What's the risk?" },
                    { id: "vulnerable", label: "Are you vulnerable?" },
                    { id: "fix", label: "How can I fix it?" },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() =>
                        setInspectorTab(t.id as "code" | "risk" | "vulnerable" | "fix")
                      }
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                        inspectorTab === t.id
                          ? "bg-primary/12 text-primary"
                          : "text-muted hover:text-content"
                      }`}
                    >
                      {translate(t.label)}
                    </button>
                  ))}
                </div>

                {inspectorTab === "code" ? (
                  <div className="max-h-[420px] overflow-auto rounded-xl border border-[var(--app-border)] bg-slate-950 p-3 font-mono text-xs text-slate-200">
                    {sourceLines.length === 0 ? (
                      <p className="text-slate-400">{translate("Source lines not available.")}</p>
                    ) : (
                      sourceLines.map((line) => (
                        <div
                          key={line.line}
                          className={`flex gap-3 px-2 py-0.5 ${
                            line.line === detail.line
                              ? "bg-amber-500/10"
                              : ""
                          }`}
                        >
                          <span className="w-10 shrink-0 select-none text-right text-soft">
                            {line.line}
                          </span>
                          <span
                            className="whitespace-pre"
                            dangerouslySetInnerHTML={{ __html: line.code }}
                          />
                        </div>
                      ))
                    )}
                  </div>
                ) : inspectorTab === "risk" ? (
                  <div
                    className="prose prose-sm max-w-none text-xs leading-relaxed text-content dark:prose-invert"
                    dangerouslySetInnerHTML={{
                      __html:
                        detail.rule?.riskDescription ||
                        "<p>No additional risk documentation available for this rule.</p>",
                    }}
                  />
                ) : inspectorTab === "vulnerable" ? (
                  <div
                    className="prose prose-sm max-w-none text-xs leading-relaxed text-content dark:prose-invert"
                    dangerouslySetInnerHTML={{
                      __html:
                        detail.rule?.vulnerabilityDescription ||
                        "<p>Review the highlighted code to determine whether untrusted input can reach this sensitive operation.</p>",
                    }}
                  />
                ) : (
                  <div
                    className="prose prose-sm max-w-none text-xs leading-relaxed text-content dark:prose-invert"
                    dangerouslySetInnerHTML={{
                      __html:
                        detail.rule?.fixRecommendations ||
                        "<p>Follow secure coding best practices for this security category.</p>",
                    }}
                  />
                )}
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
