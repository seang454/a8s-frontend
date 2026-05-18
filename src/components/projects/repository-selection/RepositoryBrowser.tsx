"use client";

import { ArrowUpRight, Check, FolderGit2, GitBranch, Globe, LoaderCircle, LockKeyhole, Plus, Settings } from "lucide-react";
import { useEffect, useMemo } from "react";
import { toast } from "sonner";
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
  isSearching?: boolean;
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

const RepositorySkeleton = ({ limit = 5 }: { limit?: number }) => (
  <div className="flex flex-col gap-2">
    {[...Array(limit)].map((_, i) => (
      <div 
        key={i} 
        className="flex h-[62px] w-full items-center gap-4 rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) px-4 py-2.5 shadow-sm"
      >
        <div className="h-8 w-8 shrink-0 animate-pulse rounded-lg bg-(--dashboard-border) opacity-40" />
        <div className="flex flex-1 flex-col gap-1.5">
          <div className="h-4 w-32 animate-pulse rounded bg-(--dashboard-border) opacity-30" />
          <div className="h-3 w-20 animate-pulse rounded bg-(--dashboard-border) opacity-20" />
        </div>
        <div className="hidden h-9 w-24 animate-pulse rounded-xl bg-(--dashboard-border) opacity-30 sm:block" />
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
  onRefresh,
  onDisconnect,
  onConnectProvider,
  onRepositoryAction,
  hideFooterActions = false,
  importModeLabel = { added: "Added", add: "Add" },
}: RepositoryBrowserProps) {
  
  const visibleRepositories = useMemo(() => {
    return activeState.repositories;
  }, [activeState.repositories]);

  const providerLabel = getRepositoryProviderLabel(provider);
  const isReady = activeState.status === "ready";
  const isLoading = activeState.status === "loading" || activeState.status === "connecting" || activeState.status === "auto-connect";
  const isError = activeState.status === "error";

  useEffect(() => {
    if (isError && activeState.message) {
      toast.error(`${providerLabel} Connection Error`, {
        description: activeState.message,
        id: `error-${provider}`,
      });
    }
  }, [isError, activeState.message, providerLabel, provider]);

  const showInitialLoading = (isLoading || isSearching) && visibleRepositories.length === 0;

  return (
    <div className="grid gap-5">
      {/* Utility Actions Bar */}
      {provider && (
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


      {/* Empty State / No Repos Found */}
      {isReady && !isSearching && visibleRepositories.length === 0 && (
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

      {/* Repository List Container */}
      {(showInitialLoading || visibleRepositories.length > 0) && !isError && (
        <div className="relative grid gap-2">
          <div
            className={`grid content-start gap-2 overflow-y-auto pr-2.5 ${listClassName ?? "h-[260px] sm:h-[300px] md:h-[330px]"}`}
            style={{
              scrollbarWidth: "thin",
              scrollbarColor: "var(--dashboard-border) transparent",
              padding: "2px",
              marginRight: "-8px",
            }}
          >
            {showInitialLoading && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-(--dashboard-panel)/30 backdrop-blur-[2px] animate-in fade-in duration-300">
                <div className="relative">
                  <div className="absolute inset-0 animate-ping rounded-full bg-(--dashboard-accent)/20" />
                  <LoaderCircle size={40} className="relative animate-spin text-(--dashboard-accent)" />
                </div>
                <div className="flex flex-col items-center gap-1">
                  <strong className="text-[15px] font-bold text-(--dashboard-text)">
                    Fetching Repositories
                  </strong>
                  <span className="text-[12px] font-medium text-(--dashboard-muted) uppercase tracking-widest">
                    Updating your authorized list
                  </span>
                </div>
              </div>
            )}

            {showInitialLoading ? (
              <div className="animate-in fade-in duration-500">
                <RepositorySkeleton limit={repositoryLimitStep || 5} />
              </div>
            ) : (
              visibleRepositories.map((repository) => {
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
                    className={`group relative grid items-center gap-4 rounded-2xl border px-4 py-2.5 transition-all md:grid-cols-[minmax(0,1fr)_auto] ${
                      isPendingImport ? "opacity-70 grayscale-[0.5]" : ""
                    }`}
                    style={{
                      borderColor: isSelected
                        ? "var(--dashboard-accent)"
                        : "var(--dashboard-border)",
                      background: isSelected
                        ? "var(--dashboard-accent-soft)"
                        : "var(--dashboard-panel)",
                      boxShadow: isSelected 
                        ? "0 4px 12px color-mix(in srgb, var(--dashboard-accent) 12%, transparent)"
                        : "none",
                    }}
                  >
                    {isPendingImport && (
                      <div className="absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-(--dashboard-panel-soft)/40 backdrop-blur-[1px]">
                        <LoaderCircle size={24} className="animate-spin text-(--dashboard-accent)" />
                      </div>
                    )}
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
              })
            )}

            {isLoadingMoreRepositories && (
              <div className="mt-2 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <RepositorySkeleton limit={2} />
              </div>
            )}

            {canLoadMoreRepositories && !hideFooterActions && !isLoadingMoreRepositories && (
              <div className="mt-1 flex flex-col items-center gap-3 py-2">
                <span className="text-[12px] font-bold text-(--dashboard-muted) uppercase tracking-wider">
                   {loadMoreSummary}
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
