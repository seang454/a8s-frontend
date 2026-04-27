"use client";

import { useMemo, useState } from "react";
import { Gauge, RotateCcw } from "lucide-react";
import {
  normalizeDatabaseEngineLabel,
} from "@/lib/database-deployment-ui";
import type { DatabaseDeploymentRecord } from "@/types/database-deployment";
import type {
  LiveMicroserviceProjectRecord,
  LiveMonolithProjectDetailRecord,
} from "@/types/live-project";
import {
  EmptySection,
  WorkspaceStat,
  WorkspaceSectionHeader,
  WorkspaceSurface,
  actionButtonStyle,
} from "@/components/projects/workspace/ProjectWorkspaceShared";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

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
  const latestDatabaseDeployment = databaseDeployments[0] || null;
  const latestRelease = monolithDetail?.releases[0] || null;
  const lastRefreshedAt = useMemo(() => new Date(), [refreshSeed]);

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

      <WorkspaceSurface className="grid gap-4" padding="16px">
        <WorkspaceSectionHeader
          title="Grafana Dashboard"
          description="Minimal project observability view. This stays mocked until a real Grafana embed is available."
          actions={
            <button
              type="button"
              onClick={() => setRefreshSeed((current) => (current + 1) % 5)}
              style={actionButtonStyle("accent")}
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
