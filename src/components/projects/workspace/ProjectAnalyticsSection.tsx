"use client";

import { useEffect, useState } from "react";
import {
  Copy,
  Download,
  ExternalLink,
  RotateCcw,
  ShieldCheck,
  Eye,
  EyeOff,
  Check,
} from "lucide-react";
import { normalizeDatabaseEngineLabel } from "@/lib/database-deployment-ui";
import {
  fetchLiveDefectDojoDashboardAccess,
  fetchLiveSonarQubeProjectSummary,
  provisionLiveSonarQubeDashboardAccess,
} from "@/lib/live-project-client";
import { getGrafanaDashboardUrl } from "@/lib/monitoring-client";
import type { ClusterConfigRecord } from "@/types/cluster-deployment";
import type { DatabaseDeploymentRecord } from "@/types/database-deployment";
import type {
  LiveMicroserviceProjectRecord,
  LiveDefectDojoDashboardAccessRecord,
  LiveMonolithProjectDetailRecord,
  LiveSonarQubeDashboardAccessRecord,
  LiveSonarQubeProjectSummaryRecord,
} from "@/types/live-project";
import {
  WorkspaceStat,
  WorkspaceSectionHeader,
  WorkspaceSurface,
  actionButtonStyle,
} from "@/components/projects/workspace/ProjectWorkspaceShared";
import { ProjectMonitoringCard } from "@/components/projects/ProjectMonitoringCard";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import { toast } from "sonner";

type SonarQubeClientState = {
  requestKey: string;
  summary: LiveSonarQubeProjectSummaryRecord | null;
  message: string | null;
};

type DefectDojoClientState = {
  requestKey: string;
  access: LiveDefectDojoDashboardAccessRecord | null;
  message: string | null;
};

const REPORT_FORMATS = [
  { value: "pdf", label: "PDF" },
  { value: "excel", label: "Excel" },
  { value: "csv", label: "CSV" },
  { value: "json", label: "JSON" },
] as const;

type DefectDojoReportFormat = (typeof REPORT_FORMATS)[number]["value"];

function sonarMetricValue(
  summary: LiveSonarQubeProjectSummaryRecord | null,
  metricKey: string,
) {
  return summary?.measures[metricKey]?.value ?? null;
}

function formatPercentageMetric(value: string | null) {
  if (!value) {
    return "Pending";
  }

  const parsedValue = Number.parseFloat(value);
  return Number.isFinite(parsedValue) ? `${parsedValue.toFixed(1)}%` : value;
}

function formatCountMetric(value: string | null) {
  return value || "0";
}

function getDefectDojoReportDownloadUrl(
  projectId: string,
  format: DefectDojoReportFormat,
) {
  return `/api/projects/live/${encodeURIComponent(projectId)}/defectdojo?tool=defectdojo-report&format=${format}`;
}

function resolveDownloadFileName(
  contentDisposition: string | null,
  fallback: string,
) {
  const filenameMatch = contentDisposition?.match(/filename="?([^";]+)"?/i);
  return filenameMatch?.[1]?.trim() || fallback;
}

function sonarGateTone(status: string | null) {
  const normalizedStatus = status?.toUpperCase();
  if (normalizedStatus === "OK") {
    return {
      label: "Passed",
      color: "#45d0bd",
      background: "color-mix(in srgb, #45d0bd 12%, transparent)",
    };
  }
  if (normalizedStatus === "ERROR") {
    return {
      label: "Failed",
      color: "#ff6b6b",
      background: "color-mix(in srgb, #ff6b6b 12%, transparent)",
    };
  }
  if (normalizedStatus === "WARN") {
    return {
      label: "Warning",
      color: "#f3b23c",
      background: "color-mix(in srgb, #f3b23c 12%, transparent)",
    };
  }

  return {
    label: "Pending",
    color: "var(--dashboard-muted)",
    background: "var(--dashboard-panel-soft)",
  };
}

