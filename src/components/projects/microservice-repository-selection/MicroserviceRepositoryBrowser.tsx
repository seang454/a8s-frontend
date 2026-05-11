"use client";

import { ArrowUpRight, Check, FolderGit2, GitBranch, LoaderCircle } from "lucide-react";
import { useState } from "react";
import { RepoProviderMark } from "@/components/dashboard/RepoProviderMark";
import { PrivateRepositoryAccessModal } from "@/components/projects/PrivateRepositoryAccessModal";
import {
  buildRepositoryUrl,
  getRepositoryProviderLabel,
} from "@/data/deployments/deployment-data";
import type { CanvasImportMode } from "@/types/project-canvas";
import type {
  ProviderKey,
  RepositoryListItem,
} from "@/store/slices/repo-import-slice";
import type { ActiveProviderState } from "./selection-helpers";
import {
  buildSelectionLabel,
  repositoryKey,
  toCanvasSelectedRepository,
} from "./selection-helpers";

type Props = {
  activeState: ActiveProviderState;
  canLoadMoreRepositories: boolean;
  deferredSearchValue: string;
  importMode: CanvasImportMode;
  isLoadingMoreRepositories: boolean;
  listClassName?: string;
  loadMoreSummary: string;
  pendingImportRepositoryKey?: string | null;
  provider: ProviderKey;
  selectedRepositoryKeys: Set<string>;
  onConnectProvider: (accessLevel?: "public" | "private") => void;
  onLoadMore: () => void;
  onRepositoryAction: (repository: RepositoryListItem) => void;
};

