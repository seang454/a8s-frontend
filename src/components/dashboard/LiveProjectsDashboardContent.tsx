"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  Boxes,
  Clock,
  Cloud,
  Cpu,
  Database,
  FolderGit2,
  FolderKanban,
  GitBranch,
  Globe,
  LayoutGrid,
  List,
  Lock,
  Search,
  RefreshCw,
} from "lucide-react";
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
      className="a8s-glass-card grid gap-3 rounded-[24px]"
      style={{
        padding: "20px",
      }}
    >
      <span
        className="a8s-glass-elevated inline-flex items-center justify-center rounded-[14px]"
        style={{
          width: 44,
          height: 44,
          color: "var(--dashboard-accent)",
        }}
      >
        <FolderKanban size={20} />
      </span>
      <div className="grid gap-1.5">
        <h3 style={{ ...typography.bodyStrong, margin: 0, color: "var(--dashboard-text)" }}>
          No projects yet
        </h3>
        <p style={{ ...typography.bodySm, margin: 0, color: "var(--dashboard-muted-strong)" }}>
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
  const [clusterFilter, setClusterFilter] = useState<string>("ALL");
  const [knownClusters, setKnownClusters] = useState<
    Array<{ id: string; agentName: string; name: string; mode: string }>
  >([]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/clusters?includeManaged=true", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (cancelled) return;
        const list = Array.isArray(data)
          ? data
          : Array.isArray(data?.content)
            ? data.content
            : [];
        const mapped = list
          .filter((c: Record<string, unknown>) => typeof c?.id === "string")
          .filter((c: Record<string, unknown>) => {
            const own = String(c.ownershipType || "").toUpperCase();
            const tier = String(c.planTierTag || "").toUpperCase();
            return !(own === "MANAGED" && tier !== "SELL");
          })
          .map((c: Record<string, unknown>) => {
            const id = String(c.id);
            const tier = String(c.planTierTag || "").toUpperCase();
            return {
              id,
              agentName: id.startsWith("cluster-") ? id : `cluster-${id}`,
              name: String(c.name || id),
              mode: tier === "SELL" ? "BOUGHT" : "BYOC",
            };
          });
        setKnownClusters(mapped);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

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
  const showRefreshingChip = isRefreshing && !isLoading && projectCards.length > 0;

  const resolveProjectClusterInfo = (project: LiveWorkspaceProjectListItem) => {
    const rawTarget = (project.targetClusterName || "").trim();
    if (!rawTarget || rawTarget === "a8s-shared-quota") {
      return { key: "PLATFORM_QUOTA", label: "A8S Shared Quota", isShared: true };
    }
    const matched = knownClusters.find(
      (c) => c.agentName === rawTarget || c.id === rawTarget || c.name === rawTarget,
    );
    if (matched) {
      return { key: matched.id, label: matched.name, isShared: false };
    }
    return { key: rawTarget, label: rawTarget.replace(/^cluster-/, "").slice(0, 14), isShared: false };
  };

  const [projectSearch, setProjectSearch] = useState("");
  const [kindFilter, setKindFilter] = useState<"ALL" | "microservices" | "monolith" | "database">("ALL");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const filteredProjectCards = useMemo(() => {
    const query = projectSearch.trim().toLowerCase();
    return projectCards.filter((project) => {
      if (clusterFilter !== "ALL") {
        const info = resolveProjectClusterInfo(project);
        if (info.key !== clusterFilter) return false;
      }
      if (kindFilter !== "ALL") {
        if (kindFilter === "database") {
          if (project.kind !== "database" && project.kind !== "dbcluster") return false;
        } else if (project.kind !== kindFilter) {
          return false;
        }
      }
      if (query) {
        const haystack = [
          project.title,
          project.subtitle,
          project.meta,
          project.branch,
          project.framework,
          project.repoFullName,
          project.namespace,
          project.kind,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }, [projectCards, clusterFilter, kindFilter, projectSearch, knownClusters]);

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
      <WorkspacePageHeader
        title="Project workspace"
        description="Real database deployments, monolith apps, and microservice workspaces in your workspace show up here as soon as they are created."
        actions={
        <>
          <div className="flex flex-wrap items-center gap-2.5">
            {showRefreshingChip ? (
              <DashboardMetricChip label="sync" value="refreshing" />
            ) : null}
            <DashboardMetricChip label="projects" value={isLoading ? "..." : String(projectCards.length)} />
            <DashboardMetricChip label="single database" value={String(totalDatabaseDeployments)} />
            <DashboardMetricChip label="cluster database" value={String(totalDbClusters)} />
            <DashboardMetricChip label="monolith" value={String(totalMonolithApps)} />
            <DashboardMetricChip label="microservice" value={String(totalMicroserviceProjects)} />
          </div>
          <Link
            className="a8s-btn-glass w-full sm:w-auto min-h-10 inline-flex items-center justify-center gap-2 text-sm font-semibold cursor-pointer no-underline shrink-0 rounded-full px-4"
            href="/clusters"
          >
            Connect Cluster
          </Link>
          <Link
            className="a8s-btn-primary w-full sm:w-auto min-h-10 inline-flex items-center justify-center gap-2 text-sm font-semibold cursor-pointer no-underline shrink-0 rounded-full px-4.5"
            href="/project/new"
          >
            Create Project
          </Link>
        </>
        }
      />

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

      {!isLoading && !projectError && projectCards.length === 0 ? <EmptyProjectsState /> : null}

      {!isLoading && !projectError && projectCards.length > 0 ? (
        <section className="grid gap-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="grid gap-1">
              <div className="flex items-center gap-2.5">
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
                  className="a8s-glass-elevated inline-flex h-6 items-center justify-center rounded-full px-2.5 text-[11px] font-bold"
                  style={{ color: "var(--dashboard-text)" }}
                >
                  {filteredProjectCards.length} of {projectCards.length}
                </span>
              </div>
              <span
                className="text-xs"
                style={{
                  color: "var(--dashboard-muted)",
                }}
              >
                Combined from your live database deployments, monolith apps, and microservice workspaces.
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="relative">
                <Search
                  size={13}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
                  style={{ color: "var(--dashboard-muted)" }}
                />
                <input
                  type="text"
                  value={projectSearch}
                  onChange={(e) => setProjectSearch(e.target.value)}
                  placeholder="Search projects, repos, branches..."
                  className="a8s-glass-subcard h-8.5 w-56 rounded-full pl-8 pr-3 text-xs outline-none transition focus:border-primary/50"
                  style={{ color: "var(--dashboard-text)" }}
                />
              </div>

              <div className="a8s-glass-subcard inline-flex items-center gap-0.5 rounded-full p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  title="Card Grid View"
                  className={`inline-flex h-7 w-7 items-center justify-center rounded-full transition cursor-pointer ${
                    viewMode === "grid"
                      ? "bg-primary text-white shadow-xs"
                      : "text-muted hover:text-content"
                  }`}
                >
                  <LayoutGrid size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  title="Compact List View"
                  className={`inline-flex h-7 w-7 items-center justify-center rounded-full transition cursor-pointer ${
                    viewMode === "list"
                      ? "bg-primary text-white shadow-xs"
                      : "text-muted hover:text-content"
                  }`}
                >
                  <List size={13} />
                </button>
              </div>
            </div>
          </div>

          {/* Filter Bar: Architecture Type + Cluster */}
          <div className="flex items-center justify-between gap-2.5 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  { key: "ALL", label: "All Types", count: projectCards.length },
                  { key: "microservices", label: "Microservices", count: totalMicroserviceProjects },
                  { key: "monolith", label: "Monolith", count: totalMonolithApps },
                  { key: "database", label: "Databases", count: totalDatabaseDeployments + totalDbClusters },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setKindFilter(tab.key)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer ${
                    kindFilter === tab.key
                      ? "bg-primary text-white shadow-xs"
                      : "a8s-glass-subcard text-muted hover:text-content"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[10px] font-mono ${
                      kindFilter === tab.key ? "bg-white/20 text-white" : "bg-black/5 dark:bg-white/10"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            {knownClusters.length > 0 ? (
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => setClusterFilter("ALL")}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                    clusterFilter === "ALL"
                      ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                      : "a8s-glass-subcard text-muted hover:text-content"
                  }`}
                >
                  All Clusters
                </button>
                <button
                  type="button"
                  onClick={() => setClusterFilter("PLATFORM_QUOTA")}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                    clusterFilter === "PLATFORM_QUOTA"
                      ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                      : "a8s-glass-subcard text-muted hover:text-content"
                  }`}
                >
                  A8S Shared Quota
                </button>
                {knownClusters.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setClusterFilter(c.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                      clusterFilter === c.id
                        ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                        : "a8s-glass-subcard text-muted hover:text-content"
                    }`}
                  >
                    <Cloud size={11} />
                    {c.name}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div
            className={
              viewMode === "grid"
                ? "grid grid-cols-1 gap-4 md:grid-cols-2"
                : "grid grid-cols-1 gap-2.5"
            }
          >
            {filteredProjectCards.length === 0 ? (
              <div className="a8s-glass-card col-span-full rounded-[22px] p-10 text-center text-xs text-muted">
                No projects match your current filter.{" "}
                <button
                  type="button"
                  onClick={() => {
                    setClusterFilter("ALL");
                    setKindFilter("ALL");
                    setProjectSearch("");
                  }}
                  className="text-primary font-semibold hover:underline cursor-pointer"
                >
                  Reset filters
                </button>
              </div>
            ) : filteredProjectCards.map((project) => {
              const locked = Boolean(project.lockedReason);
              const clusterBadge = resolveProjectClusterInfo(project);
              const relativeAge = project.timestamp.includes("·")
                ? project.timestamp.split("·")[1].trim()
                : project.timestamp;
              const cleanRepoLabel = (project.repoFullName || project.subtitle || "")
                .replace(/^https?:\/\/(www\.)?(github|gitlab)\.com\//i, "")
                .replace(/\.git$/i, "");
              const kindLabel =
                project.kind === "microservices"
                  ? "Microservices"
                  : project.kind === "monolith"
                    ? "Monolith"
                    : project.kind === "dbcluster"
                      ? "DB Cluster"
                      : "Database";
              const kindAccent =
                project.kind === "microservices"
                  ? "bg-sky-500/12 text-sky-600 dark:text-sky-400 border-sky-500/25"
                  : project.kind === "monolith"
                    ? "bg-violet-500/12 text-violet-600 dark:text-violet-400 border-violet-500/25"
                    : "bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/25";

              return (
                <article
                  key={`${project.kind}:${project.id}`}
                  className="a8s-glass-card group/card relative rounded-[22px] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
                  style={{
                    ...(locked
                      ? { borderColor: "color-mix(in srgb, #f59e0b 26%, var(--dashboard-border) 74%)" }
                      : {}),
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
                    className={`block no-underline rounded-[22px] transition-colors hover:bg-[var(--glass-tray-bg)]/40 ${
                      viewMode === "grid" ? "p-5" : "px-5 py-3.5"
                    }`}
                    style={{
                      paddingRight: project.deletable && !locked && viewMode === "list" ? 68 : undefined,
                      cursor: locked ? "not-allowed" : "pointer",
                    }}
                  >
                    {viewMode === "grid" ? (
                      <div className="grid gap-4">
                        {/* Card Header */}
                        <div className="flex items-start justify-between gap-3 pr-9">
                          <div className="flex items-start gap-3 min-w-0">
                            <span
                              className="a8s-glass-elevated inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                            >
                              {project.kind === "database" ? (
                                project.engineLogoSrc ? (
                                  <Image
                                    src={project.engineLogoSrc}
                                    alt={`${project.title} logo`}
                                    width={20}
                                    height={20}
                                    style={{ width: 20, height: 20, objectFit: "contain" }}
                                  />
                                ) : (
                                  <Database size={18} className="text-amber-500" />
                                )
                              ) : project.kind === "microservices" || project.kind === "dbcluster" ? (
                                <Boxes size={18} className="text-sky-500" />
                              ) : (
                                <FolderGit2 size={18} className="text-violet-500" />
                              )}
                            </span>

                            <div className="grid gap-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h2
                                  className="m-0 truncate text-[15px] font-bold tracking-tight"
                                  style={{ color: "var(--dashboard-text)" }}
                                >
                                  {project.title}
                                </h2>
                                <span
                                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap"
                                  style={{
                                    border: `1px solid ${project.statusPalette.border}`,
                                    background: project.statusPalette.background,
                                    color: project.statusPalette.text,
                                  }}
                                >
                                  <span
                                    className="h-1.5 w-1.5 rounded-full"
                                    style={{ background: project.statusPalette.text }}
                                  />
                                  {project.statusPalette.label}
                                </span>
                              </div>

                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span
                                  className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${kindAccent}`}
                                >
                                  {kindLabel}
                                </span>
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                                    clusterBadge.isShared
                                      ? "bg-primary/10 text-primary border-primary/20"
                                      : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                                  }`}
                                >
                                  <Cloud size={10} />
                                  {clusterBadge.label}
                                </span>
                                {project.autoDeployEnabled ? (
                                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                                    <RefreshCw size={9} />
                                    Auto-deploy
                                  </span>
                                ) : null}
                                {locked ? (
                                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/12 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                                    <Lock size={9} />
                                    Locked
                                  </span>
                                ) : null}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Rich Metadata Grid */}
                        <div className="a8s-glass-subcard grid grid-cols-2 gap-x-4 gap-y-2.5 rounded-2xl p-3.5 text-xs">
                          <div className="grid gap-0.5 min-w-0">
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                              {project.kind === "database" || project.kind === "dbcluster"
                                ? "Engine / Scope"
                                : "Repository"}
                            </span>
                            <span
                              className="inline-flex items-center gap-1.5 truncate font-medium"
                              style={{ color: "var(--dashboard-text)" }}
                              title={cleanRepoLabel || project.subtitle}
                            >
                              <FolderGit2 size={12} className="shrink-0 opacity-65" />
                              <span className="truncate">
                                {locked ? project.lockedReason || cleanRepoLabel : cleanRepoLabel || project.subtitle}
                              </span>
                            </span>
                          </div>

                          <div className="grid gap-0.5 min-w-0">
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                              {project.kind === "database" || project.kind === "dbcluster"
                                ? "Namespace"
                                : "Branch"}
                            </span>
                            <span
                              className="inline-flex items-center gap-1.5 truncate font-mono text-[11px] font-medium"
                              style={{ color: "var(--dashboard-text)" }}
                            >
                              <GitBranch size={12} className="shrink-0 opacity-65" />
                              <span className="truncate">
                                {project.branch || project.namespace || "master"}
                              </span>
                            </span>
                          </div>

                          <div className="grid gap-0.5 min-w-0">
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                              Runtime / Stack
                            </span>
                            <span
                              className="inline-flex items-center gap-1.5 truncate font-medium"
                              style={{ color: "var(--dashboard-text)" }}
                            >
                              <Cpu size={12} className="shrink-0 opacity-65" />
                              <span className="truncate">
                                {project.framework || project.engine || kindLabel}
                                {project.appPort ? ` · :${project.appPort}` : ""}
                              </span>
                            </span>
                          </div>

                          <div className="grid gap-0.5 min-w-0">
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                              Endpoint / Provider
                            </span>
                            <span
                              className="inline-flex items-center gap-1.5 truncate font-medium"
                              style={{ color: "var(--dashboard-text)" }}
                            >
                              <Globe size={12} className="shrink-0 opacity-65" />
                              <span className="truncate">
                                {project.deployUrl
                                  ? project.deployUrl.replace(/^https?:\/\//i, "")
                                  : project.repoProvider
                                    ? formatRepoProviderLabel(project.repoProvider)
                                    : project.namespace || "Managed"}
                              </span>
                            </span>
                          </div>
                        </div>

                        {/* Card Footer */}
                        <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px]">
                          <span
                            className="inline-flex items-center gap-1.5"
                            style={{ color: "var(--dashboard-muted)" }}
                          >
                            <Clock size={12} />
                            Updated {relativeAge}
                          </span>
                          <span className="inline-flex items-center gap-1 font-semibold text-primary transition-transform group-hover/card:translate-x-0.5">
                            Open workspace
                            <ArrowUpRight size={13} />
                          </span>
                        </div>
                      </div>
                    ) : (
                      /* Compact List View */
                      <div className="flex items-center justify-between gap-4 flex-wrap">
                        <div className="flex items-center gap-3.5 min-w-0 flex-1">
                          <span className="a8s-glass-elevated inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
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
                                <Database size={16} className="text-amber-500" />
                              )
                            ) : project.kind === "microservices" || project.kind === "dbcluster" ? (
                              <Boxes size={16} className="text-sky-500" />
                            ) : (
                              <FolderGit2 size={16} className="text-violet-500" />
                            )}
                          </span>

                          <div className="grid gap-1 min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h2
                                className="m-0 truncate text-sm font-bold"
                                style={{ color: "var(--dashboard-text)" }}
                              >
                                {project.title}
                              </h2>
                              <span
                                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${kindAccent}`}
                              >
                                {kindLabel}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                                  clusterBadge.isShared
                                    ? "bg-primary/10 text-primary border-primary/20"
                                    : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                                }`}
                              >
                                <Cloud size={10} />
                                {clusterBadge.label}
                              </span>
                            </div>

                            <div className="flex items-center gap-3 flex-wrap text-xs text-muted">
                              <span className="inline-flex items-center gap-1 truncate max-w-[260px]">
                                <FolderGit2 size={11} />
                                {cleanRepoLabel || project.subtitle}
                              </span>
                              {project.branch ? (
                                <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                                  <GitBranch size={11} />
                                  {project.branch}
                                </span>
                              ) : null}
                              {project.framework ? (
                                <span className="inline-flex items-center gap-1">
                                  <Cpu size={11} />
                                  {project.framework}
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="hidden md:inline-flex items-center gap-1 text-xs text-muted">
                            <Clock size={11} />
                            {relativeAge}
                          </span>
                          <span
                            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap"
                            style={{
                              border: `1px solid ${project.statusPalette.border}`,
                              background: project.statusPalette.background,
                              color: project.statusPalette.text,
                            }}
                          >
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ background: project.statusPalette.text }}
                            />
                            {project.statusPalette.label}
                          </span>
                        </div>
                      </div>
                    )}
                  </Link>

                  {project.deletable && !locked ? (
                    <div
                      style={{
                        position: "absolute",
                        right: 14,
                        top: viewMode === "grid" ? 16 : "50%",
                        transform: viewMode === "grid" ? undefined : "translateY(-50%)",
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