function SonarDashboardAction({
  projectId,
  dashboardUrl,
}: {
  projectId: string;
  dashboardUrl: string | null | undefined;
}) {
  const [loading, setLoading] = useState(false);
  const [access, setAccess] =
    useState<LiveSonarQubeDashboardAccessRecord | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<"login" | "password" | null>(
    null,
  );

  async function handleOpenDashboard() {
    if (!dashboardUrl || loading) {
      return;
    }

    setLoading(true);
    setMessage(null);
    const dashboardWindow = window.open("", "_blank");
    if (dashboardWindow) {
      dashboardWindow.opener = null;
    }

    const result = await provisionLiveSonarQubeDashboardAccess(projectId);

    setLoading(false);
    if (!result.ok || !result.data) {
      dashboardWindow?.close();
      setMessage(result.message || "Could not prepare SonarQube access.");
      return;
    }

    setAccess(result.data);
    setMessage(result.data.message);
    const targetUrl = result.data.dashboardUrl || dashboardUrl;
    if (dashboardWindow) {
      dashboardWindow.location.href = targetUrl;
    } else {
      window.open(targetUrl, "_blank", "noreferrer");
    }
  }

  async function copyValue(field: "login" | "password", value: string | null) {
    if (!value) {
      return;
    }
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      setMessage("Could not copy this value.");
      return;
    }
    setCopiedField(field);
    window.setTimeout(() => setCopiedField(null), 1600);
  }

  if (dashboardUrl) {
    return (
      <div className="grid justify-items-end gap-2">
        <button
          type="button"
          onClick={handleOpenDashboard}
          disabled={loading}
          style={{
            ...actionButtonStyle("default"),
            opacity: loading ? 0.72 : 1,
          }}
        >
          <ExternalLink size={14} />
          {loading ? "Preparing..." : "Open dashboard"}
        </button>

        {access ? (
          <div
            className="grid gap-2"
            style={{
              minWidth: 260,
              maxWidth: 360,
              padding: "10px 12px",
              borderRadius: borderRadius.lg,
              border: "1px solid var(--dashboard-border)",
              background: "var(--dashboard-panel)",
              color: "var(--dashboard-text)",
              ...typography.bodySm,
            }}
          >
            {message ? (
              <span style={{ color: "var(--dashboard-muted-strong)" }}>
                {message}
              </span>
            ) : null}
            <span className="grid gap-1">
              <span className="inline-flex items-center justify-between gap-2">
                <span style={{ color: "var(--dashboard-muted)" }}>Login</span>
                <button
                  type="button"
                  aria-label="Copy SonarQube login"
                  title="Copy SonarQube login"
                  onClick={() => copyValue("login", access.login)}
                  style={{
                    ...actionButtonStyle("default"),
                    width: 36,
                    padding: 0,
                  }}
                >
                  <Copy size={13} />
                </button>
              </span>
              <button
                type="button"
                onClick={() => copyValue("login", access.login)}
                style={{
                  minHeight: 32,
                  padding: "6px 8px",
                  borderRadius: borderRadius.md,
                  border: "1px solid var(--dashboard-border)",
                  background: "var(--dashboard-panel-soft)",
                  color: "var(--dashboard-text)",
                  overflowWrap: "anywhere",
                  textAlign: "left",
                  cursor: "pointer",
                  ...typography.bodySm,
                }}
              >
                {copiedField === "login" ? "Copied" : access.login}
              </button>
            </span>
            {access.temporaryPassword ? (
              <span className="grid gap-1">
                <span className="inline-flex items-center justify-between gap-2">
                  <span style={{ color: "var(--dashboard-muted)" }}>
                    Temp password
                  </span>
                  <button
                    type="button"
                    aria-label="Copy SonarQube temporary password"
                    title="Copy SonarQube temporary password"
                    onClick={() =>
                      copyValue("password", access.temporaryPassword)
                    }
                    style={{
                      ...actionButtonStyle("default"),
                      width: 36,
                      padding: 0,
                    }}
                  >
                    <Copy size={13} />
                  </button>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    copyValue("password", access.temporaryPassword)
                  }
                  style={{
                    minHeight: 32,
                    padding: "6px 8px",
                    borderRadius: borderRadius.md,
                    border: "1px solid var(--dashboard-border)",
                    background: "var(--dashboard-panel-soft)",
                    color: "var(--dashboard-text)",
                    overflowWrap: "anywhere",
                    textAlign: "left",
                    cursor: "pointer",
                    ...typography.bodySm,
                  }}
                >
                  {copiedField === "password"
                    ? "Copied"
                    : access.temporaryPassword}
                </button>
              </span>
            ) : null}
          </div>
        ) : message ? (
          <span
            style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}
          >
            {message}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <span
      className="inline-flex min-h-9 items-center gap-2"
      style={{
        padding: "0 12px",
        borderRadius: borderRadius.lg,
        border: "1px solid var(--dashboard-border)",
        background: "var(--dashboard-panel-soft)",
        color: "var(--dashboard-muted)",
        ...typography.bodySm,
      }}
    >
      <ExternalLink size={14} />
      Dashboard link disabled
    </span>
  );
}

