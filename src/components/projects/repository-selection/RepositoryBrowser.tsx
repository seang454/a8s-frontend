"use client";

import { ArrowUpRight, Check, FolderGit2, GitBranch, Globe, LoaderCircle, LockKeyhole, Plus, Settings, ShieldAlert } from "lucide-react";
import { useMemo } from "react";
import {
  buildRepositoryUrl,
  getRepositoryProviderLabel,
} from "@/data/deployments/deployment-data";
import type {
  ProviderKey,
  RepositoryListItem,
} from "@/store/slices/repo-import-slice";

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
  listClassName?: string;
  loadMoreSummary: string | null;
  pendingImportRepositoryKey?: string | null;
  provider: ProviderKey;
  selectedRepositoryKeys: Set<string>;
  repositoryLimitStep: number;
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

export function RepositoryBrowser({
  activeState,
  canLoadMoreRepositories,
  deferredSearchValue,
  isLoadingMoreRepositories,
  listClassName,
  loadMoreSummary,
  pendingImportRepositoryKey,
  provider,
  selectedRepositoryKeys,
  onRefresh,
  onDisconnect,
  onConnectProvider,
  onLoadMore,
  onRepositoryAction,
  hideFooterActions = false,
  importModeLabel = { added: "Added", add: "Add" },
}: RepositoryBrowserProps) {
  
  const visibleRepositories = useMemo(() => {
    return activeState.repositories;
  }, [activeState.repositories]);

  const providerLabel = getRepositoryProviderLabel(provider);
  const isReady = activeState.status === "ready";
  const isLoading = activeState.status === "loading";
  const isError = activeState.status === "error";

  return (
    <div className="grid gap-5">
      {/* Utility Actions Bar */}
      {isReady && (
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <span className="text-[12px] font-bold uppercase tracking-wider text-(--dashboard-muted)">
              {providerLabel}
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                className="inline-flex h-8.5 items-center justify-center gap-2 rounded-lg border border-(--dashboard-border) bg-(--dashboard-panel) px-3.5 text-[12px] font-bold text-(--dashboard-text) hover:bg-(--dashboard-panel-soft) transition-all active:scale-95 shadow-sm"
              >
                <Settings size={14} className="text-(--dashboard-muted-strong)" />
                Configure
              </button>
            )}
            {onDisconnect && (
              <button
                type="button"
                onClick={onDisconnect}
                className="inline-flex h-8.5 items-center justify-center rounded-lg border border-(--dashboard-border) bg-(--dashboard-panel) px-3.5 text-[12px] font-bold text-(--dashboard-muted) hover:text-red-500 hover:border-red-500/30 hover:bg-red-500/5 transition-all active:scale-95 shadow-sm"
              >
                Disconnect
              </button>
            )}
          </div>
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="grid justify-items-center gap-3 rounded-3xl border border-(--dashboard-border) bg-[color-mix(in_srgb,var(--dashboard-panel)_84%,transparent)] px-6 py-12 text-center">
          <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) text-(--dashboard-accent) shadow-sm">
            <LoaderCircle size={24} className="animate-spin" />
          </span>
          <div className="grid gap-1.5">
            <strong className="text-[16px] font-bold text-(--dashboard-text)">
              Fetching your repositories
            </strong>
            <span className="text-[14px] text-(--dashboard-muted)">
              This usually takes just a few seconds...
            </span>
          </div>
        </div>
      )}

      {/* Error State */}
      {isError && (
        <div className="grid justify-items-center gap-4 rounded-3xl border border-red-500/20 bg-red-500/5 px-6 py-12 text-center">
          <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/10 text-red-500">
            <ShieldAlert size={28} />
          </span>
          <div className="grid gap-2">
            <strong className="text-[16px] font-bold text-(--dashboard-text)">
              Connection Error
            </strong>
            <p className="max-w-[320px] text-[14px] leading-relaxed text-(--dashboard-muted)">
              {activeState.message || `We couldn't reach ${providerLabel} right now. Please check your internet or retry.`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onConnectProvider("private")}
            className="inline-flex h-10 items-center justify-center rounded-xl bg-(--dashboard-text) px-6 text-sm font-bold text-(--dashboard-panel) transition-transform active:scale-95"
          >
            Reconnect {providerLabel}
          </button>
        </div>
      )}

      {/* Empty State / No Repos Found */}
      {isReady && visibleRepositories.length === 0 && (
        <div className="grid justify-items-center gap-5 rounded-3xl border border-(--dashboard-border) bg-[color-mix(in_srgb,var(--dashboard-panel)_40%,transparent)] px-6 py-16 text-center">
          <div className="grid h-16 w-16 place-items-center rounded-2xl bg-(--dashboard-panel-soft) text-(--dashboard-muted) border border-(--dashboard-border-soft)">
            <FolderGit2 size={32} />
          </div>
          <div className="grid gap-2">
            <strong className="text-lg font-bold text-(--dashboard-text)">
              No repositories found
            </strong>
            <p className="max-w-[340px] text-[14px] leading-relaxed text-(--dashboard-muted)">
              {deferredSearchValue.trim() 
                ? `No repositories matching &quot;${deferredSearchValue}&quot; were found in your authorized list.`
                : "You haven&apos;t authorized any repositories yet, or your list is empty."}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                className="inline-flex h-11 items-center justify-center rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) px-8 text-[15px] font-bold text-(--dashboard-text) transition-all hover:bg-(--dashboard-panel-soft)"
              >
                Refresh List
              </button>
            )}
            <button
              type="button"
              onClick={() => onConnectProvider("private")}
              className="inline-flex h-11 items-center justify-center gap-2.5 rounded-2xl bg-[linear-gradient(135deg,var(--primary),var(--secondary))] px-8 text-[15px] font-bold text-white shadow-lg transition-all hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0"
            >
              <Plus size={18} />
              Connect {providerLabel} Repositories
            </button>
          </div>
        </div>
      )}

      {/* Repository List */}
      {isReady && visibleRepositories.length > 0 && (
        <div className="grid gap-3">
          <div
            className={`grid content-start gap-3 overflow-y-auto pr-2.5 ${listClassName ?? "max-h-[clamp(460px,62vh,470px)]"}`}
          >
            {visibleRepositories.map((repository) => {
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
                  className="group relative grid items-center gap-4 rounded-2xl border px-4 py-4 transition-all md:grid-cols-[minmax(0,1fr)_auto]"
                  style={{
                    borderColor: isSelected
                      ? "var(--dashboard-accent)"
                      : "var(--dashboard-border)",
                    background: isSelected
                      ? "var(--dashboard-accent-soft)"
                      : "var(--dashboard-panel)",
                  }}
                >
                  <div className="grid min-w-0 gap-2">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg border transition-colors ${
                        isSelected ? "bg-(--dashboard-accent) border-transparent text-white" : "bg-(--dashboard-panel-soft) border-(--dashboard-border-soft) text-(--dashboard-muted)"
                      }`}>
                        <FolderGit2 size={16} />
                      </div>
                      <div className="grid min-w-0 gap-0.5">
                        <div className="flex items-center gap-2">
                          <strong
                            className="truncate text-[15px] font-bold text-(--dashboard-text)"
                            title={repositoryLabel}
                          >
                            {repositoryLabel}
                          </strong>
                          {repository.privateRepo ? (
                            <LockKeyhole size={12} className="text-(--dashboard-muted-strong)" />
                          ) : (
                            <Globe size={12} className="text-(--dashboard-muted-strong)" />
                          )}
                        </div>
                        <a
                          href={repositoryUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[12px] text-(--dashboard-muted) hover:text-(--dashboard-accent) transition-colors no-underline"
                        >
                          View on {providerLabel}
                          <ArrowUpRight size={11} />
                        </a>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="hidden flex-col items-end gap-1 sm:flex">
                      <span className="flex items-center gap-1.5 text-[12px] font-medium text-(--dashboard-muted-strong)">
                        <GitBranch size={12} />
                        {repository.defaultBranch || "main"}
                      </span>
                    </div>
                    
                    <button
                      type="button"
                      disabled={isPendingImport}
                      onClick={() => onRepositoryAction(repository)}
                      className={`inline-flex min-h-9 min-w-[100px] items-center justify-center gap-2 rounded-xl border px-5 text-[13px] font-bold transition-all ${
                        isSelected
                          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 cursor-default"
                          : "border-(--dashboard-border) bg-(--dashboard-panel) text-(--dashboard-text) hover:border-(--dashboard-accent) hover:bg-(--dashboard-accent-soft) hover:text-(--dashboard-accent) active:scale-95 shadow-sm"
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
            })}
          </div>

          {/* Load More Summary */}
          {loadMoreSummary && canLoadMoreRepositories && !hideFooterActions && (
            <div className="mt-2 flex flex-col items-center gap-4 py-2">
              <span className="text-[13px] text-(--dashboard-muted) font-medium">
                {loadMoreSummary}
              </span>
              <button
                type="button"
                disabled={isLoadingMoreRepositories}
                onClick={onLoadMore}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-(--dashboard-border) bg-(--dashboard-panel) px-8 text-sm font-bold text-(--dashboard-text) hover:bg-(--dashboard-panel-soft) transition-all active:scale-95 disabled:opacity-50"
              >
                {isLoadingMoreRepositories ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : (
                  <>Show more repositories</>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
