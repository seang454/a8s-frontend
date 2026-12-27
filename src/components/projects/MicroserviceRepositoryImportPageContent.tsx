"use client";

import {
  startTransition,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
} from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  FolderGit2,
  FolderSearch2,
  GitBranch,
  Globe,
  Layers3,
  LoaderCircle,
  Lock,
  Plus,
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
import { getImportedServiceKey } from "@/lib/project-canvas-identity";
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
import {
  keycloakRedirectDelayMs,
  PROJECT_NAME_MAX_LENGTH,
  PROJECT_NAME_REGEX,
  scanKeycloakRetryStorageKey,
} from "@/types/micro-import-content";
import { Field } from "./microservice-repository-selection/Field";

import { ScanProgressBanner } from "./microservice-repository-selection/ScanProgressBanner";
import { EmptyServicesState } from "./microservice-repository-selection/EmptyServicesState";
import { NoRepositoryPage } from "./microservice-repository-selection/NoRepositoryPage";
import { LocalImportPage } from "./microservice-repository-selection/LocalImportPage";
import { ServiceCard } from "./microservice-repository-selection/ServiceCard";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { translateNow } from "@/lib/i18n/dashboardCopy";

const inputClassName =
  "a8s-form-input h-10 w-full rounded-full px-3.5 text-sm";

function validateProjectName(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return "Project name is required.";
  if (trimmed.length < 2) return "Project name must be at least 2 characters.";
  if (trimmed.length > PROJECT_NAME_MAX_LENGTH)
    return `Project name must be ${PROJECT_NAME_MAX_LENGTH} characters or fewer.`;
  if (!PROJECT_NAME_REGEX.test(trimmed))
    return "Use only lowercase letters, numbers, and hyphens. Cannot start or end with a hyphen.";
  return null;
}

type ScanErrorCode = "AUTH_SESSION_REQUIRED" | "KEYCLOAK_TOKEN_REQUIRED";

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

function mergeServicesWithoutDuplicates(
  existingServices: CanvasImportedService[],
  scannedServices: CanvasImportedService[],
) {
  const existingDeduped = dedupeServices(existingServices);
  const scannedDeduped = dedupeServices(scannedServices);
  const mergedByKey = new Map<string, CanvasImportedService>();

  for (const service of existingDeduped) {
    mergedByKey.set(getImportedServiceKey(service), service);
  }

  let duplicateCount = 0;
  let addedCount = 0;

  for (const service of scannedDeduped) {
    const key = getImportedServiceKey(service);
    if (mergedByKey.has(key)) {
      duplicateCount += 1;
      continue;
    }

    mergedByKey.set(key, service);
    addedCount += 1;
  }

  return {
    services: Array.from(mergedByKey.values()),
    duplicateCount,
    addedCount,
    scannedCount: scannedDeduped.length,
  };
}

function readinessTone(ready: boolean) {
  return ready ? "#59b45a" : "var(--dashboard-muted)";
}