export function ProjectAnalyticsSection({
  projectId,
  projectName,
  databaseDeployments,
  monolithDetail,
  microserviceProject,
  clusterProject,
}: {
  projectId: string;
  projectName: string;
  databaseDeployments: DatabaseDeploymentRecord[];
  monolithDetail: LiveMonolithProjectDetailRecord | null;
  microserviceProject: LiveMicroserviceProjectRecord | null;
  clusterProject?: ClusterConfigRecord | null;
}) {
  const [refreshSeed, setRefreshSeed] = useState(0);
  const [sonarState, setSonarState] = useState<SonarQubeClientState | null>(
    null,
  );
  const [defectDojoState, setDefectDojoState] =
    useState<DefectDojoClientState | null>(null);

  const [open, setOpen] = useState(false);
  const [downloadingReportFormat, setDownloadingReportFormat] =
    useState<DefectDojoReportFormat | null>(null);
  const latestDatabaseDeployment = databaseDeployments[0] || null;
  const shouldLoadSonarQube = Boolean(monolithDetail || microserviceProject);
  const shouldLoadDefectDojo = Boolean(microserviceProject);
  const sonarRequestKey = `${projectId}:${refreshSeed}`;
  const defectDojoRequestKey = `${projectId}:${refreshSeed}:defectdojo`;
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (!shouldLoadSonarQube) {
      return;
    }

    let cancelled = false;

    fetchLiveSonarQubeProjectSummary(projectId)
      .then((result) => {
        if (cancelled) {
          return;
        }
        setSonarState({
          requestKey: sonarRequestKey,
          summary: result.data,
          message: result.ok ? (result.data?.message ?? null) : result.message,
        });
      })
      .catch(() => {
        if (!cancelled) {
          setSonarState({
            requestKey: sonarRequestKey,
            summary: null,
            message: "Could not load SonarQube data.",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [projectId, sonarRequestKey, shouldLoadSonarQube]);

  useEffect(() => {
    if (!shouldLoadDefectDojo) {
      return;
    }

    let cancelled = false;

    fetchLiveDefectDojoDashboardAccess(projectId)
      .then((result) => {
        if (cancelled) {
          return;
        }
        setDefectDojoState({
          requestKey: defectDojoRequestKey,
          access: result.data,
          message: result.ok ? (result.data?.message ?? null) : result.message,
        });
      })
      .catch(() => {
        if (!cancelled) {
          setDefectDojoState({
            requestKey: defectDojoRequestKey,
            access: null,
            message: "Could not load DefectDojo access.",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [defectDojoRequestKey, projectId, shouldLoadDefectDojo]);

  async function handleDefectDojoReportDownload(
    format: DefectDojoReportFormat,
  ) {
    if (downloadingReportFormat) return;

    setDownloadingReportFormat(format);
    setOpen(false);

    const toastId = toast.loading(
      `Downloading ${format === "excel" ? "Excel" : format.toUpperCase()} report...`,
    );

    try {
      const response = await fetch(
        getDefectDojoReportDownloadUrl(projectId, format),
        { method: "GET", cache: "no-store" },
      );

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as {
          message?: string;
        } | null;
        toast.error(
          payload?.message || "Could not download the DefectDojo report.",
          { id: toastId },
        );
        return;
      }

      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = resolveDownloadFileName(
        response.headers.get("content-disposition"),
        `defectdojo-report.${format === "excel" ? "xls" : format}`,
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(downloadUrl);

      toast.success(
        `${format === "excel" ? "Excel" : format.toUpperCase()} report downloaded successfully.`,
        { id: toastId },
      );
    } catch {
      toast.error("Could not download the DefectDojo report.", { id: toastId });
    } finally {
      setDownloadingReportFormat(null);
    }
  }

  const topMetrics = latestDatabaseDeployment
    ? [
        {
          label: "Engine",
          value: normalizeDatabaseEngineLabel(latestDatabaseDeployment.engine),
        },
        {
          label: "TLS",
          value: latestDatabaseDeployment.connectionTlsEnabled ? "On" : "Off",
        },
        {
          label: "Ready",
          value: databaseDeployments.filter(
            (deployment) => deployment.status.toUpperCase() === "DEPLOYED",
          ).length,
        },
      ]
    : monolithDetail
      ? [
          {
            label: "Framework",
            value: monolithDetail.project.framework || "Pending",
          },
          {
            label: "Port",
            value: monolithDetail.project.appPort ?? "Pending",
          },
          {
            label: "Releases",
            value: monolithDetail.releases.length,
          },
        ]
      : microserviceProject
        ? [
            {
              label: "Services",
              value: microserviceProject.services.length,
            },
            {
              label: "Ready",
              value: microserviceProject.readiness?.readyServices ?? 0,
            },
            {
              label: "Public URLs",
              value: microserviceProject.publicUrls.length,
            },
          ]
        : clusterProject
          ? [
              {
                label: "Pods",
                value: `${clusterProject.readyPods ?? 0} / ${
                  clusterProject.totalPods ?? 0
                }`,
              },
              {
                label: "Instances",
                value: clusterProject.instances ?? 1,
              },
              {
                label: "Storage",
                value: clusterProject.storage ?? "Default",
              },
            ]
          : [];

  const activeSonarState =
    shouldLoadSonarQube && sonarState?.requestKey === sonarRequestKey
      ? sonarState
      : null;
  const sonarSummary = activeSonarState?.summary ?? null;
  const sonarMessage = activeSonarState?.message ?? null;
  const sonarLoading = shouldLoadSonarQube && activeSonarState === null;
  const sonarTone = sonarGateTone(sonarSummary?.qualityGateStatus ?? null);
  const activeDefectDojoState =
    shouldLoadDefectDojo && defectDojoState?.requestKey === defectDojoRequestKey
      ? defectDojoState
      : null;
  const defectDojoAccess = activeDefectDojoState?.access ?? null;
  const defectDojoMessage = activeDefectDojoState?.message ?? null;
  const defectDojoLoading =
    shouldLoadDefectDojo && activeDefectDojoState === null;
  const defectDojoStatus = defectDojoAccess?.available
    ? {
        label: "Ready",
        color: "#45d0bd",
        background: "color-mix(in srgb, #45d0bd 12%, transparent)",
      }
    : defectDojoAccess?.configured
      ? {
          label: "Provisioning",
          color: "#f3b23c",
          background: "color-mix(in srgb, #f3b23c 12%, transparent)",
        }
      : {
          label: "Unavailable",
          color: "var(--dashboard-muted)",
          background: "var(--dashboard-panel-soft)",
        };

  const [copiedField, setCopiedField] = useState<string | null>(null);
  const handleCopy = async (value: string, field: string) => {
    await navigator.clipboard.writeText(value);

    setCopiedField(field);

    setTimeout(() => {
      setCopiedField(null);
    }, 1500);
  };

  return (
    <div className="grid gap-4">
      <div
        className="grid gap-4"
        style={{
          gridTemplateColumns:
            "repeat(auto-fit, minmax(min(100%, 190px), 1fr))",
        }}
      >
        {topMetrics.map((metric) => (
          <WorkspaceStat
            key={metric.label}
            label={metric.label}
            value={metric.value}
            description={
              metric.label === "Ready"
                ? "Healthy services or deployments"
                : metric.label === "Public URLs"
                  ? "Currently published endpoints"
                  : "Current project baseline"
            }
          />
        ))}
      </div>

      <ProjectMonitoringCard
        projectIds={[
          projectId,
          monolithDetail?.project.id,
          microserviceProject?.id,
          latestDatabaseDeployment?.id,
          clusterProject?.clusterId,
        ]}
        projectName={projectName}
      />

      {shouldLoadSonarQube ? (
        <WorkspaceSurface className="grid gap-4" padding="16px">
          <WorkspaceSectionHeader
            title="SonarQube Quality Gate"
            description="Latest code quality snapshot for this project."
            actions={
              <SonarDashboardAction
                projectId={projectId}
                dashboardUrl={sonarSummary?.dashboardUrl}
              />
            }
          />

          {sonarLoading ? (
            <span
              style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}
            >
              Loading SonarQube data...
            </span>
          ) : null}

          {!sonarLoading && sonarMessage ? (
            <span
              style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}
            >
              {sonarMessage}
            </span>
          ) : null}

          <div
            className="grid gap-4"
            style={{
              gridTemplateColumns:
                "repeat(auto-fit, minmax(min(100%, 170px), 1fr))",
            }}
          >
            <WorkspaceStat
              label="Quality gate"
              value={
                <span
                  className="inline-flex items-center gap-2"
                  style={{
                    color: sonarTone.color,
                    padding: "4px 8px",
                    borderRadius: borderRadius.md,
                    background: sonarTone.background,
                    width: "fit-content",
                  }}
                >
                  <ShieldCheck size={16} />
                  {sonarTone.label}
                </span>
              }
              description={
                sonarSummary?.projectKey
                  ? `SonarQube project: ${sonarSummary.projectKey}`
                  : "Waiting for first scan"
              }
            />
            <WorkspaceStat
              label="Bugs"
              value={formatCountMetric(sonarMetricValue(sonarSummary, "bugs"))}
              description="Reliability findings"
            />
            <WorkspaceStat
              label="Vulnerabilities"
              value={formatCountMetric(
                sonarMetricValue(sonarSummary, "vulnerabilities"),
              )}
              description="Security findings"
            />
            <WorkspaceStat
              label="Code smells"
              value={formatCountMetric(
                sonarMetricValue(sonarSummary, "code_smells"),
              )}
              description="Maintainability findings"
            />
            <WorkspaceStat
              label="Coverage"
              value={formatPercentageMetric(
                sonarMetricValue(sonarSummary, "coverage"),
              )}
              description="Reported test coverage"
            />
            <WorkspaceStat
              label="Duplications"
              value={formatPercentageMetric(
                sonarMetricValue(sonarSummary, "duplicated_lines_density"),
              )}
              description="Duplicated lines density"
            />
          </div>
        </WorkspaceSurface>
      ) : null}

      {shouldLoadDefectDojo ? (
        <WorkspaceSurface className="grid gap-4" padding="16px">
          <WorkspaceSectionHeader
            title="DefectDojo Security"
            description="Workspace-linked DefectDojo access for this microservice project."
            actions={
              defectDojoAccess?.available ? (
                <div className="flex flex-wrap items-center gap-2">
                  {defectDojoAccess.dashboardUrl ? (
                    <a
                      href={defectDojoAccess.dashboardUrl}
                      target="_blank"
                      rel="noreferrer"
                      style={actionButtonStyle("default")}
                      className="no-underline"
                    >
                      <ExternalLink size={14} />
                      Open DefectDojo
                    </a>
                  ) : null}
                  <div style={{ position: "relative" }}>
                    <button
                      type="button"
                      onClick={() => setOpen((v) => !v)}
                      style={actionButtonStyle("accent")}
                      className="text-white!"
                    >
                      <Download size={14} />
                      Download Report
                    </button>

                    {open && (
                      <div
                        style={{
                          position: "absolute",
                          top: "calc(100% + 8px)",
                          right: 0,
                          minWidth: 200,
                          background: "var(--dashboard-panel)",
                          border: "1px solid var(--dashboard-border)",
                          borderRadius: borderRadius.lg,
                          overflow: "hidden",
                          zIndex: 100,
                          boxShadow: "0 4px 16px rgba(0,0,0,0.12)",
                        }}
                      >
                        <div
                          style={{
                            padding: "6px 12px",
                            borderBottom: "1px solid var(--dashboard-border)",
                            color: "var(--dashboard-muted)",
                            ...typography.bodySm,
                          }}
                        >
                          Select format
                        </div>
                        {REPORT_FORMATS.map((format, index) => (
                          <button
                            key={format.value}
                            type="button"
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 8,
                              width: "100%",
                              padding: "10px 12px",
                              border: 0,
                              borderTop:
                                index === 0
                                  ? 0
                                  : "1px solid var(--dashboard-border)",
                              background: "transparent",
                              color: "var(--dashboard-text)",
                              cursor: downloadingReportFormat
                                ? "wait"
                                : "pointer",
                              opacity:
                                downloadingReportFormat &&
                                downloadingReportFormat !== format.value
                                  ? 0.45
                                  : 1,
                              textAlign: "left",
                              ...typography.bodySm,
                            }}
                            disabled={Boolean(downloadingReportFormat)}
                            onClick={() =>
                              void handleDefectDojoReportDownload(format.value)
                            }
                          >
                            <Download size={14} style={{ flexShrink: 0 }} />
                            <span style={{ flex: 1 }}>{format.label}</span>
                            {downloadingReportFormat === format.value && (
                              <span
                                style={{
                                  color: "var(--dashboard-muted)",
                                  fontSize: 11,
                                }}
                              >
                                Downloading...
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <span
                  className="inline-flex min-h-9 items-center gap-2"
                  style={{
                    padding: "0 12px",
                    borderRadius: borderRadius.lg,
                    border: "1px solid var(--dashboard-border)",
                    background: "var(--dashboard-panel-soft)",
                    color: "var(--dashboard-muted)",
                    ...typography.bodySm,
                  }}
                >
                  <ExternalLink size={14} />
                  Link unavailable
                </span>
              )
            }
          />

          {defectDojoLoading ? (
            <span
              style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}
            >
              Loading DefectDojo access...
            </span>
          ) : null}

          {!defectDojoLoading && defectDojoMessage ? (
            <span
              style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}
            >
              {defectDojoMessage}
            </span>
          ) : null}

          <div
            className="grid gap-4"
            style={{
              gridTemplateColumns:
                "repeat(auto-fit, minmax(min(100%, 170px), 1fr))",
            }}
          >
            <WorkspaceStat
              label="Access status"
              value={
                <span
                  className="inline-flex items-center gap-2"
                  style={{
                    color: defectDojoStatus.color,
                    padding: "4px 8px",
                    borderRadius: borderRadius.md,
                    background: defectDojoStatus.background,
                    width: "fit-content",
                  }}
                >
                  <ShieldCheck size={16} />
                  {defectDojoStatus.label}
                </span>
              }
              description={
                defectDojoAccess?.dashboardUrl
                  ? "Redirect link is ready for this workspace."
                  : "Waiting for the workspace dashboard link."
              }
            />
            <WorkspaceStat
              label="Username"
              value={defectDojoAccess?.username || "Pending"}
              description="Workspace-linked DefectDojo login"
            />
            <WorkspaceStat
              label="Password"
              value={
                defectDojoAccess?.password ? (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      flexWrap: "wrap",
                    }}
                  >
                    <span>
                      {" "}
                      {showPassword
                        ? defectDojoAccess.password
                        : "••••••••••••••••"}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="inline-flex h-8 w-8 items-center justify-center border-0"
                        style={{
                          borderRadius: borderRadius.lg,
                          background: "transparent",
                          color: "var(--dashboard-muted)",
                          cursor: "pointer",
                          flexShrink: 0,
                        }}
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                        title={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? (
                          <EyeOff size={16} />
                        ) : (
                          <Eye size={16} />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          void handleCopy(
                            defectDojoAccess.password ?? "",
                            "defectdojo-password",
                          )
                        }
                        className="inline-flex h-8 w-8 items-center justify-center border-0"
                        style={{
                          borderRadius: borderRadius.lg,
                          background: "transparent",
                          color:
                            copiedField === "defectdojo-password"
                              ? "var(--dashboard-accent)"
                              : "var(--dashboard-muted)",
                          cursor: "pointer",
                          flexShrink: 0,
                        }}
                        aria-label={
                          copiedField === "defectdojo-password"
                            ? "Copied"
                            : "Copy password"
                        }
                        title={
                          copiedField === "defectdojo-password"
                            ? "Copied"
                            : "Copy password"
                        }
                      >
                        {copiedField === "defectdojo-password" ? (
                          <Check size={16} />
                        ) : (
                          <Copy size={16} />
                        )}
                      </button>
                    </div>
                  </div>
                ) : (
                  "Pending"
                )
              }
              description="Workspace-linked DefectDojo password"
            />
            {/* <WorkspaceStat
              label="Product ID"
              value={defectDojoAccess?.productId ?? "Pending"}
              description="DefectDojo product mapped to this workspace"
            /> */}
            {/* <WorkspaceStat
              label="User ID"
              value={defectDojoAccess?.userId ?? "Pending"}
              description="Provisioned DefectDojo account identifier"
            /> */}
          </div>

          <span
            style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}
          >
            The workspace service credential is stored encrypted for Jenkins
            uploads. This view shows the linked DefectDojo account and product,
            but never exposes the service token or password.
          </span>
        </WorkspaceSurface>
      ) : null}

      <WorkspaceSurface className="grid gap-4" padding="16px">
        <WorkspaceSectionHeader
          title="Grafana Dashboard"
          description="Live project observability view. Direct from your Grafana instance."
          actions={
            <div className="flex items-center gap-2">
              <a
                href={getGrafanaDashboardUrl(
                  clusterProject?.namespace ||
                    latestDatabaseDeployment?.namespace ||
                    microserviceProject?.workspaceNamespace,
                  "project-overview",
                )}
                target="_blank"
                rel="noreferrer"
                style={actionButtonStyle("default")}
                className="no-underline"
              >
                <ExternalLink size={14} />
                Open full dashboard
              </a>
              <button
                type="button"
                onClick={() => {
                  setRefreshSeed((current) => (current + 1) % 5);
                }}
                style={actionButtonStyle("accent")}
                className="text-white!"
              >
                <RotateCcw size={14} />
                Refresh panels
              </button>
            </div>
          }
        />

        <div
          className="grid gap-4"
          style={{
            padding: "16px",
            borderRadius: borderRadius.xl,
            border: "1px solid var(--dashboard-border)",
            background: "var(--dashboard-panel-soft)",
            minHeight: 500,
            position: "relative",
          }}
        >
          <iframe
            src={getGrafanaDashboardUrl(
              clusterProject?.namespace ||
                latestDatabaseDeployment?.namespace ||
                microserviceProject?.workspaceNamespace,
              "project-overview",
            )}
            style={{
              width: "100%",
              height: 600,
              border: "none",
              borderRadius: borderRadius.lg,
            }}
            title="Grafana Project Dashboard"
          />
        </div>
      </WorkspaceSurface>
    </div>
  );
}
