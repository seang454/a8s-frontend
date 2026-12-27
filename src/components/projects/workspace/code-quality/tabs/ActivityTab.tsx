"use client";

import { useEffect, useMemo, useState } from "react";
import { Calendar, GitCommit, LoaderCircle } from "lucide-react";
import { fetchCodeQualityActivity } from "../api";
import type { ActivityResponse } from "../types";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

const METRIC_PRESETS = [
  { id: "issues", label: "Issues", metrics: "bugs,vulnerabilities,code_smells" },
  { id: "coverage", label: "Coverage", metrics: "coverage" },
  { id: "duplications", label: "Duplications", metrics: "duplicated_lines_density" },
  { id: "ncloc", label: "Lines of Code", metrics: "ncloc" },
] as const;

const SERIES_COLORS = ["#3b82f6", "#e11d48", "#f59e0b", "#10b981"];

export function ActivityTab({
  projectId,
  componentKey,
  refreshTick,
}: {
  projectId: string;
  componentKey: string;
  refreshTick: number;
}) {
  const { t: translate } = useDashboardI18n();
  const [preset, setPreset] = useState<(typeof METRIC_PRESETS)[number]["id"]>("issues");
  const [range, setRange] = useState<"7d" | "30d" | "90d" | "all">("all");
  const [data, setData] = useState<ActivityResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const activePreset = METRIC_PRESETS.find((p) => p.id === preset) || METRIC_PRESETS[0];
    let from: string | undefined;
    if (range !== "all") {
      const days = range === "7d" ? 7 : range === "30d" ? 30 : 90;
      const d = new Date(Date.now() - days * 86_400_000);
      from = d.toISOString().slice(0, 10);
    }
    void fetchCodeQualityActivity(projectId, componentKey, {
      metrics: activePreset.metrics,
      from,
    }).then((res) => {
      if (!active) return;
      setData(res);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [projectId, componentKey, preset, range, refreshTick]);

  const series = useMemo(() => {
    return (data?.measures || []).map((m, idx) => ({
      metric: m.metric,
      color: SERIES_COLORS[idx % SERIES_COLORS.length],
      points: (m.history || [])
        .map((h) => ({ date: h.date, value: Number(h.value || 0) }))
        .filter((p) => Number.isFinite(p.value)),
    }));
  }, [data]);

  const maxVal = useMemo(() => {
    let max = 1;
    series.forEach((s) => s.points.forEach((p) => { if (p.value > max) max = p.value; }));
    return max;
  }, [series]);

  const analyses = data?.analyses || [];

  return (
    <div className="space-y-4">
      <div className="a8s-glass-card flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--app-border)] p-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {METRIC_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPreset(p.id)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                preset === p.id
                  ? "bg-primary text-white"
                  : "border border-[var(--app-border)] text-muted hover:text-content"
              }`}
            >
              {translate(p.label)}
            </button>
          ))}
        </div>

        <div className="inline-flex rounded-full border border-[var(--app-border)] bg-[var(--app-surface)] p-0.5 text-xs">
          {(["7d", "30d", "90d", "all"] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`rounded-full px-2.5 py-1 font-semibold uppercase ${
                range === r ? "bg-primary text-white" : "text-muted"
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="a8s-glass-card flex items-center justify-center gap-2 rounded-2xl border border-[var(--app-border)] p-12 text-xs text-muted">
          <LoaderCircle size={15} className="animate-spin text-primary" />{" "}{translate("Loading activity history...")}
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
          {/* Trend Chart */}
          <div className="a8s-glass-card rounded-2xl border border-[var(--app-border)] p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-content">{translate("Metric Trend")}</h3>
              <div className="flex flex-wrap gap-3 text-xs">
                {series.map((s) => (
                  <span key={s.metric} className="inline-flex items-center gap-1.5 text-muted">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                    {s.metric.replace(/_/g, " ")}
                  </span>
                ))}
              </div>
            </div>

            {series.every((s) => s.points.length === 0) ? (
              <p className="py-12 text-center text-xs text-muted">
                {translate("No historical trend points available yet.")}
              </p>
            ) : (
              <svg viewBox="0 0 640 240" className="h-60 w-full">
                {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                  const y = 200 - t * 170;
                  return (
                    <g key={t}>
                      <line
                        x1={48}
                        x2={620}
                        y1={y}
                        y2={y}
                        stroke="currentColor"
                        strokeOpacity={0.1}
                      />
                      <text x={40} y={y + 4} textAnchor="end" fontSize={10} fill="currentColor" opacity={0.55}>
                        {Math.round(maxVal * t)}
                      </text>
                    </g>
                  );
                })}
                {series.map((s) => {
                  if (s.points.length === 0) return null;
                  const step = s.points.length > 1 ? 560 / (s.points.length - 1) : 0;
                  const pts = s.points
                    .map((p, i) => {
                      const x = s.points.length === 1 ? 330 : 54 + i * step;
                      const y = 200 - (p.value / maxVal) * 170;
                      return `${x},${y}`;
                    })
                    .join(" ");
                  return (
                    <g key={s.metric}>
                      {s.points.length > 1 ? (
                        <polyline
                          fill="none"
                          stroke={s.color}
                          strokeWidth={2.2}
                          points={pts}
                        />
                      ) : null}
                      {s.points.map((p, i) => {
                        const x = s.points.length === 1 ? 330 : 54 + i * step;
                        const y = 200 - (p.value / maxVal) * 170;
                        return (
                          <circle key={i} cx={x} cy={y} r={4} fill={s.color}>
                            <title>{`${s.metric}: ${p.value} (${new Date(p.date).toLocaleString()})`}</title>
                          </circle>
                        );
                      })}
                    </g>
                  );
                })}
              </svg>
            )}
          </div>

          {/* Analysis Timeline */}
          <div className="a8s-glass-card max-h-[420px] space-y-3 overflow-y-auto rounded-2xl border border-[var(--app-border)] p-4">
            <h3 className="text-xs font-semibold text-muted">
              {translate("Analysis History (")}{analyses.length})
            </h3>
            {analyses.length === 0 ? (
              <p className="text-xs text-muted">{translate("No recorded analyses yet.")}</p>
            ) : (
              analyses.map((a) => (
                <div
                  key={a.key}
                  className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-subtle)] p-3"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-content">
                      <Calendar size={12} className="text-primary" />
                      {new Date(a.date).toLocaleString()}
                    </span>
                  </div>
                  {a.projectVersion || a.revision ? (
                    <p className="mt-1 inline-flex items-center gap-1 font-mono text-[11px] text-muted">
                      <GitCommit size={12} />
                      {a.projectVersion || a.revision?.slice(0, 10)}
                    </p>
                  ) : null}
                  {a.events && a.events.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {a.events.map((ev) => (
                        <span
                          key={ev.key}
                          className="rounded-full border border-[var(--app-border)] bg-[var(--app-surface)] px-2 py-0.5 text-[11px] font-semibold text-content"
                        >
                          {ev.category}: {ev.name}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
