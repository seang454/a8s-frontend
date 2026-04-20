"use client";

import {
  startTransition,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FolderGit2,
  FolderSearch2,
  GitBranch,
  Layers3,
  LoaderCircle,
  ShieldCheck,
  Sparkles,
  Workflow,
} from "lucide-react";
import { toast } from "sonner";
import { buildRepositoryUrl } from "@/data/deployments/deployment-data";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import { authClient, signInWithKeycloak } from "@/lib/auth-client";
import {
  emptyProjectCanvasDraftStorage,
  loadProjectCanvasDraftStorage,
  saveProjectCanvasDraftStorage,
} from "@/lib/project-canvas-storage";
import { selectProjectCanvasState } from "@/store/selectors/project-canvas-selectors";
import {
  selectProjectSetupProjectName,
  selectProjectSetupRepository,
} from "@/store/selectors/project-setup-selectors";
import { selectRepoImportSelectedRepository } from "@/store/selectors/repo-import-selectors";
import {
  setProjectCanvasDraft,
  setProjectCanvasImportResult,
} from "@/store/slices/project-canvas-slice";
import type {
  CanvasImportedService,
  CanvasImportMode,
  CanvasImportResponse,
  CanvasSelectedRepository,
} from "@/types/project-canvas";

const inputClassName =
  "min-h-12.5 w-full rounded-2xl border border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel-soft)_86%,transparent)_0%,color-mix(in_srgb,var(--dashboard-panel)_92%,transparent)_100%)] px-4 text-[15px] text-(--dashboard-text) outline-none";
const scanKeycloakRetryStorageKey = "a8s-project-canvas-import-keycloak-retry";
const keycloakRedirectDelayMs = 1400;

type ScanErrorCode =
  | "AUTH_SESSION_REQUIRED"
  | "KEYCLOAK_TOKEN_REQUIRED";

class ProjectCanvasScanError extends Error {
  code: ScanErrorCode | null;

  constructor(message: string, code: ScanErrorCode | null = null) {
    super(message);
    this.code = code;
  }
}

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
      <span className="text-[12px] font-bold uppercase tracking-[0.08em] text-(--dashboard-muted)">
        {label}
      </span>
      {children}
      {helper ? (
        <span className="text-[12px] leading-5 text-(--dashboard-muted)">
          {helper}
        </span>
      ) : null}
    </label>
  );
}

function toSelectedRepository(
  repository:
    | {
        provider: "github" | "gitlab";
        id: string | null;
        name: string;
        fullName: string | null;
        htmlUrl: string | null;
        defaultBranch: string | null;
        privateRepo: boolean;
      }
    | null
    | undefined,
): CanvasSelectedRepository | null {
  if (!repository) {
    return null;
  }

  const fullName = repository.fullName || repository.name;

  return {
    provider: repository.provider,
    id: repository.id,
    name: repository.name,
    fullName,
    htmlUrl:
      repository.htmlUrl || buildRepositoryUrl(repository.provider, fullName),
    defaultBranch: repository.defaultBranch || "main",
    privateRepo: repository.privateRepo,
  };
}

function dedupeServices(services: CanvasImportedService[]) {
  const latestByKey = new Map<string, CanvasImportedService>();
  const keyOrder: string[] = [];

  for (const service of services) {
    const key = `${service.repoFullName}::${service.path}::${service.name}`;
    if (!latestByKey.has(key)) {
      keyOrder.push(key);
    }
    latestByKey.set(key, service);
  }

  return keyOrder
    .map((key) => latestByKey.get(key))
    .filter((service): service is CanvasImportedService => Boolean(service));
}

function normalizeProjectName(
  value: string,
  repositories: CanvasSelectedRepository[],
  importMode: CanvasImportMode,
) {
  const trimmedValue = value.trim();
  if (trimmedValue.length > 0) {
    return trimmedValue;
  }

  if (importMode === "mono-repo") {
    const monoName =
      repositories[0]?.fullName.split("/").pop() || "microservice-workspace";
    return monoName.replace(/\.git$/i, "");
  }

  const firstRepositoryOwner = repositories[0]?.fullName.split("/")[0];
  if (firstRepositoryOwner) {
    return `${firstRepositoryOwner}-microservice-workspace`;
  }

  return "microservice-workspace";
}

function readinessTone(ready: boolean) {
  return ready ? "#59b45a" : "var(--dashboard-muted)";
}

