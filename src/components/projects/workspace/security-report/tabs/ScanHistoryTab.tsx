"use client";

import { ArrowUpRight, BadgeCheck, GitCommit, History, Minus, Plus, RotateCcw } from "lucide-react";
import type { SecurityScanRecord, SignedImageServiceInfo } from "../types";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

function formatScanDate(value: string) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString();
}

export function ScanHistoryTab({
  scans,
  signedServices,
  loading,
  onInspectService,
}: {
  scans: SecurityScanRecord[];
  signedServices?: Record<string, SignedImageServiceInfo>;
  loading: boolean;
  onInspectService: (serviceName: string) => void;
}) {
  const { t } = useDashboardI18n();
  return (
    <div className="rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-(--dashboard-accent)" />
          <h3 className="text-sm font-semibold text-(--dashboard-text)">
            {t("Container & Dependency Scan History")}
          </h3>
        </div>
        <span className="text-xs text-(--dashboard-muted)">
          {scans.length}{" "}{t("recorded scan")}{scans.length === 1 ? "" : t("s")}
        </span>
      </div>

      {loading ? (
        <div className="py-10 text-center text-xs text-(--dashboard-muted)">
          {t("Loading scan history...")}
        </div>
      ) : scans.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
          <History className="h-7 w-7 text-(--dashboard-muted)" />
          <p className="text-sm font-medium text-(--dashboard-text)">{t("No scan history yet")}</p>
          <p className="text-xs text-(--dashboard-muted)">
            {t("Every deployment automatically records a scan snapshot with new vs. fixed deltas.")}
          </p>
        </div>
      ) : (
        <div className="grid gap-2.5">
          {scans.map((scan) => (
            <div
              key={scan.id}
              onClick={() => onInspectService(scan.serviceName)}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-(--dashboard-border-soft) bg-(--dashboard-panel-soft) p-3.5 transition hover:border-(--dashboard-accent) cursor-pointer"
            >
              <div className="grid gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-(--dashboard-text)">
                    {scan.serviceName}
                  </span>
                  {signedServices?.[scan.serviceName]?.signed && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                      <BadgeCheck className="h-3 w-3" />
                      {t("Signed Image")}
                    </span>
                  )}
                  {scan.version && (
                    <span className="rounded-full border border-(--dashboard-border) bg-(--dashboard-panel) px-1.5 py-0.5 font-mono text-[11px] text-(--dashboard-text)">
                      {scan.version}
                    </span>
                  )}
                  {scan.buildId && (
                    <span className="text-[11px] text-(--dashboard-muted)">
                      Build #{scan.buildId}
                    </span>
                  )}
                  {scan.commitHash && (
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-(--dashboard-muted)">
                      <GitCommit className="h-3 w-3" />
                      {scan.commitHash.slice(0, 10)}
                    </span>
                  )}
                </div>
                <div className="text-xs text-(--dashboard-muted)">
                  {t(scan.title) || t("Container Security Scan")} · {formatScanDate(scan.scannedAt)}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/25 bg-rose-500/10 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                  <Plus className="h-3 w-3" /> {scan.createdCount}{" "}{t("new")}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  <Minus className="h-3 w-3" /> {scan.closedCount}{" "}{t("fixed")}
                </span>
                {scan.reactivatedCount > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/25 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                    <RotateCcw className="h-3 w-3" /> {scan.reactivatedCount}{" "}{t("reopened")}
                  </span>
                )}
                <ArrowUpRight className="h-4 w-4 text-(--dashboard-muted)" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
