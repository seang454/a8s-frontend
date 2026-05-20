"use client";

import {
  startTransition,
  useDeferredValue,
  useEffect,
  useRef,
  useState,
} from "react";
import { LoaderCircle, Plus, X } from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { RepositoryBrowser } from "@/components/projects/repository-selection/RepositoryBrowser";
import { MicroserviceRepositoryToolbar } from "@/components/projects/microservice-repository-selection/MicroserviceRepositoryToolbar";
import {
  buildLoadMoreSummary,
  buildRepositoryCountLabel,
  emptyProviderState,
  extractErrorMessage,
  initialRepositoryLimit,
  repositoryKey,
  repositoryLimitStep,
  toCanvasSelectedRepository,
  type ActiveProviderState,
} from "@/components/projects/microservice-repository-selection/selection-helpers";
import { getRepositoryProviderLabel } from "@/data/deployments/deployment-data";
import {
  fetchRepositoryProviderPreference,
  persistRepositoryProviderPreference,
  readStoredRepositoryProviderPreference,
} from "@/lib/repository-provider-preference";
import { openGitProviderOAuthPopup } from "@/lib/git-provider-oauth-popup";
import { signInWithKeycloak } from "@/lib/auth-client";
import type {
  CanvasImportResponse,
  CanvasSelectedRepository,
} from "@/types/project-canvas";
import type {
  ProviderKey,
  RepositoryListItem,
} from "@/store/slices/repo-import-slice";
import type { RepositoryImportRouteResponse } from "@/types/gitIntegration";

type CanvasAddServicesDialogProps = {
  onClose: () => void;
  onImportSuccess: (
    payload: CanvasImportResponse,
    repository: CanvasSelectedRepository,
  ) => void;
  open: boolean;
};

type ImportRouteErrorCode = "AUTH_SESSION_REQUIRED" | "KEYCLOAK_TOKEN_REQUIRED";

const inputClassName =
  "min-h-12.5 w-full rounded-2xl border border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel-soft)_86%,transparent)_0%,color-mix(in_srgb,var(--dashboard-panel)_92%,transparent)_100%)] px-4 text-[15px] text-(--dashboard-text) outline-none";

const dialogImportMode = "multi-repo";
const addServicesKeycloakRetryStorageKey =
  "a8s-project-canvas-add-services-keycloak-retry";
const keycloakRedirectDelayMs = 1400;

function beginOneTimeKeycloakRetry(storageKey: string) {
  if (typeof window === "undefined") {
    return false;
  }

  if (window.sessionStorage.getItem(storageKey) === "1") {
    return false;
  }

  window.sessionStorage.setItem(storageKey, "1");
  return true;
}

function clearOneTimeKeycloakRetry(storageKey: string) {
  if (typeof window === "undefined") {
    return;
  }

  window.sessionStorage.removeItem(storageKey);
}

function Field({
  children,
  helper,
  label,
}: {
  children: ReactNode;
  helper?: string;
  label: string;
}) {
  return (
    <label className="grid gap-2">
      <span className="text-[12px] font-bold uppercase tracking-[0.12em] text-(--dashboard-muted)">
        {label}
      </span>
      {children}
      <span
        className={`min-h-10 text-[12px] leading-5 text-(--dashboard-muted) ${helper ? "" : "invisible"}`}
        aria-hidden={helper ? undefined : true}
      >
        {helper || " "}
      </span>
    </label>
  );
}