export function MicroserviceRepositoryBrowser({
  activeState,
  canLoadMoreRepositories,
  deferredSearchValue,
  importMode,
  isLoadingMoreRepositories,
  listClassName,
  loadMoreSummary,
  pendingImportRepositoryKey,
  provider,
  selectedRepositoryKeys,
  onConnectProvider,
  onLoadMore,
  onRepositoryAction,
}: Props) {
  const activeRepositories = activeState.repositories;
  const [accessModalOpen, setAccessModalOpen] = useState(false);
  const providerLabel = getRepositoryProviderLabel(provider);

  return (
    <div className="grid gap-3">
      {activeState.status === "loading" ? (
        <div className="grid justify-items-center gap-2.5 rounded-[18px] border border-(--dashboard-border) bg-[color-mix(in_srgb,var(--dashboard-panel)_84%,transparent)] px-4.5 py-6.5 text-center">
          <span className="inline-flex h-11.5 w-11.5 items-center justify-center rounded-[18px] border border-(--dashboard-border) bg-(--dashboard-panel) text-(--dashboard-accent)">
            <LoaderCircle size={20} className="animate-spin" />
          </span>
          <div className="grid gap-1.5">
            <strong className="text-[15px] font-semibold text-(--dashboard-text)">
              Loading repositories
            </strong>
            <span className="text-[14px] text-(--dashboard-muted)">
              We&apos;re checking which Git provider should feed this microservice workspace.
            </span>
          </div>
        </div>
      ) : null}

      {activeState.status === "ready" && activeRepositories.length > 0 ? (
        <>
          {!activeState.privateAccessAvailable ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-(--dashboard-border) bg-[color-mix(in_srgb,var(--dashboard-panel)_84%,transparent)] px-3.5 py-3">
              <span className="text-[13px] leading-5 text-(--dashboard-muted)">
                Showing public repositories only.
              </span>
              <button
                type="button"
                onClick={() => setAccessModalOpen(true)}
                className="inline-flex min-h-8 items-center justify-center rounded-[18px] border border-(--dashboard-border) bg-(--dashboard-panel) px-3 text-[12px] font-bold text-(--dashboard-text)"
              >
                Allow private repositories
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-(--dashboard-border) bg-[color-mix(in_srgb,var(--dashboard-panel)_84%,transparent)] px-3.5 py-3">
              <span className="text-[13px] leading-5 text-(--dashboard-muted)">
                Private repositories are allowed for this provider.
              </span>
              <button
                type="button"
                onClick={() => setAccessModalOpen(true)}
                className="inline-flex min-h-8 items-center justify-center rounded-[18px] border border-(--dashboard-border) bg-(--dashboard-panel) px-3 text-[12px] font-bold text-(--dashboard-text)"
              >
                Change access
              </button>
            </div>
          )}

          <div
            className={`grid content-start gap-2.5 overflow-y-auto pr-2.5 ${listClassName ?? "max-h-[clamp(460px,62vh,470px)]"}`}
          >
            {activeRepositories.map((repository) => {
              const repositorySelection = toCanvasSelectedRepository(repository);
              const key = repositoryKey(repositorySelection);
              const isSelected = selectedRepositoryKeys.has(key);
              const isPendingImport = pendingImportRepositoryKey === key;
              const repositoryLabel = buildSelectionLabel(repository);
              const repositoryUrl =
                repository.htmlUrl
                || buildRepositoryUrl(
                  repository.provider,
                  repositoryLabel,
                );

              return (
                <div
                  key={`${repository.provider}:${repository.id ?? repositoryLabel}`}
                  className="grid items-center gap-3 rounded-[18px] border px-3.5 py-3.5 md:grid-cols-[minmax(0,1fr)_auto]"
                  style={{
                    borderColor: isSelected
                      ? "color-mix(in srgb, var(--dashboard-accent) 35%, var(--dashboard-border) 65%)"
                      : "var(--dashboard-border)",
                    background: isSelected
                      ? "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-accent-soft) 62%, var(--dashboard-panel) 38%) 0%, color-mix(in srgb, var(--dashboard-panel) 94%, transparent) 100%)"
                      : "color-mix(in srgb, var(--dashboard-panel) 84%, transparent)",
                  }}
                >
                  <div className="grid min-w-0 gap-1.5">
                    <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                      <span className="inline-flex h-3.5 w-3.5 shrink-0 rounded-full bg-[linear-gradient(135deg,var(--primary),var(--secondary))]" />

                      <strong
                        className="min-w-0 overflow-hidden whitespace-nowrap text-[15px] font-semibold text-(--dashboard-text) text-ellipsis"
                        title={repositoryLabel}
                      >
                        {repositoryLabel}
                      </strong>

                      <a
                        href={repositoryUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-[12px] text-(--dashboard-muted) no-underline"
                      >
                        Open
                        <ArrowUpRight size={12} />
                      </a>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="inline-flex min-h-6 items-center gap-1.75 rounded-full border border-(--dashboard-border) bg-(--dashboard-panel) px-2 text-[12px] text-(--dashboard-text)">
                        <GitBranch size={12} />
                        {repository.defaultBranch || "No default branch"}
                      </span>

                      <span className="inline-flex min-h-6 items-center gap-1.75 rounded-full border border-(--dashboard-border-soft) bg-[color-mix(in_srgb,var(--dashboard-panel-soft)_72%,transparent)] px-2 text-[12px] text-(--dashboard-muted-strong)">
                        <RepoProviderMark provider={repository.provider} compact />
                        {repository.privateRepo ? "Private" : "Public"}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRepositoryAction(repository)}
                    disabled={isPendingImport}
                    className="inline-flex min-h-8 items-center justify-center gap-2 rounded-[18px] px-3.5 text-[12px] font-bold shadow-[0_6px_14px_rgb(255_106_24/0.14)]"
                    style={{
                      color: isSelected ? "var(--dashboard-text)" : "#fff7ed",
                      backgroundImage: isSelected
                        ? "linear-gradient(135deg, color-mix(in srgb, var(--dashboard-accent-soft) 78%, white 22%), color-mix(in srgb, var(--dashboard-panel) 92%, white 8%))"
                        : "linear-gradient(135deg, var(--primary), var(--secondary))",
                      cursor: isPendingImport ? "wait" : "pointer",
                      opacity: isPendingImport ? 0.9 : 1,
                    }}
                  >
                    {isPendingImport ? (
                      <LoaderCircle size={14} className="animate-spin" />
                    ) : isSelected ? (
                      <Check size={14} strokeWidth={2.4} />
                    ) : null}
                    {isPendingImport
                      ? "Opening scan..."
                      : importMode === "mono-repo"
                        ? isSelected
                          ? "Imported"
                          : "Import"
                        : isSelected
                          ? "Added"
                          : "Add"}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-(--dashboard-border) pt-2.5">
            <div className="grid gap-1">
              <span className="text-[14px] font-semibold text-(--dashboard-text)">
                {loadMoreSummary}
              </span>
              <span className="text-[12px] text-(--dashboard-muted)">
                {isLoadingMoreRepositories
                  ? "Pulling the next batch now. The list will expand as soon as it finishes."
                  : deferredSearchValue.length > 0
                    ? "Showing the first matches first. Load more if you need the rest."
                    : canLoadMoreRepositories
                      ? "Load the next batch only when you need it, so this screen stays fast."
                      : "You've reached the end of the repository list for this provider."}
              </span>
            </div>

            {canLoadMoreRepositories ? (
              <button
                type="button"
                onClick={onLoadMore}
                disabled={isLoadingMoreRepositories}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-[18px] border border-(--dashboard-border) bg-(--dashboard-panel) px-4 text-[14px] font-semibold text-(--dashboard-text)"
                style={{
                  cursor: isLoadingMoreRepositories ? "wait" : "pointer",
                  opacity: isLoadingMoreRepositories ? 0.84 : 1,
                }}
              >
                {isLoadingMoreRepositories ? (
                  <LoaderCircle size={15} className="animate-spin" />
                ) : null}
                {isLoadingMoreRepositories
                  ? "Loading more..."
                  : "Load 8 more"}
              </button>
            ) : null}
          </div>
        </>
      ) : null}

      {activeState.status === "ready" && activeRepositories.length === 0 ? (
        <div className="grid justify-items-center gap-2.5 rounded-[18px] border border-(--dashboard-border) bg-[color-mix(in_srgb,var(--dashboard-panel)_84%,transparent)] px-4.5 py-6.5 text-center">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-[18px] border border-(--dashboard-border) bg-(--dashboard-panel) text-(--dashboard-accent)">
            <FolderGit2 size={20} />
          </span>
          <div className="grid gap-1.5">
            <strong className="text-[15px] font-semibold text-(--dashboard-text)">
              No repositories found
            </strong>
            <span className="text-[14px] text-(--dashboard-muted)">
              {deferredSearchValue.length > 0
                ? "Try a different search term or clear the filter to see more repositories."
                : "This provider is connected, but there are no repositories available right now."}
            </span>
          </div>
        </div>
      ) : null}

      {(activeState.status === "connect-required"
        || activeState.status === "auto-connect"
        || activeState.status === "connecting") ? (
        <div className="grid gap-3.5 rounded-[18px] border border-(--dashboard-border) bg-[color-mix(in_srgb,var(--dashboard-panel)_84%,transparent)] px-4.5 py-5">
          <div className="grid gap-2">
            <span className="inline-flex h-10.5 w-10.5 items-center justify-center rounded-[18px] border border-(--dashboard-border) bg-(--dashboard-panel) text-(--dashboard-accent)">
              <RepoProviderMark provider={provider} compact />
            </span>
            <div className="grid gap-1.5">
              <strong className="text-[15px] font-semibold text-(--dashboard-text)">
                Connect {providerLabel}
              </strong>
              <span className="text-[14px] leading-6 text-(--dashboard-muted)">
                {activeState.status === "connecting"
                  ? `Connecting ${providerLabel} for this workspace.`
                  : activeState.message
                    || `Connect ${providerLabel} first, then we'll load repositories here automatically.`}
              </span>
            </div>
          </div>

          <div className="flex justify-start">
            <button
              type="button"
              onClick={() => setAccessModalOpen(true)}
              disabled={activeState.status === "connecting"}
              className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-[18px] px-4 text-[14px] font-bold ${
                activeState.status === "connecting"
                  ? "cursor-not-allowed bg-[color-mix(in_srgb,var(--dashboard-panel-soft)_80%,white_20%)] text-white/80"
                  : "bg-[linear-gradient(135deg,var(--primary),var(--secondary))] text-[#fff7ed] shadow-[0_6px_14px_rgb(255_106_24/0.14)]"
              }`}
            >
              {activeState.status === "connecting" ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : null}
              {activeState.status === "connecting"
                ? "Connecting..."
                : `Connect ${getRepositoryProviderLabel(provider)}`}
            </button>
          </div>
        </div>
      ) : null}

      {activeState.status === "error" ? (
        <div className="grid gap-2.5 rounded-[18px] border border-[color-mix(in_srgb,#ff8a7a_34%,var(--dashboard-border)_66%)] bg-[color-mix(in_srgb,#fff0ed_84%,var(--dashboard-panel)_16%)] px-4.5 py-5">
          <strong className="text-[15px] font-semibold text-[#a54336]">
            {getRepositoryProviderLabel(provider)} needs attention
          </strong>
          <span className="text-[14px] leading-6 text-[#a54336]">
            {activeState.message
              || `We couldn't load ${getRepositoryProviderLabel(provider)} repositories right now.`}
          </span>
        </div>
      ) : null}
      <PrivateRepositoryAccessModal
        open={accessModalOpen}
        providerLabel={providerLabel}
        busy={activeState.status === "connecting"}
        mode={activeState.privateAccessAvailable ? "change" : "connect"}
        onClose={() => setAccessModalOpen(false)}
        onConfirm={(accessLevel) => {
          setAccessModalOpen(false);
          onConnectProvider(accessLevel);
        }}
      />
    </div>
  );
}
