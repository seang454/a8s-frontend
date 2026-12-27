"use client";

import {
  ArrowDownAZ,
  ArrowUpRight,
  ArrowUpZA,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  FolderGit2,
  GitBranch,
  Globe,
  LoaderCircle,
  LockKeyhole,
  Plus,
  RefreshCw,
  Settings,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  buildRepositoryUrl,
  getRepositoryProviderLabel,
} from "@/data/deployments/deployment-data";
import type {
  ProviderKey,
  RepositoryListItem,
} from "@/store/slices/repo-import-slice";
import { ActivePill } from "@/components/ui/active-pill";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { translateNow } from "@/lib/i18n/dashboardCopy";

export type RepositoryBrowserProps = {
  activeState: {
    status: string;
    repositories: RepositoryListItem[];
    totalCount: number;
    accessLevel: "public" | "private";
    message: string | null;
  };
  canLoadMoreRepositories: boolean;
  deferredSearchValue: string;
  isLoadingMoreRepositories: boolean;
  isSearching?: boolean;
  listClassName?: string;
  loadMoreSummary: string | null;
  pendingImportRepositoryKey?: string | null;
  provider: ProviderKey;
  selectedRepositoryKeys: Set<string>;
  repositoryLimitStep: number;
  isSyncingRepositories?: boolean;
  onSyncRepositories?: () => void;
  onRefresh?: () => void;
  onDisconnect?: () => void;
  onConnectProvider: (accessLevel?: "public" | "private") => void;
  onLoadMore: () => void;
  onRepositoryAction: (repository: RepositoryListItem) => void;
  hideFooterActions?: boolean;
  importModeLabel?: {
    added: string;
    add: string;
  };
};

const RepositorySkeleton = ({ limit = 5 }: { limit?: number }) => (
  <div className="flex flex-col gap-2">
    {[...Array(limit)].map((_, i) => (
      <div 
        key={i} 
        className="flex h-[62px] w-full items-center gap-4 rounded-xl border border-(--dashboard-border) bg-(--dashboard-panel) px-4 py-2.5"
      >
        <div className="h-8 w-8 shrink-0 a8s-skeleton rounded-xl" />
        <div className="flex flex-1 flex-col gap-1.5">
          <div className="h-4 w-32 a8s-skeleton rounded-full" />
          <div className="h-3 w-20 a8s-skeleton rounded-full" />
        </div>
        <div className="hidden h-9 w-24 a8s-skeleton rounded-full sm:block" />
      </div>
    ))}
  </div>
);