export function CanvasAddServicesDialog({
  onClose,
  onImportSuccess,
  open,
}: CanvasAddServicesDialogProps) {
  const [provider, setProvider] = useState<ProviderKey>("github");
  const [hasResolvedPreferredProvider, setHasResolvedPreferredProvider] =
    useState(false);
  const [providerMenuOpen, setProviderMenuOpen] = useState(false);
  const [hoveredProviderOption, setHoveredProviderOption] =
    useState<ProviderKey | null>(null);
  const [searchValue, setSearchValue] = useState("");
  const [visibleLimit, setVisibleLimit] = useState(initialRepositoryLimit);
  const [isLoadingMoreRepositories, setIsLoadingMoreRepositories] =
    useState(false);
  const [activeState, setActiveState] =
    useState<ActiveProviderState>(emptyProviderState);
  const [selectedRepositories, setSelectedRepositories] = useState<
    CanvasSelectedRepository[]
  >([]);
  const [branch, setBranch] = useState("main");
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<ImportRouteErrorCode | null>(null);
  const providerMenuRef = useRef<HTMLLabelElement | null>(null);
  const deferredSearchValue = useDeferredValue(searchValue);

  useEffect(() => {
    if (!open) {
      return;
    }

    clearOneTimeKeycloakRetry(addServicesKeycloakRetryStorageKey);
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    let cancelled = false;

    async function resolvePreferredProvider() {
      const sessionPreference = await fetchRepositoryProviderPreference().catch(
        () => null,
      );

      if (cancelled) {
        return;
      }

      const nextProvider =
        sessionPreference?.preferredProvider ??
        readStoredRepositoryProviderPreference() ??
        "github";

      if (sessionPreference?.preferredProvider) {
        persistRepositoryProviderPreference(
          sessionPreference.preferredProvider,
        );
      }

      setProvider(nextProvider);
      setHasResolvedPreferredProvider(true);
    }

    void resolvePreferredProvider();

    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    if (!providerMenuOpen) {
      return undefined;
    }

    const handleClickOutside = (event: MouseEvent) => {
      if (!providerMenuRef.current?.contains(event.target as Node)) {
        setProviderMenuOpen(false);
        setHoveredProviderOption(null);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [providerMenuOpen]);

  useEffect(() => {
    if (!open || !hasResolvedPreferredProvider) {
      return;
    }

    let cancelled = false;

    const loadRepositories = async () => {
      setActiveState((current) => ({
        ...current,
        status: "loading",
        message: null,
      }));

      try {
        const params = new URLSearchParams();
        params.set("limit", String(visibleLimit));
        if (deferredSearchValue.trim().length > 0) {
          params.set("query", deferredSearchValue.trim());
        }

        const response = await fetch(
          `/api/git-integrations/${provider}?${params.toString()}`,
          {
            method: "GET",
            cache: "no-store",
          },
        );
        const payload = (await response
          .json()
          .catch(() => null)) as RepositoryImportRouteResponse | null;

        if (cancelled) {
          return;
        }

        if (response.ok && payload && Array.isArray(payload.repositories)) {
          setActiveState({
            hasMore: Boolean(payload.hasMore),
            message: payload.message || null,
            redirectUrl: payload.redirectUrl || null,
            repositories: payload.repositories,
            status: payload.status,
            totalCount:
              typeof payload.totalCount === "number"
                ? payload.totalCount
                : payload.repositories.length,
            accessLevel:
              payload.accessLevel === "private" ? "private" : "public",
            privateAccessAvailable: Boolean(payload.privateAccessAvailable),
          });
          setIsLoadingMoreRepositories(false);
          return;
        }

        setActiveState({
          ...emptyProviderState,
          message: extractErrorMessage(
            payload,
            `Could not load ${getRepositoryProviderLabel(provider)} repositories right now.`,
          ),
          status: "error",
        });
        setIsLoadingMoreRepositories(false);
      } catch {
        if (cancelled) {
          return;
        }

        setActiveState({
          ...emptyProviderState,
          message: `Could not reach ${getRepositoryProviderLabel(provider)} right now.`,
          status: "error",
        });
        setIsLoadingMoreRepositories(false);
      }
    };

    void loadRepositories();

    return () => {
      cancelled = true;
    };
  }, [
    deferredSearchValue,
    hasResolvedPreferredProvider,
    open,
    provider,
    visibleLimit,
  ]);

  if (!open) {
    return null;
  }

  const selectedRepositoryKeys = new Set(
    selectedRepositories.map((repo) => repositoryKey(repo)),
  );
  const visibleRepositoryCount = activeState.repositories.length;
  const canLoadMoreRepositories =
    activeState.status === "ready" &&
    activeState.totalCount > visibleRepositoryCount;
  const repositoryCountLabel = buildRepositoryCountLabel({
    provider,
    visibleRepositoryCount,
    totalCount: activeState.totalCount,
    status: activeState.status,
    canLoadMoreRepositories,
    searchValue: deferredSearchValue,
  });
  const loadMoreSummary = buildLoadMoreSummary({
    visibleRepositoryCount,
    totalCount: activeState.totalCount,
    canLoadMoreRepositories,
    searchValue: deferredSearchValue,
  });
  const statusMessage =
    activeState.status === "loading"
      ? `Checking your ${getRepositoryProviderLabel(provider)} connection.`
      : activeState.status === "connecting"
        ? `Connecting ${getRepositoryProviderLabel(provider)}...`
        : activeState.status === "ready"
          ? repositoryCountLabel
          : activeState.message ||
            `Pick a ${getRepositoryProviderLabel(provider)} repository to continue.`;

  const handleProviderChange = (nextProvider: ProviderKey) => {
    if (nextProvider === provider) {
      setProviderMenuOpen(false);
      setHoveredProviderOption(null);
      return;
    }

    persistRepositoryProviderPreference(nextProvider);
    setProvider(nextProvider);
    setSearchValue("");
    setVisibleLimit(initialRepositoryLimit);
    setActiveState(emptyProviderState);
    setProviderMenuOpen(false);
    setHoveredProviderOption(null);
  };

  const handleRepositoryAction = (repository: RepositoryListItem) => {
    const nextRepository = toCanvasSelectedRepository(repository);
    const nextKey = repositoryKey(nextRepository);

    setSelectedRepositories((current) => {
      const exists = current.some((entry) => repositoryKey(entry) === nextKey);
      return exists
        ? current.filter((entry) => repositoryKey(entry) !== nextKey)
        : [...current, nextRepository];
    });
    setMessage(null);
  };

  const handleConnectProvider = async (
    accessLevel: "public" | "private" = "public",
  ) => {
    persistRepositoryProviderPreference(provider);
    setActiveState((current) => ({
      ...current,
      message: null,
      status: "connecting",
    }));

    try {
      const redirectTo = `${window.location.pathname}${window.location.search}`;
      const response = await fetch(`/api/git-integrations/${provider}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          accessLevel,
          popup: provider === "gitlab",
          redirectTo,
        }),
      });
      const payload = (await response.json().catch(() => null)) as {
        message?: string;
        url?: string;
      } | null;

      if (!response.ok) {
        setActiveState((current) => ({
          ...current,
          message: extractErrorMessage(
            payload,
            `Failed to connect ${getRepositoryProviderLabel(provider)}.`,
          ),
          status: "error",
        }));
        return;
      }

      const redirectUrl =
        payload?.url && typeof payload.url === "string"
          ? payload.url.trim()
          : "";

      if (!redirectUrl) {
        setActiveState((current) => ({
          ...current,
          message: `A ${getRepositoryProviderLabel(provider)} redirect URL was not returned.`,
          status: "error",
        }));
        return;
      }

      if (provider === "github" && redirectUrl.includes("github.com/apps/")) {
        window.sessionStorage.setItem("a8s:github-app-return-url", redirectTo);
      }

      if (provider === "gitlab" && openGitProviderOAuthPopup(redirectUrl)) {
        return;
      }
      window.location.assign(redirectUrl);
    } catch {
      setActiveState((current) => ({
        ...current,
        message: `Could not connect ${getRepositoryProviderLabel(provider)} right now.`,
        status: "error",
      }));
    }
  };

  const handleImport = async () => {
    if (selectedRepositories.length === 0) {
      setStatus("error");
      setErrorCode(null);
      clearOneTimeKeycloakRetry(addServicesKeycloakRetryStorageKey);
      setMessage("Select at least one repository before importing services.");
      return;
    }

    setStatus("loading");
    setMessage(null);
    setErrorCode(null);

    try {
      for (const selectedRepository of selectedRepositories) {
        const response = await fetch("/api/project-canvas/import", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            branch,
            repoUrl: selectedRepository.htmlUrl,
          }),
        });
        const payload = (await response.json().catch(() => null)) as
          | CanvasImportResponse
          | { code?: ImportRouteErrorCode; message?: string }
          | null;

        if (!response.ok || !payload || !("services" in payload)) {
          if (
            payload &&
            "code" in payload &&
            (payload.code === "AUTH_SESSION_REQUIRED" ||
              payload.code === "KEYCLOAK_TOKEN_REQUIRED")
          ) {
            if (beginOneTimeKeycloakRetry(addServicesKeycloakRetryStorageKey)) {
              setStatus("loading");
              setErrorCode(null);
              setMessage(
                "Redirecting you to refresh your secure Keycloak session...",
              );
              toast.error(
                payload.code === "AUTH_SESSION_REQUIRED"
                  ? "Your session expired. Redirecting you to sign in again."
                  : "Your Keycloak sign-in expired. Redirecting you to sign in again.",
              );
              await new Promise((resolve) =>
                window.setTimeout(resolve, keycloakRedirectDelayMs),
              );
              await signInWithKeycloak("/project/new/canvas");
              return;
            }

            setStatus("error");
            setErrorCode(payload.code);
            setMessage(
              payload.code === "AUTH_SESSION_REQUIRED"
                ? "Your authenticated session is no longer active. Sign in again to continue."
                : "A fresh Keycloak session is required before importing services.",
            );
            return;
          }

          setStatus("error");
          setErrorCode(null);
          clearOneTimeKeycloakRetry(addServicesKeycloakRetryStorageKey);
          setMessage(
            payload &&
              "message" in payload &&
              typeof payload.message === "string"
              ? payload.message
              : `Could not import services from ${selectedRepository.fullName}.`,
          );
          return;
        }

        onImportSuccess(payload, selectedRepository);
      }

      // All repos scanned successfully
      setSelectedRepositories([]);
      setBranch("main");
      setStatus("idle");
      setMessage(null);
      setErrorCode(null);
      clearOneTimeKeycloakRetry(addServicesKeycloakRetryStorageKey);
      onClose();
    } catch {
      setStatus("error");
      setErrorCode(null);
      clearOneTimeKeycloakRetry(addServicesKeycloakRetryStorageKey);
      setMessage("The additional repository scan could not reach the backend.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/30 px-4 py-6 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="grid w-full max-w-3xl overflow-hidden rounded-4xl border border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel)_98%,white_2%)_0%,var(--dashboard-panel-soft)_100%)] shadow-[0_28px_54px_var(--dashboard-shadow)] max-h-[calc(100vh-3rem)] grid-rows-[auto_minmax(0,1fr)_auto_auto]">
        <div className="flex items-start justify-between gap-4">
          <div className="grid gap-2 px-6 pt-6">
            <span className="text-[12px] font-bold uppercase tracking-[0.18em] text-(--dashboard-accent)">
              Add Services
            </span>
            <h2 className="text-[28px] font-extrabold tracking-[-0.04em] text-(--dashboard-text)">
              Import Another Repository
            </h2>
            <p className="text-[15px] leading-7 text-(--dashboard-muted)">
              Scan another repository through the backend detection flow and
              merge its detected services into this canvas.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 mr-6 mt-6 shrink-0 items-center justify-center rounded-[14px] border border-(--dashboard-border) bg-(--dashboard-panel) text-(--dashboard-muted-strong) transition-colors hover:border-[color-mix(in_srgb,var(--dashboard-accent)_22%,var(--dashboard-border)_78%)] hover:text-(--dashboard-text)"
          >
            <X size={16} />
          </button>
        </div>

        <div className="grid min-h-0 gap-4 overflow-y-auto px-6 py-4">
          <MicroserviceRepositoryToolbar
            importMode={dialogImportMode}
            provider={provider}
            providerMenuOpen={providerMenuOpen}
            hoveredProviderOption={hoveredProviderOption}
            providerMenuRef={providerMenuRef}
            searchValue={searchValue}
            selectedCount={selectedRepositories.length}
            statusMessage={statusMessage}
            onHoverProviderOption={setHoveredProviderOption}
            onProviderChange={handleProviderChange}
            onSearchChange={(nextValue) => {
              setSearchValue(nextValue);
              startTransition(() => {
                setVisibleLimit(initialRepositoryLimit);
              });
            }}
            onToggleProviderMenu={() =>
              setProviderMenuOpen((current) => !current)
            }
          />

          <RepositoryBrowser
            activeState={activeState}
            canLoadMoreRepositories={canLoadMoreRepositories}
            deferredSearchValue={deferredSearchValue}
            isLoadingMoreRepositories={isLoadingMoreRepositories}
            isSearching={deferredSearchValue.length > 0 && activeState.status === "loading"}
            listClassName="max-h-[min(30vh,240px)]"
            loadMoreSummary={loadMoreSummary}
            provider={provider}
            selectedRepositoryKeys={selectedRepositoryKeys}
            repositoryLimitStep={repositoryLimitStep}
            onConnectProvider={handleConnectProvider}
            onLoadMore={() => {
              setIsLoadingMoreRepositories(true);
              startTransition(() => {
                setVisibleLimit((current) => current + repositoryLimitStep);
              });
            }}
            onRepositoryAction={handleRepositoryAction}
            importModeLabel={{ added: "Cancel", add: "Select" }}
          />

          <div className="grid gap-4">
            <Field label="Branch">
              <input
                value={branch}
                onChange={(event) => setBranch(event.target.value)}
                placeholder="main"
                className={inputClassName}
              />
            </Field>
          </div>
        </div>

        {message ? (
          <div
            className={`grid gap-3 rounded-4.5 border px-4 py-3 text-[14px] leading-6 ${
              status === "error"
                ? "border-[color-mix(in_srgb,#ff8a7a_34%,var(--dashboard-border)_66%)] bg-[color-mix(in_srgb,#fff0ed_84%,var(--dashboard-panel)_16%)] text-[#a54336]"
                : "border-(--dashboard-border) bg-(--dashboard-panel) text-(--dashboard-text)"
            }`}
            style={{ margin: "0 1.5rem 1rem" }}
          >
            <span>{message}</span>
            {status === "error" && errorCode ? (
              <span className="text-[12px] leading-5 text-current/80">
                Sign in again to continue if the redirect did not complete.
              </span>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-(--dashboard-border-soft) bg-[color-mix(in_srgb,var(--dashboard-panel)_92%,transparent)] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 items-center justify-center rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) px-4 text-[15px] font-bold text-(--dashboard-text)"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleImport}
            disabled={status === "loading" || selectedRepositories.length === 0}
            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl px-4 text-[15px] font-bold ${
              status === "loading" || !selectedRepositories
                ? "cursor-not-allowed bg-[linear-gradient(135deg,color-mix(in_srgb,var(--dashboard-accent)_38%,white_62%),#f1c3ab)] text-white/80"
                : "bg-[linear-gradient(135deg,var(--dashboard-accent),#ff8b45)] text-[#fff7ed]"
            }`}
          >
            {status === "loading" ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <Plus size={16} />
            )}
            Add Services
          </button>
        </div>
      </div>
    </div>
  );
}
