"use client";

import { useState } from "react";
import { ArrowRight, Download, Package, Search, X } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { buildCycloneDxSbom } from "../api";
import type { DependencyRiskRow } from "../types";
import { ActivePill } from "@/components/ui/active-pill";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

export function DependenciesTab({
  projectName,
  dependencies,
  loading,
  onInspectPackage,
}: {
  projectName: string;
  dependencies: DependencyRiskRow[];
  loading: boolean;
  onInspectPackage: (componentName: string) => void;
}) {
  const { t } = useDashboardI18n();
  const [search, setSearch] = useState("");
  const [severityFilter, setSeverityFilter] = useState<
    "all" | "critical" | "high" | "medium" | "low"
  >("all");
  const [fixFilter, setFixFilter] = useState<"all" | "fixable" | "no-fix">("all");

  const filtered = dependencies.filter((d) => {
    if (severityFilter === "critical" && d.critical === 0) return false;
    if (severityFilter === "high" && d.high === 0) return false;
    if (severityFilter === "medium" && d.medium === 0) return false;
    if (severityFilter === "low" && d.low === 0) return false;
    if (fixFilter === "fixable" && !d.fixVersion) return false;
    if (fixFilter === "no-fix" && Boolean(d.fixVersion)) return false;

    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      d.componentName.toLowerCase().includes(q) ||
      d.componentVersion.toLowerCase().includes(q) ||
      d.services.some((s) => s.toLowerCase().includes(q)) ||
      d.cves.some((c) => c.toLowerCase().includes(q))
    );
  });

  const handleDownloadSbom = () => {
    const sbom = buildCycloneDxSbom(projectName, dependencies);
    const blob = new Blob([JSON.stringify(sbom, null, 2)], {
      type: "application/vnd.cyclonedx+json",
    });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${projectName || "workspace"}-sbom.cdx.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="grid gap-4">
      <div className="a8s-table-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--dashboard-border) p-4">
          <div className="relative min-w-60 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("Filter by package, version, CVE, or service...")}
              className="h-9 w-full rounded-full border border-[var(--form-input-border)] bg-[var(--form-input-bg)] pl-9 pr-8 text-xs text-content placeholder:text-muted outline-none transition focus:border-[var(--form-input-focus-border)]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label={t("Clear dependency search")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-content cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="a8s-glass-tray inline-flex items-center gap-1 rounded-full p-1">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "critical", label: "Critical" },
                  { id: "high", label: "High" },
                  { id: "medium", label: "Medium" },
                  { id: "low", label: "Low" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSeverityFilter(opt.id)}
                  className={`relative isolate rounded-full px-2.5 py-1 text-xs font-semibold transition-[color,scale] duration-200 active:scale-[0.98] cursor-pointer ${
                    severityFilter === opt.id ? "text-white" : "text-muted hover:text-content"
                  }`}
                >
                  {severityFilter === opt.id ? <ActivePill layoutId="dependencies-tab-1" /> : null}
                  {t(opt.label)}
                </button>
              ))}
            </div>

            <Select
              value={fixFilter}
              onValueChange={(v) => setFixFilter(v as "all" | "fixable" | "no-fix")}
            >
              <SelectTrigger size="sm" aria-label={t("Filter by fix availability")} className="min-w-[135px]">
                <SelectValue placeholder={t("All Fixes")} />
              </SelectTrigger>
              <SelectContent align="end">
                <SelectItem value="all">{t("All Fixes")}</SelectItem>
                <SelectItem value="fixable">{t("Fix Available")}</SelectItem>
                <SelectItem value="no-fix">{t("No Fix Yet")}</SelectItem>
              </SelectContent>
            </Select>

            <button
              type="button"
              onClick={handleDownloadSbom}
              disabled={dependencies.length === 0}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-(--dashboard-border) bg-(--dashboard-panel-soft) px-3.5 text-xs font-medium text-(--dashboard-text) transition hover:border-(--dashboard-accent) disabled:opacity-50 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              {t("Download SBOM (CycloneDX)")}
            </button>
          </div>
        </div>
        {loading ? (
          <div className="py-10 text-center text-xs text-(--dashboard-muted)">
            {t("Loading vulnerable dependencies...")}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 px-4 py-10 text-center">
            <Package className="h-7 w-7 text-(--dashboard-muted)" />
            <p className="text-sm font-medium text-(--dashboard-text)">
              {t("No vulnerable packages found")}
            </p>
            <p className="text-xs text-(--dashboard-muted)">
              {t("OS and library dependency inventory will appear here after container scans complete.")}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="a8s-table">
              <thead>
                <tr>
                  <th>Package</th>
                  <th>{t("Installed → Fix Version")}</th>
                  <th className="!text-rose-700 dark:!text-rose-700 dark:text-rose-300">{t("Crit")}</th>
                  <th className="!text-amber-700 dark:!text-amber-700 dark:text-amber-300">{t("High")}</th>
                  <th className="!text-amber-700 dark:!text-amber-700 dark:text-amber-300">{t("Med")}</th>
                  <th className="!text-sky-700 dark:!text-sky-700 dark:text-sky-300">{t("Low")}</th>
                  <th>{t("Affected Services")}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((dep) => (
                  <tr
                    key={`${dep.componentName}@${dep.componentVersion}`}
                    onClick={() => onInspectPackage(dep.componentName)}
                    className="cursor-pointer"
                  >
                    <td>
                      <div className="font-mono font-semibold text-(--dashboard-text)">
                        {dep.componentName}
                      </div>
                      {dep.cves.length > 0 && (
                        <div className="mt-0.5 font-mono text-[11px] text-(--dashboard-muted)">
                          {dep.cves.slice(0, 3).join(", ")}
                          {dep.cves.length > 3 ? ` +${dep.cves.length - 3}` : ""}
                        </div>
                      )}
                    </td>
                    <td className="font-mono tabular-nums">
                      <span className="text-(--dashboard-text)">{dep.componentVersion}</span>
                      {dep.fixVersion ? (
                        <span className="ml-1.5 inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                          <ArrowRight className="h-3 w-3" />
                          {dep.fixVersion}
                        </span>
                      ) : (
                        <span className="ml-1.5 text-[11px] text-(--dashboard-muted)">
                          {t("No fix yet")}
                        </span>
                      )}
                    </td>
                    <td className="font-mono tabular-nums font-semibold text-rose-700 dark:text-rose-300">
                      {dep.critical}
                    </td>
                    <td className="font-mono tabular-nums font-semibold text-amber-700 dark:text-amber-300">
                      {dep.high}
                    </td>
                    <td className="font-mono tabular-nums">{dep.medium}</td>
                    <td className="font-mono tabular-nums">{dep.low}</td>
                    <td>
                      <div className="flex flex-wrap gap-1">
                        {dep.services.map((svc) => (
                          <span
                            key={svc}
                            className="rounded-full border border-(--dashboard-border) bg-(--dashboard-panel-soft) px-1.5 py-0.5 text-[11px] text-(--dashboard-text)"
                          >
                            {svc}
                          </span>
                        ))}
                      </div>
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
