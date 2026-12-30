"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Boxes,
  Database,
  FolderGit2,
  FolderKanban,
  LayoutGrid,
  List,
  Lock,
  Search,
  RefreshCw,
} from "lucide-react";
import { MicroserviceJenkinsStatusBridge } from "@/components/projects/MicroserviceJenkinsStatusBridge";
import { ProjectActionMenu } from "@/components/projects/ProjectActionMenu";
import { ProjectRemovalConfirmModal } from "@/components/projects/ProjectRemovalConfirmModal";
import { removeProjectFromCachedProjects, useProjects } from "@/hooks/use-projects";
import useSWR, { mutate as refresh } from "swr";
import { toast } from "sonner";
import { PROJECT_REMOVALS_KEY, ProjectRemovals } from "@/components/dashboard/ProjectRemovals";
import { fetchJson, resolveAppStatus, type AppRuntimeState } from "@/lib/app-runtime";
import { WorkspaceErrorState } from "@/components/projects/workspace/ProjectWorkspaceShared";
import { useWorkspaceEntitlements } from "@/hooks/use-workspace-entitlements";
import {
  APP_KEPT,
  deleteLiveApplicationProject,
  getLiveMonolithProjectStatusPalette,
} from "@/lib/live-project-client";
import {
  resolveStoredMicroserviceDisplayStatus,
  subscribeMicroserviceStatusChanges,
} from "@/lib/microservice-jenkins-context";
import { deleteClusterDeployment } from "@/lib/cluster-deployment-client";
import { DELETE_CLUSTER_NOTE, DELETE_DATABASE_NOTE } from "@/lib/database-disks";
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

import type { LiveProjectListItemRecord } from "@/types/live-project";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { SegmentedControl } from "@/components/ui/segmented-control";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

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
    case "zip":
      return "ZIP";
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
  const { t } = useDashboardI18n();
  return (
    <EmptyState
      framed
      icon={FolderKanban}
      title={t("No projects yet")}
      description={t("Your live database deployments, monolith apps, and microservice workspaces appear here as soon as they are created.")}
      action={
        <Link
          className="a8s-btn-primary h-9 px-4 text-[13px] no-underline"
          href="/project/new"
        >
          {t("Create Project")}
        </Link>
      }
    />
  );
}

