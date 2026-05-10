"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Boxes,
  Check,
  CheckCircle2,
  Database,
  FolderGit2,
  Globe2,
  Search,
  Server,
  Trash2,
} from "lucide-react";
import { RouteLoader } from "@/components/loading/RouteLoader";
import { DeploymentRemovalConfirmModal } from "@/components/deployments/LiveDeploymentDetail/DeploymentRemovalConfirmModal";
import { ProjectRemovalConfirmModal } from "@/components/projects/ProjectRemovalConfirmModal";
import { useProjects } from "@/hooks/use-projects";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import { deleteClusterDeployment } from "@/lib/cluster-deployment-client";
import { deleteDatabaseDeploymentById } from "@/lib/database-deployment-client";
import {
  formatDeploymentAge,
} from "@/lib/database-deployment-ui";
import {
  deleteLiveMicroserviceDeploymentHistory,
  deleteLiveMonolithRelease,
  deleteLiveApplicationProject,
  fetchLiveMicroserviceDeploymentHistory,
  fetchLiveMonolithProjectDetail,
} from "@/lib/live-project-client";
import {
  deleteDatabaseProjectDeployments,
  loadDatabaseDeployments,
} from "@/store/slices/database-deployments-slice";
import {
  selectDatabaseDeployments,
  selectDatabaseDeploymentsError,
  selectDatabaseDeploymentsLoading,
} from "@/store/selectors/database-deployments-selectors";
import { borderRadius } from "@/styles/border";
import { fontWeights, typography } from "@/styles/typography";
import { DeploymentActionMenu } from "./DeploymentActionMenu";
import { FilterDropdown } from "./FilterDropdown";
import { DeploymentKindFilter, DeploymentListItem, OpenFilter, PendingDeploymentRemoval, PendingProjectRemoval, StatusFilter } from "@/types/live-deployment";
import { KIND_FILTER_OPTIONS, STATUS_FILTER_OPTIONS } from "@/data/deployments/live-deployment-data";
import { buildDatabaseHistoryItem, buildDeploymentListItem, buildMicroserviceSnapshotHistoryItem, buildMonolithReleaseHistoryItem } from "@/lib/live-deployment/builder";

function EmptyDeploymentsState() {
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
        <Server size={20} />
      </span>
      <div className="grid gap-1.5">
        <h3
          style={{
            ...typography.bodyStrong,
            margin: 0,
            color: "var(--dashboard-text)",
          }}
        >
          No deployments yet
        </h3>
        <p
          style={{
            ...typography.bodySm,
            margin: 0,
            color: "var(--dashboard-muted)",
          }}
        >
          Live database, monolith, microservice, and cluster deployments will
          appear here once projects are provisioned.
        </p>
      </div>
      <div>
        <Link
          href="/project/new"
          className="inline-flex min-h-11 items-center justify-center gap-2 no-underline"
          style={{
            padding: "0 16px",
            borderRadius: borderRadius.lg,
            color: "#fff7ed",
            backgroundImage:
              "linear-gradient(135deg, var(--primary), var(--secondary))",
            ...typography.button,
          }}
        >
          Create your first project
        </Link>
      </div>
    </div>
  );
}


function iconForDeployment(item: DeploymentListItem) {
  if (item.iconLogoSrc) {
    return (
      <Image
        src={item.iconLogoSrc}
        alt={`${item.title} logo`}
        width={18}
        height={18}
        style={{ width: 18, height: 18, objectFit: "contain" }}
      />
    );
  }

  if (item.iconType === "microservices") {
    return <Boxes size={16} color="var(--dashboard-muted)" />;
  }

  if (item.iconType === "monolith") {
    return <FolderGit2 size={16} color="var(--dashboard-muted)" />;
  }

  return <Database size={16} color="var(--dashboard-muted)" />;
}


function SummaryPill({ label, value }: { label: string; value: string }) {
  return (
    <span
      className="inline-flex items-center justify-center gap-1.5 min-h-7 rounded-full type-body-sm"
      style={{
        padding: "0 10px",
        border: "1px solid var(--dashboard-border)",
        background: "var(--dashboard-panel)",
        color: "var(--dashboard-muted-strong)",
        lineHeight: 1,
      }}
    >
      <strong
        className="weight-bold"
        style={{
          color: "var(--dashboard-text)",
        }}
      >
        {value}
      </strong>
      {label}
    </span>
  );
}

