"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Database, FolderKanban, LoaderCircle, Server, ShieldCheck } from "lucide-react";
import { DashboardMetricChip } from "@/components/dashboard/DashboardMetricChip";
import {
  formatDeploymentAge,
  formatDeploymentTimestamp,
  getDatabaseDeploymentStatusPalette,
  groupDeploymentsByProject,
  normalizeDatabaseEngineLabel,
  type DatabaseDeploymentRecord,
} from "@/lib/database-deployment-ui";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

function EmptyProjectsState() {
  return (
    <div
      className="grid gap-3 rounded-[var(--radius-xl)] border border-(--dashboard-border)"
      style={{
        padding: "20px",
        background:
          "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 96%, white 4%) 0%, var(--dashboard-panel-soft) 100%)",
      }}
    >
      <span
        className="inline-flex items-center justify-center"
        style={{
          width: 44,
          height: 44,
          borderRadius: borderRadius.lg,
          background: "var(--dashboard-accent-soft)",
          color: "var(--dashboard-accent)",
        }}
      >
        <FolderKanban size={20} />
      </span>
      <div className="grid gap-1.5">
        <h3 style={{ ...typography.bodyStrong, margin: 0, color: "var(--dashboard-text)" }}>
          No projects yet
        </h3>
        <p style={{ ...typography.bodySm, margin: 0, color: "var(--dashboard-muted)" }}>
          Deploy your first single database and it will appear here automatically.
        </p>
      </div>
    </div>
  );
}