// Helper for deletion logic (similar to what was in the thunk)
async function performProjectDeletion(project: LiveProjectListItemRecord) {
  if (project.kind === "dbcluster") {
    return await deleteClusterDeployment(project.id, project.namespace || "default", {
      deleteData: true,
    });
  } else if (project.kind === "monolith" || project.kind === "microservices") {
    const result = await deleteLiveApplicationProject(project.id);
    return { ok: result.ok, message: result.message, appKept: result.data?.appKept };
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
  const { t } = useDashboardI18n();
  const {
    projects,
    isLoading,
    isRefreshing,
    error: loadError,
    mutate,
  } = useProjects();
  // Apart from the projects, because clusters answer more slowly
  const { data: appStates } = useSWR<Record<string, AppRuntimeState>>("/api/projects/runtime-states", fetchJson, {
    refreshInterval: 30000,
    shouldRetryOnError: false,
  });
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
        statusPalette: getLiveMonolithProjectStatusPalette(
          resolveAppStatus(project.status, appStates?.[project.id], project.updatedAt),
        ),
        engineLogoSrc: null,
        lockedReason,
      };
    }),
  [appStates, entitlements, projects]);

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
        if ("appKept" in res && res.appKept) {
          toast.info(t(APP_KEPT));
        }
        void refresh(PROJECT_REMOVALS_KEY);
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
    <section className="grid w-full min-w-0 grid-cols-1 gap-5">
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
      <PageHeader
        title={t("Project workspace")}
        description={t("Every app, microservice workspace and database running in this workspace.")}
        meta={
          showRefreshingChip ? (
            <span role="status" className="inline-flex items-center gap-1.5 text-[13px] text-muted">
              <RefreshCw size={13} className="animate-spin" />
              {t("Refreshing")}
            </span>
          ) : null
        }
        actions={
          <>
            <Link className="a8s-btn-glass h-9 px-4 text-[13px] no-underline" href="/clusters">
              {t("Connect Cluster")}
            </Link>
            <Link className="a8s-btn-primary h-9 px-4 text-[13px] no-underline" href="/project/new">
              {t("Create Project")}
            </Link>
          </>
        }
      />

      {projectError ? (
        <WorkspaceErrorState
          title={t("Could not load projects")}
          message={projectError}
          onRetry={() => void mutate()}
        />
      ) : null}

      {isLoading && !projectError ? (
        <div
          role="status"
          aria-label={t("Loading projects")}
          className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2"
        >
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="a8s-glass-card grid gap-4 rounded-2xl p-5">
              <div className="flex items-center gap-3">
                <Skeleton className="h-10 w-10 shrink-0 rounded-xl" />
                <div className="grid flex-1 gap-2">
                  <Skeleton className="h-4 w-2/5" />
                  <Skeleton className="h-3.5 w-3/5" />
                </div>
              </div>
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-3.5 w-1/3" />
            </div>
          ))}
        </div>
      ) : null}

      <ProjectRemovals />

      {!isLoading && !projectError && projectCards.length === 0 ? <EmptyProjectsState /> : null}

      {projectCards.length > 0 ? (
        <section className="grid min-w-0 grid-cols-1 gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <SegmentedControl
              label={t("Project type")}
              value={kindFilter}
              onChange={setKindFilter}
              options={[
                { value: "ALL", label: t("All Types"), count: projectCards.length },
                { value: "microservices", label: t("Microservices"), count: totalMicroserviceProjects },
                { value: "monolith", label: t("Monolith"), count: totalMonolithApps },
                { value: "database", label: t("Databases"), count: totalDatabaseDeployments + totalDbClusters },
              ]}
            />

            <div className="flex w-full min-w-0 flex-wrap items-center gap-2.5 sm:ml-auto sm:w-auto">
              <label className="relative min-w-0 basis-full sm:w-64 sm:basis-auto">
                <span className="sr-only">{t("Search projects, repos, branches...")}</span>
                <Search
                  size={14}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                />
                <input
                  type="search"
                  value={projectSearch}
                  onChange={(e) => setProjectSearch(e.target.value)}
                  placeholder={t("Search projects")}
                  className="a8s-form-input h-9 min-h-0 py-0 pl-9"
                />
              </label>

              {knownClusters.length > 0 ? (
                <Select value={clusterFilter} onValueChange={setClusterFilter}>
                  <SelectTrigger aria-label={t("Cluster")} className="max-w-52 pl-4">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">{t("All Clusters")}</SelectItem>
                    <SelectItem value="PLATFORM_QUOTA">A8S Shared Quota</SelectItem>
                    {knownClusters.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : null}

              <SegmentedControl
                label={t("Layout")}
                value={viewMode}
                onChange={setViewMode}
                options={[
                  { value: "grid", label: <><LayoutGrid size={14} /><span className="sr-only">{t("Card Grid View")}</span></> },
                  { value: "list", label: <><List size={14} /><span className="sr-only">{t("Compact List View")}</span></> },
                ]}
                className="[&_button]:px-2.5"
              />
            </div>
          </div>

          <div
            className={
              viewMode === "grid"
                ? "a8s-stagger grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2"
                : "a8s-stagger grid grid-cols-1 gap-2.5"
            }
          >
            {filteredProjectCards.length === 0 ? (
              <EmptyState
                framed
                className="col-span-full"
                icon={Search}
                title={t("No projects match your current filter.")}
                action={
                  <button
                    type="button"
                    onClick={() => {
                      setClusterFilter("ALL");
                      setKindFilter("ALL");
                      setProjectSearch("");
                    }}
                    className="a8s-btn-glass h-9 px-4 text-[13px]"
                  >
                    {t("Reset filters")}
                  </button>
                }
              />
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
              const source = locked
                ? t(project.lockedReason) || t(cleanRepoLabel)
                : t(cleanRepoLabel) || t(project.subtitle);
              const isDatabase = project.kind === "database" || project.kind === "dbcluster";
              const mark = (
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-(--app-surface-strong) text-soft">
                  {project.kind === "database" && project.engineLogoSrc ? (
                    <Image
                      src={project.engineLogoSrc}
                      alt=""
                      width={20}
                      height={20}
                      style={{ width: 20, height: 20, objectFit: "contain" }}
                    />
                  ) : project.kind === "database" ? (
                    <Database size={18} strokeWidth={1.75} />
                  ) : project.kind === "microservices" || project.kind === "dbcluster" ? (
                    <Boxes size={18} strokeWidth={1.75} />
                  ) : (
                    <FolderGit2 size={18} strokeWidth={1.75} />
                  )}
                </span>
              );
              const status = (
                <span
                  className="inline-flex shrink-0 items-center gap-1.5 text-[13px] font-medium"
                  style={{ color: project.statusPalette.text }}
                >
                  {locked ? (
                    <Lock size={12} />
                  ) : (
                    <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
                  )}
                  {locked ? t("Locked") : t(project.statusPalette.label)}
                </span>
              );
              const facts = [
                { label: t("Type"), value: t(kindLabel) },
                {
                  label: isDatabase ? "Namespace" : "Branch",
                  value: project.branch || project.namespace || "master",
                },
                {
                  label: "Runtime",
                  value: `${project.framework || project.engine || t(kindLabel)}${project.appPort ? ` · :${project.appPort}` : ""}`,
                },
                { label: t("Cluster"), value: t(clusterBadge.label) },
              ];

              return (
                <article
                  key={`${project.kind}:${project.id}`}
                  className="a8s-glass-card a8s-card-hover group/card rounded-2xl"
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
                    className={`block rounded-2xl no-underline ${
                      viewMode === "grid" ? "p-5" : "px-5 py-3.5"
                    }`}
                    style={{
                      paddingRight: project.deletable && !locked && viewMode === "list" ? 68 : undefined,
                      cursor: locked ? "not-allowed" : "pointer",
                    }}
                  >
                    {viewMode === "grid" ? (
                      <div className="grid grid-cols-1 gap-4">
                        <div className="flex min-w-0 items-center gap-3.5 pr-10">
                          {mark}
                          <div className="min-w-0">
                            <h3 className="m-0 truncate text-[15px] font-semibold text-content">
                              {project.title}
                            </h3>
                            <p className="m-0 mt-0.5 truncate text-[13px] text-muted" title={source}>
                              {project.deployUrl
                                ? project.deployUrl.replace(/^https?:\/\//i, "")
                                : source}
                            </p>
                          </div>
                        </div>

                        <dl className="m-0 grid grid-cols-2 gap-x-5 gap-y-3 border-t border-(--app-border) pt-4 xl:grid-cols-[1fr_0.7fr_1.25fr_1.3fr]">
                          {facts.map((fact) => (
                            <div key={fact.label} className="min-w-0">
                              <dt className="text-xs text-muted">{fact.label}</dt>
                              <dd
                                className="m-0 mt-0.5 truncate text-[13px] font-medium text-content"
                                title={fact.value}
                              >
                                {fact.value}
                              </dd>
                            </div>
                          ))}
                        </dl>

                        <div className="flex items-center justify-between gap-3 text-[13px] text-muted">
                          <span className="flex min-w-0 items-center gap-3">
                            {status}
                            {project.autoDeployEnabled ? (
                              <span className="truncate">{t("Auto-deploy")}</span>
                            ) : null}
                          </span>
                          <span className="shrink-0 tabular-nums">
                            {t("Updated")} {t(relativeAge)}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-2 lg:grid-cols-[minmax(0,2.4fr)_minmax(0,1fr)_minmax(0,1.2fr)_120px_110px]">
                        <div className="flex min-w-0 items-center gap-3.5">
                          {mark}
                          <div className="min-w-0">
                            <h3 className="m-0 truncate text-sm font-semibold text-content">
                              {project.title}
                            </h3>
                            <p className="m-0 mt-0.5 truncate text-[13px] text-muted">{source}</p>
                          </div>
                        </div>
                        <span className="hidden truncate text-[13px] text-soft lg:block">{t(kindLabel)}</span>
                        <span className="hidden truncate text-[13px] text-soft lg:block">{t(clusterBadge.label)}</span>
                        {status}
                        <span className="hidden truncate text-right text-[13px] tabular-nums text-muted lg:block">
                          {t(relativeAge)}
                        </span>
                      </div>
                    )}
                  </Link>

                  {project.deletable && !locked ? (
                    <div
                      style={{
                        position: "absolute",
                        right: 16,
                        top: viewMode === "grid" ? 22 : "50%",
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
        description={
          pendingProjectRemoval?.kind === "database"
            ? t(DELETE_DATABASE_NOTE)
            : pendingProjectRemoval?.kind === "dbcluster"
              ? t(DELETE_CLUSTER_NOTE)
              : pendingProjectRemoval?.description
        }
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
