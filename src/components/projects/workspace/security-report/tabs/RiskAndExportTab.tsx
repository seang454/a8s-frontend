"use client";

import { useState } from "react";
import {
  Check,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileSpreadsheet,
  KeyRound,
  Lock,
  ShieldCheck,
  User,
} from "lucide-react";
import { toast } from "sonner";
import type { LiveDefectDojoDashboardAccessRecord } from "@/types/live-project";
import { buildCycloneDxSbom } from "../api";
import type { DependencyRiskRow, RiskAcceptanceRecord } from "../types";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { translateNow } from "@/lib/i18n/dashboardCopy";

const EXPORT_FORMATS = [
  { value: "pdf", label: "Executive PDF Report" },
  { value: "excel", label: "Excel Spreadsheet (.xlsx)" },
  { value: "csv", label: "CSV Vulnerability Export" },
  { value: "json", label: "Raw JSON Report" },
] as const;

type ExportFormat = (typeof EXPORT_FORMATS)[number]["value"];

export function RiskAndExportTab({
  projectId,
  projectName,
  riskAcceptances,
  dependencies,
  access,
}: {
  projectId: string;
  projectName: string;
  riskAcceptances: RiskAcceptanceRecord[];
  dependencies: DependencyRiskRow[];
  access: LiveDefectDojoDashboardAccessRecord | null;
}) {
  const { t } = useDashboardI18n();
  const [downloading, setDownloading] = useState<ExportFormat | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  const handleCopy = async (val: string, field: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopied(field);
      window.setTimeout(() => setCopied(null), 1600);
    } catch {
      // ignore
    }
  };

  const handleExport = async (format: ExportFormat) => {
    if (downloading) return;
    setDownloading(format);
    try {
      const res = await fetch(
        `/api/projects/live/${encodeURIComponent(projectId)}/defectdojo?tool=defectdojo-report&format=${format}`,
        { method: "GET", cache: "no-store" },
      );
      if (!res.ok) {
        toast.error(translateNow("Could not generate the security report yet."));
        return;
      }
      const blob = await res.blob();
      const ext = format === "excel" ? "xlsx" : format;
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${projectName || "workspace"}-security-report.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success(translateNow("Downloaded {0} report.", [format.toUpperCase()]));
    } catch {
      toast.error(translateNow("Failed to download security report."));
    } finally {
      setDownloading(null);
    }
  };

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
    toast.success(translateNow("Downloaded CycloneDX SBOM."));
  };

  return (
    <div className="grid gap-4">
      {/* SLA Policy & Report Exports */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Export Center */}
        <div className="grid gap-3 rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) p-4 lg:col-span-7">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-(--dashboard-accent)" />
            <h3 className="text-sm font-semibold text-(--dashboard-text)">
              {t("Compliance & Executive Exports")}
            </h3>
          </div>
          <p className="text-xs text-(--dashboard-muted)">
            {t("Download audit-ready security summaries, raw findings, or a CycloneDX Software Bill of Materials (SBOM).")}
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {EXPORT_FORMATS.map((fmt) => (
              <button
                key={fmt.value}
                type="button"
                disabled={Boolean(downloading)}
                onClick={() => void handleExport(fmt.value)}
                className="flex items-center justify-between rounded-full border border-(--dashboard-border) bg-(--dashboard-panel-soft) px-3.5 py-2.5 text-xs font-medium text-(--dashboard-text) transition hover:border-(--dashboard-accent) disabled:opacity-50"
              >
                <span>{t(fmt.label)}</span>
                <Download className="h-3.5 w-3.5 text-(--dashboard-muted)" />
              </button>
            ))}
            <button
              type="button"
              onClick={handleDownloadSbom}
              disabled={dependencies.length === 0}
              className="flex items-center justify-between rounded-full border border-(--dashboard-border) bg-(--dashboard-panel-soft) px-3.5 py-2.5 text-xs font-medium text-(--dashboard-text) transition hover:border-(--dashboard-accent) disabled:opacity-50 sm:col-span-2"
            >
              <span>CycloneDX 1.5 SBOM (.cdx.json)</span>
              <Download className="h-3.5 w-3.5 text-(--dashboard-muted)" />
            </button>
          </div>
        </div>

        {/* SLA Policy Summary */}
        <div className="grid gap-3 rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) p-4 lg:col-span-5">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-(--dashboard-accent)" />
            <h3 className="text-sm font-semibold text-(--dashboard-text)">
              {t("Remediation SLA Policy")}
            </h3>
          </div>
          <div className="grid gap-2 text-xs">
            {[
              { sev: "Critical", days: "7 days", cls: "text-rose-700 dark:text-rose-300" },
              { sev: "High", days: "30 days", cls: "text-amber-700 dark:text-amber-300" },
              { sev: "Medium", days: "90 days", cls: "text-amber-700 dark:text-amber-300" },
              { sev: "Low", days: "180 days", cls: "text-sky-700 dark:text-sky-300" },
            ].map((row) => (
              <div
                key={row.sev}
                className="flex items-center justify-between rounded-xl border border-(--dashboard-border-soft) bg-(--dashboard-panel-soft) px-3 py-2"
              >
                <span className={`font-semibold ${row.cls}`}>{row.sev}</span>
                <span className="font-medium text-(--dashboard-text)">{row.days}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Active Risk Acceptances */}
      <div className="rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) p-4">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-amber-700 dark:text-amber-300" />
            <h3 className="text-sm font-semibold text-(--dashboard-text)">
              {t("Active Risk Acceptances")}
            </h3>
          </div>
          <span className="text-xs text-(--dashboard-muted)">
            {riskAcceptances.length}{" "}{t("record")}{riskAcceptances.length === 1 ? "" : t("s")}
          </span>
        </div>

        {riskAcceptances.length === 0 ? (
          <p className="rounded-xl border border-dashed border-(--dashboard-border) py-6 text-center text-xs text-(--dashboard-muted)">
            {t("No active risk acceptances for this workspace.")}
          </p>
        ) : (
          <div className="grid gap-2.5">
            {riskAcceptances.map((ra) => (
              <div
                key={ra.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-(--dashboard-border-soft) bg-(--dashboard-panel-soft) p-3.5 text-xs"
              >
                <div className="grid gap-1">
                  <div className="font-semibold text-(--dashboard-text)">{ra.name}</div>
                  {ra.decisionDetails && (
                    <div className="text-(--dashboard-muted)">{ra.decisionDetails}</div>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className="rounded-full border border-(--dashboard-border) bg-(--dashboard-panel) px-2 py-0.5 text-[11px]">
                    {ra.findingCount}{" "}{t("finding")}{ra.findingCount === 1 ? "" : t("s")}
                  </span>
                  {ra.expirationDate && (
                    <span className="font-medium text-amber-700 dark:text-amber-300">
                      {t("Expires")}{" "}{ra.expirationDate.slice(0, 10)}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Isolated External Security Console Credentials (optional) */}
      {access?.available && (
        <div className="rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-(--dashboard-accent)" />
              <h3 className="text-sm font-semibold text-(--dashboard-text)">
                {t("Isolated External Security Console")}
              </h3>
            </div>
            {access.dashboardUrl && (
              <a
                href={access.dashboardUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-(--dashboard-border) bg-(--dashboard-panel-soft) px-3 py-1.5 text-xs font-medium text-(--dashboard-text) hover:border-(--dashboard-accent)"
              >
                {t("Open Console")}{" "}<ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
          <div className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
            {access.username && (
              <div className="flex items-center justify-between rounded-xl border border-(--dashboard-border-soft) bg-(--dashboard-panel-soft) px-3 py-2">
                <div className="flex items-center gap-2 truncate">
                  <User className="h-3.5 w-3.5 text-(--dashboard-muted)" />
                  <span className="font-mono text-(--dashboard-text)">{access.username}</span>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopy(access.username!, "user")}
                  className="text-(--dashboard-muted) hover:text-(--dashboard-text)"
                >
                  {copied === "user" ? <Check className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              </div>
            )}
            {access.password && (
              <div className="flex items-center justify-between rounded-xl border border-(--dashboard-border-soft) bg-(--dashboard-panel-soft) px-3 py-2">
                <div className="flex items-center gap-2 truncate">
                  <KeyRound className="h-3.5 w-3.5 text-(--dashboard-muted)" />
                  <span className="font-mono text-(--dashboard-text)">
                    {showPassword ? access.password : "••••••••••••"}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="text-(--dashboard-muted) hover:text-(--dashboard-text)"
                  >
                    {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopy(access.password!, "pass")}
                    className="text-(--dashboard-muted) hover:text-(--dashboard-text)"
                  >
                    {copied === "pass" ? <Check className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
