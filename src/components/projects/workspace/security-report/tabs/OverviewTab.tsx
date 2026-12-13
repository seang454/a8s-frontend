"use client";

import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Layers,
  ShieldAlert,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { SecurityGradeBadge } from "../SecurityBadges";
import type { SecurityOverviewResponse } from "../types";

export function OverviewTab({
  overview,
  onSelectSeverity,
  onSelectService,
  onSelectSlaBreached,
}: {
  overview: SecurityOverviewResponse;
  onSelectSeverity: (severity: string) => void;
  onSelectService: (serviceName: string) => void;
  onSelectSlaBreached: () => void;
}) {
  const s = overview.summary;
  const maxTrendValue = Math.max(
    1,
    ...overview.monthlyTrend.map((pt) => pt.critical + pt.high + pt.medium + pt.low),
  );

  return (
    <div className="grid gap-4">
      {/* Top Executive Posture Strip */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
        {/* Security Grade Card */}
        <div className="flex items-center justify-between rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) p-4 shadow-sm">
          <div className="grid gap-1">
            <span className="text-xs font-medium text-(--dashboard-muted)">
              Security Grade
            </span>
            <div className="text-lg font-semibold text-(--dashboard-text)">
              {s.active === 0 ? "Clean" : `${s.active} Active`}
            </div>
            <span className="text-[11px] text-(--dashboard-muted)">
              {overview.activeEngagements} monitored service{overview.activeEngagements === 1 ? "" : "s"}
            </span>
          </div>
          <SecurityGradeBadge grade={overview.grade} size="lg" />
        </div>

        {/* Critical KPI */}
        <button
          type="button"
          onClick={() => onSelectSeverity("Critical")}
          className="group flex flex-col justify-between rounded-2xl border border-rose-500/25 bg-(--dashboard-panel) p-4 text-left shadow-sm transition hover:border-rose-500/50"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-(--dashboard-muted)">Critical</span>
            <AlertOctagon className="h-4 w-4 text-rose-500" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-rose-600 dark:text-rose-400">
              {s.critical}
            </span>
            <span className="inline-flex items-center gap-0.5 text-[11px] text-(--dashboard-muted) group-hover:text-rose-600">
              Inspect <ArrowUpRight className="h-3 w-3" />
            </span>
          </div>
        </button>

        {/* High KPI */}
        <button
          type="button"
          onClick={() => onSelectSeverity("High")}
          className="group flex flex-col justify-between rounded-2xl border border-orange-500/25 bg-(--dashboard-panel) p-4 text-left shadow-sm transition hover:border-orange-500/50"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-(--dashboard-muted)">High</span>
            <AlertTriangle className="h-4 w-4 text-orange-500" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-orange-600 dark:text-orange-400">
              {s.high}
            </span>
            <span className="inline-flex items-center gap-0.5 text-[11px] text-(--dashboard-muted) group-hover:text-orange-600">
              Inspect <ArrowUpRight className="h-3 w-3" />
            </span>
          </div>
        </button>

        {/* Medium / Low KPI */}
        <button
          type="button"
          onClick={() => onSelectSeverity("Medium")}
          className="group flex flex-col justify-between rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) p-4 text-left shadow-sm transition hover:border-amber-500/45"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-(--dashboard-muted)">Medium / Low</span>
            <ShieldAlert className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-(--dashboard-text)">
              {s.medium}
              <span className="ml-1.5 text-sm font-medium text-(--dashboard-muted)">
                / {s.low}
              </span>
            </span>
            <span className="inline-flex items-center gap-0.5 text-[11px] text-(--dashboard-muted) group-hover:text-amber-600">
              Inspect <ArrowUpRight className="h-3 w-3" />
            </span>
          </div>
        </button>

        {/* SLA Breached KPI */}
        <button
          type="button"
          onClick={onSelectSlaBreached}
          className="group flex flex-col justify-between rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) p-4 text-left shadow-sm transition hover:border-(--dashboard-accent)"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-(--dashboard-muted)">SLA Breached</span>
            <Clock className="h-4 w-4 text-(--dashboard-muted)" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span
              className={`text-2xl font-bold ${
                s.slaBreached > 0
                  ? "text-rose-600 dark:text-rose-400"
                  : "text-emerald-600 dark:text-emerald-400"
              }`}
            >
              {s.slaBreached}
            </span>
            <span className="text-[11px] text-(--dashboard-muted)">
              {s.fixAvailable} with fix
            </span>
          </div>
        </button>
      </div>

      {/* 7-Day Velocity + Monthly Trend */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="grid gap-3 rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) p-4 shadow-sm lg:col-span-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-(--dashboard-accent)" />
              <h3 className="text-sm font-semibold text-(--dashboard-text)">
                Last 7 Days Activity
              </h3>
            </div>
            <span className="text-[11px] text-(--dashboard-muted)">Real-time delta</span>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-(--dashboard-border-soft) bg-(--dashboard-panel-soft) p-3">
              <div className="text-[11px] text-(--dashboard-muted)">Opened</div>
              <div className="mt-1 text-xl font-bold text-rose-600 dark:text-rose-400">
                {overview.last7Days.opened}
              </div>
            </div>
            <div className="rounded-xl border border-(--dashboard-border-soft) bg-(--dashboard-panel-soft) p-3">
              <div className="text-[11px] text-(--dashboard-muted)">Mitigated</div>
              <div className="mt-1 text-xl font-bold text-emerald-600 dark:text-emerald-400">
                {overview.last7Days.closed}
              </div>
            </div>
            <div className="rounded-xl border border-(--dashboard-border-soft) bg-(--dashboard-panel-soft) p-3">
              <div className="text-[11px] text-(--dashboard-muted)">Risk Accepted</div>
              <div className="mt-1 text-xl font-bold text-amber-600 dark:text-amber-400">
                {overview.last7Days.riskAccepted}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 border-t border-(--dashboard-border-soft) pt-3 text-xs">
            <div className="flex items-center justify-between rounded-lg bg-(--dashboard-panel-soft) px-3 py-2">
              <span className="inline-flex items-center gap-1.5 text-(--dashboard-muted)">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> Total Mitigated
              </span>
              <span className="font-semibold text-(--dashboard-text)">{s.mitigated}</span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-(--dashboard-panel-soft) px-3 py-2">
              <span className="inline-flex items-center gap-1.5 text-(--dashboard-muted)">
                <Wrench className="h-3.5 w-3.5 text-sky-500" /> Fix Available
              </span>
              <span className="font-semibold text-(--dashboard-text)">{s.fixAvailable}</span>
            </div>
          </div>
        </div>

        {/* Monthly Severity Trend Bar Chart */}
        <div className="grid gap-3 rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) p-4 shadow-sm lg:col-span-7">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-(--dashboard-text)">
              Reported Findings by Month
            </h3>
            <div className="flex items-center gap-3 text-[11px] text-(--dashboard-muted)">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-rose-500" /> Critical
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-orange-500" /> High
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-amber-400" /> Medium
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-sky-400" /> Low
              </span>
            </div>
          </div>

          {overview.monthlyTrend.length === 0 ? (
            <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-(--dashboard-border) text-xs text-(--dashboard-muted)">
              Monthly trend will populate after security scans are ingested.
            </div>
          ) : (
            <div className="flex h-36 items-end gap-3 px-2 pt-2">
              {overview.monthlyTrend.map((pt) => {
                const total = pt.critical + pt.high + pt.medium + pt.low;
                const pct = Math.max(8, Math.round((total / maxTrendValue) * 100));
                return (
                  <div key={pt.month} className="flex flex-1 flex-col items-center gap-1.5">
                    <span className="text-[11px] font-medium text-(--dashboard-muted)">
                      {total}
                    </span>
                    <div
                      className="flex w-full max-w-12 flex-col-reverse overflow-hidden rounded-t-md bg-(--dashboard-panel-soft)"
                      style={{ height: `${pct}%` }}
                      title={`${pt.month}: ${pt.critical} Critical, ${pt.high} High, ${pt.medium} Medium, ${pt.low} Low`}
                    >
                      {pt.low > 0 && (
                        <div
                          className="bg-sky-400"
                          style={{ height: `${(pt.low / Math.max(1, total)) * 100}%` }}
                        />
                      )}
                      {pt.medium > 0 && (
                        <div
                          className="bg-amber-400"
                          style={{ height: `${(pt.medium / Math.max(1, total)) * 100}%` }}
                        />
                      )}
                      {pt.high > 0 && (
                        <div
                          className="bg-orange-500"
                          style={{ height: `${(pt.high / Math.max(1, total)) * 100}%` }}
                        />
                      )}
                      {pt.critical > 0 && (
                        <div
                          className="bg-rose-500"
                          style={{ height: `${(pt.critical / Math.max(1, total)) * 100}%` }}
                        />
                      )}
                    </div>
                    <span className="text-[11px] text-(--dashboard-muted)">{pt.month}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Per-Service Risk Breakdown */}
      <div className="rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-(--dashboard-accent)" />
            <h3 className="text-sm font-semibold text-(--dashboard-text)">
              Service Security Breakdown
            </h3>
          </div>
          <span className="text-xs text-(--dashboard-muted)">
            Click any service to filter its findings
          </span>
        </div>

        {overview.services.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-(--dashboard-border) py-8 text-center">
            <ShieldCheck className="h-7 w-7 text-emerald-500" />
            <p className="text-sm font-medium text-(--dashboard-text)">
              No active service vulnerabilities recorded
            </p>
            <p className="text-xs text-(--dashboard-muted)">
              Container & dependency scan results appear here automatically after each deployment.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-(--dashboard-border-soft) text-(--dashboard-muted)">
                  <th className="py-2 pr-3 font-medium">Service</th>
                  <th className="px-2 py-2 font-medium">Grade</th>
                  <th className="px-2 py-2 font-medium text-rose-600 dark:text-rose-400">Critical</th>
                  <th className="px-2 py-2 font-medium text-orange-600 dark:text-orange-400">High</th>
                  <th className="px-2 py-2 font-medium text-amber-600 dark:text-amber-400">Medium</th>
                  <th className="px-2 py-2 font-medium text-sky-600 dark:text-sky-400">Low</th>
                  <th className="px-2 py-2 font-medium">Mitigated</th>
                  <th className="px-2 py-2 font-medium">SLA Breached</th>
                  <th className="py-2 pl-2 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-(--dashboard-border-soft)">
                {overview.services.map((svc) => (
                  <tr
                    key={svc.serviceName}
                    onClick={() => onSelectService(svc.serviceName)}
                    className="cursor-pointer transition hover:bg-(--dashboard-panel-soft)"
                  >
                    <td className="py-2.5 pr-3 font-semibold text-(--dashboard-text)">
                      {svc.serviceName}
                    </td>
                    <td className="px-2 py-2.5">
                      <SecurityGradeBadge grade={svc.grade} size="sm" />
                    </td>
                    <td className="px-2 py-2.5 font-semibold text-rose-600 dark:text-rose-400">
                      {svc.critical}
                    </td>
                    <td className="px-2 py-2.5 font-semibold text-orange-600 dark:text-orange-400">
                      {svc.high}
                    </td>
                    <td className="px-2 py-2.5 text-(--dashboard-text)">{svc.medium}</td>
                    <td className="px-2 py-2.5 text-(--dashboard-text)">{svc.low}</td>
                    <td className="px-2 py-2.5 text-emerald-600 dark:text-emerald-400">
                      {svc.mitigated}
                    </td>
                    <td className="px-2 py-2.5">
                      {svc.slaBreached > 0 ? (
                        <span className="font-semibold text-rose-600 dark:text-rose-400">
                          {svc.slaBreached}
                        </span>
                      ) : (
                        <span className="text-(--dashboard-muted)">0</span>
                      )}
                    </td>
                    <td className="py-2.5 pl-2 text-right">
                      <span className="inline-flex items-center gap-1 font-medium text-(--dashboard-accent)">
                        View <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
