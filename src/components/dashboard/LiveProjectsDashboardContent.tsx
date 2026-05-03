"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Boxes, Database, FolderGit2, FolderKanban } from "lucide-react";
import { DashboardMascotLoadingScreen } from "@/components/loading/DashboardMascotLoadingScreen";
import { DashboardMetricChip } from "@/components/dashboard/DashboardMetricChip";
import { ProjectActionMenu } from "@/components/projects/ProjectActionMenu";
import { ProjectRemovalConfirmModal } from "@/components/projects/ProjectRemovalConfirmModal";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import {
  formatDeploymentAge,
  formatDeploymentTimestamp,
  getDatabaseDeploymentStatusPalette,
  normalizeDatabaseEngineLabel,
  resolveDatabaseEngineLogoSrc,
  toProjectSlug,
} from "@/lib/database-deployment-ui";
import {
  deleteLiveApplicationProject,
  fetchLiveProjects,
  getLiveMonolithProjectStatusPalette,
} from "@/lib/live-project-client";
import { fetchClusterDeployments } from "@/lib/cluster-deployment-client";
import {
  deleteDatabaseProjectDeployments,
} from "@/store/slices/database-deployments-slice";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import type { LiveProjectListItemRecord } from "@/types/live-project";

type DashboardClusterProjectRecord = Omit<
  LiveProjectListItemRecord,
  "kind"
> & {
  kind: "dbcluster";
  clusterReleaseName: string | null;
  targetClusterName: string | null;
};

type DashboardProjectRecord =
  | LiveProjectListItemRecord
  | DashboardClusterProjectRecord;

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
};

