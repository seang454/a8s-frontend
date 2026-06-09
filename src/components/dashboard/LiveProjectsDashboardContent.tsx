"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Boxes, Database, FolderGit2, FolderKanban, Lock } from "lucide-react";
import { DashboardMetricChip } from "@/components/dashboard/DashboardMetricChip";
import { MicroserviceJenkinsStatusBridge } from "@/components/projects/MicroserviceJenkinsStatusBridge";
import { ProjectActionMenu } from "@/components/projects/ProjectActionMenu";
import { ProjectRemovalConfirmModal } from "@/components/projects/ProjectRemovalConfirmModal";
import { removeProjectFromCachedProjects, useProjects } from "@/hooks/use-projects";
import { useWorkspaceEntitlements } from "@/hooks/use-workspace-entitlements";
import { WorkspacePageHeader } from "@/components/dashboard/workspace-pages/WorkspacePagePrimitives";
import {
  deleteLiveApplicationProject,
  getLiveMonolithProjectStatusPalette,
} from "@/lib/live-project-client";
import {
  resolveStoredMicroserviceDisplayStatus,
  subscribeMicroserviceStatusChanges,
} from "@/lib/microservice-jenkins-context";
import { deleteClusterDeployment } from "@/lib/cluster-deployment-client";
import {
  formatDeploymentAge,
  formatDeploymentTimestamp,
  getDatabaseDeploymentStatusPalette,
  normalizeDatabaseEngineLabel,
  resolveDatabaseEngineLogoSrc,
} from "@/lib/database-deployment-ui";
import { deleteDatabaseDeploymentById } from "@/lib/database-deployment-client";
import {
  canUseFeature,
  featureRequiredPlanLabel,
  type PlatformFeature,
} from "@/lib/workspace-entitlements-client";

import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import type { LiveProjectListItemRecord } from "@/types/live-project";

type DashboardProjectRecord = LiveProjectListItemRecord;

type LiveWorkspaceProjectListItem = DashboardProjectRecord & {
  href: string;
  title: string;
  subtitle: string;
  meta: string;
  timestamp: string;
  sortTimestamp: string;
  statusPalette: {
    label: string;
    text: string;
    border: string;
    background: string;
  };
  engineLogoSrc: string | null;
  lockedReason: string | null;
};

type PendingProjectRemoval = {
  projectId: string;
  projectName: string;
  deploymentCount: number;
  deploymentIds: string[];
  kind: "database" | "monolith" | "microservices" | "dbcluster";
  description?: string;
  namespace?: string | null;
};

function formatRepoProviderLabel(value: string | null | undefined) {
  switch ((value || "").trim().toLowerCase()) {
    case "github":
      return "GitHub";
    case "gitlab":
      return "GitLab";
    default:
      return "Repository";
  }
}

function buildMonolithMeta(
  project: Pick<LiveProjectListItemRecord, "branch" | "appPort" | "framework">,
) {
  const segments = [];

  if (project.branch) {
    segments.push(`Branch ${project.branch}`);
  }

  if (project.appPort) {
    segments.push(`Port ${project.appPort}`);
  }

  if (project.framework) {
    segments.push(project.framework);
  }

  return segments.length > 0 ? segments.join(" · ") : "Monolith app";
}

function buildMicroserviceMeta(
  project: Pick<LiveProjectListItemRecord, "branch" | "framework">,
) {
  const segments = [];

  if (project.branch) {
    segments.push(`Branch ${project.branch}`);
  }

  if (project.framework) {
    segments.push(project.framework);
  }

  segments.push("Microservices workspace");

  return segments.join(" · ");
}

function requiredFeatureForProject(
  project: LiveProjectListItemRecord,
): PlatformFeature | null {
  switch (project.kind) {
    case "dbcluster":
      return "DATABASE_CLUSTER";
    case "microservices":
      return "MICROSERVICE_ROUTING";
    case "database":
      return "SINGLE_DATABASE_BASIC";
    case "monolith":
      return "MONOLITHIC_DEPLOYMENT";
    default:
      return null;
  }
}

