"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Check,
  CheckCircle2,
  FolderKanban,
  Globe2,
  Search,
  Trash2,
} from "lucide-react";
import { useProjects } from "@/hooks/use-projects";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import {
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
import { typography } from "@/styles/typography";
import { DeploymentActionMenu } from "./DeploymentActionMenu";
import { FilterDropdown } from "./FilterDropdown";
import { DeploymentKindFilter, DeploymentListItem, OpenFilter, PendingDeploymentRemoval, PendingProjectRemoval, StatusFilter } from "@/types/live-deployment";
import { KIND_FILTER_OPTIONS, STATUS_FILTER_OPTIONS } from "@/data/deployments/live-deployment-data";
import { buildDatabaseHistoryItem, buildDeploymentListItem, buildMicroserviceSnapshotHistoryItem, buildMonolithReleaseHistoryItem } from "@/lib/live-deployment/builder";
import { WorkspacePageHeader } from "@/components/dashboard/workspace-pages/WorkspacePagePrimitives";
import { DeploymentRemovalConfirmModal } from "./DeploymentRemovalConfirmModal";
import { ProjectRemovalConfirmModal } from "@/components/projects/ProjectRemovalConfirmModal";
import { LiveMonolithProjectReleaseRecord, LiveMicroserviceProjectRollbackOptionRecord } from "@/types/live-project";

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
        fontSize: 11,
      }}
    >
      <strong
        style={{
          color: "var(--dashboard-text)",
          fontWeight: 700,
        }}
      >
        {value}
      </strong>
      {label}
    </span>
  );
}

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
        <FolderKanban size={20} />
      </span>
      <div className="grid gap-1.5">
        <h3 style={{ ...typography.bodyStrong, margin: 0, color: "var(--dashboard-text)" }}>
          No deployments yet
        </h3>
        <p style={{ ...typography.bodySm, margin: 0, color: "var(--dashboard-muted)" }}>
          Your live database deployments, monolith apps, and microservice workspaces appear here as soon as they are created.
        </p>
      </div>
    </div>
  );
}

function NoMatchState() {
  return (
    <div className="py-12 text-center text-(--dashboard-muted)">
      <p className="type-body-sm mb-1">No deployments match your current filters.</p>
      <p className="text-[11px] opacity-60">Try adjusting your search query or filters.</p>
    </div>
  );
}