export function RepositoryBrowser({
  activeState,
  canLoadMoreRepositories,
  deferredSearchValue,
  isLoadingMoreRepositories,
  isSearching = false,
  listClassName,
  loadMoreSummary,
  pendingImportRepositoryKey,
  provider,
  selectedRepositoryKeys,
  repositoryLimitStep,
  isSyncingRepositories = false,
  onSyncRepositories,
  onRefresh,
  onDisconnect,
  onConnectProvider,
  onRepositoryAction,
  hideFooterActions = false,
  importModeLabel = { added: "Added", add: "Add" },
}: RepositoryBrowserProps) {
  const { t } = useDashboardI18n();
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "az" | "za">("newest");
  const [visibilityFilter, setVisibilityFilter] = useState<"all" | "public" | "private">("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const visibilityCounts = useMemo(() => {
    let publicCount = 0;
    let privateCount = 0;
    for (const repo of activeState.repositories) {
      if (repo.privateRepo) {
        privateCount += 1;
      } else {
        publicCount += 1;
      }
    }
    return {
      all: activeState.repositories.length,
      public: publicCount,
      private: privateCount,
    };
  }, [activeState.repositories]);

  const visibleRepositories = useMemo(() => {
    const normalizedQuery = deferredSearchValue.trim().toLowerCase();
    const filtered = activeState.repositories.filter((repo) => {
      if (visibilityFilter === "public" && repo.privateRepo) return false;
      if (visibilityFilter === "private" && !repo.privateRepo) return false;
      if (normalizedQuery) {
        const name = (repo.name || "").toLowerCase();
        const fullName = (repo.fullName || "").toLowerCase();
        if (!name.includes(normalizedQuery) && !fullName.includes(normalizedQuery)) {
          return false;
        }
      }
      return true;
    });

    if (sortBy === "newest" || sortBy === "oldest") {
      const hasTimestamps = filtered.some((repo) => Boolean(repo.updatedAt || repo.createdAt));
      if (!hasTimestamps) {
        return sortBy === "oldest" ? [...filtered].reverse() : filtered;
      }
      return [...filtered].sort((a, b) => {
        const aTime = Date.parse(a.updatedAt || a.createdAt || "") || 0;
        const bTime = Date.parse(b.updatedAt || b.createdAt || "") || 0;
        return sortBy === "newest" ? bTime - aTime : aTime - bTime;
      });
    }

    return [...filtered].sort((a, b) => {
      const aLabel = (a.fullName || a.name || "").toLowerCase();
      const bLabel = (b.fullName || b.name || "").toLowerCase();
      return sortBy === "az" ? aLabel.localeCompare(bLabel) : bLabel.localeCompare(aLabel);
    });
  }, [activeState.repositories, deferredSearchValue, sortBy, visibilityFilter]);

  const totalFilteredCount = visibleRepositories.length;
  const totalPages = Math.max(1, Math.ceil(totalFilteredCount / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  useEffect(() => {
    setCurrentPage(1);
  }, [deferredSearchValue, sortBy, visibilityFilter, provider, pageSize]);

  const paginatedRepositories = useMemo(() => {
    const start = (safeCurrentPage - 1) * pageSize;
    return visibleRepositories.slice(start, start + pageSize);
  }, [visibleRepositories, safeCurrentPage, pageSize]);

  const pageNumbers = useMemo(() => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, idx) => idx + 1);
    }
    const pages: Array<number | "ellipsis-left" | "ellipsis-right"> = [1];
    const start = Math.max(2, safeCurrentPage - 1);
    const end = Math.min(totalPages - 1, safeCurrentPage + 1);
    if (start > 2) pages.push("ellipsis-left");
    for (let p = start; p <= end; p += 1) pages.push(p);
    if (end < totalPages - 1) pages.push("ellipsis-right");
    pages.push(totalPages);
    return pages;
  }, [totalPages, safeCurrentPage]);

  const providerLabel = getRepositoryProviderLabel(provider);
  const isReady = activeState.status === "ready";
  const isLoading = activeState.status === "loading" || activeState.status === "connecting" || activeState.status === "auto-connect";
  const isError = activeState.status === "error";

  useEffect(() => {
    if (isError && activeState.message) {
      toast.error(translateNow("{0} Connection Error", [providerLabel]), {
        description: activeState.message,
        id: `error-${provider}`,
      });
    }
  }, [isError, activeState.message, providerLabel, provider]);

  const showInitialLoading = (isLoading || isSearching) && visibleRepositories.length === 0;

  return (
    <div className="grid gap-3.5">
      {/* Utility Actions & Filter Bar */}
      {provider && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold text-muted mr-1">
              {t(providerLabel)}
            </span>

            {/* Visibility Filter Pills */}
            <div
              className="inline-flex items-center gap-0.5 rounded-full border border-[var(--app-border)] a8s-glass-tray p-0.5"
              role="group"
              aria-label={t("Filter repositories by visibility")}
            >
              {(
                [
                  { key: "all", label: "All", count: visibilityCounts.all },
                  { key: "public", label: "Public", count: visibilityCounts.public },
                  { key: "private", label: "Private", count: visibilityCounts.private },
                ] as const
              ).map((tab) => {
                const active = visibilityFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setVisibilityFilter(tab.key)}
                    className={`relative isolate inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-[color,scale] duration-200 active:scale-[0.98] cursor-pointer ${
                      active ? "text-white" : "text-muted hover:text-content"
                    }`}
                  >
                    {active ? <ActivePill layoutId="repository-browser-1" /> : null}
                    <span>{t(tab.label)}</span>
                    <span className={`text-[11px] ${active ? "opacity-85" : "opacity-65"}`}>
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Sort Pills */}
            <div
              className="inline-flex items-center gap-0.5 rounded-full border border-[var(--app-border)] a8s-glass-tray p-0.5"
              role="group"
              aria-label={t("Sort repositories")}
            >
              {(
                [
                  { key: "newest", label: "Newest", Icon: Clock },
                  { key: "oldest", label: "Oldest", Icon: Clock },
                  { key: "az", label: "A–Z", Icon: ArrowDownAZ },
                  { key: "za", label: "Z–A", Icon: ArrowUpZA },
                ] as const
              ).map((opt) => {
                const active = sortBy === opt.key;
                const Icon = opt.Icon;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setSortBy(opt.key)}
                    className={`relative isolate inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-[color,scale] duration-200 active:scale-[0.98] cursor-pointer ${
                      active ? "text-white" : "text-muted hover:text-content"
                    }`}
                  >
                    {active ? <ActivePill layoutId="repository-browser-2" /> : null}
                    <Icon size={11} />
                    <span>{t(opt.label)}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {onSyncRepositories && (
              <button
                type="button"
                disabled={isSyncingRepositories}
                onClick={onSyncRepositories}
                className="a8s-btn-glass h-8 px-3.5 text-xs font-semibold disabled:opacity-55 cursor-pointer"
                title={t("Sync latest {0} repositories", [providerLabel])}
              >
                <RefreshCw
                  size={13}
                  className={`text-primary ${isSyncingRepositories ? "animate-spin" : ""}`}
                />
                {isSyncingRepositories ? t("Syncing...") : t("Refresh")}
              </button>
            )}
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                className="a8s-btn-glass h-8 px-3.5 text-xs font-semibold"
              >
                <Settings size={13} className="text-primary" />
                {t("Configure")}
              </button>
            )}
            {onDisconnect && (
              <button
                type="button"
                onClick={onDisconnect}
                className="a8s-btn-glass h-8 px-3.5 text-xs font-semibold text-muted hover:text-rose-600 dark:hover:text-rose-400"
              >
                {t("Disconnect")}
              </button>
            )}
          </div>
        </div>
      )}


      {/* Empty State / No Repos Found */}
      {isReady && !isSearching && visibleRepositories.length === 0 && (
        <div className="a8s-glass-subcard grid justify-items-center gap-4 rounded-xl px-6 py-12 text-center">
          <div className="a8s-glass-elevated grid h-12 w-12 place-items-center rounded-xl text-primary">
            <FolderGit2 size={24} />
          </div>
          <div className="grid gap-1.5">
            <strong className="text-[15px] font-semibold text-content">
              {t("No repositories found")}
            </strong>
            <p className="max-w-[360px] text-[13px] leading-relaxed text-muted m-0">
              {deferredSearchValue.trim()
                ? t("No repositories matching \"{0}\" were found in your authorized list.", [deferredSearchValue])
                : t("You haven't authorized any repositories yet, or your list is empty.")}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                className="a8s-btn-glass h-9.5 px-4 text-[13px]"
              >
                {t("Refresh List")}
              </button>
            )}
            <button
              type="button"
              onClick={() => onConnectProvider("private")}
              className="a8s-btn-primary h-9.5 px-4 text-[13px]"
            >
              <Plus size={15} />
              {t("Connect")}{" "}{t(providerLabel)}{" "}{t("Repositories")}
            </button>
          </div>
        </div>
      )}

      {/* Repository List Container (Internally Scrollable) */}
      {(showInitialLoading || visibleRepositories.length > 0) && !isError && (
        <div className="relative grid gap-2">
          <div
            className={`grid content-start gap-2 ${listClassName ?? "max-h-[400px] overflow-y-auto pr-1.5"}`}
            style={{
              padding: "2px",
            }}
          >
            {showInitialLoading ? (
              <div className="animate-in fade-in duration-200">
                <RepositorySkeleton limit={Math.min(pageSize, 5)} />
              </div>
            ) : (
              paginatedRepositories.map((repository) => {
                const key = `${repository.provider}:${repository.id ?? repository.fullName ?? repository.name}`;
                const isSelected = selectedRepositoryKeys.has(key);
                const isPendingImport = pendingImportRepositoryKey === key;
                const repositoryLabel = repository.fullName || repository.name;
                const repositoryUrl =
                  repository.htmlUrl ||
                  buildRepositoryUrl(repository.provider, repositoryLabel);

                return (
                  <div
                    key={key}
                    className={`group relative grid items-center gap-3 rounded-xl border px-4 py-2.5 transition-all md:grid-cols-[minmax(0,1fr)_auto] ${
                      isSelected ? "a8s-card-selected" : "a8s-glass-subcard hover:border-primary/40"
                    } ${isPendingImport ? "opacity-70 grayscale-[0.5]" : ""}`}
                  >
                    {isPendingImport && (
                      <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-(--dashboard-panel-soft)/40">
                        <LoaderCircle size={22} className="animate-spin text-primary" />
                      </div>
                    )}
                    <div className="grid min-w-0 gap-1">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className={`grid h-8.5 w-8.5 shrink-0 place-items-center rounded-xl transition-colors ${
                          isSelected ? "bg-primary text-white" : "a8s-glass-elevated text-primary"
                        }`}>
                          <FolderGit2 size={15} />
                        </div>
                        <div className="grid min-w-0 gap-0.5">
                          <div className="flex items-center gap-2">
                            <strong
                              className="truncate text-sm font-semibold text-content"
                              title={t(repositoryLabel)}
                            >
                              {t(repositoryLabel)}
                            </strong>
                            {repository.privateRepo ? (
                              <LockKeyhole size={12} className="text-muted shrink-0" />
                            ) : (
                              <Globe size={12} className="text-muted shrink-0" />
                            )}
                          </div>
                          <a
                            href={repositoryUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-muted hover:text-primary transition-colors no-underline w-fit"
                          >
                            {t("View on")}{" "}{t(providerLabel)}
                            <ArrowUpRight size={11} />
                          </a>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="hidden items-center gap-2 sm:flex">
                        {(repository.updatedAt || repository.createdAt) && (
                          <span className="inline-flex items-center gap-1 rounded-full a8s-glass-tray px-2.5 py-0.5 text-[11px] text-muted">
                            <Clock size={10} />
                            {new Date(repository.updatedAt || repository.createdAt || "").toLocaleDateString(undefined, {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1.5 rounded-full a8s-glass-elevated px-2.5 py-0.5 text-xs font-medium text-muted">
                          <GitBranch size={11} />
                          {repository.defaultBranch || "main"}
                        </span>
                      </div>
                      
                      <button
                        type="button"
                        disabled={isPendingImport}
                        onClick={() => onRepositoryAction(repository)}
                        className={`inline-flex h-8.5 min-w-[96px] items-center justify-center gap-1.5 rounded-full px-4 text-xs font-semibold transition-all cursor-pointer ${
                          isSelected
                            ? "border border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                            : "a8s-btn-glass hover:border-primary/50"
                        }`}
                      >
                        {isPendingImport ? (
                          <LoaderCircle size={16} className="animate-spin" />
                        ) : isSelected ? (
                          <>
                            <Check size={16} strokeWidth={3} />
                            {importModeLabel.added}
                          </>
                        ) : (
                          <>
                            <Plus size={16} />
                            {importModeLabel.add}
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })
            )}

            {isLoadingMoreRepositories && (
              <div className="mt-2">
                <RepositorySkeleton limit={2} />
              </div>
            )}

          </div>

          {/* Pagination Bar */}
          {!showInitialLoading && totalFilteredCount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 px-1">
              <div className="flex items-center gap-2.5 text-xs text-muted">
                <span>
                  {t("Showing")}{" "}
                  <strong className="text-content font-semibold">
                    {(safeCurrentPage - 1) * pageSize + 1}–{Math.min(safeCurrentPage * pageSize, totalFilteredCount)}
                  </strong>{" "}
                  {t("of")}{" "}<strong className="text-content font-semibold">{totalFilteredCount}</strong>
                </span>
                <div
                  className="inline-flex items-center gap-0.5 rounded-full border border-[var(--app-border)] a8s-glass-tray p-0.5"
                  role="group"
                  aria-label={t("Repositories per page")}
                >
                  {([10, 25, 50] as const).map((size) => {
                    const active = pageSize === size;
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setPageSize(size)}
                        className={`relative isolate rounded-full px-2 py-0.5 text-[11px] font-semibold transition-[color,scale] duration-200 active:scale-[0.98] cursor-pointer ${
                          active ? "text-white" : "text-muted hover:text-content"
                        }`}
                      >
                        {active ? <ActivePill layoutId="repository-browser-3" /> : null}
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>

              {totalPages > 1 && (
                <div className="flex items-center gap-1" role="navigation" aria-label={t("Repository pagination")}>
                  <button
                    type="button"
                    disabled={safeCurrentPage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="a8s-btn-glass inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    aria-label={t("Previous page")}
                  >
                    <ChevronLeft size={14} />
                    {t("Prev")}
                  </button>

                  {pageNumbers.map((item) =>
                    typeof item === "number" ? (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setCurrentPage(item)}
                        aria-current={item === safeCurrentPage ? "page" : undefined}
                        className={`inline-flex h-8 min-w-[32px] items-center justify-center rounded-full px-2 text-xs font-semibold transition cursor-pointer ${
                          item === safeCurrentPage
                            ? "bg-primary text-white "
                            : "a8s-btn-glass text-muted hover:text-content"
                        }`}
                      >
                        {item}
                      </button>
                    ) : (
                      <span key={item} className="px-1 text-xs text-muted select-none">
                        …
                      </span>
                    ),
                  )}

                  <button
                    type="button"
                    disabled={safeCurrentPage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="a8s-btn-glass inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    aria-label={t("Next page")}
                  >
                    {t("Next")}
                    <ChevronRight size={14} />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