async function scanRepository({
  branch,
  repoUrl,
  rootPath,
}: {
  branch: string;
  repoUrl: string;
  rootPath?: string;
}) {
  const response = await fetch("/api/project-canvas/import", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      branch,
      repoUrl,
      ...(rootPath?.trim() ? { rootPath: rootPath.trim() } : {}),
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

async function scanLocalSource(formData: FormData) {
  const response = await fetch("/api/project-canvas/import/local", {
    method: "POST",
    body: formData,
  });

  const payload = (await response.json().catch(() => null)) as
    | CanvasImportResponse
    | { code?: ScanErrorCode; message?: string }
    | null;

  if (!response.ok || !payload || !("services" in payload)) {
    const message =
      response.status === 413
        ? "This zip upload is still over the current import limit. Try a smaller zip!"
        : payload && "message" in payload && typeof payload.message === "string"
          ? payload.message
          : "Could not scan this local source right now.";
    const code =
      payload && "code" in payload && typeof payload.code === "string"
        ? payload.code
        : null;
    throw new ProjectCanvasScanError(message, code);
  }

  return payload;
}

export function MicroserviceRepositoryImportPageContent() {
  const { t } = useDashboardI18n();
  const router = useRouter();
  const searchParams = useSearchParams();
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
  const [rootPath, setRootPath] = useState("");
  const [scanStatus, setScanStatus] = useState<
    "idle" | "loading" | "ready" | "error"
  >(canvasState.services.length > 0 ? "ready" : "idle");
  const [, setScanMessage] = useState<string | null>(null);
  const [, setScanErrorCode] = useState<ScanErrorCode | null>(null);
  const [previewServices, setPreviewServices] = useState<
    CanvasImportedService[]
  >(canvasState.services);
  const [projectNameError, setProjectNameError] = useState<string | null>(null);
  const [localSourceName, setLocalSourceName] = useState("");
  const [localArchiveFile, setLocalArchiveFile] = useState<File | null>(null);
  const [scanProgress, setScanProgress] = useState<{
    current: number;
    repository: string;
    total: number;
  } | null>(null);
  const localImportMode = searchParams.get("source") === "local";

  useEffect(() => {
    clearOneTimeKeycloakRetry(scanKeycloakRetryStorageKey);
  }, []);

  useEffect(() => {
    const installationId = searchParams.get("installation_id");
    if (!installationId) {
      return;
    }

    const returnUrl = window.sessionStorage.getItem(
      "a8s:github-app-return-url",
    );

    if (!returnUrl) {
      return;
    }

    window.sessionStorage.removeItem("a8s:github-app-return-url");

    const [returnPath, returnQuery = ""] = returnUrl.split("?");
    const nextSearchParams = new URLSearchParams(returnQuery);
    nextSearchParams.set("installation_id", installationId);

    const setupAction = searchParams.get("setup_action");
    if (setupAction) {
      nextSearchParams.set("setup_action", setupAction);
    }

    const provider = searchParams.get("provider");
    if (provider) {
      nextSearchParams.set("provider", provider);
    }

    router.replace(`${returnPath}?${nextSearchParams.toString()}`, {
      scroll: false,
    });
  }, [router, searchParams]);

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
    return previewServices.reduce<Record<string, number>>(
      (accumulator, service) => {
        accumulator[service.serviceType] =
          (accumulator[service.serviceType] || 0) + 1;
        return accumulator;
      },
      {},
    );
  }, [previewServices]);
  const canContinue =
    previewServices.length > 0 &&
    Boolean(resolvedUserId) &&
    !validateProjectName(projectName);
  const isBusy = scanStatus === "loading" || sessionPending;
  const hasLocalSourceSelection = Boolean(localArchiveFile);

  const handleLocalArchiveSelection = (
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const nextFile = event.target.files?.[0] ?? null;
    setLocalArchiveFile(nextFile);
    if (nextFile) {
      setLocalSourceName((current) =>
        current.trim().length > 0
          ? current
          : nextFile.name.replace(/\.zip$/i, ""),
      );
    }
  };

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

  const handleLocalScan = async () => {
    const nameError = validateProjectName(projectName);
    if (nameError) {
      setProjectNameError(nameError);
      toast.error(nameError);
      return;
    }

    if (!hasLocalSourceSelection) {
      setScanStatus("error");
      toast.warning(translateNow("Choose a zip file first before scanning."));
      return;
    }

    if (!resolvedUserId) {
      setScanStatus("error");
      toast.error(translateNow("Sign in before scanning."));
      return;
    }

    const nextProjectName = projectName.trim();
    const nextSourceName =
      localSourceName.trim() ||
      localArchiveFile?.name.replace(/\.zip$/i, "") ||
      "local-source";

    if (!localArchiveFile) {
      setScanStatus("error");
      toast.warning(translateNow("Choose a zip file first before scanning."));
      return;
    }

    setScanStatus("loading");
    setScanProgress({
      current: 1,
      repository: nextSourceName,
      total: 1,
    });

    const formData = new FormData();
    formData.set("sourceName", nextSourceName);
    formData.set("archive", localArchiveFile);
    if (rootPath.trim()) {
      formData.set("rootPath", rootPath.trim());
    }

    try {
      const payload = await scanLocalSource(formData);
      const mergeResult = mergeServicesWithoutDuplicates(
        previewServices,
        payload.services,
      );
      const combinedServices = mergeResult.services;
      const resolvedBranch = payload.repository.defaultBranch || "local";

      setPreviewServices(combinedServices);
      setScanStatus("ready");
      setScanProgress(null);
      setMonoBranch(resolvedBranch);

      const successMessage =
        mergeResult.scannedCount === 0
          ? `No deployable services were detected in ${nextSourceName}.`
          : mergeResult.addedCount === 0
            ? `All ${mergeResult.scannedCount} detected service${mergeResult.scannedCount === 1 ? "" : "s"} already exist in this project.`
            : mergeResult.duplicateCount > 0
              ? `Added ${mergeResult.addedCount} new service${mergeResult.addedCount === 1 ? "" : "s"} from ${nextSourceName}. Skipped ${mergeResult.duplicateCount} service${mergeResult.duplicateCount === 1 ? "" : "s"} already in this project.`
              : `Detected ${mergeResult.addedCount} service${mergeResult.addedCount === 1 ? "" : "s"} from ${nextSourceName}.`;

      if (mergeResult.addedCount > 0) {
        toast.success(successMessage);
      } else {
        toast.warning(successMessage);
      }

      dispatch(
        setProjectCanvasImportResult({
          branch: resolvedBranch,
          importMode: "mono-repo",
          projectName: nextProjectName,
          repoFullName: payload.repository.fullName,
          repoUrl: payload.repository.htmlUrl,
          repositories: [],
          services: combinedServices,
          userId: resolvedUserId,
        }),
      );

      saveProjectCanvasDraftStorage({
        branch: resolvedBranch,
        importMode: "mono-repo",
        projectName: nextProjectName,
        repoFullName: payload.repository.fullName,
        repoUrl: payload.repository.htmlUrl,
        repositories: [],
        scannedAt: Date.now(),
        services: combinedServices,
        userId: resolvedUserId,
      });
    } catch (error) {
      setScanStatus("error");
      setScanProgress(null);
      const errorMessage =
        error instanceof ProjectCanvasScanError || error instanceof Error
          ? error.message
          : "The local source scan could not reach the backend.";
      toast.error(errorMessage);
    }
  };

  if (!hydrated) {
    return (
      <section className="grid min-h-[calc(100vh-220px)] w-full place-items-center">
        <div className="grid gap-3 text-center">
          <span className="text-sm font-semibold text-(--dashboard-accent)">
            {t("Preparing Import")}
          </span>
          <span className="text-sm text-(--dashboard-muted)">
            {t("Loading your repository workspace...")}
          </span>
        </div>
      </section>
    );
  }

  const handleScan = async () => {
    const nameError = validateProjectName(projectName);
    if (nameError) {
      setProjectNameError(nameError);
      toast.error(nameError);
      return;
    }

    if (resolvedSelectedRepositories.length === 0) {
      setScanStatus("error");
      setScanErrorCode(null);
      clearOneTimeKeycloakRetry(scanKeycloakRetryStorageKey);
      setScanMessage("Choose repositories first before scanning.");
      toast.warning(translateNow("Choose repositories first before scanning."));
      return;
    }

    if (!resolvedUserId) {
      setScanStatus("error");
      setScanErrorCode(null);
      clearOneTimeKeycloakRetry(scanKeycloakRetryStorageKey);
      setScanMessage(
        "A signed-in user is required before scanning and continuing to deployment.",
      );
      toast.error(translateNow("Sign in before scanning."));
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
          repoUrl: repository.htmlUrl,
          rootPath,
        });

        results.push(payload);
      }

      const nextProjectName = projectName.trim() || "microservice-workspace";
      const mergeResult = mergeServicesWithoutDuplicates(
        previewServices,
        results.flatMap((result) => result.services),
      );
      const combinedServices = mergeResult.services;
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
      const successMessage =
        resolvedImportMode === "mono-repo"
          ? mergeResult.scannedCount === 0
            ? `No deployable services were detected in ${results[0]?.repository.fullName || firstRepository?.fullName}.`
            : mergeResult.addedCount === 0
              ? `All ${mergeResult.scannedCount} detected service${mergeResult.scannedCount === 1 ? "" : "s"} already exist in this project.`
              : mergeResult.duplicateCount > 0
                ? `Added ${mergeResult.addedCount} new service${mergeResult.addedCount === 1 ? "" : "s"} in ${results[0]?.repository.fullName || firstRepository?.fullName}. Skipped ${mergeResult.duplicateCount} existing duplicate${mergeResult.duplicateCount === 1 ? "" : "s"}.`
                : `Detected ${mergeResult.addedCount} service${mergeResult.addedCount === 1 ? "" : "s"} in ${results[0]?.repository.fullName || firstRepository?.fullName}.`
          : mergeResult.scannedCount === 0
            ? `No deployable services were detected across the selected repositories.`
            : mergeResult.addedCount === 0
              ? `All ${mergeResult.scannedCount} detected service${mergeResult.scannedCount === 1 ? "" : "s"} already exist in this project.`
              : mergeResult.duplicateCount > 0
                ? `Added ${mergeResult.addedCount} new service${mergeResult.addedCount === 1 ? "" : "s"} across ${repositoriesToScan.length} repositories. Skipped ${mergeResult.duplicateCount} existing duplicate${mergeResult.duplicateCount === 1 ? "" : "s"}.`
                : `Detected ${mergeResult.addedCount} service${mergeResult.addedCount === 1 ? "" : "s"} across ${repositoriesToScan.length} repositories.`;

      setScanMessage(successMessage);

      if (mergeResult.addedCount > 0) {
        toast.success(successMessage);
      } else {
        toast.warning(successMessage);
      }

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
          setScanMessage(
            "Redirecting you to refresh your secure Keycloak session...",
          );
          toast.error(
            error.code === "AUTH_SESSION_REQUIRED"
              ? translateNow("Your session expired. Redirecting you to sign in again before scanning.")
              : translateNow("Your Keycloak sign-in expired. Redirecting you to sign in again before scanning."),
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
      const errorMessage =
        error instanceof ProjectCanvasScanError || error instanceof Error
          ? error.message
          : "The repository scan could not reach the backend.";
      setScanMessage(errorMessage);
      toast.error(errorMessage);
    }
  };

  if (localImportMode) {
    return (
      <LocalImportPage
        projectName={projectName}
        onProjectNameChange={setProjectName}
        projectNameError={projectNameError}
        onProjectNameBlur={() =>
          setProjectNameError(validateProjectName(projectName))
        }
        localArchiveFile={localArchiveFile}
        onArchiveSelect={handleLocalArchiveSelection}
        onScan={handleLocalScan}
        scanStatus={scanStatus}
        scanProgress={scanProgress}
        previewServices={previewServices}
        serviceBreakdown={serviceBreakdown}
        canContinue={canContinue}
        isBusy={isBusy}
        resolvedUserId={resolvedUserId}
      />
    );
  }

  if (resolvedSelectedRepositories.length === 0) {
    return <NoRepositoryPage />;
  }

  return (
    <section className="grid w-full gap-5">
      {/* Header Card */}
      <header className="a8s-glass-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5">
        <div className="flex min-w-0 items-start gap-3.5">
          <Link
            href="/project/new/setup?architecture=microservice"
            className="a8s-btn-glass mt-0.5 h-9 w-9 shrink-0 no-underline"
            aria-label={t("Back to repository selection")}
          >
            <ArrowLeft size={16} />
          </Link>

          <div className="grid min-w-0 gap-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1
                className="m-0 font-semibold tracking-[-0.03em] text-content"
                style={{ fontSize: "var(--type-size-title)" }}
              >
                {t("Import Repository Scan")}
              </h1>
              <span className="inline-flex h-6 items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-2.5 text-[11px] font-semibold text-primary">
                <Sparkles size={11} />
                {t("Step 3 of 4")}
              </span>
            </div>
            <p className="m-0 text-[13px] leading-relaxed text-muted">
              {resolvedImportMode === "mono-repo"
                ? t("Scan your selected repository to detect deployable microservices before mapping them on the canvas.")
                : t("Scan your selected repositories and merge all detected services into one deployment canvas.")}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/project/new/setup?architecture=microservice"
            className="a8s-btn-glass h-9 px-4 text-xs font-semibold no-underline"
          >
            {t("Change Repositories")}
          </Link>
        </div>
      </header>

      {/* Main 2-Column Workspace */}
      <div className="grid items-start gap-5 lg:grid-cols-[360px_minmax(0,1fr)]">
        {/* Left: Scan Configuration + Integrated Readiness */}
        <aside className="a8s-glass-card grid gap-4 rounded-2xl p-5 lg:sticky lg:top-[calc(var(--a8s-bar-h,0px)+16px)] lg:max-h-[calc(100dvh-var(--a8s-bar-h,0px)-32px)] lg:overflow-y-auto">
          <div className="flex items-center justify-between gap-2">
            <div className="grid gap-0.5">
              <span className="text-[11px] font-semibold text-primary">
                {t("Scan Configuration")}
              </span>
              <h2 className="m-0 text-sm font-semibold text-content">
                {resolvedImportMode === "mono-repo"
                  ? t("Mono Repo Source")
                  : t("Multi Repo Sources")}
              </h2>
            </div>

            <span className="a8s-glass-elevated inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold text-primary">
              {resolvedImportMode === "mono-repo" ? (
                <FolderGit2 size={12} />
              ) : (
                <Layers3 size={12} />
              )}
              {resolvedSelectedRepositories.length} repo
              {resolvedSelectedRepositories.length === 1 ? "" : t("s")}
            </span>
          </div>

          {/* Selected repositories list (scrollable for multi-repo) */}
          <div className="grid max-h-[210px] gap-2 overflow-y-auto pr-1">
            {resolvedSelectedRepositories.map((repository) => (
              <div
                key={`${repository.provider}:${repository.id ?? repository.fullName}`}
                className="a8s-glass-subcard grid gap-2 rounded-xl p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="grid min-w-0 gap-1">
                    <span
                      className="truncate text-sm font-semibold text-content"
                      title={repository.fullName}
                    >
                      {repository.fullName}
                    </span>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                      <span className="inline-flex items-center gap-1">
                        {repository.privateRepo ? (
                          <Lock size={11} />
                        ) : (
                          <Globe size={11} />
                        )}
                        {repository.privateRepo ? t("Private") : t("Public")}
                      </span>
                      <span>·</span>
                      <a
                        href={repository.htmlUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-muted no-underline transition-colors hover:text-primary"
                      >
                        GitHub
                        <ExternalLink size={10} />
                      </a>
                    </div>
                  </div>
                  <span className="a8s-glass-elevated inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold text-content">
                    <GitBranch size={11} className="text-muted" />
                    {repository.defaultBranch}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {resolvedImportMode === "multi-repo" ? (
            <Link
              href="/project/new/setup?architecture=microservice"
              className="a8s-glass-subcard inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full border-dashed text-xs font-semibold text-primary no-underline transition-all hover:border-primary/45 hover:bg-primary/5"
            >
              <Plus size={14} />
              {t("Add More Repositories")}
            </Link>
          ) : null}

          {/* Project Name */}
          <Field label={t("Project Name")} required>
            <input
              value={projectName}
              onChange={(event) => {
                const next = event.target.value.slice(
                  0,
                  PROJECT_NAME_MAX_LENGTH + 1,
                );
                setProjectName(next);
                setProjectNameError(validateProjectName(next));
              }}
              onBlur={() =>
                setProjectNameError(validateProjectName(projectName))
              }
              placeholder="my-microservice-app"
              className={`${inputClassName} ${projectNameError ? "border-rose-500/60" : ""}`}
            />
            <span className="flex items-center justify-between gap-2 text-xs">
              <span className={projectNameError ? "text-rose-700 dark:text-rose-300" : "text-muted"}>
                {t(projectNameError) ?? t("Lowercase letters, numbers, and hyphens.")}
              </span>
              <span
                className={
                  projectName.trim().length > PROJECT_NAME_MAX_LENGTH
                    ? "shrink-0 text-rose-700 dark:text-rose-300"
                    : "shrink-0 text-muted"
                }
              >
                {projectName.trim().length}/{PROJECT_NAME_MAX_LENGTH}
              </span>
            </span>
          </Field>

          {/* Optional Root Directory */}
          <Field
            label={t("Root Directory (Optional)")}
            helper={t("Leave blank or '.' to scan the entire repository, or enter a subfolder (e.g. apps/backend).")}
          >
            <input
              value={rootPath}
              onChange={(event) => setRootPath(event.target.value)}
              placeholder={t(". (entire repository)")}
              className={inputClassName}
            />
          </Field>

          {/* Primary Scan Action */}
          <button
            type="button"
            disabled={isBusy || !resolvedUserId}
            onClick={handleScan}
            className="a8s-btn-primary h-9 w-full px-4 text-[13px] font-semibold disabled:cursor-not-allowed disabled:opacity-50"
          >
            {scanStatus === "loading" ? (
              <LoaderCircle size={15} className="animate-spin" />
            ) : (
              <FolderSearch2 size={15} />
            )}
            {scanStatus === "loading"
              ? t("Scanning...")
              : resolvedImportMode === "mono-repo"
                ? previewServices.length > 0
                  ? t("Rescan Repository")
                  : t("Scan Repository")
                : previewServices.length > 0
                  ? t("Rescan Repositories")
                  : t("Scan Repositories")}
          </button>

          {/* Integrated Readiness Checklist */}
          <div className="grid gap-2.5 border-t border-[var(--app-border)] pt-3.5">
            <span className="text-[11px] font-semibold text-muted">
              {t("Readiness Check")}
            </span>
            <div className="grid gap-2">
              {[
                {
                  label: "Repository selected",
                  ready: resolvedSelectedRepositories.length > 0,
                },
                {
                  label: "Authenticated session",
                  ready: Boolean(resolvedUserId) && !sessionPending,
                },
                {
                  label: "Valid project name",
                  ready: !validateProjectName(projectName),
                },
                {
                  label: "Services detected",
                  ready: previewServices.length > 0,
                },
              ].map(({ label, ready }) => (
                <div
                  key={label}
                  className="flex items-center justify-between gap-2 text-[13px]"
                >
                  <span className={ready ? "font-medium text-content" : "text-muted"}>
                    {t(label)}
                  </span>
                  <CheckCircle2 size={15} color={readinessTone(ready)} />
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* Right: Detection Preview & Single Continue Footer */}
        <section className="a8s-glass-card flex flex-col gap-4 rounded-2xl p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="grid gap-1">
              <span className="text-[11px] font-semibold text-primary">
                {t("Detection Preview")}
              </span>
              <h2 className="m-0 text-sm font-semibold tracking-[-0.02em] text-content">
                {previewServices.length > 0
                  ? t("{0} service{1} ready for the canvas", [previewServices.length, previewServices.length === 1 ? "" : "s"])
                  : t("Detected services will appear here")}
              </h2>
              <p className="m-0 text-[13px] leading-relaxed text-muted">
                {resolvedImportMode === "mono-repo"
                  ? t("Review detected services, frameworks, and ports before shaping your deployment graph.")
                  : t("Review the combined services detected across your selected repositories.")}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="a8s-glass-elevated inline-flex h-7 items-center rounded-full px-3 text-xs font-semibold text-content">
                {previewServices.length}{" "}{t("detected")}
              </span>
              {Object.entries(serviceBreakdown).map(([label, count]) => (
                <span
                  key={label}
                  className="inline-flex h-7 items-center rounded-full border border-primary/20 bg-primary/10 px-3 text-xs font-semibold text-primary"
                >
                  {t(label)}: {count}
                </span>
              ))}
            </div>
          </div>

          {scanProgress ? <ScanProgressBanner progress={scanProgress} /> : null}

          <div className="min-h-0 flex-1">
            {previewServices.length === 0 ? (
              <EmptyServicesState
                scanStatus={scanStatus}
                importMode={resolvedImportMode}
                isLocal={false}
                onQuickScan={handleScan}
                canQuickScan={!isBusy && Boolean(resolvedUserId)}
              />
            ) : (
              <div className="grid max-h-[400px] gap-3 overflow-y-auto pr-1.5 sm:grid-cols-2">
                {previewServices.map((service, index) => (
                  <ServiceCard
                    key={`${service.repoFullName}:${service.path}:${service.name}`}
                    service={service}
                    index={index}
                    showRepo={resolvedImportMode === "multi-repo"}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Single Footer Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--app-border)] pt-4">
            <div className="grid gap-0.5">
              <span className="text-sm font-semibold text-content">
                {canContinue
                  ? t("Ready to open the visual canvas")
                  : t("Scan required before continuing")}
              </span>
              <span className="text-xs text-muted">
                {canContinue
                  ? t("All detected services will be preloaded into your microservice workspace.")
                  : t("Run a scan and make sure your project name is valid to unlock the canvas.")}
              </span>
            </div>

            <button
              type="button"
              disabled={!canContinue}
              onClick={() => {
                const firstRepo = resolvedSelectedRepositories[0] ?? null;
                const trimmedName = projectName.trim();
                const resolvedBranch =
                  resolvedImportMode === "mono-repo"
                    ? monoBranch.trim() || firstRepo?.defaultBranch || "main"
                    : firstRepo?.defaultBranch || "main";
                dispatch(
                  setProjectCanvasImportResult({
                    branch: resolvedBranch,
                    importMode: resolvedImportMode,
                    projectName: trimmedName,
                    repoFullName: firstRepo?.fullName || "",
                    repoUrl: firstRepo?.htmlUrl || "",
                    repositories: resolvedSelectedRepositories,
                    services: previewServices,
                    userId: resolvedUserId,
                  }),
                );
                saveProjectCanvasDraftStorage({
                  branch: resolvedBranch,
                  importMode: resolvedImportMode,
                  projectName: trimmedName,
                  repoFullName: firstRepo?.fullName || "",
                  repoUrl: firstRepo?.htmlUrl || "",
                  repositories: resolvedSelectedRepositories,
                  scannedAt: persistedCanvasDraft.scannedAt ?? Date.now(),
                  services: previewServices,
                  userId: resolvedUserId,
                });
                router.push("/project/new/canvas");
              }}
              className={`inline-flex h-10 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition-all ${
                canContinue
                  ? "a8s-btn-primary cursor-pointer"
                  : "border border-[var(--app-border)] bg-[var(--app-surface-strong)] text-muted opacity-70 cursor-not-allowed"
              }`}
            >
              <Workflow size={15} />
              {t("Continue to Canvas")}
              <ArrowRight size={15} />
            </button>
          </div>
        </section>
      </div>
    </section>
  );
}
