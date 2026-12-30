"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AlertTriangle, Globe2, Rocket, Search, Trash2 } from "lucide-react";
import { useProjects } from "@/hooks/use-projects";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import {
} from "@/lib/database-deployment-ui";
import {
  deleteLiveMicroserviceDeploymentHistory,
  deleteLiveMonolithRelease,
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
import { DeploymentActionMenu } from "./DeploymentActionMenu";
import { DeploymentKindFilter, DeploymentListItem, PendingDeploymentRemoval, StatusFilter } from "@/types/live-deployment";
import { KIND_FILTER_OPTIONS, STATUS_FILTER_OPTIONS } from "@/data/deployments/live-deployment-data";
import { buildDatabaseHistoryItem, buildDeploymentListItem, buildMicroserviceSnapshotHistoryItem, buildMonolithReleaseHistoryItem } from "@/lib/live-deployment/builder";
import { DeploymentRemovalConfirmModal } from "./DeploymentRemovalConfirmModal";
import { LiveMonolithProjectReleaseRecord, LiveMicroserviceProjectRollbackOptionRecord } from "@/types/live-project";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

export function LiveDeploymentsPageContent() {
  const { t } = useDashboardI18n();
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

  const [deletingProjectId, setDeletingProjectId] = useState<string | null>(null);
  const [pendingDeploymentRemoval, setPendingDeploymentRemoval] = useState<PendingDeploymentRemoval | null>(null);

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
      .filter((item, index, items) => items.findIndex((candidate) => candidate.id === item.id) === index)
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

  const statusCount = (status: StatusFilter) =>
    status === "all"
      ? deploymentItems.length
      : deploymentItems.filter((item) => item.statusGroup === status).length;

  const isLoading = projectsLoading || databaseLoading || (!historyHydrated && projects.length > 0);
  const pageError = projectsError || databaseError;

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


  return (
    <section className="grid w-full grid-cols-1 gap-6">
      <PageHeader
        title={t("Live deployments")}
        description={t("Every rollout and release across your projects, newest first.")}
      />

      {isLoading ? (
        <div role="status" aria-label={t("Loading deployments")} className="a8s-glass-card grid gap-6 rounded-2xl p-6">
          {[0, 1, 2, 3].map((row) => (
            <div key={row} className="flex items-center gap-4">
              <Skeleton className="size-10 shrink-0 rounded-xl" />
              <div className="grid flex-1 gap-2">
                <Skeleton className="h-3.5 w-48" />
                <Skeleton className="h-3 w-72 max-w-full" />
              </div>
              <Skeleton className="h-3.5 w-24" />
            </div>
          ))}
        </div>
      ) : pageError && deploymentItems.length === 0 ? (
        <EmptyState
          framed
          tone="danger"
          icon={AlertTriangle}
          title={t("Could not load deployments")}
          description={t(pageError)}
        />
      ) : deploymentItems.length === 0 ? (
        <EmptyState
          framed
          icon={Rocket}
          title={t("No deployments yet")}
          description={t("Your live database deployments, monolith apps, and microservice workspaces appear here as soon as they are created.")}
          action={
            <Link href="/project/new" className="a8s-btn-primary h-9 px-4 text-[13px] no-underline">
              {t("Create Project")}
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {pageError ? (
            <p role="status" className="m-0 flex items-center gap-2 text-sm text-muted">
              <AlertTriangle size={15} className="shrink-0 text-(--warning-fg)" aria-hidden="true" />
              {t(pageError)}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-2.5">
            <SegmentedControl
              label={t("Status")}
              value={selectedStatus}
              onChange={setSelectedStatus}
              options={STATUS_FILTER_OPTIONS.map((option) => ({
                value: option.value,
                label: option.value === "all" ? t("All") : t(option.label),
                count: statusCount(option.value),
              }))}
            />
            <div className="flex w-full min-w-0 items-center gap-2.5 sm:ml-auto sm:w-auto">
              <label className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
                <span className="sr-only">{t("Filter deployments")}</span>
                <Search
                  size={14}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t("Filter deployments...")}
                  className="a8s-form-input pl-9"
                />
              </label>
              <Select
                value={selectedKind}
                onValueChange={(value) => setSelectedKind(value as DeploymentKindFilter)}
              >
                <SelectTrigger aria-label={t("Project type")} className="pl-4">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="end">
                  {KIND_FILTER_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {t(option.label)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {filteredItems.length === 0 ? (
            <EmptyState
              framed
              icon={Search}
              title={t("No deployments match your current filters.")}
              action={
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedKind("all");
                    setSelectedStatus("all");
                  }}
                  className="a8s-btn-glass h-9 px-4 text-[13px]"
                >
                  {t("Reset filters")}
                </button>
              }
            />
          ) : (
            <ul className="a8s-glass-card m-0 list-none overflow-hidden rounded-2xl p-0">
              {filteredItems.map((item) => (
                <li
                  key={item.id}
                  className="relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-2 border-b border-(--app-border) px-5 py-3.5 transition-colors last:border-b-0 hover:bg-(--glass-tray-bg) lg:grid-cols-[minmax(0,2.4fr)_minmax(0,1fr)_minmax(0,1.2fr)_110px_150px_36px]"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-(--app-surface-strong)">
                      {item.iconLogoSrc ? (
                        <Image src={item.iconLogoSrc} alt="" width={20} height={20} style={{ width: 20, height: 20, objectFit: "contain" }} />
                      ) : (
                        <Globe2 size={18} strokeWidth={1.75} className="text-soft" />
                      )}
                    </span>
                    <div className="grid min-w-0 grid-cols-1 gap-0.5">
                      {/* The link covers the whole row; the menu sits above it. */}
                      <Link
                        href={item.href}
                        className="truncate text-[13.5px] font-medium text-content no-underline after:absolute after:inset-0"
                      >
                        {t(item.title)}
                      </Link>
                      <span className="truncate text-[13px] text-muted">{t(item.subtitle)}</span>
                    </div>
                  </div>
                  <span className="hidden truncate text-[13px] text-soft lg:block">{t(item.kindLabel)}</span>
                  <span className="hidden truncate text-[13px] text-soft lg:block">{t(item.runtimeLabel).replace(/^https?:\/\//, "")}</span>
                  <span
                    className="inline-flex items-center gap-1.5 text-[13px] font-medium"
                    style={{ color: item.statusPalette.text }}
                  >
                    <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
                    {t(item.statusPalette.label)}
                  </span>
                  <span className="hidden text-right text-[13px] tabular-nums text-muted lg:block">
                    {item.timestamp}
                  </span>
                  <div className="relative hidden justify-end lg:flex">
                    {item.deleteAction ? (
                      <DeploymentActionMenu
                        removing={deletingProjectId === item.id}
                        items={[
                          {
                            key: "delete",
                            label: item.deleteAction.label,
                            icon: Trash2,
                            tone: "danger",
                            onSelect: () => handleDeleteItemRequest(item),
                          },
                        ]}
                      />
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {pendingDeploymentRemoval && (
        <DeploymentRemovalConfirmModal
          open={true}
          deploymentName={pendingDeploymentRemoval.item.title}
          description={pendingDeploymentRemoval.item.deleteAction?.description || t("This action cannot be undone.")}
          loading={deletingProjectId === pendingDeploymentRemoval.item.id}
          onCancel={() => setPendingDeploymentRemoval(null)}
          onConfirm={handleDeleteDeploymentConfirm}
        />
      )}

    </section>
  );
}