export function LiveProjectsDashboardContent() {
  const [deployments, setDeployments] = useState<DatabaseDeploymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadDeployments() {
      try {
        const response = await fetch("/api/database-deployments", {
          cache: "no-store",
        });
        const payload = (await response.json().catch(() => null)) as
          | DatabaseDeploymentRecord[]
          | { message?: string }
          | null;

        if (!response.ok) {
          throw new Error(
            payload && !Array.isArray(payload) && typeof payload.message === "string"
              ? payload.message
              : "Could not load database deployments.",
          );
        }

        if (!cancelled) {
          setDeployments(Array.isArray(payload) ? payload : []);
          setError(null);
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error && loadError.message.trim().length > 0
              ? loadError.message.trim()
              : "Could not load database deployments.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadDeployments();
    return () => {
      cancelled = true;
    };
  }, []);

  const projects = useMemo(() => groupDeploymentsByProject(deployments), [deployments]);

  return (
    <section className="grid gap-5 w-full">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="grid gap-2">
          <h2
            className="type-body-strong m-0"
            style={{
              color: "var(--dashboard-text)",
              fontSize: 22,
            }}
          >
            Project workspace
          </h2>
          <p
            className="type-body-sm m-0"
            style={{
              color: "var(--dashboard-muted)",
            }}
          >
            Real database deployments in your workspace show up here as soon as the first release is created.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap justify-end">
          <DashboardMetricChip label="projects" value={String(projects.length)} />
          <DashboardMetricChip label="deployments" value={String(deployments.length)} />
          <Link
            className="min-h-10.5 inline-flex items-center justify-center gap-2.5 type-button cursor-pointer no-underline"
            href="/project/new"
            style={{
              padding: "0 18px",
              borderRadius: borderRadius.lg,
              border: "none",
              color: "#ffffff",
              backgroundImage:
                "linear-gradient(135deg, var(--primary), var(--secondary))",
              boxShadow: "0 6px 14px rgb(255 106 24 / 0.14)",
              fontSize: 14,
            }}
          >
            Create Project
          </Link>
        </div>
      </div>

      {loading ? (
        <div
          className="inline-flex items-center gap-2"
          style={{ color: "var(--dashboard-muted)" }}
        >
          <LoaderCircle size={16} className="animate-spin" />
          Loading real deployment projects...
        </div>
      ) : null}

      {error ? (
        <div
          className="rounded-[var(--radius-xl)] border border-(--dashboard-border)"
          style={{
            padding: "18px",
            background:
              "linear-gradient(180deg, color-mix(in srgb, #ef4444 10%, var(--dashboard-panel) 90%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 92%, transparent) 100%)",
            color: "var(--dashboard-text)",
          }}
        >
          <strong style={{ display: "block", marginBottom: 6 }}>Could not load projects</strong>
          <span style={{ color: "var(--dashboard-muted)" }}>{error}</span>
        </div>
      ) : null}

      {!loading && !error && projects.length === 0 ? <EmptyProjectsState /> : null}

      {!loading && !error && projects.length > 0 ? (
        <section className="grid gap-3.5">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="grid gap-1.25">
              <h3
                className="type-body-strong m-0"
                style={{
                  color: "var(--dashboard-text)",
                  fontSize: 17,
                }}
              >
                All projects
              </h3>
              <span
                className="type-body-sm"
                style={{
                  color: "var(--dashboard-muted)",
                }}
              >
                Grouped from your real database deployments.
              </span>
            </div>

            <span
              className="min-h-7.5 rounded-full inline-flex items-center justify-center type-caption weight-bold"
              style={{
                padding: "0 12px",
                border: "1px solid var(--dashboard-border)",
                background: "var(--dashboard-panel)",
                color: "var(--dashboard-text)",
                lineHeight: 1,
              }}
            >
              {projects.length} listed
            </span>
          </div>

          <div className="grid gap-3">
            {projects.map((project) => {
              const status = getDatabaseDeploymentStatusPalette(project.latestDeployment.status);

              return (
                <Link
                  key={project.id}
                  href={`/project/${project.id}`}
                  className="grid gap-3 no-underline"
                  style={{
                    borderRadius: borderRadius.lg,
                    padding: "13px 14px",
                    border: "1px solid var(--dashboard-border)",
                    background:
                      "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 96%, white 4%) 0%, var(--dashboard-panel-soft) 100%)",
                    boxShadow:
                      "0 4px 12px color-mix(in srgb, var(--dashboard-shadow) 42%, transparent)",
                  }}
                >
                  <div
                    className="grid gap-3 items-center"
                    style={{
                      gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
                    }}
                  >
                    <div className="grid gap-2 min-w-0">
                      <div className="flex items-center justify-between gap-3 flex-wrap">
                        <h2
                          className="type-body-strong m-0 overflow-hidden"
                          style={{
                            color: "var(--dashboard-text)",
                            fontSize: 16,
                            whiteSpace: "nowrap",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {project.projectName}
                        </h2>

                        <span
                          className="min-h-7.5 rounded-full inline-flex items-center justify-center type-caption weight-bold"
                          style={{
                            padding: "0 12px",
                            border: `1px solid ${status.border}`,
                            background: status.background,
                            color: status.text,
                            lineHeight: 1,
                            flexShrink: 0,
                            fontSize: 11,
                          }}
                        >
                          {status.label}
                        </span>
                      </div>

                      <span
                        className="inline-flex items-center gap-2 min-w-0 type-body-sm"
                        style={{ color: "var(--dashboard-text)", fontSize: 13 }}
                      >
                        <Database size={15} color="var(--dashboard-muted)" />
                        {normalizeDatabaseEngineLabel(project.engine)} · {project.databaseName}
                      </span>
                    </div>

                    <div className="grid gap-2 min-w-0">
                      <span
                        className="inline-flex items-center gap-2 min-w-0 type-body-sm"
                        style={{ color: "var(--dashboard-text)", fontSize: 13 }}
                      >
                        <Server size={15} color="var(--dashboard-muted)" />
                        <span className="min-w-0 overflow-hidden" style={{ whiteSpace: "nowrap", textOverflow: "ellipsis" }}>
                          {project.latestDeployment.serviceHost || project.namespace}
                        </span>
                      </span>

                      <span className="inline-flex items-center gap-2 type-caption" style={{ color: "var(--dashboard-muted)", fontSize: 11 }}>
                        Latest deploy {formatDeploymentTimestamp(project.latestDeployment.createdAt)}
                      </span>
                    </div>

                    <div className="grid gap-2 min-w-0">
                      <span
                        className="inline-flex items-center gap-2 min-w-0 type-body-sm"
                        style={{ color: "var(--dashboard-text)", fontSize: 13 }}
                      >
                        <ShieldCheck size={15} color="var(--dashboard-muted)" />
                        Namespace {project.namespace}
                      </span>

                      <span
                        className="type-body-sm"
                        style={{ color: "var(--dashboard-muted)", fontSize: 13 }}
                      >
                        {project.latestDeployment.storageSize} · {project.latestDeployment.tlsEnabled ? "TLS on" : "TLS off"}
                      </span>
                    </div>

                    <div className="grid justify-items-end gap-1.5 min-w-33">
                      <div className="flex items-center gap-2 flex-wrap justify-end">
                        <span
                          className="inline-flex items-center justify-center gap-1.75 min-h-6.5 rounded-full type-caption"
                          style={{
                            padding: "0 10px",
                            border: "1px solid var(--dashboard-border)",
                            background: "var(--dashboard-panel)",
                            color: "var(--dashboard-text)",
                            lineHeight: 1,
                            fontSize: 11,
                          }}
                        >
                          <FolderKanban size={13} />
                          {project.deploymentCount}
                        </span>
                      </div>

                      <span className="type-caption" style={{ color: "var(--dashboard-muted)" }}>
                        Updated {formatDeploymentAge(project.latestDeployment.updatedAt)}
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}
    </section>
  );
}
