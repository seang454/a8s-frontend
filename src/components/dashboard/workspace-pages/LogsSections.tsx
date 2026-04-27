"use client";

import Link from "next/link";
import { ExternalLink, FileTerminal, Search } from "lucide-react";
import {
  buildDeploymentDetailLogLines,
} from "@/data/deployments/deployment-detail-data";
import {
  deploymentRows,
  getStatusPalette,
  type FlattenedDeployment,
} from "@/data/deployments/deployment-data";
import { DeploymentBuildLogsCard } from "@/components/deployments/DeploymentBuildLogsCard";
import { borderRadius } from "@/styles/border";
import {
  WorkspaceMetricCard,
  WorkspaceSurface,
} from "@/components/dashboard/workspace-pages/WorkspacePagePrimitives";

export function formatHealthLabel(status: FlattenedDeployment["status"]) {
  switch (status) {
    case "ready":
      return "Healthy";
    case "building":
      return "Building";
    case "queued":
      return "Queued";
    case "failed":
      return "Unhealthy";
    default:
      return "Unknown";
  }
}

export function LogsOverviewCards() {
  const readyCount = deploymentRows.filter((row) => row.status === "ready").length;
  const buildingCount = deploymentRows.filter(
    (row) => row.status === "building" || row.status === "queued",
  ).length;
  const failedCount = deploymentRows.filter((row) => row.status === "failed").length;

  return (
    <div
      className="grid gap-4"
      style={{
        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 180px), 1fr))",
      }}
    >
      <WorkspaceMetricCard
        label="Log streams"
        value={deploymentRows.length}
        tone="var(--dashboard-text)"
      />
      <WorkspaceMetricCard label="Healthy" value={readyCount} tone="#3d9e58" />
      <WorkspaceMetricCard
        label="Active builds"
        value={buildingCount}
        tone="var(--dashboard-accent)"
      />
      <WorkspaceMetricCard label="Failures" value={failedCount} tone="#dc4b24" />
    </div>
  );
}

export function LogsSidebar({
  query,
  onQueryChange,
  rows,
  selectedDeploymentId,
  onSelect,
}: {
  query: string;
  onQueryChange: (value: string) => void;
  rows: FlattenedDeployment[];
  selectedDeploymentId: string | null;
  onSelect: (deploymentId: string) => void;
}) {
  return (
    <WorkspaceSurface className="grid gap-4 self-start">
      <div className="relative">
        <Search
          size={16}
          style={{
            position: "absolute",
            left: 12,
            top: "50%",
            transform: "translateY(-50%)",
            color: "var(--dashboard-muted)",
          }}
        />
        <input
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Search logs, branches, commits..."
          style={{
            width: "100%",
            minHeight: 42,
            padding: "0 14px 0 38px",
            borderRadius: borderRadius.lg,
            border: "1px solid var(--dashboard-border)",
            background: "var(--dashboard-panel)",
            color: "var(--dashboard-text)",
            outline: "none",
            fontSize: 14,
          }}
        />
      </div>

      <div className="grid gap-2">
        {rows.map((row) => {
          const palette = getStatusPalette(row.status);
          const active = selectedDeploymentId === row.id;
          return (
            <button
              key={row.id}
              type="button"
              onClick={() => onSelect(row.id)}
              className="grid gap-2 text-left cursor-pointer"
              style={{
                padding: "14px 14px 12px",
                borderRadius: borderRadius.lg,
                border: `1px solid ${
                  active
                    ? "color-mix(in srgb, var(--dashboard-accent) 24%, var(--dashboard-border) 76%)"
                    : "var(--dashboard-border)"
                }`,
                background: active
                  ? "var(--dashboard-accent-soft)"
                  : "var(--dashboard-panel)",
              }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="grid gap-1 min-w-0">
                  <span
                    className="type-body-strong"
                    style={{
                      color: "var(--dashboard-text)",
                      fontSize: 15,
                    }}
                  >
                    {row.projectName}
                  </span>
                  <span
                    className="type-body-sm"
                    style={{ color: "var(--dashboard-muted)" }}
                  >
                    {row.branch} · {row.commit}
                  </span>
                </div>
                <span
                  className="inline-flex items-center justify-center"
                  style={{
                    minHeight: 24,
                    padding: "0 8px",
                    borderRadius: borderRadius.md,
                    border: `1px solid ${palette.border}`,
                    background: palette.background,
                    color: palette.text,
                    fontSize: 11,
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                  }}
                >
                  {palette.label}
                </span>
              </div>

              <span
                className="type-body-sm"
                style={{
                  color: "var(--dashboard-muted-strong)",
                }}
              >
                {row.message}
              </span>
            </button>
          );
        })}

        {rows.length === 0 ? (
          <div
            className="grid place-items-center"
            style={{
              minHeight: 140,
              borderRadius: borderRadius.lg,
              border: "1px dashed var(--dashboard-border)",
              color: "var(--dashboard-muted)",
            }}
          >
            No matching log streams found.
          </div>
        ) : null}
      </div>
    </WorkspaceSurface>
  );
}

export function LogsDetail({
  deployment,
}: {
  deployment: FlattenedDeployment | null;
}) {
  if (!deployment) {
    return (
      <WorkspaceSurface className="grid place-items-center" padding="16px">
        <div className="grid gap-2 justify-items-center text-center">
          <FileTerminal size={28} color="var(--dashboard-accent)" />
          <span className="type-body-strong">No deployment selected</span>
        </div>
      </WorkspaceSurface>
    );
  }

  const selectedLogLines = buildDeploymentDetailLogLines(
    deployment,
    formatHealthLabel(deployment.status),
  );

  return (
    <div className="grid gap-4 min-w-0">
      <WorkspaceSurface
        className="flex items-center justify-between gap-4 flex-wrap"
        padding="14px 16px"
      >
        <div className="grid gap-1">
          <span
            className="type-body-strong"
            style={{
              color: "var(--dashboard-text)",
              fontSize: 18,
            }}
          >
            {deployment.projectName}
          </span>
          <span
            className="type-body-sm"
            style={{
              color: "var(--dashboard-muted-strong)",
            }}
          >
            {deployment.environment} · {deployment.branch} · {deployment.trigger}
          </span>
        </div>
        <Link
          href={`/deployments/${deployment.id}`}
          className="inline-flex items-center gap-2 no-underline"
          style={{
            minHeight: 38,
            padding: "0 14px",
            borderRadius: borderRadius.lg,
            border: "1px solid var(--dashboard-border)",
            color: "var(--dashboard-muted-strong)",
            background: "var(--dashboard-panel)",
            fontSize: 13,
          }}
        >
          Open deployment
          <ExternalLink size={14} />
        </Link>
      </WorkspaceSurface>

      <DeploymentBuildLogsCard
        duration={deployment.duration}
        statusLabel={getStatusPalette(deployment.status).label}
        buildLogLines={selectedLogLines}
      />
    </div>
  );
}
