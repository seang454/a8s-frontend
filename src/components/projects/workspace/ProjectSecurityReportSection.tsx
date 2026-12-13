"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  LoaderCircle,
  Lock,
  RefreshCw,
  ShieldCheck,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { fetchLiveDefectDojoDashboardAccess } from "@/lib/live-project-client";
import type { LiveDefectDojoDashboardAccessRecord } from "@/types/live-project";

const REPORT_FORMATS = [
  { value: "pdf", label: "PDF Report" },
  { value: "excel", label: "Excel Spreadsheet" },
  { value: "csv", label: "CSV Export" },
  { value: "json", label: "JSON Data" },
] as const;

type SecurityReportFormat = (typeof REPORT_FORMATS)[number]["value"];

function resolveDownloadFileName(
  contentDisposition: string | null,
  fallback: string,
) {
  const filenameMatch = contentDisposition?.match(/filename="?([^";]+)"?/i);
  return filenameMatch?.[1]?.trim() || fallback;
}

export function ProjectSecurityReportSection({
  projectId,
  projectName,
}: {
  projectId: string;
  projectName: string;
}) {
  const [access, setAccess] = useState<LiveDefectDojoDashboardAccessRecord | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshTick, setRefreshTick] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [downloadMenuOpen, setDownloadMenuOpen] = useState(false);
  const [downloadingFormat, setDownloadingFormat] = useState<SecurityReportFormat | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!downloadMenuOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setDownloadMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [downloadMenuOpen]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      const result = await fetchLiveDefectDojoDashboardAccess(projectId);
      if (!active) return;
      if (result.ok && result.data) {
        setAccess(result.data);
        setMessage(result.data.message || null);
      } else {
        setAccess(null);
        setMessage(
          result.message ||
            "Container vulnerability findings will appear here after the first completed security scan.",
        );
      }
      setLoading(false);
    };
    void load();
    return () => {
      active = false;
    };
  }, [projectId, refreshTick]);

  const handleCopy = async (value: string, field: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 1800);
    } catch {
      // Ignore clipboard errors.
    }
  };

  const handleDownloadReport = async (format: SecurityReportFormat) => {
    if (downloadingFormat) return;
    setDownloadingFormat(format);
    try {
      const response = await fetch(
        `/api/projects/live/${encodeURIComponent(projectId)}/defectdojo?tool=defectdojo-report&format=${format}`,
        { method: "GET", cache: "no-store" },
      );
      if (!response.ok) {
        toast.error("Could not download the security report yet.");
        return;
      }
      const blob = await response.blob();
      const extension = format === "excel" ? "xlsx" : format;
      const filename = resolveDownloadFileName(
        response.headers.get("content-disposition"),
        `${projectName || "workspace"}-security-report.${extension}`,
      );
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      setDownloadMenuOpen(false);
      toast.success("Security report downloaded.");
    } catch {
      toast.error("Could not download the security report right now.");
    } finally {
      setDownloadingFormat(null);
    }
  };

  const isAvailable = Boolean(access?.available);

  return (
    <div className="grid gap-5">
      <div className="a8s-glass-card rounded-[24px] p-5 grid gap-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--app-border)] pb-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <span className="a8s-glass-elevated inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-emerald-500">
              <ShieldCheck size={20} />
            </span>
            <div className="grid gap-1 min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="m-0 text-lg font-bold tracking-tight text-content">
                  Security &amp; Vulnerability Report
                </h2>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                    isAvailable
                      ? "border-emerald-500/30 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
                      : "border-(--dashboard-border) bg-(--dashboard-panel-soft) text-muted"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isAvailable ? "bg-emerald-500" : "bg-slate-400"
                    }`}
                  />
                  {isAvailable ? "Connected" : "Pending Scan"}
                </span>
              </div>
              <p className="m-0 text-xs text-muted">
                Automated container vulnerability scanning and workspace security portal for{" "}
                <strong className="text-content">{projectName || "this workspace"}</strong>.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setRefreshTick((t) => t + 1)}
              disabled={loading}
              className="a8s-btn-glass h-9 px-3.5 text-xs font-semibold cursor-pointer"
            >
              <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>

            {isAvailable && access?.dashboardUrl ? (
              <a
                href={access.dashboardUrl}
                target="_blank"
                rel="noreferrer"
                className="a8s-btn-glass inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold no-underline"
              >
                <ExternalLink size={13} />
                Open Security Portal
              </a>
            ) : null}

            {isAvailable ? (
              <div ref={menuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setDownloadMenuOpen((open) => !open)}
                  className="a8s-btn-primary inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold cursor-pointer"
                >
                  <Download size={13} />
                  Download Report
                </button>

                {downloadMenuOpen ? (
                  <div
                    className="absolute right-0 top-[calc(100%+8px)] z-50 w-52 overflow-hidden rounded-2xl border border-(--dashboard-border) p-1.5 shadow-2xl"
                    style={{
                      background:
                        "color-mix(in srgb, var(--dashboard-panel) 98%, white 2%)",
                      backdropFilter: "blur(20px)",
                    }}
                  >
                    <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-muted">
                      Export Format
                    </div>
                    {REPORT_FORMATS.map((fmt) => (
                      <button
                        key={fmt.value}
                        type="button"
                        disabled={Boolean(downloadingFormat)}
                        onClick={() => void handleDownloadReport(fmt.value)}
                        className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-content transition hover:bg-[var(--glass-tray-bg)] cursor-pointer disabled:opacity-50"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Download size={12} className="text-primary" />
                          {fmt.label}
                        </span>
                        {downloadingFormat === fmt.value ? (
                          <LoaderCircle size={12} className="animate-spin text-primary" />
                        ) : null}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : (
              <span className="a8s-glass-subcard inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-muted">
                <ExternalLink size={13} />
                Portal link pending
              </span>
            )}
          </div>
        </div>

        {loading ? (
          <div className="a8s-glass-subcard flex items-center justify-center gap-2.5 rounded-2xl px-5 py-8 text-xs text-muted">
            <LoaderCircle size={15} className="animate-spin text-primary" />
            <span>Loading security report status...</span>
          </div>
        ) : (
          <>
            {message ? (
              <div className="a8s-glass-subcard rounded-2xl px-4 py-3 text-xs text-muted">
                {message
                  .replace(/DefectDojo/gi, "Security Portal")
                  .replace(/Trivy/gi, "Container Scanner")
                  .replace(/Jenkins/gi, "CI/CD pipeline")}
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
              <div className="a8s-glass-subcard rounded-2xl p-4 grid gap-2">
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-muted">
                  <span>Portal Status</span>
                  <ShieldCheck size={14} className="text-emerald-500" />
                </div>
                <strong className="text-lg font-bold text-content">
                  {isAvailable ? "Ready" : "Pending"}
                </strong>
                <span className="text-xs text-muted">
                  {access?.dashboardUrl
                    ? "Security portal link is ready for this workspace."
                    : "Waiting for the first completed container security scan."}
                </span>
              </div>

              <div className="a8s-glass-subcard rounded-2xl p-4 grid gap-2">
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-muted">
                  <span>Workspace Account</span>
                  <User size={14} className="text-sky-500" />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <strong className="truncate font-mono text-sm font-bold text-content">
                    {access?.username || "Pending"}
                  </strong>
                  {access?.username ? (
                    <button
                      type="button"
                      onClick={() => void handleCopy(access.username || "", "user")}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg hover:bg-[var(--glass-tray-bg)] text-muted hover:text-content cursor-pointer"
                      title="Copy username"
                    >
                      {copiedField === "user" ? (
                        <Check size={13} className="text-emerald-500" />
                      ) : (
                        <Copy size={13} />
                      )}
                    </button>
                  ) : null}
                </div>
                <span className="text-xs text-muted">
                  Workspace-linked security portal login
                </span>
              </div>

              <div className="a8s-glass-subcard rounded-2xl p-4 grid gap-2">
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-muted">
                  <span>Access Password</span>
                  <KeyRound size={14} className="text-violet-500" />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <strong className="truncate font-mono text-sm font-bold text-content">
                    {access?.password
                      ? showPassword
                        ? access.password
                        : "••••••••••••••••"
                      : "Pending"}
                  </strong>
                  {access?.password ? (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg hover:bg-[var(--glass-tray-bg)] text-muted hover:text-content cursor-pointer"
                        title={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleCopy(access.password || "", "pass")}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg hover:bg-[var(--glass-tray-bg)] text-muted hover:text-content cursor-pointer"
                        title="Copy password"
                      >
                        {copiedField === "pass" ? (
                          <Check size={13} className="text-emerald-500" />
                        ) : (
                          <Copy size={13} />
                        )}
                      </button>
                    </div>
                  ) : null}
                </div>
                <span className="text-xs text-muted">
                  Workspace-linked security portal password
                </span>
              </div>
            </div>

            <div className="a8s-glass-subcard flex items-start gap-2.5 rounded-2xl px-4 py-3 text-xs text-muted">
              <Lock size={14} className="mt-0.5 shrink-0 text-primary" />
              <span>
                Workspace service credentials are stored encrypted for automated CI/CD security uploads. This view shows your linked security portal account without exposing internal service tokens.
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