export function LiveDeploymentsPageContent() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { projects, isLoading: projectsLoading, error: projectsError } = useProjects();

  const databaseDeployments = useAppSelector(selectDatabaseDeployments);
  const databaseLoading = useAppSelector(selectDatabaseDeploymentsLoading);
  const databaseError = useAppSelector(selectDatabaseDeploymentsError);

  const [historyRows, setHistoryRows] = useState<DeploymentListItem[]>([]);
  const [historyHydrated, setHistoryHydrated] = useState(false);


  const [searchQuery, setSearchQuery] = useState("");
  const [selectedKind, setSelectedKind] = useState<DeploymentKindFilter>("all");
  const [selectedStatus, setSelectedStatus] = useState<StatusFilter>("all");
  const [openFilter, setOpenFilter] = useState<OpenFilter>(null);
  const filtersRef = useRef<HTMLDivElement>(null);

  const [deletingProjectId, setDeletingProjectId] = useState<string | null>(null);
  const [pendingDeploymentRemoval, setPendingDeploymentRemoval] = useState<PendingDeploymentRemoval | null>(null);
  const [pendingProjectRemoval, setPendingProjectRemoval] = useState<PendingProjectRemoval | null>(null);

  useEffect(() => {
    void dispatch(loadDatabaseDeployments());
  }, [dispatch]);

  useEffect(() => {
    if (projectsLoading || projects.length === 0) return;

    let cancelled = false;
    async function loadHistory() {
      try {
        const historyPromises = projects.map(async (project) => {
          if (project.kind === "monolith") {
            const detail = await fetchLiveMonolithProjectDetail(project.id);
            if (detail.ok && detail.data && detail.data.releases) {
              return detail.data.releases.map((release: LiveMonolithProjectReleaseRecord) =>
                buildMonolithReleaseHistoryItem(project, release),
              );
            }
          } else if (project.kind === "microservices") {
            const history = await fetchLiveMicroserviceDeploymentHistory(project.id);
            if (history.ok && history.data && history.data.history) {
              return history.data.history.map((snapshot: LiveMicroserviceProjectRollbackOptionRecord) =>
                buildMicroserviceSnapshotHistoryItem(project, snapshot),
              );
            }
          }
          return [];
        });

        const results = await Promise.all(historyPromises);
        if (!cancelled) {
          setHistoryRows(results.flat());
          setHistoryHydrated(true);
        }
      } catch (err) {
        console.error("Failed to load history", err);
      }
    }

    void loadHistory();
    return () => { cancelled = true; };
  }, [projects, projectsLoading]);

  const deploymentItems = useMemo(() => {
    const databaseProjectByName = new Map(
      projects
        .filter((project) => project.kind === "database")
        .map((project) => [project.name.trim().toLowerCase(), project]),
    );

    const databaseRows = databaseDeployments.map((deployment) =>
      buildDatabaseHistoryItem(
        deployment,
        databaseProjectByName.get(
          deployment.projectName.trim().toLowerCase(),
        ) || null,
      ),
    );

    const baseRows = projects
      .filter((project) => project.kind === "dbcluster")
      .map(buildDeploymentListItem);

    const projectsWithHistory = new Set<string>(
      [...databaseRows, ...historyRows].map((item) => item.project.id),
    );

    const fallbackCurrentRows = projects
      .filter((project) => {
        if (project.kind === "dbcluster") return false;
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
        const compositeKey = `${item.kind}:${item.title.toLowerCase()}:${item.subtitle.toLowerCase()}`;
        return (
          items.findIndex((candidate) => {
            const candidateKey = `${candidate.kind}:${candidate.title.toLowerCase()}:${candidate.subtitle.toLowerCase()}`;
            return candidateKey === compositeKey;
          }) === index
        );
      })
      .sort(
        (left, right) =>
          new Date(right.projectUpdatedAt).getTime() -
          new Date(left.projectUpdatedAt).getTime(),
      );
  }, [databaseDeployments, historyRows, projects]);

  const filteredItems = useMemo(() => {
    return deploymentItems.filter((item) => {
      const matchesSearch =
        !searchQuery.trim() ||
        item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.subtitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.meta.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesKind = selectedKind === "all" || item.kind === selectedKind;
      const matchesStatus =
        selectedStatus === "all" || item.statusGroup === selectedStatus;

      return matchesSearch && matchesKind && matchesStatus;
    });
  }, [deploymentItems, searchQuery, selectedKind, selectedStatus]);

  const readyCount = deploymentItems.filter((i) => i.statusGroup === "ready").length;
  const activeCount = deploymentItems.filter((i) => i.statusGroup === "building").length;

  const isLoading = projectsLoading || databaseLoading || (!historyHydrated && projects.length > 0);
  const pageError = projectsError || databaseError;

  const handleRemoveProjectRequest = (item: DeploymentListItem) => {
    if (item.removeAction) setPendingProjectRemoval({ item });
  };

  const handleDeleteItemRequest = (item: DeploymentListItem) => {
    if (item.deleteAction) setPendingDeploymentRemoval({ item });
  };

  const handleDeleteDeploymentConfirm = async () => {
    if (!pendingDeploymentRemoval) return;
    const { item } = pendingDeploymentRemoval;
    const action = item.deleteAction;
    if (!action) return;

    setDeletingProjectId(item.id);

    let success = false;
    if (action.kind === "databaseDeployment") {
      const res = await dispatch(deleteDatabaseProjectDeployments([action.deploymentId]));
      success = res.ok;
    } else if (action.kind === "monolithRelease") {
      const res = await deleteLiveMonolithRelease(action.projectId, action.releaseId);
      success = res.ok;
    } else if (action.kind === "microserviceHistory") {
      const res = await deleteLiveMicroserviceDeploymentHistory(action.projectId, action.snapshotId);
      success = res.ok;
    }

    setDeletingProjectId(null);
    if (success) {
      setPendingDeploymentRemoval(null);
      if (action.kind === "databaseDeployment") void dispatch(loadDatabaseDeployments());
      else {
        setHistoryHydrated(false);
      }
    }
  };

  const handleRemoveProjectConfirm = async () => {
    if (!pendingProjectRemoval) return;
    const { item } = pendingProjectRemoval;
    const action = item.removeAction;
    if (!action) return;

    setDeletingProjectId(item.id);

    let success = false;
    if (action.kind === "databaseProject") {
      const res = await dispatch(deleteDatabaseProjectDeployments(action.deploymentIds));
      success = res.ok;
    } else {
      const res = await deleteLiveApplicationProject(action.projectId);
      success = res.ok;
    }

    setDeletingProjectId(null);
    if (success) {
      setPendingProjectRemoval(null);
      void router.refresh();
    }
  };

  return (
    <section className="grid gap-5 w-full">
      <WorkspacePageHeader
        title="Deployments"
        description="Track every live rollout across database, monolith, microservice, and cluster projects in one place."
      />

      <div className="grid gap-4" ref={filtersRef}>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-[1fr_200px_200px]">
          <div
            className="flex items-center gap-3"
            style={{
              minHeight: 40,
              padding: "0 14px",
              borderRadius: borderRadius.lg,
              border: "1px solid var(--dashboard-border)",
              background: "var(--dashboard-panel)",
            }}
          >
            <Search size={15} color="var(--dashboard-muted)" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter deployments..."
              style={{
                width: "100%",
                border: "none",
                outline: "none",
                background: "transparent",
                color: "var(--dashboard-text)",
                fontSize: 13,
                fontWeight: 500,
              }}
            />
          </div>

          <FilterDropdown
            id="kind"
            icon={Globe2}
            value={KIND_FILTER_OPTIONS.find(o => o.value === selectedKind)?.label || "All types"}
            isOpen={openFilter === "kind"}
            onToggle={(id) => setOpenFilter(current => (current === id ? null : id))}
          >
            <div className="grid gap-1.5">
              {KIND_FILTER_OPTIONS.map((option) => {
                const isActive = selectedKind === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => { setSelectedKind(option.value); setOpenFilter(null); }}
                    className="min-h-9 rounded-2 flex items-center justify-between gap-3 cursor-pointer text-[12px] font-medium"
                    style={{
                      padding: "0 12px",
                      border: "1px solid var(--dashboard-border)",
                      background: isActive ? "var(--dashboard-accent-soft)" : "var(--dashboard-panel)",
                      color: isActive ? "var(--dashboard-accent)" : "var(--dashboard-text)",
                    }}
                  >
                    {option.label}
                    {isActive ? <Check size={14} /> : null}
                  </button>
                );
              })}
            </div>
          </FilterDropdown>

          <FilterDropdown
            id="status"
            icon={CheckCircle2}
            value={STATUS_FILTER_OPTIONS.find(o => o.value === selectedStatus)?.label || "All statuses"}
            badge={`${filteredItems.length}/${deploymentItems.length}`}
            isOpen={openFilter === "status"}
            onToggle={(id) => setOpenFilter(current => (current === id ? null : id))}
          >
            <div className="grid gap-1.5">
              {STATUS_FILTER_OPTIONS.map((option) => {
                const isActive = selectedStatus === option.value;
                const matchCount = option.value === "all" ? deploymentItems.length : deploymentItems.filter(i => i.statusGroup === option.value).length;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => { setSelectedStatus(option.value); setOpenFilter(null); }}
                    className="min-h-9 rounded-2 flex items-center justify-between gap-3 cursor-pointer text-[12px] font-medium"
                    style={{
                      padding: "0 12px",
                      border: "1px solid var(--dashboard-border)",
                      background: isActive ? "var(--dashboard-accent-soft)" : "var(--dashboard-panel)",
                      color: isActive ? "var(--dashboard-accent)" : "var(--dashboard-text)",
                    }}
                  >
                    <span>{option.label}</span>
                    <span className="inline-flex items-center gap-2">
                      <span style={{ color: isActive ? "var(--dashboard-accent)" : "var(--dashboard-muted)" }}>{matchCount}</span>
                      {isActive ? <Check size={14} /> : null}
                    </span>
                  </button>
                );
              })}
            </div>
          </FilterDropdown>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <SummaryPill label="Projects" value={String(projects.length)} />
          <SummaryPill label="Ready" value={String(readyCount)} />
          <SummaryPill label="Active" value={String(activeCount)} />
        </div>
      </div>

      {!isLoading && !pageError ? (
        deploymentItems.length > 0 ? (
          <div className="grid gap-3">
            {filteredItems.length > 0 ? (
              filteredItems.map((item) => (
                <article
                  key={item.id}
                  className="group relative transition-all"
                  style={{
                    borderRadius: borderRadius.xl,
                    border: "1px solid var(--dashboard-border)",
                    background: "var(--dashboard-panel)",
                    overflow: "visible",
                  }}
                >
                  <div
                    className="flex flex-col lg:flex-row lg:items-center gap-4 p-4"
                    role="link"
                    tabIndex={0}
                    onClick={() => router.push(item.href)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        router.push(item.href);
                      }
                    }}
                    style={{
                      borderRadius: borderRadius.xl,
                      cursor: "pointer",
                    }}
                  >
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <span
                        className="inline-flex items-center justify-center shrink-0"
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: borderRadius.lg,
                          border: "1px solid var(--dashboard-border)",
                          background: "color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent)",
                        }}
                      >
                        {item.iconLogoSrc ? (
                          <Image src={item.iconLogoSrc} alt="" width={20} height={20} style={{ width: 20, height: 20, objectFit: "contain" }} />
                        ) : (
                          <Globe2 size={20} className="text-(--dashboard-muted)" />
                        )}
                      </span>

                      <div className="grid gap-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className="group-hover:text-(--dashboard-accent) transition-colors"
                            style={{
                              ...typography.bodyStrong,
                              margin: 0,
                              color: "var(--dashboard-text)",
                              fontSize: 14.5,
                              textDecoration: "none",
                              fontWeight: 700,
                            }}
                          >
                            {item.title}
                          </span>
                          <span
                            className="inline-flex items-center justify-center font-bold"
                            style={{
                              minHeight: 18,
                              padding: "0 6px",
                              borderRadius: borderRadius.sm,
                              border: "1px solid var(--dashboard-border)",
                              background: "var(--dashboard-panel-soft)",
                              color: "var(--dashboard-muted-strong)",
                              ...typography.caption,
                              fontSize: 9,
                              textTransform: "uppercase",
                              letterSpacing: "0.02em",
                            }}
                          >
                            {item.kindLabel}
                          </span>
                        </div>
                        <span style={{ ...typography.bodySm, color: "var(--dashboard-muted-strong)", fontSize: 12 }}>
                          {item.subtitle}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-6">
                      <div
                        className="inline-flex items-center justify-center font-bold px-3 py-1.25"
                        style={{
                          borderRadius: borderRadius.pill,
                          border: `1px solid ${item.statusPalette.border}`,
                          background: item.statusPalette.background,
                          color: item.statusPalette.text,
                          fontSize: 10,
                          textTransform: "uppercase",
                          letterSpacing: "0.05em",
                        }}
                      >
                        {item.statusPalette.label}
                      </div>

                      <div className="hidden lg:grid gap-0.5 min-w-40 text-right">
                        <span className="text-[10px] uppercase tracking-widest text-(--dashboard-muted-strong) font-bold">Runtime</span>
                        <span className="text-[12px] text-(--dashboard-text) truncate font-medium">{item.runtimeLabel}</span>
                      </div>

                      <div className="hidden lg:grid gap-0.5 min-w-32 text-right">
                        <span className="text-[10px] uppercase tracking-widest text-(--dashboard-muted-strong) font-bold">Updated</span>
                        <span className="text-[12px] text-(--dashboard-muted) font-medium">{item.timestamp}</span>
                      </div>

                      <div
                        className="flex justify-end min-w-10"
                        onClick={(event) => event.stopPropagation()}
                        onKeyDown={(event) => event.stopPropagation()}
                      >
                        <DeploymentActionMenu
                          removing={deletingProjectId === item.id}
                          onRemove={() => handleRemoveProjectRequest(item)}
                          items={[
                            ...(item.deleteAction
                              ? [
                                  {
                                    key: "delete",
                                    label: item.deleteAction.label,
                                    icon: Trash2,
                                    tone: "danger" as const,
                                    onSelect: () => handleDeleteItemRequest(item),
                                  },
                                ]
                              : []),
                            ...(item.removeAction
                              ? [
                                  {
                                    key: "remove",
                                    label: item.removeAction.label,
                                    icon: Trash2,
                                    tone: "danger" as const,
                                    onSelect: () => handleRemoveProjectRequest(item),
                                  },
                                ]
                              : []),
                          ]}
                        />
                      </div>
                    </div>
                  </div>
                </article>
              ))
            ) : (
              <NoMatchState />
            )}
          </div>
        ) : (
          <EmptyDeploymentsState />
        )
      ) : null}

      {pendingDeploymentRemoval && (
        <DeploymentRemovalConfirmModal
          open={true}
          deploymentName={pendingDeploymentRemoval.item.title}
          description={pendingDeploymentRemoval.item.deleteAction?.description || "This action cannot be undone."}
          loading={deletingProjectId === pendingDeploymentRemoval.item.id}
          onCancel={() => setPendingDeploymentRemoval(null)}
          onConfirm={handleDeleteDeploymentConfirm}
        />
      )}

      {pendingProjectRemoval && (
        <ProjectRemovalConfirmModal
          open={true}
          projectName={pendingProjectRemoval.item.title}
          description={pendingProjectRemoval.item.removeAction?.description || "This action cannot be undone."}
          loading={deletingProjectId === pendingProjectRemoval.item.id}
          onCancel={() => setPendingProjectRemoval(null)}
          onConfirm={handleRemoveProjectConfirm}
        />
      )}
    </section>
  );
}
