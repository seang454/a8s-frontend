"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Database, FolderKanban, LoaderCircle } from "lucide-react";
import { DashboardMetricChip } from "@/components/dashboard/DashboardMetricChip";
import { ProjectActionMenu } from "@/components/projects/ProjectActionMenu";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import {
  formatDeploymentAge,
  formatDeploymentTimestamp,
  getDatabaseDeploymentStatusPalette,
  groupDeploymentsByProject,
  normalizeDatabaseEngineLabel,
  resolveDatabaseEngineLogoSrc,
  toProjectSlug,
} from "@/lib/database-deployment-ui";
import {
  selectDatabaseDeployments,
  selectDatabaseDeploymentsError,
  selectDatabaseDeploymentsLoading,
} from "@/store/selectors/database-deployments-selectors";
import {
  deleteDatabaseProjectDeployments,
  loadDatabaseDeployments,
} from "@/store/slices/database-deployments-slice";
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
  const dispatch = useAppDispatch();
  const deployments = useAppSelector(selectDatabaseDeployments);
  const loading = useAppSelector(selectDatabaseDeploymentsLoading);
  const error = useAppSelector(selectDatabaseDeploymentsError);
  const [deletingProjectId, setDeletingProjectId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    void dispatch(loadDatabaseDeployments());
  }, [dispatch]);

  const projects = useMemo(() => groupDeploymentsByProject(deployments), [deployments]);

  const handleDeleteProject = async (
    projectId: string,
    projectName: string,
    deploymentCount: number,
  ) => {
    const projectDeploymentIds = deployments
      .filter((deployment) => toProjectSlug(deployment.projectName) === projectId)
      .map((deployment) => deployment.id);

    const confirmed = window.confirm(
      `Remove project "${projectName}"? This will remove ${deploymentCount} deployment${
        deploymentCount === 1 ? "" : "s"
      } for this project.`,
    );
    if (!confirmed) {
      return;
    }

    setDeletingProjectId(projectId);
    setActionError(null);

    const deleteResult = await dispatch(
      deleteDatabaseProjectDeployments(projectDeploymentIds),
    );

    if (!deleteResult.ok) {
      setActionError(deleteResult.message || "Could not remove the project.");
    }

    setDeletingProjectId(null);
  };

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

      {error || actionError ? (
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
          <span style={{ color: "var(--dashboard-muted)" }}>{actionError || error}</span>
        </div>
      ) : null}

      {!loading && !error && !actionError && projects.length === 0 ? <EmptyProjectsState /> : null}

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
              const engineLogoSrc = resolveDatabaseEngineLogoSrc(project.engine);
              const engineLabel = normalizeDatabaseEngineLabel(project.engine);
              return (
                <article
                  key={project.id}
                  className="relative"
                  style={{
                    borderRadius: borderRadius.xl,
                    padding: "12px 14px",
                    border: "1px solid var(--dashboard-border)",
                    background:
                      "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 97%, white 3%) 0%, var(--dashboard-panel-soft) 100%)",
                    boxShadow:
                      "0 3px 10px color-mix(in srgb, var(--dashboard-shadow) 36%, transparent)",
                  }}
                >
                  <Link
                    href={`/project/${project.id}`}
                    className="grid gap-2.5 no-underline min-w-0"
                    style={{
                      paddingRight: 46,
                    }}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3 min-w-0">
                        <span
                          className="inline-flex items-center justify-center"
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: borderRadius.lg,
                            border: "1px solid var(--dashboard-border)",
                            background:
                              "color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent)",
                            flexShrink: 0,
                          }}
                        >
                          {engineLogoSrc ? (
                            <Image
                              src={engineLogoSrc}
                              alt={`${engineLabel} logo`}
                              width={18}
                              height={18}
                              style={{ width: 18, height: 18, objectFit: "contain" }}
                            />
                          ) : (
                            <Database size={16} color="var(--dashboard-muted)" />
                          )}
                        </span>

                        <div className="grid gap-1 min-w-0">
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
                            className="inline-flex items-center gap-2 min-w-0 type-body-sm"
                            style={{ color: "var(--dashboard-muted)", fontSize: 12.5 }}
                          >
                            {engineLabel} · {project.databaseName}
                          </span>
                        </div>
                      </div>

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

                    <div
                      className="flex items-center gap-3 flex-wrap"
                      style={{
                        ...typography.bodySm,
                        color: "var(--dashboard-muted)",
                        fontSize: 12.5,
                      }}
                    >
                      <span>
                        {project.latestDeployment.deploymentMode} · Version {project.latestDeployment.version}
                      </span>
                      <span
                        style={{
                          marginLeft: "auto",
                          textAlign: "right",
                        }}
                      >
                        Latest deploy {formatDeploymentTimestamp(project.latestDeployment.createdAt)} · Updated{" "}
                        {formatDeploymentAge(project.latestDeployment.updatedAt)}
                      </span>
                    </div>
                  </Link>

                  <div
                    style={{
                      position: "absolute",
                      top: 12,
                      right: 14,
                    }}
                  >
                    <ProjectActionMenu
                      ariaLabel={`Project actions for ${project.projectName}`}
                      removing={deletingProjectId === project.id}
                      onRemove={() =>
                        handleDeleteProject(
                          project.id,
                          project.projectName,
                          project.deploymentCount,
                        )
                      }
                    />
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ) : null}
    </section>
  );
}