function NoMatchState() {
  return (
    <div
      className="grid gap-1.5 rounded-lg"
      style={{
        padding: "28px 18px",
        border: "1px solid var(--dashboard-border)",
        background:
          "linear-gradient(180deg, var(--dashboard-panel) 0%, var(--dashboard-panel-soft) 100%)",
        boxShadow:
          "0 4px 12px color-mix(in srgb, var(--dashboard-shadow) 42%, transparent)",
      }}
    >
      <strong
        className="type-body-strong"
        style={{
          color: "var(--dashboard-text)",
        }}
      >
        No deployments match the current filters.
      </strong>
      <p
        className="type-body-sm m-0"
        style={{
          color: "var(--dashboard-muted)",
        }}
      >
        Try widening the status filter or clearing the search term.
      </p>
    </div>
  );
}

function shouldSuppressHistoryFailure(status: string) {
  const normalized = status.trim().toUpperCase();

  return (
    normalized === "BUILDING" ||
    normalized === "DEPLOYING" ||
    normalized === "QUEUED" ||
    normalized === "PENDING" ||
    normalized === "FAILED" ||
    normalized === "ERROR"
  );
}

export function LiveDeploymentsPageContent() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { projects, isLoading, error: loadError, mutate } = useProjects();
  const databaseDeployments = useAppSelector(selectDatabaseDeployments);
  const databaseLoading = useAppSelector(selectDatabaseDeploymentsLoading);
  const databaseLoadError = useAppSelector(selectDatabaseDeploymentsError);
  const filtersRef = useRef<HTMLDivElement | null>(null);

  const [actionError, setActionError] = useState<string | null>(null);
  const [deletingProjectId, setDeletingProjectId] = useState<string | null>(
    null,
  );
  const [pendingDeploymentRemoval, setPendingDeploymentRemoval] =
    useState<PendingDeploymentRemoval | null>(null);
  const [pendingProjectRemoval, setPendingProjectRemoval] =
    useState<PendingProjectRemoval | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedKind, setSelectedKind] = useState<DeploymentKindFilter>("all");
  const [selectedStatus, setSelectedStatus] = useState<StatusFilter>("all");
  const [openFilter, setOpenFilter] = useState<OpenFilter>(null);
  const [historyRows, setHistoryRows] = useState<DeploymentListItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [historyHydrated, setHistoryHydrated] = useState(false);
  const [historyReloadToken, setHistoryReloadToken] = useState(0);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      const target = event.target;

      if (!(target instanceof Node)) {
        return;
      }

      if (!filtersRef.current?.contains(target)) {
        setOpenFilter(null);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  useEffect(() => {
    void dispatch(loadDatabaseDeployments());
  }, [dispatch]);

  useEffect(() => {
    const appProjects = projects.filter(
      (project) =>
        project.kind === "monolith" || project.kind === "microservices",
    );

    let cancelled = false;

    async function loadHistory() {
      await Promise.resolve();

      if (appProjects.length === 0) {
        setHistoryRows([]);
        setHistoryError(null);
        setHistoryLoading(false);
        setHistoryHydrated(true);
        return;
      }

      setHistoryLoading(true);
      setHistoryError(null);
      setHistoryHydrated(false);

      const results = await Promise.allSettled(
        appProjects.map(async (project) => {
          if (project.kind === "monolith") {
            const result = await fetchLiveMonolithProjectDetail(project.id);
            return {
              project,
              result,
              type: "monolith" as const,
            };
          }

          const result = await fetchLiveMicroserviceDeploymentHistory(
            project.id,
          );
          return {
            project,
            result,
            type: "microservices" as const,
          };
        }),
      );

      if (cancelled) {
        return;
      }

      const nextRows: DeploymentListItem[] = [];
      let hadError = false;

      for (const settled of results) {
        if (settled.status !== "fulfilled") {
          hadError = true;
          continue;
        }

        const { project, result, type } = settled.value;
        if (!result.ok || !result.data) {
          if (!shouldSuppressHistoryFailure(project.status)) {
            hadError = true;
          }
          continue;
        }

        if (type === "monolith") {
          for (const release of result.data.releases) {
            nextRows.push(buildMonolithReleaseHistoryItem(project, release));
          }
          continue;
        }

        for (const snapshot of result.data.history) {
          nextRows.push(
            buildMicroserviceSnapshotHistoryItem(project, snapshot),
          );
        }
      }

      setHistoryRows(nextRows);
      setHistoryError(
        hadError
          ? "Some application deployment history could not be loaded yet."
          : null,
      );
      setHistoryLoading(false);
      setHistoryHydrated(true);
    }

    void loadHistory();

    return () => {
      cancelled = true;
    };
  }, [projects, historyReloadToken]);

  const deploymentItems = useMemo(() => {
    const databaseProjectByName = new Map(
      projects
        .filter((project) => project.kind === "database")
        .map((project) => [project.name.trim().toLowerCase(), project]),
    );

    const baseRows = projects
      .filter((project) => project.kind === "dbcluster")
      .map(buildDeploymentListItem);

    const databaseRows = databaseDeployments.map((deployment) =>
      buildDatabaseHistoryItem(
        deployment,
        databaseProjectByName.get(
          deployment.projectName.trim().toLowerCase(),
        ) || null,
      ),
    );

    const projectsWithHistory = new Set<string>(
      [...databaseRows, ...historyRows].map((item) => item.project.id),
    );

    const fallbackCurrentRows = projects
      .filter((project) => {
        if (project.kind === "dbcluster") {
          return true;
        }

        if (
          !historyHydrated &&
          (project.kind === "monolith" || project.kind === "microservices")
        ) {
          return false;
        }

        return !projectsWithHistory.has(project.id);
      })
      .map(buildDeploymentListItem);

    return [
      ...databaseRows,
      ...historyRows,
      ...baseRows,
      ...fallbackCurrentRows,
    ]
      .filter((item, index, items) => {
        return (
          items.findIndex((candidate) => candidate.id === item.id) === index
        );
      })
      .sort(
        (left, right) =>
          new Date(right.projectUpdatedAt).getTime() -
          new Date(left.projectUpdatedAt).getTime(),
      );
  }, [databaseDeployments, historyHydrated, historyRows, projects]);

  const filteredItems = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return deploymentItems.filter((item) => {
      if (selectedKind !== "all" && item.kind !== selectedKind) {
        return false;
      }

      if (selectedStatus !== "all" && item.statusGroup !== selectedStatus) {
        return false;
      }

      if (!normalizedQuery) {
        return true;
      }

      const haystack = [
        item.title,
        item.subtitle,
        item.kindLabel,
        item.meta,
        item.runtimeLabel,
        item.project.branch,
        item.project.framework,
        item.project.namespace,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(normalizedQuery);
    });
  }, [deploymentItems, searchQuery, selectedKind, selectedStatus]);

  const totalDeploymentUnits = deploymentItems.length;

  const readyCount = useMemo(
    () => filteredItems.filter((item) => item.statusGroup === "ready").length,
    [filteredItems],
  );

  const activeCount = useMemo(
    () =>
      filteredItems.filter((item) => item.statusGroup === "building").length,
    [filteredItems],
  );

  const failedCount = useMemo(
    () => filteredItems.filter((item) => item.statusGroup === "failed").length,
    [filteredItems],
  );

  const handleDeleteItemRequest = (item: DeploymentListItem) => {
    if (!item.deleteAction) {
      return;
    }

    setPendingDeploymentRemoval({ item });
  };

  const handleRemoveProjectRequest = (item: DeploymentListItem) => {
    if (!item.removeAction) {
      return;
    }

    setPendingProjectRemoval({ item });
  };

  const handleDeleteDeploymentConfirm = async () => {
    if (!pendingDeploymentRemoval) {
      return;
    }

    const { item } = pendingDeploymentRemoval;
    const deleteAction = item.deleteAction;
    if (!deleteAction) {
      setPendingDeploymentRemoval(null);
      return;
    }

    setDeletingProjectId(item.id);
    setActionError(null);

    let result:
      | { ok: true; message: null | string }
      | { ok: false; message: null | string };

    switch (deleteAction.kind) {
      case "databaseDeployment": {
        const deleteResult = await deleteDatabaseDeploymentById(
          deleteAction.deploymentId,
        );
        result = {
          ok: deleteResult.ok,
          message: deleteResult.message,
        };
        break;
      }
      case "monolithRelease": {
        const deleteResult = await deleteLiveMonolithRelease(
          deleteAction.projectId,
          deleteAction.releaseId,
        );
        result = {
          ok: deleteResult.ok,
          message: deleteResult.message,
        };
        break;
      }
      case "microserviceHistory": {
        const deleteResult = await deleteLiveMicroserviceDeploymentHistory(
          deleteAction.projectId,
          deleteAction.snapshotId,
        );
        result = {
          ok: deleteResult.ok,
          message: deleteResult.message,
        };
        break;
      }
    }

    if (!result.ok) {
      setActionError(result.message || "Could not remove the deployment.");
      setDeletingProjectId(null);
      return;
    }

    if (
      deleteAction.kind === "monolithRelease" ||
      deleteAction.kind === "microserviceHistory"
    ) {
      setHistoryRows((current) => current.filter((row) => row.id !== item.id));
      setHistoryReloadToken((current) => current + 1);
    }

    await mutate();
    await dispatch(loadDatabaseDeployments());
    setPendingDeploymentRemoval(null);
    setDeletingProjectId(null);
  };

  const handleRemoveProjectConfirm = async () => {
    if (!pendingProjectRemoval) {
      return;
    }

    const { item } = pendingProjectRemoval;
    const removeAction = item.removeAction;
    if (!removeAction) {
      setPendingProjectRemoval(null);
      return;
    }

    setDeletingProjectId(item.id);
    setActionError(null);

    let result:
      | { ok: true; message: null | string }
      | { ok: false; message: null | string };

    switch (removeAction.kind) {
      case "databaseProject": {
        const deleteResult = await dispatch(
          deleteDatabaseProjectDeployments(removeAction.deploymentIds),
        );
        result = {
          ok: deleteResult.ok,
          message: deleteResult.message,
        };
        break;
      }
      case "dbcluster": {
        const deleteResult = await deleteClusterDeployment(
          removeAction.projectId,
          removeAction.namespace || "default",
        );
        result = {
          ok: deleteResult.ok,
          message: deleteResult.message,
        };
        break;
      }
      case "applicationProject": {
        const deleteResult = await deleteLiveApplicationProject(
          removeAction.projectId,
        );
        result = {
          ok: deleteResult.ok,
          message: deleteResult.message,
        };
        break;
      }
    }

    if (!result.ok) {
      setActionError(result.message || "Could not remove the project.");
      setDeletingProjectId(null);
      return;
    }

    await mutate();
    await dispatch(loadDatabaseDeployments());
    setPendingProjectRemoval(null);
    setDeletingProjectId(null);
  };

  const pageError = actionError || loadError || databaseLoadError;

  if (
    (isLoading || databaseLoading || historyLoading) &&
    deploymentItems.length === 0 &&
    !pageError
  ) {
    return (
      <RouteLoader
        title="deployments"
        description="Preparing your live deployment history."
      />
    );
  }

  return (
    <section className="grid gap-4 w-full">
      <div className="grid gap-2">
        <h2
          className="type-body-strong m-0"
          style={{
            color: "var(--dashboard-text)",
            fontSize: 22,
          }}
        >
          Deployments
        </h2>
        <p
          className="type-body-sm m-0"
          style={{
            color: "var(--dashboard-muted)",
          }}
        >
          Track every live rollout across database, monolith, microservice, and
          cluster projects in one place.
        </p>
      </div>

      <div
        className="grid gap-3"
        style={{
          padding: "16px",
          borderRadius: borderRadius.xl,
          border: "1px solid var(--dashboard-border)",
          background:
            "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 97%, white 3%) 0%, var(--dashboard-panel-soft) 100%)",
          boxShadow:
            "0 4px 12px color-mix(in srgb, var(--dashboard-shadow) 36%, transparent)",
        }}
      >
        <div
          className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1.5fr)_minmax(180px,0.7fr)_minmax(180px,0.7fr)]"
          ref={filtersRef}
        >
          <div
            className="flex items-center gap-2"
            style={{
              minHeight: 44,
              padding: "0 14px",
              borderRadius: borderRadius.lg,
              border: "1px solid var(--dashboard-border)",
              background: "var(--dashboard-panel)",
            }}
          >
            <Search size={16} color="var(--dashboard-muted)" />
            <input
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search deployments, projects, branches, runtimes..."
              style={{
                width: "100%",
                border: "none",
                outline: "none",
                background: "transparent",
                color: "var(--dashboard-text)",
                ...typography.bodySm,
              }}
            />
          </div>

          <FilterDropdown
            id="kind"
            icon={Globe2}
            value={
              KIND_FILTER_OPTIONS.find(
                (option) => option.value === selectedKind,
              )?.label || "All types"
            }
            isOpen={openFilter === "kind"}
            onToggle={(id) =>
              setOpenFilter((current) => (current === id ? null : id))
            }
          >
            <div className="grid gap-1.5">
              {KIND_FILTER_OPTIONS.map((option) => {
                const isActive = selectedKind === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => {
                      setSelectedKind(option.value);
                      setOpenFilter(null);
                    }}
                    className="min-h-9.5 rounded-3 flex items-center justify-between gap-3 cursor-pointer type-body-sm rounded-md"
                    style={{
                      padding: "0 12px",
                      border: "1px solid var(--dashboard-border)",
                      background: isActive
                        ? "var(--dashboard-accent-soft)"
                        : "var(--dashboard-panel)",
                      color: isActive
                        ? "var(--dashboard-accent)"
                        : "var(--dashboard-text)",
                      fontWeight: isActive
                        ? fontWeights.bold
                        : fontWeights.medium,
                    }}
                  >
                    {option.label}
                    {isActive ? <Check size={15} /> : null}
                  </button>
                );
              })}
            </div>
          </FilterDropdown>

          <FilterDropdown
            id="status"
            icon={CheckCircle2}
            value={
              STATUS_FILTER_OPTIONS.find(
                (option) => option.value === selectedStatus,
              )?.label || "All statuses"
            }
            badge={`${filteredItems.length}/${deploymentItems.length}`}
            isOpen={openFilter === "status"}
            onToggle={(id) =>
              setOpenFilter((current) => (current === id ? null : id))
            }
          >
            <div className="grid gap-1.5">
              {STATUS_FILTER_OPTIONS.map((option) => {
                const isActive = selectedStatus === option.value;
                const matchCount =
                  option.value === "all"
                    ? deploymentItems.length
                    : deploymentItems.filter(
                        (item) => item.statusGroup === option.value,
                      ).length;

                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => {
                      setSelectedStatus(option.value);
                      setOpenFilter(null);
                    }}
                    className="min-h-9.5 rounded-3 flex items-center justify-between gap-3 cursor-pointer type-body-sm rounded-md"
                    style={{
                      padding: "0 12px",
                      border: "1px solid var(--dashboard-border)",
                      background: isActive
                        ? "var(--dashboard-accent-soft)"
                        : "var(--dashboard-panel)",
                      color: isActive
                        ? "var(--dashboard-accent)"
                        : "var(--dashboard-text)",
                      fontWeight: isActive
                        ? fontWeights.bold
                        : fontWeights.medium,
                    }}
                  >
                    <span>{option.label}</span>
                    <span className="inline-flex items-center gap-2">
                      <span
                        style={{
                          color: isActive
                            ? "var(--dashboard-accent)"
                            : "var(--dashboard-muted)",
                        }}
                      >
                        {matchCount}
                      </span>
                      {isActive ? <Check size={15} /> : null}
                    </span>
                  </button>
                );
              })}
            </div>
          </FilterDropdown>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <SummaryPill label="projects" value={String(projects.length)} />
          <SummaryPill
            label="deployment units"
            value={String(totalDeploymentUnits)}
          />
          <SummaryPill label="visible" value={String(filteredItems.length)} />
          <SummaryPill label="ready" value={String(readyCount)} />
          <SummaryPill label="active" value={String(activeCount)} />
          <SummaryPill label="failed" value={String(failedCount)} />
        </div>
      </div>

      {pageError ? (
        <div
          className="rounded-xl border border-(--dashboard-border)"
          style={{
            padding: "18px",
            background:
              "linear-gradient(180deg, color-mix(in srgb, #ef4444 10%, var(--dashboard-panel) 90%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 92%, transparent) 100%)",
            color: "var(--dashboard-text)",
          }}
        >
          <strong style={{ display: "block", marginBottom: 6 }}>
            Could not load deployments
          </strong>
          <span style={{ color: "var(--dashboard-muted)" }}>{pageError}</span>
        </div>
      ) : null}

      {!pageError && historyError ? (
        <div
          className="rounded-xl border border-(--dashboard-border)"
          style={{
            padding: "14px 16px",
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 98%, white 2%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 96%, transparent) 100%)",
            color: "var(--dashboard-text)",
          }}
        >
          <span style={{ color: "var(--dashboard-muted)" }}>{historyError}</span>
        </div>
      ) : null}

      {!isLoading && !pageError && deploymentItems.length === 0 ? (
        <EmptyDeploymentsState />
      ) : null}

      {!isLoading && !pageError && deploymentItems.length > 0 ? (
        <div
          style={{
            borderRadius: borderRadius.xl,
            border: "1px solid var(--dashboard-border)",
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 97%, white 3%) 0%, var(--dashboard-panel-soft) 100%)",
            overflow: "visible",
          }}
        >
          <div
            className="hidden lg:grid"
            style={{
              gridTemplateColumns:
                "minmax(280px, 2.1fr) minmax(170px, 1fr) minmax(220px, 1.05fr) minmax(150px, 0.9fr) 76px",
              padding: "12px 16px",
              borderBottom: "1px solid var(--dashboard-border)",
              color: "var(--dashboard-muted)",
              ...typography.caption,
              letterSpacing: "0.02em",
              textTransform: "uppercase",
              fontSize: 11,
            }}
          >
            <span>Deployment</span>
            <span>Status</span>
            <span>Runtime</span>
            <span>Updated</span>
            <span style={{ textAlign: "right" }}>Actions</span>
          </div>

          {filteredItems.length > 0 ? (
            filteredItems.map((item) => (
              <article
                key={item.id}
                className="grid items-center gap-3"
                style={{
                  gridTemplateColumns: "minmax(0, 1fr)",
                  padding: "14px 16px",
                  borderTop:
                    "1px solid color-mix(in srgb, var(--dashboard-border) 78%, transparent)",
                }}
              >
                <div
                  className="grid gap-3 lg:items-center"
                  style={{
                    gridTemplateColumns: "minmax(0, 1fr)",
                  }}
                >
                  <div
                    className="grid gap-3 lg:items-center lg:grid-cols-[minmax(280px,2.1fr)_minmax(170px,1fr)_minmax(220px,1.05fr)_minmax(150px,0.9fr)_76px]"
                    style={{ gap: 12 }}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span
                        className="inline-flex items-center justify-center shrink-0"
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: borderRadius.lg,
                          border: "1px solid var(--dashboard-border)",
                          background:
                            "color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent)",
                        }}
                      >
                        {iconForDeployment(item)}
                      </span>

                      <div className="grid gap-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Link
                            href={item.href}
                            style={{
                              ...typography.bodyStrong,
                              margin: 0,
                              color: "var(--dashboard-text)",
                              fontSize: 15,
                              textDecoration: "none",
                            }}
                          >
                            {item.title}
                          </Link>
                          <span
                            className="inline-flex items-center justify-center"
                            style={{
                              minHeight: 22,
                              padding: "0 8px",
                              borderRadius: borderRadius.pill,
                              border: "1px solid var(--dashboard-border)",
                              background: "var(--dashboard-panel)",
                              color: "var(--dashboard-muted-strong)",
                              ...typography.caption,
                              fontSize: 10.5,
                            }}
                          >
                            {item.kindLabel}
                          </span>
                        </div>
                        <span
                          style={{
                            ...typography.bodySm,
                            color: "var(--dashboard-muted)",
                            fontSize: 12.5,
                          }}
                        >
                          {item.subtitle}
                        </span>
                        <span
                          className="lg:hidden"
                          style={{
                            ...typography.bodySm,
                            color: "var(--dashboard-muted)",
                            fontSize: 12,
                          }}
                        >
                          {item.meta}
                        </span>
                      </div>
                    </div>

                    <div className="grid gap-1">
                      <span
                        className="lg:hidden"
                        style={{
                          ...typography.caption,
                          color: "var(--dashboard-muted)",
                          fontSize: 10.5,
                          letterSpacing: "0.02em",
                          textTransform: "uppercase",
                        }}
                      >
                        Status
                      </span>
                      <span
                        className="inline-flex items-center justify-center w-fit"
                        style={{
                          minHeight: 28,
                          padding: "0 10px",
                          borderRadius: borderRadius.pill,
                          border: `1px solid ${item.statusPalette.border}`,
                          background: item.statusPalette.background,
                          color: item.statusPalette.text,
                          ...typography.caption,
                          fontSize: 11,
                        }}
                      >
                        {item.statusPalette.label}
                      </span>
                    </div>

                    <div className="grid gap-1">
                      <span
                        className="lg:hidden"
                        style={{
                          ...typography.caption,
                          color: "var(--dashboard-muted)",
                          fontSize: 10.5,
                          letterSpacing: "0.02em",
                          textTransform: "uppercase",
                        }}
                      >
                        Runtime
                      </span>
                      <div
                        style={{
                          ...typography.bodySm,
                          color: "var(--dashboard-text)",
                          fontWeight: 600,
                          fontSize: 12.5,
                          overflowWrap: "anywhere",
                        }}
                      >
                        {item.runtimeLabel}
                      </div>
                    </div>

                    <div
                      className="grid gap-1"
                      style={{
                        ...typography.bodySm,
                        color: "var(--dashboard-muted)",
                        fontSize: 12.5,
                      }}
                    >
                      <span
                        className="lg:hidden"
                        style={{
                          ...typography.caption,
                          color: "var(--dashboard-muted)",
                          fontSize: 10.5,
                          letterSpacing: "0.02em",
                          textTransform: "uppercase",
                        }}
                      >
                        Updated
                      </span>
                      <div>{item.timestamp}</div>
                      <div>{formatDeploymentAge(item.projectUpdatedAt)}</div>
                    </div>

                    <div className="grid gap-1 lg:justify-items-end">
                      <span
                        className="lg:hidden"
                        style={{
                          ...typography.caption,
                          color: "var(--dashboard-muted)",
                          fontSize: 10.5,
                          letterSpacing: "0.02em",
                          textTransform: "uppercase",
                        }}
                      >
                        Actions
                      </span>
                      {item.deleteAction || item.removeAction ? (
                        <div className="w-fit lg:ml-auto lg:self-start">
                          <DeploymentActionMenu
                            ariaLabel={`Actions for ${item.title}`}
                            removing={deletingProjectId === item.id}
                            showRemoveAction={Boolean(item.removeAction)}
                            actionLabel={
                              item.removeAction?.label || "Remove project"
                            }
                            onRemove={() => handleRemoveProjectRequest(item)}
                            items={[
                              {
                                key: "open-project",
                                label: "Open project",
                                icon: ArrowUpRight,
                                onSelect: () => {
                                  router.push(item.href);
                                },
                              },
                              ...(item.deleteAction
                                ? [
                                    {
                                      key: "delete-deployment",
                                      label: item.deleteAction.label,
                                      icon: Trash2,
                                      tone: "danger" as const,
                                      onSelect: () => {
                                        handleDeleteItemRequest(item);
                                      },
                                    },
                                  ]
                                : []),
                            ]}
                          />
                        </div>
                      ) : (
                        <span
                          className="hidden lg:block"
                          style={{
                            ...typography.bodySm,
                            color: "var(--dashboard-muted)",
                            fontSize: 12,
                            textAlign: "right",
                          }}
                        >
                          -
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            ))
          ) : (
            <div style={{ padding: 16 }}>
              <NoMatchState />
            </div>
          )}
        </div>
      ) : null}

      <p
        className="type-body-sm m-0"
        style={{
          color: "var(--dashboard-muted)",
        }}
      >
        Search, type filter, and status filter update the deployment feed
        instantly so it feels closer to an operations list than a project card
        gallery.
      </p>

      {pendingDeploymentRemoval ? (
        <DeploymentRemovalConfirmModal
          open={true}
          deploymentName={
            pendingDeploymentRemoval.item.deleteAction?.confirmName ||
            pendingDeploymentRemoval.item.title
          }
          description={
            pendingDeploymentRemoval.item.deleteAction?.description ||
            "This action cannot be undone."
          }
          loading={deletingProjectId === pendingDeploymentRemoval.item.id}
          onCancel={() => {
            if (!deletingProjectId) {
              setPendingDeploymentRemoval(null);
            }
          }}
          onConfirm={handleDeleteDeploymentConfirm}
        />
      ) : null}

      {pendingProjectRemoval ? (
        <ProjectRemovalConfirmModal
          open={true}
          projectName={
            pendingProjectRemoval.item.removeAction?.confirmName ||
            pendingProjectRemoval.item.title
          }
          description={
            pendingProjectRemoval.item.removeAction?.description ||
            "This action cannot be undone."
          }
          actionLabel={
            pendingProjectRemoval.item.removeAction?.label || "Remove project"
          }
          subjectLabel="project"
          loading={deletingProjectId === pendingProjectRemoval.item.id}
          onCancel={() => {
            if (!deletingProjectId) {
              setPendingProjectRemoval(null);
            }
          }}
          onConfirm={handleRemoveProjectConfirm}
        />
      ) : null}
    </section>
  );
}