type PendingProjectRemoval = {
  projectId: string;
  projectName: string;
  deploymentCount: number;
  deploymentIds: string[];
  kind: "database" | "monolith" | "microservices" | "dbcluster";
  description: string;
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

export function LiveProjectsDashboardContent() {
  const dispatch = useAppDispatch();
  const [projects, setProjects] = useState<DashboardProjectRecord[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [deletingProjectId, setDeletingProjectId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pendingProjectRemoval, setPendingProjectRemoval] =
    useState<PendingProjectRemoval | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadLiveProjects() {
      setLoadingProjects(true);
      setLoadError(null);
      console.info("[projects-page] requesting combined live project list");

      const [result, clusterResult] = await Promise.all([
        fetchLiveProjects(),
        fetchClusterDeployments("default"),
      ]);

      if (cancelled) {
        return;
      }

      if (!result.ok || !result.data) {
        console.error("[projects-page] live project load failed", {
          status: result.status,
          message: result.message,
        });
        setProjects([]);
        setLoadError(result.message || "Could not load live projects.");
        setLoadingProjects(false);
        return;
      }

      const clusterProjects: DashboardClusterProjectRecord[] =
        clusterResult.ok && clusterResult.data
          ? clusterResult.data.map((cluster) => ({
              kind: "dbcluster",
              id: cluster.clusterId,
              name: cluster.name,
              status: "DEPLOYED",
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              engine: cluster.engine,
              deploymentMode: "cluster",
              version: null,
              projectName: cluster.name,
              databaseName: null,
              namespace: cluster.namespace,
              deploymentCount: 1,
              databaseDeploymentIds: [],
              architectureType: "dbcluster",
              repoUrl: null,
              repoFullName: null,
              repoProvider: null,
              branch: null,
              framework: null,
              appPort: null,
              deployUrl: null,
              currentReleaseId: null,
              autoDeployEnabled: false,
              autoDeployTrigger: "BRANCH",
              releaseTagPattern: null,
              deletable: false,
              clusterReleaseName: cluster.releaseName,
              targetClusterName: cluster.targetClusterName,
            }))
          : [];

      console.info("[projects-page] live project list loaded", {
        count: result.data.length + clusterProjects.length,
        databaseProjects: result.data.filter((project) => project.kind === "database").length,
        dbClusterProjects: clusterProjects.length,
        monolithProjects: result.data.filter((project) => project.kind === "monolith").length,
        microserviceProjects: result.data.filter((project) => project.kind === "microservices").length,
        items: [...result.data, ...clusterProjects],
      });

      if (result.data.length === 0 && clusterProjects.length === 0) {
        console.warn("[projects-page] live project route returned an empty list");
      }

      setProjects([...result.data, ...clusterProjects]);
      setLoadError(null);
      setLoadingProjects(false);
    }

    void loadLiveProjects();

    return () => {
      cancelled = true;
    };
  }, []);

  const projectCards = useMemo<LiveWorkspaceProjectListItem[]>(() =>
    projects.map((project) => {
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
        };
      }

      if (project.kind === "dbcluster") {
        return {
          ...project,
          href: `/project/${toProjectSlug(project.name)}`,
          title: project.name,
          subtitle: `${normalizeDatabaseEngineLabel(project.engine || "database")} · ${project.clusterReleaseName || "Cluster release"}`,
          meta: `Namespace ${project.namespace || "-"} · Target ${project.targetClusterName || "-"}`,
          timestamp: "Database cluster workspace",
          sortTimestamp: project.updatedAt,
          statusPalette: getDatabaseDeploymentStatusPalette(project.status),
          engineLogoSrc: resolveDatabaseEngineLogoSrc(project.engine),
        };
      }

      if (project.kind === "microservices") {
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
          statusPalette: getLiveMonolithProjectStatusPalette(project.status),
          engineLogoSrc: null,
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
      };
    }),
  [projects]);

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
  ) => {
    setPendingProjectRemoval({
      projectId,
      projectName,
      deploymentCount,
      deploymentIds,
      kind,
      description:
        kind === "database"
          ? `This will remove ${deploymentCount} deployment${
              deploymentCount === 1 ? "" : "s"
            } for this project.`
          : kind === "dbcluster"
            ? "Cluster removal from this list is not available here yet."
          : kind === "monolith"
            ? "This will remove the monolith project from your workspace and clear its live platform domain records."
            : "This will hide the project from your workspace and stop showing it in the platform.",
    });
  };

  const handleDeleteProjectConfirm = async () => {
    if (!pendingProjectRemoval) {
      return;
    }

    const { projectId, deploymentIds, kind } = pendingProjectRemoval;

    setDeletingProjectId(projectId);
    setActionError(null);

    if (kind === "dbcluster") {
      setDeletingProjectId(null);
      setActionError("Cluster removal is not available from the projects list yet.");
      return;
    }

    if (kind === "microservices" || kind === "monolith") {
      try {
        const deleteResult = await deleteLiveApplicationProject(projectId);
        if (!deleteResult.ok) {
          setActionError(deleteResult.message || "Could not remove the project.");
        } else {
          setProjects((currentProjects) =>
            currentProjects.filter((project) => project.id !== projectId),
          );
          setPendingProjectRemoval(null);
        }
      } catch {
        setActionError("Could not remove the project.");
      }

      setDeletingProjectId(null);
      return;
    }

    const deleteResult = await dispatch(deleteDatabaseProjectDeployments(deploymentIds));

    if (!deleteResult.ok) {
      setActionError(deleteResult.message || "Could not remove the project.");
    } else {
      setProjects((currentProjects) =>
        currentProjects.filter((project) => project.id !== projectId),
      );
      setPendingProjectRemoval(null);
    }

    setDeletingProjectId(null);
  };

  const projectError = actionError || loadError;

  if (loadingProjects && projects.length === 0 && !projectError) {
    return (
      <DashboardMascotLoadingScreen
        title="projects"
        description="Preparing your live project workspace."
      />
    );
  }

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
            Real database deployments, monolith apps, and microservice workspaces in your workspace show up here as soon as they are created.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap justify-end">
          <DashboardMetricChip label="projects" value={String(projectCards.length)} />
          <DashboardMetricChip label="db deployments" value={String(totalDatabaseDeployments)} />
          <DashboardMetricChip label="db clusters" value={String(totalDbClusters)} />
          <DashboardMetricChip label="monolith apps" value={String(totalMonolithApps)} />
          <DashboardMetricChip label="microservices" value={String(totalMicroserviceProjects)} />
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

      {!loadingProjects && !projectError && projectCards.length === 0 ? <EmptyProjectsState /> : null}

      {!loadingProjects && !projectError && projectCards.length > 0 ? (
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

          <div className="grid gap-3">
            {projectCards.map((project) => {
              return (
                <article
                  key={`${project.kind}:${project.id}`}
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
                    href={project.href}
                    className="grid gap-2.5 no-underline min-w-0"
                    style={{
                      paddingRight: project.deletable ? 46 : 0,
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
                          ) : project.kind === "microservices" ? (
                            <Boxes size={16} color="var(--dashboard-muted)" />
                          ) : project.kind === "dbcluster" ? (
                            <Boxes size={16} color="var(--dashboard-muted)" />
                          ) : (
                            <FolderGit2 size={16} color="var(--dashboard-muted)" />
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
                            {project.title}
                          </h2>
                          <span
                            className="inline-flex items-center gap-2 min-w-0 type-body-sm"
                            style={{ color: "var(--dashboard-muted)", fontSize: 12.5 }}
                          >
                            {project.subtitle}
                          </span>
                        </div>
                      </div>

                      <span
                        className="min-h-7.5 rounded-full inline-flex items-center justify-center type-caption weight-bold"
                        style={{
                          padding: "0 12px",
                          border: `1px solid ${project.statusPalette.border}`,
                          background: project.statusPalette.background,
                          color: project.statusPalette.text,
                          lineHeight: 1,
                          flexShrink: 0,
                          fontSize: 11,
                        }}
                      >
                        {project.statusPalette.label}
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
                      <span>{project.meta}</span>
                      <span
                        style={{
                          marginLeft: "auto",
                          textAlign: "right",
                        }}
                      >
                        {project.timestamp}
                      </span>
                    </div>
                  </Link>

                  {project.deletable ? (
                    <div
                      style={{
                        position: "absolute",
                        top: 12,
                        right: 14,
                      }}
                    >
                      <ProjectActionMenu
                        ariaLabel={`Project actions for ${project.name}`}
                        removing={deletingProjectId === project.id}
                        onRemove={() =>
                          handleDeleteProjectRequest(
                            project.id,
                            project.name,
                            project.deploymentCount,
                            project.databaseDeploymentIds,
                            project.kind,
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
        description={pendingProjectRemoval?.description || ""}
        loading={deletingProjectId != null}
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