function EmptyProjectsState() {
  return (
    <div
      className="grid gap-3 rounded-xl border border-(--dashboard-border)"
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
          Your live database deployments, monolith apps, and microservice workspaces appear here as soon as they are created.
        </p>
      </div>
    </div>
  );
}

// Helper for deletion logic (similar to what was in the thunk)
async function performProjectDeletion(project: LiveProjectListItemRecord) {
  if (project.kind === "dbcluster") {
    return await deleteClusterDeployment(project.id, project.namespace || "default", {
      deleteData: true,
    });
  } else if (project.kind === "monolith" || project.kind === "microservices") {
    return await deleteLiveApplicationProject(project.id);
  } else if (project.kind === "database") {
    const deploymentIds = project.databaseDeploymentIds.length > 0
      ? project.databaseDeploymentIds
      : [project.id];
    const results = await Promise.all(
      deploymentIds.map((deploymentId) => deleteDatabaseDeploymentById(deploymentId)),
    );
    const failedResult = results.find((result) => !result.ok);
    if (failedResult) {
      return {
        ok: false,
        message: failedResult.message || "Could not remove the database project.",
      };
    }
    return {
      ok: true,
      message: null,
    };
  }
  return { ok: false, message: "Manual deletion not implemented for this type." };
}

export function LiveProjectsDashboardContent() {
  const {
    projects,
    isLoading,
    isRefreshing,
    error: loadError,
    mutate,
  } = useProjects();
  const { data: entitlements } = useWorkspaceEntitlements();

  const [deletingProjectId, setDeletingProjectId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [openMenuProjectId, setOpenMenuProjectId] = useState<string | null>(null);
  const [, setStatusChangeVersion] = useState(0);
  const [pendingProjectRemoval, setPendingProjectRemoval] =
    useState<PendingProjectRemoval | null>(null);

  useEffect(() => {
    return subscribeMicroserviceStatusChanges(null, () => {
      setStatusChangeVersion((current) => current + 1);
    });
  }, []);

  const projectCards = useMemo<LiveWorkspaceProjectListItem[]>(() =>
    projects.map((project) => {
      const requiredFeature = requiredFeatureForProject(project);
      const lockedReason =
        requiredFeature && !canUseFeature(entitlements, requiredFeature)
          ? `Available on ${featureRequiredPlanLabel(requiredFeature)}.`
          : null;

      if (project.kind === "database") {
        return {
          ...project,
          href: `/project/${project.id}`,
          title: project.name,
          subtitle: `${normalizeDatabaseEngineLabel(project.engine || "database")} · ${project.databaseName || "Database"}`,
          meta: `${project.deploymentMode || "single-instance"} · Version ${project.version || "-"}`,
          timestamp: `Latest deploy ${formatDeploymentTimestamp(project.createdAt)} · Updated ${formatDeploymentAge(project.updatedAt)}`,
          sortTimestamp: project.updatedAt,
          statusPalette: getDatabaseDeploymentStatusPalette(project.status),
          engineLogoSrc: resolveDatabaseEngineLogoSrc(project.engine),
          lockedReason,
        };
      }

      if (project.kind === "dbcluster") {
        return {
          ...project,
          href: `/project/${project.id}?kind=dbcluster`,
          title: project.name,
          subtitle: `${normalizeDatabaseEngineLabel(project.engine || "database")} · ${project.clusterReleaseName || "Cluster release"}`,
          meta: `Namespace ${project.namespace || "-"} · Target ${project.targetClusterName || "-"}`,
          timestamp: "Database cluster workspace",
          sortTimestamp: project.updatedAt,
          statusPalette: getDatabaseDeploymentStatusPalette(project.status),
          engineLogoSrc: resolveDatabaseEngineLogoSrc(project.engine),
          lockedReason,
        };
      }

      if (project.kind === "microservices") {
        const effectiveStatus = resolveStoredMicroserviceDisplayStatus({
          projectId: project.id,
          status: project.status,
          deployUrl: project.deployUrl,
        });

        return {
          ...project,
          href: `/project/${project.id}`,
          title: project.name,
          subtitle:
            project.repoFullName ||
            project.repoUrl ||
            "Workspace repositories",
          meta: buildMicroserviceMeta(project),
          timestamp: `Updated ${formatDeploymentTimestamp(project.updatedAt)} · ${formatDeploymentAge(project.updatedAt)}`,
          sortTimestamp: project.updatedAt,
          statusPalette: getLiveMonolithProjectStatusPalette(effectiveStatus),
          engineLogoSrc: null,
          lockedReason,
        };
      }

      return {
        ...project,
        href: `/project/${project.id}`,
        title: project.name,
        subtitle:
          project.repoFullName ||
          project.repoUrl ||
          `${formatRepoProviderLabel(project.repoProvider)} repository`,
        meta: buildMonolithMeta(project),
        timestamp: `Updated ${formatDeploymentTimestamp(project.updatedAt)} · ${formatDeploymentAge(project.updatedAt)}`,
        sortTimestamp: project.updatedAt,
        statusPalette: getLiveMonolithProjectStatusPalette(project.status),
        engineLogoSrc: null,
        lockedReason,
      };
    }),
  [entitlements, projects]);

  const totalDatabaseDeployments = useMemo(
    () =>
      projects.reduce(
        (count, project) =>
          count + (project.kind === "database" ? Math.max(1, project.deploymentCount) : 0),
        0,
      ),
    [projects],
  );

  const totalMonolithApps = useMemo(
    () => projects.filter((project) => project.kind === "monolith").length,
    [projects],
  );

  const totalDbClusters = useMemo(
    () => projects.filter((project) => project.kind === "dbcluster").length,
    [projects],
  );

  const totalMicroserviceProjects = useMemo(
    () => projects.filter((project) => project.kind === "microservices").length,
    [projects],
  );

  const handleDeleteProjectRequest = (
    projectId: string,
    projectName: string,
    deploymentCount: number,
    deploymentIds: string[],
    kind: "database" | "monolith" | "microservices" | "dbcluster",
    namespace?: string | null,
  ) => {
    setPendingProjectRemoval({
      projectId,
      projectName,
      deploymentCount,
      deploymentIds,
      kind,
      namespace,
    });
  };

  const handleDeleteProjectConfirm = async () => {
    if (!pendingProjectRemoval) return;

    const { projectId } = pendingProjectRemoval;

    setDeletingProjectId(projectId);
    setActionError(null);

    const projectToLink = projects.find(p => p.id === projectId);
    if (!projectToLink) {
      setActionError("Could not find project to remove.");
      setDeletingProjectId(null);
      return;
    }

    const updatedProjects = projects.filter((project) => project.id !== projectId);
    
    try {
      // We use mutate to update the local data instantly, while the promise executes
      await mutate(performProjectDeletion(projectToLink).then(res => {
        if (!res.ok) throw new Error(res.message || "Failed to delete");
        removeProjectFromCachedProjects(projectId);
        return updatedProjects;
      }), {
        optimisticData: updatedProjects,
        rollbackOnError: true,
        populateCache: true,
        revalidate: true
      });
      
      setPendingProjectRemoval(null);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "An unexpected error occurred while removing the project.";
      setActionError(errorMessage);
    }

    setDeletingProjectId(null);
  };


  const projectError = actionError || loadError;

  return (
    <section className="grid gap-5 w-full">
      {projects
        .filter((project) => project.kind === "microservices")
        .map((project) => (
          <MicroserviceJenkinsStatusBridge
            key={`microservice-jenkins-bridge:${project.id}`}
            projectId={project.id}
            status={project.status}
            queueItemId={project.queueItemId}
            jenkinsJobName={project.jenkinsJobName}
            onTerminalState={() => {
              void mutate();
            }}
          />
        ))}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <WorkspacePageHeader
          title="Project workspace"
          description="Real database deployments, monolith apps, and microservice workspaces in your workspace show up here as soon as they are created."
        />

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-2.5 w-full md:w-auto">
          <div className="flex flex-wrap items-center gap-2.5">
            {isRefreshing && !isLoading ? (
              <DashboardMetricChip label="sync" value="refreshing" />
            ) : null}
            <DashboardMetricChip label="projects" value={isLoading ? "..." : String(projectCards.length)} />
            <DashboardMetricChip label="single database" value={String(totalDatabaseDeployments)} />
            <DashboardMetricChip label="cluster database" value={String(totalDbClusters)} />
            <DashboardMetricChip label="monolith" value={String(totalMonolithApps)} />
            <DashboardMetricChip label="microservice" value={String(totalMicroserviceProjects)} />
          </div>
          <Link
            className="w-full sm:w-auto min-h-10.5 inline-flex items-center justify-center gap-2.5 type-button cursor-pointer no-underline shrink-0"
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

      {projectError ? (
        <div
          className="rounded-xl border border-(--dashboard-border)"
          style={{
            padding: "18px",
            background:
              "linear-gradient(180deg, color-mix(in srgb, #ef4444 10%, var(--dashboard-panel) 90%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 92%, transparent) 100%)",
            color: "var(--dashboard-text)",
          }}
        >
          <strong style={{ display: "block", marginBottom: 6 }}>Could not load projects</strong>
          <span style={{ color: "var(--dashboard-muted)" }}>{projectError}</span>
        </div>
      ) : null}

      {!projectError && projectCards.length === 0 ? <EmptyProjectsState /> : null}

      {!isLoading && !projectError && projectCards.length > 0 ? (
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
                Combined from your live database deployments and application workspaces.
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
                {projectCards.length} listed
              </span>
            </div>

          <div className="grid gap-2.5">
            {projectCards.map((project) => {
              const locked = Boolean(project.lockedReason);
              return (
                <article
                  key={`${project.kind}:${project.id}`}
                  className="relative transition-all duration-200"
                  style={{
                    borderRadius: borderRadius.xl,
                    border: locked
                      ? "1px solid color-mix(in srgb, #f59e0b 26%, var(--dashboard-border) 74%)"
                      : "1px solid var(--dashboard-border)",
                    background: locked
                      ? "color-mix(in srgb, var(--dashboard-panel-soft) 80%, transparent)"
                      : "var(--dashboard-panel)",
                    overflow: "visible",
                    zIndex: openMenuProjectId === project.id ? 20 : 1,
                    opacity: locked ? 0.74 : 1,
                  }}
                >
                  <Link
                    href={locked ? "#" : project.href}
                    aria-disabled={locked}
                    tabIndex={locked ? -1 : undefined}
                    onClick={(event) => {
                      if (locked) {
                        event.preventDefault();
                      }
                    }}
                    className="grid no-underline group hover:bg-(--dashboard-panel-soft)"
                    style={{
                      padding: project.deletable && !locked
                        ? "14px 76px 14px 18px"
                        : "14px 18px",
                      display: "grid",
                      gridTemplateColumns: "36px 1fr auto",
                      alignItems: "center",
                      gap: "16px",
                      borderRadius: borderRadius.xl,
                      cursor: locked ? "not-allowed" : "pointer",
                    }}
                  >
                    <span
                      className="inline-flex items-center justify-center"
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: borderRadius.lg,
                        border: "1px solid var(--dashboard-border)",
                        background: "var(--dashboard-panel-soft)",
                        flexShrink: 0,
                      }}
                    >
                      {project.kind === "database" ? (
                        project.engineLogoSrc ? (
                          <Image
                            src={project.engineLogoSrc}
                            alt={`${project.title} logo`}
                            width={18}
                            height={18}
                            style={{ width: 18, height: 18, objectFit: "contain" }}
                          />
                        ) : (
                          <Database size={16} color="var(--dashboard-muted)" />
                        )
                      ) : project.kind === "microservices" || project.kind === "dbcluster" ? (
                        <Boxes size={16} color="var(--dashboard-muted)" />
                      ) : (
                        <FolderGit2 size={16} color="var(--dashboard-muted)" />
                      )}
                    </span>

                    <div className="grid gap-0.5 min-w-0">
                      <div className="flex items-center gap-2">
                        <h2
                          className="type-body-strong m-0 truncate"
                          style={{
                            color: "var(--dashboard-text)",
                            fontSize: 15,
                          }}
                        >
                          {project.title}
                        </h2>
                        <span
                          className="type-caption px-1.25 py-0.5 rounded uppercase tracking-wider font-bold"
                          style={{
                            fontSize: 9,
                            background: "var(--dashboard-panel-soft)",
                            color: "var(--dashboard-muted-strong)",
                            border: "1px solid var(--dashboard-border)",
                          }}
                        >
                          {project.kind === "dbcluster" ? "cluster" : project.kind}
                        </span>
                        {locked ? (
                          <span
                            className="type-caption inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-bold"
                            style={{
                              fontSize: 9,
                              background: "color-mix(in srgb, #f59e0b 12%, var(--dashboard-panel) 88%)",
                              color: "#b45309",
                              border: "1px solid color-mix(in srgb, #f59e0b 32%, var(--dashboard-border) 68%)",
                            }}
                          >
                            <Lock size={10} />
                            Locked
                          </span>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-(--dashboard-muted) truncate">
                        <span>{locked ? project.lockedReason || project.subtitle : project.subtitle}</span>
                        <span className="opacity-30">|</span>
                        <span>{project.meta}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 min-w-0">
                      <div className="text-right hidden md:grid gap-0.5">
                        <span className="text-[9px] uppercase tracking-widest text-(--dashboard-muted-strong) font-bold">
                          Last Activity
                        </span>
                        <span className="text-[11px] text-(--dashboard-muted)">
                          {project.timestamp.includes("·") ? project.timestamp.split("·")[1].trim() : project.timestamp}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <span
                          className="min-h-6.5 px-3 rounded-full inline-flex items-center justify-center text-[10px] font-bold whitespace-nowrap"
                          style={{
                            border: `1px solid ${project.statusPalette.border}`,
                            background: project.statusPalette.background,
                            color: project.statusPalette.text,
                          }}
                        >
                          {project.statusPalette.label}
                        </span>
                      </div>
                    </div>
                  </Link>

                  {project.deletable && !locked ? (
                    <div
                      style={{
                        position: "absolute",
                        right: 16,
                        top: "50%",
                        transform: "translateY(-50%)",
                      }}
                    >
                      <ProjectActionMenu
                        ariaLabel={`Project actions for ${project.name}`}
                        removing={deletingProjectId === project.id}
                        onOpenChange={(isOpen) => {
                          setOpenMenuProjectId(isOpen ? project.id : null);
                        }}
                        onRemove={() =>
                          handleDeleteProjectRequest(
                            project.id,
                            project.name,
                            project.deploymentCount,
                            project.databaseDeploymentIds,
                            project.kind,
                            project.namespace,
                          )
                        }
                      />
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        </section>
      ) : null}

      <ProjectRemovalConfirmModal
        open={pendingProjectRemoval != null}
        projectName={pendingProjectRemoval?.projectName || "Project"}
        description={pendingProjectRemoval?.description}
        loading={deletingProjectId != null}
        protectFromDelete={projects.find(p => p.id === pendingProjectRemoval?.projectId)?.protectFromDelete}
        onCancel={() => {
          if (deletingProjectId == null) {
            setPendingProjectRemoval(null);
          }
        }}
        onConfirm={handleDeleteProjectConfirm}
      />
    </section>
  );
}
