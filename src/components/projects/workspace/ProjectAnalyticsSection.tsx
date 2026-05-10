"use client";

import { useEffect, useState } from "react";
import { Copy, ExternalLink, Gauge, RotateCcw, ShieldCheck } from "lucide-react";
import {
  normalizeDatabaseEngineLabel,
} from "@/lib/database-deployment-ui";
import {
  fetchLiveSonarQubeProjectSummary,
  provisionLiveSonarQubeDashboardAccess,
} from "@/lib/live-project-client";
import type { DatabaseDeploymentRecord } from "@/types/database-deployment";
import type {
  LiveMicroserviceProjectRecord,
  LiveMonolithProjectDetailRecord,
  LiveSonarQubeDashboardAccessRecord,
  LiveSonarQubeProjectSummaryRecord,
} from "@/types/live-project";
import {
  EmptySection,
  WorkspaceStat,
  WorkspaceSectionHeader,
  WorkspaceSurface,
  actionButtonStyle,
} from "@/components/projects/workspace/ProjectWorkspaceShared";
import { ProjectMonitoringCard } from "@/components/projects/ProjectMonitoringCard";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

type SonarQubeClientState = {
  requestKey: string;
  summary: LiveSonarQubeProjectSummaryRecord | null;
  message: string | null;
};

function GrafanaPanel({
  title,
  value,
  caption,
  accent,
}: {
  title: string;
  value: string;
  caption: string;
  accent: string;
}) {
  return (
    <div
      className="grid gap-2"
      style={{
        padding: "14px 16px",
        borderRadius: borderRadius.lg,
        border: "1px solid var(--dashboard-border)",
        background: "var(--dashboard-panel)",
      }}
    >
      <span
        className="type-caption uppercase"
        style={{ color: "var(--dashboard-muted)", letterSpacing: "0.08em" }}
      >
        {title}
      </span>
      <strong
        style={{
          color: accent,
          fontSize: 24,
          lineHeight: 1,
          letterSpacing: "-0.03em",
        }}
      >
        {value}
      </strong>
      <span style={{ ...typography.bodySm, color: "var(--dashboard-muted-strong)" }}>{caption}</span>
    </div>
  );
}

