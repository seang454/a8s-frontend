"use client";

import Link from "next/link";
import { Activity, Boxes, Database, ExternalLink, ShieldCheck } from "lucide-react";
import { deploymentRows } from "@/data/deployments/deployment-data";
import { getLiveMonolithProjectStatusPalette } from "@/lib/live-project-client";
import { borderRadius } from "@/styles/border";
import type { LiveProjectListItemRecord } from "@/types/live-project";
import {
  WorkspaceMetricCard,
  WorkspaceSurface,
} from "@/components/dashboard/workspace-pages/WorkspacePagePrimitives";

export function statusTone(status: string) {
  const normalized = status.trim().toLowerCase();
  if (
    normalized === "ready" ||
    normalized === "healthy" ||
    normalized === "running"
  ) {
    return {
      text: "#3d9e58",
      background: "rgba(61, 158, 88, 0.08)",
      border: "rgba(61, 158, 88, 0.2)",
      label: "Healthy",
    };
  }
  if (
    normalized === "building" ||
    normalized === "queued" ||
    normalized === "deploying"
  ) {
    return {
      text: "var(--dashboard-accent)",
      background: "var(--dashboard-accent-soft)",
      border: "color-mix(in srgb, var(--dashboard-accent) 24%, transparent)",
      label: "In progress",
    };
  }
  return {
    text: "#dc4b24",
    background: "rgba(220, 75, 36, 0.08)",
    border: "rgba(220, 75, 36, 0.2)",
    label: "Needs attention",
  };
}

export function MonitoringOverviewCards({
  projects,
}: {
  projects: LiveProjectListItemRecord[];
}) {
  const ready = deploymentRows.filter((row) => row.status === "ready").length;
  const active = deploymentRows.filter(
    (row) => row.status === "building" || row.status === "queued",
  ).length;
  const database = projects.filter((project) => project.kind === "database").length;

  return (
    <div
      className="grid gap-4"
      style={{
        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 180px), 1fr))",
      }}
    >
      <WorkspaceMetricCard
        label="Healthy deployments"
        value={ready}
        tone="#3d9e58"
        icon={ShieldCheck}
      />
      <WorkspaceMetricCard
        label="Active rollouts"
        value={active}
        tone="var(--dashboard-accent)"
        icon={Activity}
      />
      <WorkspaceMetricCard
        label="Projects tracked"
        value={projects.length}
        tone="var(--dashboard-text)"
        icon={Boxes}
      />
      <WorkspaceMetricCard
        label="Databases"
        value={database}
        tone="#5274d6"
        icon={Database}
      />
    </div>
  );
}

export function MonitoringStatusList({
  projects,
  loading,
}: {
  projects: LiveProjectListItemRecord[];
  loading: boolean;
}) {
  const statusRows = projects.slice().sort((left, right) => {
    return new Date(right.updatedAt).getTime() - new Date(left.updatedAt).getTime();
  });

  return (
    <WorkspaceSurface className="grid gap-4" padding="16px">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="grid gap-1">
          <span
            className="type-body-strong"
            style={{ color: "var(--dashboard-text)", fontSize: 18 }}
          >
            Service and project health
          </span>
          <span
            className="type-body-sm"
            style={{ color: "var(--dashboard-muted)" }}
          >
            Latest state from your live projects and workspace deployments.
          </span>
        </div>
        {loading ? (
          <span
            className="type-body-sm"
            style={{ color: "var(--dashboard-muted)" }}
          >
            Refreshing…
          </span>
        ) : null}
      </div>

      <div className="grid gap-3">
        {statusRows.map((project) => {
          const tone =
            project.kind === "database"
              ? statusTone(project.status)
              : getLiveMonolithProjectStatusPalette(project.status);
          return (
            <div
              key={`${project.kind}-${project.id}`}
              className="flex items-center justify-between gap-4 flex-wrap"
              style={{
                padding: "14px 16px",
                borderRadius: borderRadius.lg,
                border: "1px solid var(--dashboard-border)",
                background: "var(--dashboard-panel)",
              }}
            >
              <div className="grid gap-1 min-w-0">
                <span
                  className="type-body-strong"
                  style={{ color: "var(--dashboard-text)", fontSize: 15 }}
                >
                  {project.name}
                </span>
                <span
                  className="type-body-sm"
                  style={{ color: "var(--dashboard-muted-strong)" }}
                >
                  {project.kind} · Updated {new Date(project.updatedAt).toLocaleString()}
                </span>
              </div>

              <div className="flex items-center gap-3 flex-wrap">
                <span
                  className="inline-flex items-center justify-center"
                  style={{
                    minHeight: 26,
                    padding: "0 10px",
                    borderRadius: borderRadius.md,
                    border: `1px solid ${tone.border}`,
                    background: tone.background,
                    color: tone.text,
                    fontSize: 12,
                  }}
                >
                  {tone.label}
                </span>
                <Link
                  href={`/project/${project.id}`}
                  className="inline-flex items-center gap-2 no-underline"
                  style={{
                    minHeight: 34,
                    padding: "0 12px",
                    borderRadius: borderRadius.lg,
                    border: "1px solid var(--dashboard-border)",
                    color: "var(--dashboard-muted-strong)",
                    background: "var(--dashboard-panel-soft)",
                    fontSize: 13,
                  }}
                >
                  Open
                  <ExternalLink size={14} />
                </Link>
              </div>
            </div>
          );
        })}

        {!loading && statusRows.length === 0 ? (
          <div
            className="grid place-items-center"
            style={{
              minHeight: 180,
              borderRadius: borderRadius.lg,
              border: "1px dashed var(--dashboard-border)",
              color: "var(--dashboard-muted)",
            }}
          >
            No live projects to monitor yet.
          </div>
        ) : null}
      </div>
    </WorkspaceSurface>
  );
}