async function scanRepository({
  branch,
  githubToken,
  repoUrl,
}: {
  branch: string;
  githubToken: string;
  repoUrl: string;
}) {
  const response = await fetch("/api/project-canvas/import", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      branch,
      githubToken,
      repoUrl,
    }),
  });

  const payload = (await response.json().catch(() => null)) as
    | CanvasImportResponse
    | { code?: ScanErrorCode; message?: string }
    | null;

  if (!response.ok || !payload || !("services" in payload)) {
    const message =
      payload && "message" in payload && typeof payload.message === "string"
        ? payload.message
        : "Could not scan this repository right now.";
    const code =
      payload && "code" in payload && typeof payload.code === "string"
        ? payload.code
        : null;
    throw new ProjectCanvasScanError(message, code);
  }

  return payload;
}

export function MicroserviceRepositoryImportPageContent() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const selectedRepository = useAppSelector(selectRepoImportSelectedRepository);
  const setupProjectName = useAppSelector(selectProjectSetupProjectName);
  const setupRepository = useAppSelector(selectProjectSetupRepository);
  const canvasState = useAppSelector(selectProjectCanvasState);
  const [hydrated, setHydrated] = useState(false);
  const [persistedCanvasDraft, setPersistedCanvasDraft] = useState(
    emptyProjectCanvasDraftStorage,
  );
  const [projectName, setProjectName] = useState(
    canvasState.projectName || setupProjectName || "",
  );
  const [monoBranch, setMonoBranch] = useState(canvasState.branch || "main");
  const [githubToken, setGithubToken] = useState("");
  const [scanStatus, setScanStatus] = useState<
    "idle" | "loading" | "ready" | "error"
  >(canvasState.services.length > 0 ? "ready" : "idle");
  const [scanMessage, setScanMessage] = useState<string | null>(null);
  const [scanErrorCode, setScanErrorCode] = useState<ScanErrorCode | null>(null);
  const [previewServices, setPreviewServices] = useState<CanvasImportedService[]>(
    canvasState.services,
  );
  const [scanProgress, setScanProgress] = useState<{
    current: number;
    repository: string;
    total: number;
  } | null>(null);

  useEffect(() => {
    clearOneTimeKeycloakRetry(scanKeycloakRetryStorageKey);
  }, []);

  useEffect(() => {
    const nextDraft = loadProjectCanvasDraftStorage();
    startTransition(() => {
      setPersistedCanvasDraft(nextDraft);
      setProjectName(
        (current) => current || nextDraft.projectName || setupProjectName || "",
      );
      setMonoBranch((current) => current || nextDraft.branch || "main");
      setPreviewServices((current) =>
        current.length > 0 ? current : nextDraft.services,
      );
      setHydrated(true);
    });
  }, [setupProjectName]);

  const resolvedSelectedRepositories = useMemo(() => {
    if (canvasState.repositories.length > 0) {
      return canvasState.repositories;
    }

    if (persistedCanvasDraft.repositories.length > 0) {
      return persistedCanvasDraft.repositories;
    }

    const fallbackRepository = toSelectedRepository(selectedRepository);
    return fallbackRepository ? [fallbackRepository] : [];
  }, [
    canvasState.repositories,
    persistedCanvasDraft.repositories,
    selectedRepository,
  ]);

  const resolvedImportMode: CanvasImportMode = useMemo(() => {
    if (resolvedSelectedRepositories.length > 1) {
      return "multi-repo";
    }

    if (
      canvasState.importMode === "multi-repo" ||
      persistedCanvasDraft.importMode === "multi-repo"
    ) {
      return "multi-repo";
    }

    return "mono-repo";
  }, [
    canvasState.importMode,
    persistedCanvasDraft.importMode,
    resolvedSelectedRepositories.length,
  ]);

  const leadRepository = resolvedSelectedRepositories[0] ?? null;
  const resolvedUserId =
    session?.user?.id || canvasState.userId || persistedCanvasDraft.userId;
  const serviceBreakdown = useMemo(() => {
    return previewServices.reduce<Record<string, number>>((accumulator, service) => {
      accumulator[service.serviceType] =
        (accumulator[service.serviceType] || 0) + 1;
      return accumulator;
    }, {});
  }, [previewServices]);
  const canContinue = previewServices.length > 0 && Boolean(resolvedUserId);
  const isBusy = scanStatus === "loading" || sessionPending;

  useEffect(() => {
    if (!leadRepository) {
      return;
    }

    startTransition(() => {
      setMonoBranch((current) =>
        current.trim().length > 0
          ? current
          : leadRepository.defaultBranch || "main",
      );
    });
  }, [leadRepository]);

  if (!hydrated) {
    return (
      <section className="grid min-h-[calc(100vh-220px)] w-full place-items-center">
        <div className="grid gap-3 text-center">
          <span className="text-[13px] font-semibold uppercase tracking-[0.16em] text-(--dashboard-accent)">
            Preparing Import
          </span>
          <span className="text-[16px] text-(--dashboard-muted)">
            Loading your repository workspace...
          </span>
        </div>
      </section>
    );
  }

  const handleScan = async () => {
    if (resolvedSelectedRepositories.length === 0) {
      setScanStatus("error");
      setScanErrorCode(null);
      clearOneTimeKeycloakRetry(scanKeycloakRetryStorageKey);
      setScanMessage("Choose repositories first before scanning.");
      return;
    }

    if (!resolvedUserId) {
      setScanStatus("error");
      setScanErrorCode(null);
      clearOneTimeKeycloakRetry(scanKeycloakRetryStorageKey);
      setScanMessage(
        "A signed-in user is required before scanning and continuing to deployment.",
      );
      return;
    }

    const repositoriesToScan =
      resolvedImportMode === "mono-repo"
        ? resolvedSelectedRepositories.slice(0, 1)
        : resolvedSelectedRepositories;
    const firstRepository = repositoriesToScan[0] ?? null;
    const nextDraftBranch =
      resolvedImportMode === "mono-repo"
        ? monoBranch.trim() || firstRepository?.defaultBranch || "main"
        : firstRepository?.defaultBranch || "main";

    dispatch(
      setProjectCanvasDraft({
        branch: nextDraftBranch,
        importMode: resolvedImportMode,
        projectName,
        repoFullName: firstRepository?.fullName || "",
        repoUrl: firstRepository?.htmlUrl || setupRepository || "",
        repositories: repositoriesToScan,
        userId: resolvedUserId,
      }),
    );

    saveProjectCanvasDraftStorage({
      branch: nextDraftBranch,
      importMode: resolvedImportMode,
      projectName,
      repoFullName: firstRepository?.fullName || "",
      repoUrl: firstRepository?.htmlUrl || setupRepository || "",
      repositories: repositoriesToScan,
      scannedAt: persistedCanvasDraft.scannedAt,
      services: previewServices,
      userId: resolvedUserId,
    });

    setScanStatus("loading");
    setScanMessage(null);
    setScanErrorCode(null);
    setScanProgress({
      current: 0,
      repository: "",
      total: repositoriesToScan.length,
    });

    try {
      const results: CanvasImportResponse[] = [];

      for (const [index, repository] of repositoriesToScan.entries()) {
        const branch =
          resolvedImportMode === "mono-repo"
            ? monoBranch.trim() || repository.defaultBranch || "main"
            : repository.defaultBranch || "main";

        setScanProgress({
          current: index + 1,
          repository: repository.fullName,
          total: repositoriesToScan.length,
        });

        const payload = await scanRepository({
          branch,
          githubToken,
          repoUrl: repository.htmlUrl,
        });

        results.push(payload);
      }

      const nextProjectName = normalizeProjectName(
        projectName,
        repositoriesToScan,
        resolvedImportMode,
      );
      const combinedServices = dedupeServices(
        results.flatMap((result) => result.services),
      );
      const resolvedBranch =
        resolvedImportMode === "mono-repo"
          ? results[0]?.repository.defaultBranch ||
            monoBranch.trim() ||
            firstRepository?.defaultBranch ||
            "main"
          : firstRepository?.defaultBranch || "main";

      setProjectName(nextProjectName);
      setMonoBranch(resolvedBranch);
      setPreviewServices(combinedServices);
      setScanStatus("ready");
      setScanProgress(null);
      setScanErrorCode(null);
      clearOneTimeKeycloakRetry(scanKeycloakRetryStorageKey);
      setScanMessage(
        resolvedImportMode === "mono-repo"
          ? combinedServices.length > 0
            ? `Detected ${combinedServices.length} service${combinedServices.length === 1 ? "" : "s"} in ${results[0]?.repository.fullName || firstRepository?.fullName}.`
            : `No deployable services were detected in ${results[0]?.repository.fullName || firstRepository?.fullName}.`
          : combinedServices.length > 0
            ? `Detected ${combinedServices.length} service${combinedServices.length === 1 ? "" : "s"} across ${repositoriesToScan.length} repositories.`
            : `No deployable services were detected across the selected repositories.`,
      );

      dispatch(
        setProjectCanvasImportResult({
          branch: resolvedBranch,
          importMode: resolvedImportMode,
          projectName: nextProjectName,
          repoFullName: firstRepository?.fullName || "",
          repoUrl: firstRepository?.htmlUrl || "",
          repositories: repositoriesToScan,
          services: combinedServices,
          userId: resolvedUserId,
        }),
      );

      saveProjectCanvasDraftStorage({
        branch: resolvedBranch,
        importMode: resolvedImportMode,
        projectName: nextProjectName,
        repoFullName: firstRepository?.fullName || "",
        repoUrl: firstRepository?.htmlUrl || "",
        repositories: repositoriesToScan,
        scannedAt: Date.now(),
        services: combinedServices,
        userId: resolvedUserId,
      });
    } catch (error) {
      if (
        error instanceof ProjectCanvasScanError &&
        (error.code === "AUTH_SESSION_REQUIRED" ||
          error.code === "KEYCLOAK_TOKEN_REQUIRED")
      ) {
        if (beginOneTimeKeycloakRetry(scanKeycloakRetryStorageKey)) {
          setScanStatus("loading");
          setScanProgress(null);
          setScanErrorCode(null);
          setScanMessage("Redirecting you to refresh your secure Keycloak session...");
          toast.error(
            error.code === "AUTH_SESSION_REQUIRED"
              ? "Your session expired. Redirecting you to sign in again before scanning."
              : "Your Keycloak sign-in expired. Redirecting you to sign in again before scanning.",
          );
          await new Promise((resolve) =>
            window.setTimeout(resolve, keycloakRedirectDelayMs),
          );
          await signInWithKeycloak("/project/new/import");
          return;
        }

        setScanStatus("error");
        setScanProgress(null);
        setScanErrorCode(error.code);
        setScanMessage(
          error.code === "AUTH_SESSION_REQUIRED"
            ? "Your authenticated session is no longer active. Sign in again to continue scanning."
            : "A fresh Keycloak session is required before scanning this repository.",
        );
        return;
      }

      setScanStatus("error");
      setScanProgress(null);
      setScanErrorCode(null);
      clearOneTimeKeycloakRetry(scanKeycloakRetryStorageKey);
      setScanMessage(
        error instanceof ProjectCanvasScanError || error instanceof Error
          ? error.message
          : "The repository scan could not reach the backend.",
      );
    }
  };

  if (resolvedSelectedRepositories.length === 0) {
    return (
      <section className="grid w-full gap-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="grid max-w-4xl gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/project/new/setup?architecture=microservice"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel-soft)_80%,transparent)_0%,color-mix(in_srgb,var(--dashboard-panel)_96%,transparent)_100%)] text-(--dashboard-muted-strong)"
              >
                <ArrowLeft size={16} />
              </Link>
              <h1 className="text-[clamp(28px,4vw,40px)] font-extrabold tracking-[-0.04em] text-(--dashboard-text)">
                Import Repository Scan
              </h1>
            </div>
            <p className="max-w-3xl text-[15px] leading-7 text-(--dashboard-muted)">
              Choose the repository plan first, then come back here to scan and
              review the detected services.
            </p>
          </div>
        </div>

        <div className="grid min-h-[calc(100vh-260px)] place-items-center rounded-8 border border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel)_96%,white_4%)_0%,var(--dashboard-panel-soft)_100%)] p-8 text-center shadow-[0_24px_42px_var(--dashboard-shadow)]">
          <div className="grid max-w-md gap-4">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-5.5 bg-(--dashboard-accent-soft) text-(--dashboard-accent)">
              <FolderGit2 size={28} />
            </span>
            <span className="text-[24px] font-bold text-(--dashboard-text)">
              No repositories selected yet
            </span>
            <span className="text-[15px] leading-7 text-(--dashboard-muted)">
              Start with the repository selection step first, choose either a
              mono repo or a multi-repo workspace, then this screen will focus
              only on the scan and preview flow.
            </span>
            <div className="flex justify-center">
              <Link
                href="/project/new/setup?architecture=microservice"
                className="inline-flex min-h-11.5 items-center justify-center gap-2 rounded-2xl bg-[linear-gradient(135deg,var(--dashboard-accent),#ff8b45)] px-4 text-[15px] font-bold text-[#fff7ed] shadow-[0_16px_30px_var(--dashboard-shadow)]"
              >
                Choose Repositories
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="grid w-full gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="grid max-w-4xl gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/project/new/setup?architecture=microservice"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel-soft)_80%,transparent)_0%,color-mix(in_srgb,var(--dashboard-panel)_96%,transparent)_100%)] text-(--dashboard-muted-strong)"
            >
              <ArrowLeft size={16} />
            </Link>

            <h1 className="text-[clamp(28px,4vw,40px)] font-extrabold tracking-[-0.04em] text-(--dashboard-text)">
              Import Repository Scan
            </h1>

            <span className="inline-flex min-h-8.5 items-center justify-center gap-2 rounded-full border border-[color-mix(in_srgb,var(--dashboard-accent)_24%,var(--dashboard-border)_76%)] bg-(--dashboard-accent-soft) px-3 text-[12px] font-bold uppercase tracking-[0.08em] text-(--dashboard-accent)">
              <Sparkles size={14} />
              Step 3 of 4
            </span>
          </div>

          <p className="max-w-3xl text-[15px] leading-7 text-(--dashboard-muted)">
            {resolvedImportMode === "mono-repo"
              ? "This workspace starts from one repository and detects multiple service candidates inside it before the canvas."
              : "This workspace starts from several repositories. We scan them one by one, then merge the detected services into one deployment canvas."}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/project/new/setup?architecture=microservice"
            className="inline-flex min-h-11.5 items-center justify-center gap-2 rounded-2xl border border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel)_96%,white_4%)_0%,var(--dashboard-panel-soft)_100%)] px-4 text-[15px] font-bold text-(--dashboard-text)"
          >
            Change Repositories
          </Link>
          <Link
            href="/project/new/canvas"
            className="inline-flex min-h-11.5 items-center justify-center gap-2 rounded-2xl border border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel)_96%,white_4%)_0%,var(--dashboard-panel-soft)_100%)] px-4 text-[15px] font-bold text-(--dashboard-text)"
          >
            <Workflow size={16} />
            Open Canvas
          </Link>
        </div>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(320px,400px)_minmax(0,1fr)]">
        <section className="grid gap-5 rounded-4xl border border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel)_96%,white_4%)_0%,var(--dashboard-panel-soft)_100%)] p-6 shadow-[0_20px_36px_var(--dashboard-shadow)] lg:sticky lg:top-6">
          <div className="grid gap-2">
            <span className="text-[12px] font-bold uppercase tracking-[0.16em] text-(--dashboard-accent)">
              Selected Sources
            </span>
            <h2 className="text-[24px] font-extrabold tracking-[-0.03em] text-(--dashboard-text)">
              Prepare the workspace scan
            </h2>
            <p className="text-[14px] leading-6 text-(--dashboard-muted)">
              {resolvedImportMode === "mono-repo"
                ? "The repository is already chosen. This step now focuses only on scan controls and the detected output."
                : "Your repository set is already chosen. This step now focuses on scanning all selected repos and reviewing the combined result."}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-(--dashboard-border) bg-(--dashboard-panel) p-4">
            <div className="grid gap-1">
              <span className="text-[13px] font-semibold uppercase tracking-[0.08em] text-(--dashboard-muted)">
                Workspace mode
              </span>
              <span className="text-[16px] font-bold text-(--dashboard-text)">
                {resolvedImportMode === "mono-repo"
                  ? "Mono Repo"
                  : "Multi Repo"}
              </span>
            </div>

            <span className="inline-flex min-h-7 items-center justify-center gap-2 rounded-full border border-[color-mix(in_srgb,var(--dashboard-accent)_24%,var(--dashboard-border)_76%)] bg-(--dashboard-accent-soft) px-3 text-[12px] font-semibold text-(--dashboard-accent)">
              {resolvedImportMode === "mono-repo" ? (
                <FolderGit2 size={12} />
              ) : (
                <Layers3 size={12} />
              )}
              {resolvedSelectedRepositories.length} source
              {resolvedSelectedRepositories.length === 1 ? "" : "s"}
            </span>
          </div>

          <div className="grid gap-3">
            {resolvedSelectedRepositories.map((repository) => (
              <div
                key={`${repository.provider}:${repository.id ?? repository.fullName}`}
                className="grid gap-2 rounded-3xl border border-(--dashboard-border) bg-(--dashboard-panel) p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="grid min-w-0 gap-1">
                    <span
                      className="truncate text-[16px] font-bold text-(--dashboard-text)"
                      title={repository.fullName}
                    >
                      {repository.fullName}
                    </span>
                    <a
                      href={repository.htmlUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[12px] text-(--dashboard-muted)"
                    >
                      Open repository
                    </a>
                  </div>
                  <span className="inline-flex min-h-7 items-center justify-center gap-1 rounded-full border border-(--dashboard-border) bg-(--dashboard-panel-soft) px-3 text-[12px] font-semibold text-(--dashboard-text)">
                    <GitBranch size={12} />
                    {repository.defaultBranch}
                  </span>
                </div>

                <span className="text-[12px] text-(--dashboard-muted)">
                  {repository.privateRepo
                    ? "Private repository"
                    : "Public repository"}
                </span>
              </div>
            ))}
          </div>

          <Field label="Project Name">
            <input
              value={projectName}
              onChange={(event) => setProjectName(event.target.value)}
              placeholder="flower-shop-workspace"
              className={inputClassName}
            />
          </Field>

          {resolvedImportMode === "mono-repo" ? (
            <Field label="Branch">
              <input
                value={monoBranch}
                onChange={(event) => setMonoBranch(event.target.value)}
                placeholder={leadRepository?.defaultBranch || "main"}
                className={inputClassName}
              />
            </Field>
          ) : (
            // <div className="rounded-3xl border border-(--dashboard-border) bg-(--dashboard-panel) px-4 py-3 text-[13px] leading-6 text-(--dashboard-muted)">
            //   Multi-repo mode uses each repository&apos;s default branch during
            //   the initial scan. After the services land on the canvas, each
            //   node still keeps its own repository and branch metadata.
            // </div>
            <></>
          )}

          <Field
            label="GitHub Token"
            helper="Optional. Add this when repos are private or GitHub rate limits anonymous scans."
          >
            <input
              type="password"
              value={githubToken}
              onChange={(event) => setGithubToken(event.target.value)}
              placeholder="ghp_..."
              className={inputClassName}
            />
          </Field>

          <div className="flex flex-col gap-3">
            <button
              type="button"
              disabled={isBusy || !resolvedUserId}
              onClick={handleScan}
              className={`inline-flex min-h-11.5 flex-1 items-center justify-center gap-2 rounded-2xl px-4 text-[15px] font-bold ${
                isBusy || !resolvedUserId
                  ? "cursor-not-allowed bg-[linear-gradient(135deg,color-mix(in_srgb,var(--dashboard-accent)_38%,white_62%),#f1c3ab)] text-white/80"
                  : "bg-[linear-gradient(135deg,var(--dashboard-accent),#ff8b45)] text-[#fff7ed] shadow-[0_16px_30px_var(--dashboard-shadow)]"
              }`}
            >
              {scanStatus === "loading" ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : (
                <FolderSearch2 size={16} />
              )}
              {resolvedImportMode === "mono-repo"
                ? "Scan Repository"
                : "Scan Repositories"}
            </button>

            <button
              type="button"
              disabled={!canContinue}
              onClick={() => router.push("/project/new/canvas")}
              className={`inline-flex min-h-11.5 flex-1 items-center justify-center gap-2 rounded-2xl border px-4 text-[15px] font-bold ${
                canContinue
                  ? "border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel)_96%,white_4%)_0%,var(--dashboard-panel-soft)_100%)] text-(--dashboard-text)"
                  : "cursor-not-allowed border-(--dashboard-border) bg-(--dashboard-panel-soft) text-(--dashboard-muted)"
              }`}
            >
              <ArrowRight size={16} />
              Continue to Canvas
            </button>
          </div>

          {scanMessage ? (
          <div
            className={`grid gap-3 rounded-2xl border px-4 py-3 text-[14px] leading-6 ${
              scanStatus === "error"
                  ? "border-[color-mix(in_srgb,#ff8a7a_34%,var(--dashboard-border)_66%)] bg-[color-mix(in_srgb,#fff0ed_84%,var(--dashboard-panel)_16%)] text-[#a54336]"
                  : "border-[color-mix(in_srgb,#8bdd8b_28%,var(--dashboard-border)_72%)] bg-[color-mix(in_srgb,var(--dashboard-accent-soft)_60%,var(--dashboard-panel)_40%)] text-(--dashboard-muted-strong)"
              }`}
            >
              <span>{scanMessage}</span>
              {scanStatus === "error" && scanErrorCode ? (
                <span className="text-[12px] leading-5 text-current/80">
                  Sign in again to continue if the redirect did not complete.
                </span>
              ) : null}
            </div>
          ) : null}

          <div className="grid gap-3 border-t border-(--dashboard-border-soft) pt-3">
            {[
              {
                icon: FolderGit2,
                label:
                  resolvedImportMode === "mono-repo"
                    ? "One repository source"
                    : "Many repository sources",
                value:
                  resolvedImportMode === "mono-repo"
                    ? "This scan stays focused on one repo and detects all deployable components inside it."
                    : "This scan loops through each selected repo and combines everything into one shared workspace result.",
              },
              {
                icon: GitBranch,
                label: "Branch-aware scan",
                value:
                  resolvedImportMode === "mono-repo"
                    ? "You can override the branch before scanning."
                    : "Each selected repo starts from its default branch during the initial scan.",
              },
              {
                icon: ShieldCheck,
                label: "Canvas handoff",
                value:
                  "Detected components are stored and ready for the next canvas step.",
              },
            ].map((item) => {
              const Icon = item.icon;

              return (
                <div key={item.label} className="flex items-start gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-(--dashboard-accent-soft) text-(--dashboard-accent)">
                    <Icon size={18} />
                  </span>

                  <div className="grid gap-1">
                    <span className="text-[15px] font-bold text-(--dashboard-text)">
                      {item.label}
                    </span>
                    <span className="text-[14px] leading-6 text-(--dashboard-muted)">
                      {item.value}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="grid  gap-5 overflow-hidden rounded-4xl border border-(--dashboard-border) bg-[radial-gradient(circle_at_top_right,color-mix(in_srgb,var(--dashboard-accent-soft)_72%,transparent)_0%,transparent_34%),linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel)_98%,white_2%)_0%,var(--dashboard-panel-soft)_100%)] p-6 shadow-[0_24px_42px_var(--dashboard-shadow)]">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="grid gap-2">
              <span className="text-[12px] font-bold uppercase tracking-[0.16em] text-(--dashboard-accent)">
                Detection Preview
              </span>
              <h2 className="text-[clamp(26px,3vw,34px)] font-extrabold tracking-[-0.04em] text-(--dashboard-text)">
                {previewServices.length > 0
                  ? "Services ready for mapping"
                  : "Run the scan to generate component candidates"}
              </h2>
              <p className="max-w-3xl text-[15px] leading-7 text-(--dashboard-muted)">
                {resolvedImportMode === "mono-repo"
                  ? "The scan will verify what the backend detected inside the selected repo before you shape the service graph on the canvas."
                  : "The scan will merge all detected services from the selected repositories before you shape the shared service graph on the canvas."}
              </p>
                 <div className="flex flex-wrap gap-2">
              <span className="inline-flex min-h-7.5 items-center justify-center rounded-full border border-(--dashboard-border) bg-(--dashboard-panel) px-3 text-[12px] font-semibold text-(--dashboard-muted-strong)">
                {previewServices.length} detected
              </span>
              <span className="inline-flex min-h-7.5 items-center justify-center rounded-full border border-(--dashboard-border) bg-(--dashboard-panel) px-3 text-[12px] font-semibold text-(--dashboard-muted-strong)">
                {resolvedSelectedRepositories.length} repo
                {resolvedSelectedRepositories.length === 1 ? "" : "s"}
              </span>
              {Object.entries(serviceBreakdown).map(([label, count]) => (
                <span
                  key={label}
                  className="inline-flex min-h-7.5 items-center justify-center rounded-full border border-[color-mix(in_srgb,var(--dashboard-accent)_18%,var(--dashboard-border)_82%)] bg-(--dashboard-accent-soft) px-3 text-[12px] font-semibold text-(--dashboard-accent)"
                >
                  {label}: {count}
                </span>
              ))}
            </div>
            </div>

         
          </div>

          {scanProgress ? (
            <div className="grid gap-2 rounded-3xl border border-[color-mix(in_srgb,var(--dashboard-accent)_18%,var(--dashboard-border)_82%)] bg-[color-mix(in_srgb,var(--dashboard-accent-soft)_44%,var(--dashboard-panel)_56%)] p-4">
              <span className="text-[12px] font-bold uppercase tracking-[0.08em] text-(--dashboard-accent)">
                Scan progress
              </span>
              <span className="text-[16px] font-semibold text-(--dashboard-text)">
                Scanning {scanProgress.repository || "selected repositories"}
              </span>
              <span className="text-[13px] text-(--dashboard-muted)">
                Step {scanProgress.current} of {scanProgress.total}
              </span>
            </div>
          ) : null}

          <div className="grid min-h-0 gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
            <div className="grid min-h-0 gap-4 content-start">
              {previewServices.length === 0 ? (
                <div className="grid min-h-104 place-items-center rounded-3xl border border-dashed border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel)_92%,transparent)_0%,color-mix(in_srgb,var(--dashboard-panel-soft)_88%,transparent)_100%)] p-8 text-center">
                  <div className="grid max-w-md gap-4">
                    <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-(--dashboard-accent-soft) text-(--dashboard-accent)">
                      {scanStatus === "loading" ? (
                        <LoaderCircle size={28} className="animate-spin" />
                      ) : (
                        <FolderSearch2 size={28} />
                      )}
                    </span>
                    <span className="text-[24px] font-bold text-(--dashboard-text)">
                      {scanStatus === "loading"
                        ? "Scanning repositories..."
                        : "No components detected yet"}
                    </span>
                    <span className="text-[15px] leading-7 text-(--dashboard-muted)">
                      {scanStatus === "loading"
                        ? resolvedImportMode === "mono-repo"
                          ? "We’re scanning the selected repository now. Detected services will appear here as soon as the backend responds."
                          : "We’re scanning the selected repositories now. The combined service result will appear here as each scan completes."
                        : resolvedImportMode === "mono-repo"
                          ? "Run the repository scan and this stage will fill with detected microservices from the selected repo."
                          : "Run the repository batch scan and this stage will fill with the combined services from the selected repositories."}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="grid min-h-0 gap-4 overflow-y-auto pr-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden xl:max-h-[calc(135vh-18rem)]">
                  {previewServices.map((service, index) => (
                    <div
                      key={`${service.repoFullName}:${service.path}:${service.name}`}
                      className="grid min-w-0 gap-3 overflow-hidden rounded-3xl border border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel)_97%,white_3%)_0%,var(--dashboard-panel-soft)_100%)] p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-(--dashboard-accent-soft) text-[16px] font-bold text-(--dashboard-accent)">
                            {index + 1}
                          </span>
                          <div className="grid min-w-0 gap-1">
                            <span className="truncate text-[18px] font-bold text-(--dashboard-text)">
                              {service.name}
                            </span>
                            <span className="truncate text-[12px] text-(--dashboard-muted)">
                              {service.path} · {service.manifest}
                            </span>
                            <span className="truncate text-[12px] text-(--dashboard-muted)">
                              {service.repoFullName}
                            </span>
                          </div>
                        </div>

                        <span className="inline-flex min-h-7 shrink-0 items-center justify-center rounded-full border border-(--dashboard-border) bg-(--dashboard-panel) px-3 text-[12px] font-semibold text-(--dashboard-muted-strong)">
                          :{service.appPort}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {[service.serviceType, service.framework].map((item) => (
                          <span
                            key={`${service.id}-${item}`}
                            className="inline-flex min-h-7 items-center justify-center rounded-full bg-(--dashboard-accent-soft) px-3 text-[12px] font-semibold text-(--dashboard-accent)"
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="grid h-fit gap-4 rounded-3xl border border-[color-mix(in_srgb,var(--dashboard-accent)_20%,var(--dashboard-border)_80%)] bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-accent-soft)_68%,var(--dashboard-panel)_32%)_0%,color-mix(in_srgb,var(--dashboard-panel)_96%,transparent)_100%)] p-5 xl:sticky xl:top-6">
              <span className="text-[12px] font-bold uppercase tracking-[0.08em] text-(--dashboard-muted)">
                Ready Check
              </span>

              <div className="grid gap-3">
                {[
                  {
                    label: "Repositories selected",
                    ready: resolvedSelectedRepositories.length > 0,
                  },
                  {
                    label: "Authenticated session ready",
                    ready: Boolean(resolvedUserId) && !sessionPending,
                  },
                  {
                    label: "Components detected",
                    ready: previewServices.length > 0,
                  },
                ].map(({ label, ready }) => (
                  <div
                    key={label}
                    className="flex items-center justify-between gap-3"
                  >
                    <span className="text-[14px] font-medium text-(--dashboard-muted-strong)">
                      {label}
                    </span>
                    <CheckCircle2 size={16} color={readinessTone(ready)} />
                  </div>
                ))}
              </div>

              <button
                type="button"
                disabled={!canContinue}
                onClick={() => router.push("/project/new/canvas")}
                className={`inline-flex min-h-11.5 w-full items-center justify-center gap-2 rounded-2xl px-4 text-[15px] font-bold ${
                  canContinue
                    ? "bg-[linear-gradient(135deg,var(--dashboard-accent),#ff8b45)] text-[#fff7ed] shadow-[0_16px_30px_var(--dashboard-shadow)]"
                    : "cursor-not-allowed bg-[linear-gradient(135deg,color-mix(in_srgb,var(--dashboard-accent)_38%,white_62%),#f1c3ab)] text-white/80"
                }`}
              >
                <Workflow size={16} />
                Continue to Canvas
              </button>
            </div>
          </div>
        </section>
      </div>
    </section>
  );
}