function GrafanaBarChart({
  values,
}: {
  values: Array<{ label: string; value: number; color: string }>;
}) {
  return (
    <div className="grid gap-3">
      {values.map((item) => (
        <div key={item.label} className="grid gap-1.5">
          <div className="flex items-center justify-between gap-3">
            <span style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}>{item.label}</span>
            <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>{item.value}%</span>
          </div>
          <div
            style={{
              height: 6,
              borderRadius: borderRadius.pill,
              background: "var(--dashboard-border)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${item.value}%`,
                height: "100%",
                borderRadius: borderRadius.pill,
                background: item.color,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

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
  const [access, setAccess] = useState<LiveSonarQubeDashboardAccessRecord | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<"login" | "password" | null>(null);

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
              <span style={{ color: "var(--dashboard-muted-strong)" }}>{message}</span>
            ) : null}
            <span className="grid gap-1">
              <span className="inline-flex items-center justify-between gap-2">
                <span style={{ color: "var(--dashboard-muted)" }}>Login</span>
                <button
                  type="button"
                  aria-label="Copy SonarQube login"
                  title="Copy SonarQube login"
                  onClick={() => copyValue("login", access.login)}
                  style={{ ...actionButtonStyle("default"), width: 36, padding: 0 }}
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
                  <span style={{ color: "var(--dashboard-muted)" }}>Temp password</span>
                  <button
                    type="button"
                    aria-label="Copy SonarQube temporary password"
                    title="Copy SonarQube temporary password"
                    onClick={() => copyValue("password", access.temporaryPassword)}
                    style={{ ...actionButtonStyle("default"), width: 36, padding: 0 }}
                  >
                    <Copy size={13} />
                  </button>
                </span>
                <button
                  type="button"
                  onClick={() => copyValue("password", access.temporaryPassword)}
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
                  {copiedField === "password" ? "Copied" : access.temporaryPassword}
                </button>
              </span>
            ) : null}
          </div>
        ) : message ? (
          <span style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}>{message}</span>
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
}: {
  projectId: string;
  projectName: string;
  databaseDeployments: DatabaseDeploymentRecord[];
  monolithDetail: LiveMonolithProjectDetailRecord | null;
  microserviceProject: LiveMicroserviceProjectRecord | null;
}) {
  const [refreshSeed, setRefreshSeed] = useState(0);
  const [lastRefreshedAt, setLastRefreshedAt] = useState(() => new Date());
  const [sonarState, setSonarState] = useState<SonarQubeClientState | null>(null);
  const latestDatabaseDeployment = databaseDeployments[0] || null;
  const latestRelease = monolithDetail?.releases[0] || null;
  const shouldLoadSonarQube = Boolean(monolithDetail || microserviceProject);
  const sonarRequestKey = `${projectId}:${refreshSeed}`;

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
          message: result.ok ? result.data?.message ?? null : result.message,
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

  const requestRate = latestDatabaseDeployment
    ? 124 + refreshSeed * 7
    : monolithDetail
      ? 842 + refreshSeed * 13
      : 381 + refreshSeed * 9;

  const p95Latency = latestDatabaseDeployment
    ? 42 + refreshSeed * 2
    : monolithDetail
      ? 188 + refreshSeed * 3
      : 96 + refreshSeed * 2;

  const errorRate = latestDatabaseDeployment
    ? (0.3 + refreshSeed * 0.1).toFixed(1)
    : monolithDetail
      ? (1.1 + refreshSeed * 0.2).toFixed(1)
      : (0.8 + refreshSeed * 0.1).toFixed(1);

  const saturationValues = latestDatabaseDeployment
    ? [
        { label: "CPU", value: 48 + refreshSeed * 3, color: "#45d0bd" },
        { label: "Memory", value: 58 + refreshSeed * 2, color: "#5274d6" },
        { label: "Network", value: 35 + refreshSeed * 4, color: "#f3b23c" },
      ]
    : monolithDetail
      ? [
          { label: "CPU", value: 63 + refreshSeed * 2, color: "#45d0bd" },
          { label: "Memory", value: 71 + refreshSeed * 2, color: "#5274d6" },
          { label: "Network", value: 54 + refreshSeed * 3, color: "#f3b23c" },
        ]
      : [
          { label: "CPU", value: 52 + refreshSeed * 2, color: "#45d0bd" },
          { label: "Memory", value: 64 + refreshSeed * 2, color: "#5274d6" },
          { label: "Network", value: 49 + refreshSeed * 3, color: "#f3b23c" },
        ];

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
        : [];

  const activeSonarState =
    shouldLoadSonarQube && sonarState?.requestKey === sonarRequestKey ? sonarState : null;
  const sonarSummary = activeSonarState?.summary ?? null;
  const sonarMessage = activeSonarState?.message ?? null;
  const sonarLoading = shouldLoadSonarQube && activeSonarState === null;
  const sonarTone = sonarGateTone(sonarSummary?.qualityGateStatus ?? null);

  if (topMetrics.length === 0) {
    return (
      <EmptySection
        title="No analytics available"
        body="This project does not have analytics data yet."
      />
    );
  }

  return (
    <div className="grid gap-4">
      <div
        className="grid gap-4"
        style={{
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 190px), 1fr))",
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
            <span style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}>
              Loading SonarQube data...
            </span>
          ) : null}

          {!sonarLoading && sonarMessage ? (
            <span style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}>
              {sonarMessage}
            </span>
          ) : null}

          <div
            className="grid gap-4"
            style={{
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 170px), 1fr))",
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
              value={formatCountMetric(sonarMetricValue(sonarSummary, "vulnerabilities"))}
              description="Security findings"
            />
            <WorkspaceStat
              label="Code smells"
              value={formatCountMetric(sonarMetricValue(sonarSummary, "code_smells"))}
              description="Maintainability findings"
            />
            <WorkspaceStat
              label="Coverage"
              value={formatPercentageMetric(sonarMetricValue(sonarSummary, "coverage"))}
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

      <WorkspaceSurface className="grid gap-4" padding="16px">
        <WorkspaceSectionHeader
          title="Grafana Dashboard"
          description="Minimal project observability view. This stays mocked until a real Grafana embed is available."
          actions={
            <button
              type="button"
              onClick={() => {
                setRefreshSeed((current) => (current + 1) % 5);
                setLastRefreshedAt(new Date());
              }}
              style={actionButtonStyle("accent")}
              className="text-white!"
            >
              <RotateCcw size={14} />
              Refresh panels
            </button>
          }
        />

        <div
          className="grid gap-4"
          style={{
            padding: "16px",
            borderRadius: borderRadius.xl,
            border: "1px solid var(--dashboard-border)",
            background: "var(--dashboard-panel-soft)",
          }}
        >
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="grid gap-1">
              <strong style={{ color: "var(--dashboard-text)" }}>A8S Project Overview</strong>
              <span style={{ ...typography.bodySm, color: "var(--dashboard-muted-strong)" }}>
                {projectName} ·{" "}
                {latestDatabaseDeployment?.releaseName ||
                  latestRelease?.versionTag ||
                  latestRelease?.appName ||
                  microserviceProject?.name ||
                  "Project dashboard"}
              </span>
            </div>
            <span
              className="inline-flex items-center gap-2"
              style={{ ...typography.caption, color: "var(--dashboard-muted)" }}
            >
              <Gauge size={14} />
              Refreshed {lastRefreshedAt.toLocaleTimeString()}
            </span>
          </div>

          <div
            className="grid gap-4"
            style={{
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
            }}
          >
            <GrafanaPanel
              title="Request rate"
              value={`${requestRate} req/min`}
              caption="Steady traffic in the last 15 minutes"
              accent="#45d0bd"
            />
            <GrafanaPanel
              title="P95 latency"
              value={`${p95Latency}ms`}
              caption="Tail latency across recent responses"
              accent="#f3b23c"
            />
            <GrafanaPanel
              title="Error rate"
              value={`${errorRate}%`}
              caption="Based on ingress and health checks"
              accent="#ff6b6b"
            />
          </div>

          <div
            className="grid gap-4"
            style={{
              gridTemplateColumns: "minmax(0, 1.4fr) minmax(280px, 0.9fr)",
            }}
          >
            <div
              className="grid gap-3"
              style={{
                padding: "14px 16px",
                borderRadius: borderRadius.lg,
                border: "1px solid var(--dashboard-border)",
                background: "var(--dashboard-panel)",
              }}
            >
              <span style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}>
                Resource saturation
              </span>
              <GrafanaBarChart values={saturationValues} />
            </div>

            <div
              className="grid gap-3"
              style={{
                padding: "14px 16px",
                borderRadius: borderRadius.lg,
                border: "1px solid var(--dashboard-border)",
                background: "var(--dashboard-panel)",
              }}
            >
              <span style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}>
                Current focus
              </span>
              <div className="grid gap-2">
                {[
                  latestDatabaseDeployment
                    ? `Database ${latestDatabaseDeployment.databaseName} is serving on ${latestDatabaseDeployment.servicePort || "pending"}`
                    : monolithDetail
                      ? `Deploy target ${monolithDetail.project.deployUrl || "pending-url"} is active`
                      : `${microserviceProject?.publicUrls.length || 0} public service URL(s) currently exposed`,
                  latestDatabaseDeployment
                    ? `${databaseDeployments.length} deployment version(s) tracked`
                    : monolithDetail
                      ? `${monolithDetail.releases.length} release(s) available for comparison`
                      : `${microserviceProject?.services.length || 0} microservice(s) registered in the workspace`,
                  `Grafana embed for ${projectId} can be wired when the dashboard API is ready.`,
                ].map((item) => (
                  <span
                    key={item}
                    style={{ ...typography.bodySm, color: "var(--dashboard-muted-strong)" }}
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </WorkspaceSurface>
    </div>
  );
}
