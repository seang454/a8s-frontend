"use client";

import { useDeferredValue, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  FolderGit2,
  GitBranch,
  LoaderCircle,
  Search,
  Sparkles,
} from "lucide-react";
import { buildRepositoryUrl } from "@/data/deployments/deployment-data";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import { selectRepoImportSelectedRepository } from "@/store/selectors/repo-import-selectors";
import { setProjectSetupRepository } from "@/store/slices/project-setup-slice";
import {
  setRepoImportSelectedRepository,
  type RepositoryListItem,
} from "@/store/slices/repo-import-slice";
import type { RepositoryImportRouteResponse } from "@/types/gitIntegration";

const inputClassName =
  "min-h-[50px] w-full rounded-2xl border border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel-soft)_86%,transparent)_0%,color-mix(in_srgb,var(--dashboard-panel)_92%,transparent)_100%)] px-4 text-[15px] text-(--dashboard-text) outline-none";

function extractErrorMessage(payload: unknown, fallback: string) {
  if (
    payload
    && typeof payload === "object"
    && "message" in payload
    && typeof payload.message === "string"
    && payload.message.trim().length > 0
  ) {
    return payload.message.trim();
  }

  return fallback;
}

export function MicroserviceRepositorySelectionPageContent() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const selectedRepository = useAppSelector(selectRepoImportSelectedRepository);
  const [searchValue, setSearchValue] = useState("");
  const [visibleLimit, setVisibleLimit] = useState(8);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">("loading");
  const [message, setMessage] = useState<string | null>(null);
  const [repositories, setRepositories] = useState<RepositoryListItem[]>([]);
  const deferredSearchValue = useDeferredValue(searchValue);

  useEffect(() => {
    let active = true;

    const loadRepositories = async () => {
      setStatus("loading");
      setMessage(null);

      try {
        const params = new URLSearchParams();
        params.set("limit", String(visibleLimit));
        if (deferredSearchValue.trim().length > 0) {
          params.set("query", deferredSearchValue.trim());
        }

        const response = await fetch(`/api/git-integrations/github?${params.toString()}`, {
          method: "GET",
          cache: "no-store",
        });
        const payload = (await response.json().catch(() => null)) as RepositoryImportRouteResponse | null;

        if (!active) {
          return;
        }

        if (
          response.ok
          && payload
          && payload.status === "ready"
          && Array.isArray(payload.repositories)
        ) {
          setRepositories(payload.repositories);
          setStatus("ready");
          setMessage(
            payload.repositories.length > 0
              ? `Showing ${payload.repositories.length} GitHub repos ready for import.`
              : deferredSearchValue.trim().length > 0
                ? "No GitHub repositories matched this search."
                : "No GitHub repositories are available right now.",
          );
          return;
        }

        setRepositories([]);
        setStatus("error");
        setMessage(extractErrorMessage(payload, "Could not load your GitHub repositories right now."));
      } catch {
        if (!active) {
          return;
        }
        setRepositories([]);
        setStatus("error");
        setMessage("Could not reach the GitHub repository list right now.");
      }
    };

    void loadRepositories();

    return () => {
      active = false;
    };
  }, [deferredSearchValue, visibleLimit]);

  const canLoadMore = useMemo(
    () => status === "ready" && repositories.length >= visibleLimit && deferredSearchValue.trim().length === 0,
    [deferredSearchValue, repositories.length, status, visibleLimit],
  );

  const handleSelectRepository = (repository: RepositoryListItem) => {
    dispatch(setRepoImportSelectedRepository(repository));
    dispatch(setProjectSetupRepository(repository.htmlUrl || buildRepositoryUrl(repository.provider, repository.fullName || repository.name)));
  };

  return (
    <section className="grid w-full gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="grid max-w-4xl gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/project/new"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel-soft)_80%,transparent)_0%,color-mix(in_srgb,var(--dashboard-panel)_96%,transparent)_100%)] text-(--dashboard-muted-strong)"
            >
              <ArrowLeft size={16} />
            </Link>

            <h1 className="text-[clamp(28px,4vw,40px)] font-extrabold tracking-[-0.04em] text-(--dashboard-text)">
              Select Repository
            </h1>

            <span className="inline-flex min-h-8.5 items-center justify-center gap-2 rounded-full border border-[color-mix(in_srgb,var(--dashboard-accent)_24%,var(--dashboard-border)_76%)] bg-(--dashboard-accent-soft) px-3 text-[12px] font-bold uppercase tracking-[0.08em] text-(--dashboard-accent)">
              <Sparkles size={14} />
              Step 2 of 4
            </span>
          </div>

          <p className="max-w-3xl text-[15px] leading-7 text-(--dashboard-muted)">
            Start with the repository first. After you import one, the next screen will focus only on
            scanning and reviewing detected microservices.
          </p>
        </div>

        <button
          type="button"
          onClick={() => router.push("/project/new/import")}
          disabled={!selectedRepository}
          className={`inline-flex min-h-11.5 items-center justify-center gap-2 rounded-2xl px-4 text-[15px] font-bold ${
            selectedRepository
              ? "bg-[linear-gradient(135deg,var(--dashboard-accent),#ff8b45)] text-[#fff7ed] shadow-[0_16px_30px_var(--dashboard-shadow)]"
              : "cursor-not-allowed bg-[linear-gradient(135deg,color-mix(in_srgb,var(--dashboard-accent)_38%,white_62%),#f1c3ab)] text-white/80"
          }`}
        >
          Continue to Scan
        </button>
      </div>

      <section className="grid gap-5 rounded-[32px] border border-(--dashboard-border) bg-[radial-gradient(circle_at_top_right,color-mix(in_srgb,var(--dashboard-accent-soft)_72%,transparent)_0%,transparent_34%),linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel)_98%,white_2%)_0%,var(--dashboard-panel-soft)_100%)] p-6 shadow-[0_24px_42px_var(--dashboard-shadow)]">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <div className="grid gap-2">
            <span className="text-[12px] font-bold uppercase tracking-[0.16em] text-(--dashboard-accent)">
              GitHub Repositories
            </span>
            <h2 className="text-[clamp(24px,3vw,34px)] font-extrabold tracking-[-0.04em] text-(--dashboard-text)">
              Import your code repository to get started
            </h2>
            <p className="text-[15px] leading-7 text-(--dashboard-muted)">
              Keep the repository browsing here so the scan page stays focused on branch selection,
              service detection, and the preview state.
            </p>
          </div>

          {selectedRepository ? (
            <span className="inline-flex min-h-8.5 items-center justify-center gap-2 rounded-full border border-[color-mix(in_srgb,var(--dashboard-accent)_28%,var(--dashboard-border)_72%)] bg-(--dashboard-accent-soft) px-3 text-[12px] font-bold uppercase tracking-[0.08em] text-(--dashboard-accent)">
              <Check size={12} />
              {selectedRepository.fullName || selectedRepository.name} imported
            </span>
          ) : null}
        </div>

        <label className="relative grid">
          <input
            type="search"
            value={searchValue}
            onChange={(event) => {
              setSearchValue(event.target.value);
              setVisibleLimit(8);
            }}
            placeholder="Search repositories"
            className={`${inputClassName} pl-11`}
          />
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-(--dashboard-muted)">
            <Search size={16} />
          </span>
        </label>

        <div className="grid gap-3">
          {status === "loading" ? (
            <div className="grid justify-items-center gap-2 rounded-3xl border border-(--dashboard-border) bg-(--dashboard-panel) px-4 py-10 text-center">
              <LoaderCircle size={20} className="animate-spin text-(--dashboard-accent)" />
              <span className="text-[14px] text-(--dashboard-muted)">Loading repositories</span>
            </div>
          ) : null}

          {status !== "loading" && repositories.length === 0 ? (
            <div className="grid justify-items-center gap-2 rounded-3xl border border-(--dashboard-border) bg-(--dashboard-panel) px-4 py-10 text-center">
              <FolderGit2 size={20} className="text-(--dashboard-accent)" />
              <span className="text-[14px] text-(--dashboard-muted)">
                {message || "No repositories are ready for import right now."}
              </span>
            </div>
          ) : null}

          {repositories.length > 0 ? (
            <div className="grid gap-1 rounded-3xl border border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel)_97%,white_3%)_0%,var(--dashboard-panel-soft)_100%)] px-5 py-3">
              {repositories.map((repository) => {
                const repositoryLabel = repository.fullName || repository.name;
                const repositoryUrl =
                  repository.htmlUrl || buildRepositoryUrl(repository.provider, repositoryLabel);
                const isSelected =
                  selectedRepository?.provider === repository.provider
                  && selectedRepository?.id === repository.id
                  && selectedRepository?.name === repository.name;

                return (
                  <div
                    key={`${repository.provider}:${repository.id ?? repositoryLabel}`}
                    className={`grid gap-3 py-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center ${
                      isSelected
                        ? "border-b border-[color-mix(in_srgb,var(--dashboard-accent)_35%,var(--dashboard-border)_65%)] bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-accent-soft)_62%,transparent)_0%,transparent_100%)]"
                        : "border-b border-(--dashboard-border)"
                    } last:border-b-0`}
                  >
                    <div className="grid gap-1.5 min-w-0">
                      <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                        <span className="h-3.5 w-3.5 rounded-full bg-[linear-gradient(135deg,var(--primary),var(--secondary))]" />
                        <strong className="truncate text-[15px] text-(--dashboard-text)" title={repositoryLabel}>
                          {repositoryLabel}
                        </strong>
                        <a
                          href={repositoryUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-[12px] text-(--dashboard-muted)"
                        >
                          Open
                          <ArrowUpRight size={12} />
                        </a>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="inline-flex min-h-6 items-center gap-[7px] rounded-full border border-(--dashboard-border) bg-(--dashboard-panel) px-2 text-[12px] text-(--dashboard-text)">
                          <GitBranch size={12} />
                          {repository.defaultBranch || "No default branch"}
                        </span>
                        <span className="text-[12px] text-(--dashboard-muted)">
                          {repository.privateRepo ? "Private repository" : "Public repository"}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSelectRepository(repository)}
                      className={`inline-flex min-h-7.5 items-center justify-center gap-2 rounded-[12px] px-3 text-[12px] font-bold ${
                        isSelected
                          ? "bg-[linear-gradient(135deg,color-mix(in_srgb,var(--secondary)_90%,white_10%),var(--secondary))] text-[#fff7ed] shadow-[0_10px_20px_rgb(255_106_24_/_0.16)]"
                          : "bg-[linear-gradient(135deg,var(--primary),var(--secondary))] text-[#fff7ed] shadow-[0_10px_20px_rgb(255_106_24_/_0.16)]"
                      }`}
                    >
                      {isSelected ? "Imported" : "Import"}
                    </button>
                  </div>
                );
              })}
            </div>
          ) : null}

          {canLoadMore ? (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setVisibleLimit((current) => current + 8)}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-[14px] border border-(--dashboard-border) bg-(--dashboard-panel) px-4 text-[14px] font-semibold text-(--dashboard-text)"
              >
                Load 8 more
              </button>
            </div>
          ) : null}
        </div>
      </section>
    </section>
  );
}
