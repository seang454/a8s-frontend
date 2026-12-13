"use client";

import { useState } from "react";
import { ArrowRight, Download, Package, Search } from "lucide-react";
import { buildCycloneDxSbom } from "../api";
import type { DependencyRiskRow } from "../types";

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
  const [search, setSearch] = useState("");

  const filtered = dependencies.filter((d) => {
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
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) p-4 shadow-sm">
        <div className="relative min-w-64 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-(--dashboard-muted)" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by package, version, CVE, or service..."
            className="w-full rounded-xl border border-(--dashboard-border) bg-(--dashboard-panel-soft) py-2 pl-9 pr-3 text-xs text-(--dashboard-text) outline-none focus:border-(--dashboard-accent)"
          />
        </div>
        <button
          type="button"
          onClick={handleDownloadSbom}
          disabled={dependencies.length === 0}
          className="inline-flex items-center gap-1.5 rounded-xl border border-(--dashboard-border) bg-(--dashboard-panel-soft) px-3.5 py-2 text-xs font-medium text-(--dashboard-text) transition hover:border-(--dashboard-accent) disabled:opacity-50"
        >
          <Download className="h-3.5 w-3.5" />
          Download SBOM (CycloneDX)
        </button>
      </div>

      <div className="rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) p-4 shadow-sm">
        {loading ? (
          <div className="py-10 text-center text-xs text-(--dashboard-muted)">
            Loading vulnerable dependencies...
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
            <Package className="h-7 w-7 text-(--dashboard-muted)" />
            <p className="text-sm font-medium text-(--dashboard-text)">
              No vulnerable packages found
            </p>
            <p className="text-xs text-(--dashboard-muted)">
              OS and library dependency inventory will appear here after container scans complete.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-(--dashboard-border-soft) text-(--dashboard-muted)">
                  <th className="py-2 pr-3 font-medium">Package</th>
                  <th className="px-2 py-2 font-medium">Installed → Fix Version</th>
                  <th className="px-2 py-2 font-medium text-rose-600 dark:text-rose-400">Crit</th>
                  <th className="px-2 py-2 font-medium text-orange-600 dark:text-orange-400">High</th>
                  <th className="px-2 py-2 font-medium text-amber-600 dark:text-amber-400">Med</th>
                  <th className="px-2 py-2 font-medium text-sky-600 dark:text-sky-400">Low</th>
                  <th className="px-2 py-2 font-medium">Affected Services</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-(--dashboard-border-soft)">
                {filtered.map((dep) => (
                  <tr
                    key={`${dep.componentName}@${dep.componentVersion}`}
                    onClick={() => onInspectPackage(dep.componentName)}
                    className="cursor-pointer transition hover:bg-(--dashboard-panel-soft)"
                  >
                    <td className="py-2.5 pr-3">
                      <div className="font-mono font-semibold text-(--dashboard-text)">
                        {dep.componentName}
                      </div>
                      {dep.cves.length > 0 && (
                        <div className="mt-0.5 text-[11px] text-(--dashboard-muted)">
                          {dep.cves.slice(0, 3).join(", ")}
                          {dep.cves.length > 3 ? ` +${dep.cves.length - 3}` : ""}
                        </div>
                      )}
                    </td>
                    <td className="px-2 py-2.5 font-mono">
                      <span className="text-(--dashboard-text)">{dep.componentVersion}</span>
                      {dep.fixVersion ? (
                        <span className="ml-1.5 inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                          <ArrowRight className="h-3 w-3" />
                          {dep.fixVersion}
                        </span>
                      ) : (
                        <span className="ml-1.5 text-[11px] text-(--dashboard-muted)">
                          No fix yet
                        </span>
                      )}
                    </td>
                    <td className="px-2 py-2.5 font-semibold text-rose-600 dark:text-rose-400">
                      {dep.critical}
                    </td>
                    <td className="px-2 py-2.5 font-semibold text-orange-600 dark:text-orange-400">
                      {dep.high}
                    </td>
                    <td className="px-2 py-2.5 text-(--dashboard-text)">{dep.medium}</td>
                    <td className="px-2 py-2.5 text-(--dashboard-text)">{dep.low}</td>
                    <td className="px-2 py-2.5">
                      <div className="flex flex-wrap gap-1">
                        {dep.services.map((svc) => (
                          <span
                            key={svc}
                            className="rounded-md border border-(--dashboard-border) bg-(--dashboard-panel-soft) px-1.5 py-0.5 text-[11px] text-(--dashboard-text)"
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
