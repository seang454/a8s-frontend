"use client";

import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Archive,
  Check,
  Boxes,
  Database,
  FolderGit2,
  FolderKanban,
  GitBranch,
  Globe,
  HardDrive,
  LoaderCircle,
  RefreshCcw,
  Rocket,
  Save,
  Server,
  Settings2,
  ShieldCheck,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import { AppStatusToast } from "@/components/feedback/AppStatusToast";
import { DatabaseBackupCard } from "@/components/projects/DatabaseBackupCard";
import { DatabaseConnectionProfileCard } from "@/components/projects/DatabaseConnectionProfileCard";
import { ProjectActionMenu } from "@/components/projects/ProjectActionMenu";
import { DashboardMascotLoadingScreen } from "@/components/loading/DashboardMascotLoadingScreen";
import { ConnectionMetric } from "@/components/projects/LiveProjectDetail/ConnectionMetric";
import { MicroserviceRedeployConfirmModal } from "@/components/projects/LiveProjectDetail/MicroserviceRedeployConfirmModal";
import { MicroserviceRollbackModal } from "@/components/projects/LiveProjectDetail/MicroserviceRollbackModal";
import { ProjectDetailHeader } from "@/components/projects/ProjectDetailHeader";
import { ProjectLinkMetric } from "@/components/projects/LiveProjectDetail/ProjectLinkMetric";
import { PublicEndpointsCard } from "@/components/projects/LiveProjectDetail/PublicEndpointsCard";
import { ReleaseRow } from "@/components/projects/LiveProjectDetail/ReleaseRow";
import { ProjectRemovalConfirmModal } from "@/components/projects/ProjectRemovalConfirmModal";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import {
  formatDeploymentAge,
  formatDeploymentTimestamp,
  getDatabaseDeploymentStatusPalette,
  groupDeploymentsByProject,
  normalizeDatabaseEngineLabel,
  resolveDatabaseEngineLogoSrc,
  toProjectSlug,
} from "@/lib/database-deployment-ui";
import { buildClusterConnectionArtifacts } from "@/lib/cluster-connection-profile";
import {
  fetchDatabaseDeploymentCredentials,
  restartDatabaseDeployment,
  triggerDatabaseDeploymentBackup,
} from "@/lib/database-deployment-client";
import {
  configureLiveMicroserviceWebhook,
  deleteLiveApplicationProject,
  fetchLiveApplicationProjectDetail,
  fetchLiveMicroserviceWebhook,
  configureLiveMonolithWebhook,
  fetchLiveMonolithProjectDetail,
  fetchLiveMonolithWebhook,
  getLiveMonolithProjectStatusPalette,
  redeployLiveMicroserviceProject,
  rollbackLiveMicroserviceProject,
  rollbackLiveMonolithRelease,
  syncLiveMonolithProject,
  updateLiveMonolithDomain,
  updateLiveMonolithAutoDeploy,
} from "@/lib/live-project-client";
import {
  selectDatabaseDeployments,
  selectDatabaseDeploymentsError,
  selectDatabaseDeploymentsLoading,
} from "@/store/selectors/database-deployments-selectors";
import {
  selectClusterDeployments,
  selectClusterDeploymentsError,
  selectClusterDeploymentsLoading,
} from "@/store/selectors/cluster-deployments-selectors";
import { loadClusterDeployments } from "@/store/slices/cluster-deployments-slice";
import {
  deleteDatabaseProjectDeployments,
  loadDatabaseDeployments,
} from "@/store/slices/database-deployments-slice";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import type { DatabaseDeploymentCredentialsRecord } from "@/types/database-deployment";
import type {
  LiveApplicationProjectDetailRecord,
  LiveMonolithProjectDetailRecord,
  LiveMonolithProjectRecord,
  LiveMonolithProjectReleaseRecord,
  LiveMonolithWebhookRecord,
  MonolithAutoDeployTrigger,
} from "@/types/live-project";

type LiveProjectDetailPageContentProps = {
  projectId: string;
};

type MonolithWorkspaceTabId =
  | "overview"
  | "versions"
  | "webhook"
  | "domains"
  | "settings";

const monolithWorkspaceTabIds = [
  "overview",
  "versions",
  "webhook",
  "domains",
  "settings",
] as const satisfies readonly MonolithWorkspaceTabId[];

function isMonolithWorkspaceTabId(
  value: string | null,
): value is MonolithWorkspaceTabId {
  return monolithWorkspaceTabIds.includes(value as MonolithWorkspaceTabId);
}

type MonolithDomainMode = "generated" | "cname";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const applicationProjectIdPattern = uuidPattern;

type PendingProjectRemoval =
  | {
      kind: "database";
      projectName: string;
      description: string;
    }
  | {
      kind: "monolith";
      projectId: string;
      projectName: string;
      description: string;
    }
  | {
      kind: "microservices";
      projectId: string;
      projectName: string;
      description: string;
    };

function formatRepoProviderLabel(value: string | null | undefined) {
  switch ((value || "").trim().toLowerCase()) {
    case "github":
      return "GitHub";
    case "gitlab":
      return "GitLab";
    default:
      return "Repository";
  }
}

function formatAutoDeployTriggerLabel(
  value: MonolithAutoDeployTrigger | null | undefined,
) {
  return value === "RELEASE" ? "Release" : "Branch";
}

function resolveReleaseLabel(release: LiveMonolithProjectReleaseRecord) {
  if (release.versionTag) {
    return release.versionTag;
  }
  if (release.versionName) {
    return release.versionName;
  }
  if (typeof release.versionNumber === "number") {
    return `Release ${release.versionNumber}`;
  }
  return release.appName;
}

function formatMicroserviceRollbackMessage(value: string | null | undefined) {
  const normalized = (value || "").trim();
  if (!normalized) {
    return "Rollback isn't available for this workspace yet.";
  }

  const lowered = normalized.toLowerCase();
  if (
    lowered.includes("rollback history is not configured") ||
    lowered.includes("gitops history is not configured")
  ) {
    return "Version history isn't ready yet for this workspace.";
  }
  if (
    lowered.includes("could not refresh") ||
    lowered.includes("could not read")
  ) {
    return "We couldn't load the earlier versions right now. Please try again in a moment.";
  }
  if (
    lowered.includes("current deployment is not ready") ||
    lowered.includes("deployment is not ready yet")
  ) {
    return "Rollback becomes available after this workspace is fully ready.";
  }
  if (
    lowered.includes("no earlier image-tag version exists") ||
    lowered.includes("no earlier version exists")
  ) {
    return "There isn't an earlier saved version to go back to yet.";
  }

  return normalized
    .replace(/GitOps rollback history/gi, "version history")
    .replace(/GitOps history/gi, "version history")
    .replace(/GitOps/gi, "version history");
}

function resolveDisplayHost(value: string | null | undefined) {
  const trimmedValue = value?.trim();
  if (!trimmedValue) {
    return null;
  }

  try {
    const url = new URL(
      /^https?:\/\//i.test(trimmedValue)
        ? trimmedValue
        : `https://${trimmedValue}`,
    );
    return url.host || trimmedValue;
  } catch {
    return trimmedValue.replace(/^https?:\/\//i, "").replace(/\/.*$/, "");
  }
}

function resolvePlatformDomainRoot(
  deployUrl: string | null | undefined,
  recordValue: string | null | undefined,
  customDomain: string | null | undefined,
) {
  const candidates = [
    resolveDisplayHost(deployUrl),
    resolveDisplayHost(recordValue),
    resolveDisplayHost(customDomain),
  ].filter(Boolean) as string[];

  const autonomousHost = candidates.find((host) =>
    host.toLowerCase().endsWith(".autonomous-istad.com"),
  );
  if (autonomousHost) {
    return "autonomous-istad.com";
  }

  const targetHost = candidates.find((host) => host.includes("."));
  if (!targetHost) {
    return "autonomous-istad.com";
  }

  const parts = targetHost.toLowerCase().split(".").filter(Boolean);
  if (parts.length < 2) {
    return "autonomous-istad.com";
  }

  return parts.slice(-2).join(".");
}

function isPlatformManagedHost(
  host: string | null | undefined,
  platformDomain: string,
) {
  const normalizedHost = resolveDisplayHost(host)?.toLowerCase();
  const normalizedPlatformDomain = platformDomain.trim().toLowerCase();
  return Boolean(
    normalizedHost &&
      normalizedPlatformDomain &&
      normalizedHost.endsWith(`.${normalizedPlatformDomain}`) &&
      normalizedHost !== normalizedPlatformDomain,
  );
}

function extractPlatformSubdomain(
  host: string | null | undefined,
  platformDomain: string,
) {
  const normalizedHost = resolveDisplayHost(host)?.toLowerCase();
  const suffix = `.${platformDomain.trim().toLowerCase()}`;
  if (!normalizedHost?.endsWith(suffix)) {
    return "";
  }
  return normalizedHost.slice(0, -suffix.length);
}

function normalizeGeneratedDomainLabel(
  value: string,
  platformDomain: string,
) {
  let normalized = value.trim().toLowerCase();
  normalized = normalized.replace(/^https?:\/\//i, "");
  normalized = normalized.replace(/\/.*$/, "");
  normalized = normalized.replace(/\.+$/, "");

  const suffix = `.${platformDomain.trim().toLowerCase()}`;
  if (normalized.endsWith(suffix)) {
    normalized = normalized.slice(0, -suffix.length);
  }

  return normalized;
}

function isValidGeneratedDomainLabel(value: string) {
  return /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(value);
}

function DetailMetric({
  label,
  value,
  icon,
  fullWidth = false,
  monospace = false,
}: {
  label: string;
  value: string;
  icon?: ReactNode;
  fullWidth?: boolean;
  monospace?: boolean;
}) {
  return (
    <div
      className="grid gap-1.5 rounded-4"
      style={{
        gridColumn: fullWidth ? "1 / -1" : undefined,
        padding: "13px 14px",
        borderRadius: borderRadius.lg,
        border: "1px solid var(--dashboard-border)",
        background:
          "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent) 100%)",
      }}
    >
      <span
        className="inline-flex items-center gap-2"
        style={{ ...typography.caption, color: "var(--dashboard-muted)" }}
      >
        {icon}
        {label}
      </span>
      <span
        style={{
          ...typography.bodySm,
          color: "var(--dashboard-text)",
          overflowWrap: "anywhere",
          fontFamily: monospace
            ? 'ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, "Liberation Mono", monospace'
            : undefined,
          fontSize: monospace ? 13 : undefined,
          lineHeight: monospace ? 1.6 : undefined,
        }}
      >
        {value}
      </span>
    </div>
  );
}

function MicroserviceStatusChip({
  ready,
  label,
}: {
  ready: boolean;
  label: string;
}) {
  return (
    <span
      className="inline-flex items-center justify-center"
      style={{
        minHeight: 28,
        padding: "0 10px",
        borderRadius: borderRadius.pill,
        border: ready
          ? "1px solid color-mix(in srgb, #45d0bd 26%, var(--dashboard-border) 74%)"
          : "1px solid color-mix(in srgb, var(--dashboard-accent) 28%, var(--dashboard-border) 72%)",
        background: ready
          ? "color-mix(in srgb, #45d0bd 10%, transparent)"
          : "var(--dashboard-accent-soft)",
        color: ready ? "#45d0bd" : "var(--dashboard-accent)",
        ...typography.caption,
      }}
    >
      {label}
    </span>
  );
}

export function LiveProjectDetailPageContent({
  projectId,
}: LiveProjectDetailPageContentProps) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const searchParams = useSearchParams();
  const feedbackToastIdRef = useRef<string | number | null>(null);
  const deployments = useAppSelector(selectDatabaseDeployments);
  const databaseListLoading = useAppSelector(selectDatabaseDeploymentsLoading);
  const databaseListError = useAppSelector(selectDatabaseDeploymentsError);
  const clusterDeployments = useAppSelector(selectClusterDeployments);
  const clusterListLoading = useAppSelector(selectClusterDeploymentsLoading);
  const clusterListError = useAppSelector(selectClusterDeploymentsError);

  // ── HEAD state ─────────────────────────────────────────────────────────────
  const [applicationDetail, setApplicationDetail] =
    useState<LiveApplicationProjectDetailRecord | null>(null);
  const [applicationLoading, setApplicationLoading] = useState(false);
  const [applicationError, setApplicationError] = useState<string | null>(null);
  const [applicationRefreshNonce, setApplicationRefreshNonce] = useState(0);

  // ── feature/monolithic state ───────────────────────────────────────────────
  const [monolithDetail, setMonolithDetail] =
    useState<LiveMonolithProjectDetailRecord | null>(null);
  const [monolithLoading, setMonolithLoading] = useState(false);
  const [monolithError, setMonolithError] = useState<string | null>(null);
  const [monolithRefreshNonce, setMonolithRefreshNonce] = useState(0);
  const [webhookSettings, setWebhookSettings] =
    useState<LiveMonolithWebhookRecord | null>(null);
  const [webhookLoading, setWebhookLoading] = useState(false);
  const [webhookError, setWebhookError] = useState<string | null>(null);
  const [webhookSecretRevealed, setWebhookSecretRevealed] = useState(false);
  const [autoDeployEnabled, setAutoDeployEnabled] = useState<boolean | null>(
    null,
  );
  const [autoDeployTrigger, setAutoDeployTrigger] =
    useState<MonolithAutoDeployTrigger | null>(null);
  const [autoDeployBranch, setAutoDeployBranch] = useState<string | null>(null);
  const [releaseTagPattern, setReleaseTagPattern] = useState<string | null>(
    null,
  );
  const [webhookName, setWebhookName] = useState<string | null>(null);
  const [savingAutoDeploy, setSavingAutoDeploy] = useState(false);
  const [configuringWebhook, setConfiguringWebhook] = useState(false);
  const [rollbackReleaseId, setRollbackReleaseId] = useState<string | null>(
    null,
  );
  const [rollingBackMicroservice, setRollingBackMicroservice] = useState(false);
  const [redeployingMicroservice, setRedeployingMicroservice] = useState(false);
  const [microserviceRedeployModalOpen, setMicroserviceRedeployModalOpen] =
    useState(false);
  const [microserviceRollbackModalOpen, setMicroserviceRollbackModalOpen] =
    useState(false);
  const [
    selectedMicroserviceRollbackSnapshotId,
    setSelectedMicroserviceRollbackSnapshotId,
  ] = useState<string | null>(null);
  const [operationMessage, setOperationMessage] = useState<string | null>(null);
  const [domainDraftState, setDomainDraftState] = useState<{
    projectId: string;
    value: string;
  } | null>(null);
  const [domainModeState, setDomainModeState] = useState<{
    projectId: string;
    value: MonolithDomainMode;
  } | null>(null);
  const [savingDomain, setSavingDomain] = useState(false);
  const [savingDomainWithRedeploy, setSavingDomainWithRedeploy] =
    useState(false);
  const monolithWorkspaceTabParam = searchParams.get("tab");
  const monolithWorkspaceTab = isMonolithWorkspaceTabId(
    monolithWorkspaceTabParam,
  )
    ? monolithWorkspaceTabParam
    : "overview";

  // ── shared state ───────────────────────────────────────────────────────────
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [deletingProject, setDeletingProject] = useState(false);
  const [triggeringBackup, setTriggeringBackup] = useState(false);
  const [restartingDeployment, setRestartingDeployment] = useState(false);
  const [backupRefreshNonce, setBackupRefreshNonce] = useState(0);
  const [clusterQuickAccess, setClusterQuickAccess] = useState<{
    databaseName: string;
    username: string;
    password: string;
    version: string;
  } | null>(null);
  const [
    latestDeploymentCredentialsLoading,
    setLatestDeploymentCredentialsLoading,
  ] = useState(false);
  const [
    latestDeploymentCredentialsError,
    setLatestDeploymentCredentialsError,
  ] = useState<string | null>(null);
  const [latestDeploymentCredentials, setLatestDeploymentCredentials] =
    useState<DatabaseDeploymentCredentialsRecord | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pendingProjectRemoval, setPendingProjectRemoval] =
    useState<PendingProjectRemoval | null>(null);

  useEffect(() => {
    void dispatch(loadDatabaseDeployments(true));
  }, [dispatch]);

  useEffect(() => {
    void dispatch(loadClusterDeployments(true));
  }, [dispatch]);

  useEffect(() => {
    return () => {
      if (feedbackToastIdRef.current !== null) {
        toast.dismiss(feedbackToastIdRef.current);
        feedbackToastIdRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!operationMessage) {
      return;
    }

    if (feedbackToastIdRef.current !== null) {
      toast.dismiss(feedbackToastIdRef.current);
      feedbackToastIdRef.current = null;
    }

    feedbackToastIdRef.current = toast.custom(
      (toastId) => (
        <AppStatusToast
          tone="success"
          title="Success"
          message={operationMessage}
          onDismiss={() => {
            toast.dismiss(toastId);
            feedbackToastIdRef.current = null;
          }}
        />
      ),
      {
        duration: 3200,
      },
    );
  }, [operationMessage]);

  const databaseProject = useMemo(
    () =>
      groupDeploymentsByProject(deployments).find(
        (item) => item.id === projectId || toProjectSlug(item.projectName) === projectId,
      ),
    [deployments, projectId],
  );

  const currentClusterProject = useMemo(
    () =>
      clusterDeployments.find(
        (item) =>
          item.clusterId === projectId || toProjectSlug(item.name) === projectId,
      ) ?? null,
    [clusterDeployments, projectId],
  );

  const isKnownDatabaseProject = !!databaseProject;
  const isKnownClusterProject = !!currentClusterProject;

  const isUuidProjectId = uuidPattern.test(projectId);
  const applicationLookupReady = isUuidProjectId
    ? !databaseListLoading
    : !databaseListLoading && !clusterListLoading;

  const isLikelyApplicationProjectId =
    applicationLookupReady &&
    !isKnownDatabaseProject &&
    (isUuidProjectId || !isKnownClusterProject) &&
    applicationProjectIdPattern.test(projectId);
  const isLikelyMonolithProjectId = false;

  async function handleCopy(value: string, field: string) {
    if (!value.trim()) {
      return;
    }

    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => {
        setCopiedField((current) => (current === field ? null : current));
      }, 1800);
    } catch {
      setActionError("Could not copy the value.");
    }
  }

  useEffect(() => {
    if (!isLikelyApplicationProjectId) {
      const handle = window.setTimeout(() => {
        setApplicationDetail(null);
        setApplicationLoading(false);
        setApplicationError(null);
      }, 0);
      return () => window.clearTimeout(handle);
    }

    let cancelled = false;

    async function loadApplicationDetail() {
      await Promise.resolve();
      if (cancelled) return;

      setApplicationDetail(null);
      setApplicationLoading(true);
      setApplicationError(null);

      const result = await fetchLiveApplicationProjectDetail(projectId);

      if (cancelled) {
        return;
      }

      if (!result.ok || !result.data) {
        setApplicationDetail(null);
        setApplicationError(result.message || "Could not load the project.");
        setApplicationLoading(false);
        return;
      }

      setApplicationDetail(result.data);
      setApplicationError(null);
      setApplicationLoading(false);
      setAutoDeployEnabled(result.data.project.autoDeployEnabled);

      if (result.data.kind === "monolith") {
        setAutoDeployTrigger(result.data.project.autoDeployTrigger);
        setAutoDeployBranch(result.data.project.branch || "main");
        setReleaseTagPattern(result.data.project.releaseTagPattern || "");
        setWebhookName(`${result.data.project.name}-webhook`);
      } else {
        setAutoDeployTrigger(null);
        setAutoDeployBranch(result.data.project.branch || "main");
        setReleaseTagPattern("");
        setWebhookName(`${result.data.project.name}-webhook`);
      }
    }

    const handle = window.setTimeout(() => {
      void loadApplicationDetail();
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [applicationRefreshNonce, isLikelyApplicationProjectId, projectId]);

  useEffect(() => {
    if (!isLikelyMonolithProjectId) {
      const handle = window.setTimeout(() => {
        setMonolithDetail(null);
        setMonolithLoading(false);
        setMonolithError(null);
      }, 0);
      return () => window.clearTimeout(handle);
    }

    let cancelled = false;

    async function loadMonolithDetail() {
      // Defer state updates to avoid synchronous setState warning
      await Promise.resolve();
      if (cancelled) return;

      setMonolithDetail(null);
      setMonolithLoading(true);
      setMonolithError(null);

      const result = await fetchLiveMonolithProjectDetail(projectId);

      if (cancelled) {
        return;
      }

      if (!result.ok || !result.data) {
        setMonolithDetail(null);
        setMonolithError(result.message || "Could not load the project.");
        setMonolithLoading(false);
        return;
      }

      setMonolithDetail(result.data);
      setAutoDeployEnabled(result.data.project.autoDeployEnabled);
      setAutoDeployTrigger(result.data.project.autoDeployTrigger);
      setAutoDeployBranch(result.data.project.branch || "main");
      setReleaseTagPattern(result.data.project.releaseTagPattern || "");
      setWebhookName(`${result.data.project.name}-webhook`);
      setMonolithError(null);
      setMonolithLoading(false);
    }

    const handle = window.setTimeout(() => {
      void loadMonolithDetail();
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [isLikelyMonolithProjectId, monolithRefreshNonce, projectId]);

  const projectDeploymentIds = useMemo(
    () =>
      deployments
        .filter(
          (deployment) => toProjectSlug(deployment.projectName) === projectId,
        )
        .map((deployment) => deployment.id),
    [deployments, projectId],
  );

  const projectEngineLogoSrc = resolveDatabaseEngineLogoSrc(
    databaseProject?.engine,
  );
  const clusterEngineLogoSrc = resolveDatabaseEngineLogoSrc(
    currentClusterProject?.engine,
  );
  const latestDeployment = databaseProject?.latestDeployment ?? null;
  const latestDeploymentId = latestDeployment?.id ?? null;
  const latestStatus = latestDeployment
    ? getDatabaseDeploymentStatusPalette(latestDeployment.status)
    : null;

  useEffect(() => {
    if (!latestDeploymentId) {
      const handle = window.setTimeout(() => {
        setLatestDeploymentCredentials(null);
        setLatestDeploymentCredentialsError(null);
        setLatestDeploymentCredentialsLoading(false);
      }, 0);
      return () => window.clearTimeout(handle);
    }

    let cancelled = false;

    async function loadDeploymentCredentials(deploymentId: string) {
      // Defer state updates to avoid synchronous setState warning
      await Promise.resolve();
      if (cancelled) return;

      setLatestDeploymentCredentialsLoading(true);
      setLatestDeploymentCredentialsError(null);

      const result = await fetchDatabaseDeploymentCredentials(deploymentId);
      if (cancelled) {
        return;
      }

      if (!result.ok || !result.data) {
        setLatestDeploymentCredentials(null);
        setLatestDeploymentCredentialsError(
          result.message || "Could not load deployment credentials.",
        );
        setLatestDeploymentCredentialsLoading(false);
        return;
      }

      setLatestDeploymentCredentials(result.data);
      setLatestDeploymentCredentialsError(null);
      setLatestDeploymentCredentialsLoading(false);
    }

    const handle = window.setTimeout(() => {
      void loadDeploymentCredentials(latestDeploymentId);
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [latestDeploymentId]);

  useEffect(() => {
    if (!currentClusterProject || typeof window === "undefined") {
      if (typeof window !== "undefined") {
        window.setTimeout(() => setClusterQuickAccess(null), 0);
      } else {
        Promise.resolve().then(() => setClusterQuickAccess(null));
      }
      return;
    }

    const raw = window.sessionStorage.getItem(
      `a8s-dbcluster-success:${currentClusterProject.clusterId}`,
    );
    if (!raw) {
      // schedule async update to avoid synchronous state change in effect
      window.setTimeout(() => setClusterQuickAccess(null), 0);
      return;
    }

    try {
      const parsed = JSON.parse(raw) as {
        databaseName?: string;
        username?: string;
        password?: string;
        version?: string;
      };

      // schedule async update to avoid synchronous state change in effect
      if (typeof window !== "undefined") {
        window.setTimeout(
          () =>
            setClusterQuickAccess({
              databaseName: parsed.databaseName?.trim() || "",
              username: parsed.username?.trim() || "",
              password: parsed.password || "",
              version: parsed.version?.trim() || "",
            }),
          0,
        );
      } else {
        Promise.resolve().then(() =>
          setClusterQuickAccess({
            databaseName: parsed.databaseName?.trim() || "",
            username: parsed.username?.trim() || "",
            password: parsed.password || "",
            version: parsed.version?.trim() || "",
          }),
        );
      }
    } catch {
      if (typeof window !== "undefined") {
        window.setTimeout(() => setClusterQuickAccess(null), 0);
      } else {
        Promise.resolve().then(() => setClusterQuickAccess(null));
      }
    }
  }, [currentClusterProject]);

  useEffect(() => {
    if (!latestDeploymentId) {
      return;
    }

    const currentStatus = (latestDeployment?.status || "").trim().toUpperCase();
    if (
      ![
        "INSTALLING",
        "UPDATING",
        "UPGRADING",
        "RESTARTING",
        "RESTORING",
      ].includes(currentStatus)
    ) {
      return;
    }

    const interval = window.setInterval(() => {
      void dispatch(loadDatabaseDeployments(true));
    }, 4000);

    return () => window.clearInterval(interval);
  }, [dispatch, latestDeployment?.status, latestDeploymentId]);

  // ── Derived project shapes ─────────────────────────────────────────────────
  const activeApplicationDetail = isLikelyApplicationProjectId
    ? applicationDetail
    : null;
  const activeApplicationLoading = isLikelyApplicationProjectId
    ? applicationLoading
    : false;
  const activeApplicationError = isLikelyApplicationProjectId
    ? applicationError
    : null;

  // monolithProject: prefer monolith kind from application detail, fall back to direct monolith detail
  const monolithProject =
    (activeApplicationDetail?.kind === "monolith"
      ? activeApplicationDetail.project
      : null) ??
    monolithDetail?.project ??
    null;

  // activeMonolithDetail: constructed from application detail when kind=monolith, else direct monolith detail
  const activeMonolithDetail: LiveMonolithProjectDetailRecord | null =
    activeApplicationDetail?.kind === "monolith"
      ? {
          project: activeApplicationDetail.project,
          releases: activeApplicationDetail.releases,
        }
      : (monolithDetail ?? null);

  const microserviceProject =
    activeApplicationDetail?.kind === "microservices"
      ? activeApplicationDetail.project
      : null;

  const latestRelease =
    activeMonolithDetail?.releases.find(
      (release) => release.id === monolithProject?.currentReleaseId,
    ) ||
    activeMonolithDetail?.releases[0] ||
    null;

  const monolithStatus = monolithProject
    ? getLiveMonolithProjectStatusPalette(monolithProject.status)
    : null;

  const activeWebhookProject = monolithProject ?? microserviceProject;
  const activeWebhookProjectId = activeWebhookProject?.id ?? null;
  const activeWebhookProjectBranch = activeWebhookProject?.branch ?? null;
  const activeWebhookProjectName = activeWebhookProject?.name ?? null;
  const isMicroserviceWebhookProject = Boolean(
    microserviceProject?.id && !monolithProject?.id,
  );

  // ── Webhook settings loader ────────────────────────────────────────────────
  useEffect(() => {
    if (!activeWebhookProjectId) {
      return;
    }

    let cancelled = false;
    const webhookProjectId = activeWebhookProjectId;

    async function loadWebhookSettings() {
      setWebhookLoading(true);
      setWebhookError(null);

      const result = isMicroserviceWebhookProject
        ? await fetchLiveMicroserviceWebhook(webhookProjectId)
        : await fetchLiveMonolithWebhook(webhookProjectId);

      if (cancelled) {
        return;
      }

      if (!result.ok || !result.data) {
        setWebhookSettings(null);
        setWebhookError(result.message || "Could not load webhook settings.");
        setWebhookLoading(false);
        return;
      }

      setWebhookSettings(result.data);
      setAutoDeployEnabled(result.data.autoDeployEnabled);
      setAutoDeployTrigger(result.data.autoDeployTrigger);
      setAutoDeployBranch(
        result.data.branch || activeWebhookProjectBranch || "main",
      );
      setReleaseTagPattern(
        isMicroserviceWebhookProject ? "" : result.data.releaseTagPattern || "",
      );
      setWebhookName(
        result.data.name || `${activeWebhookProjectName || "project"}-webhook`,
      );
      setWebhookError(null);
      setWebhookLoading(false);
    }

    void loadWebhookSettings();

    return () => {
      cancelled = true;
    };
  }, [
    activeWebhookProjectBranch,
    activeWebhookProjectId,
    activeWebhookProjectName,
    isMicroserviceWebhookProject,
    applicationRefreshNonce,
    monolithRefreshNonce,
  ]);

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleDeleteProjectRequest = () => {
    if (databaseProject) {
      setPendingProjectRemoval({
        kind: "database",
        projectName: databaseProject.projectName,
        description: `This will remove ${databaseProject.deploymentCount} deployment${
          databaseProject.deploymentCount === 1 ? "" : "s"
        } for this project.`,
      });
      return;
    }

    if (microserviceProject) {
      setPendingProjectRemoval({
        kind: "microservices",
        projectId: microserviceProject.id,
        projectName: microserviceProject.name,
        description:
          "This will hide the project from your workspace and stop showing it in the platform.",
      });
      return;
    }

    if (monolithProject) {
      setPendingProjectRemoval({
        kind: "monolith",
        projectId: monolithProject.id,
        projectName: monolithProject.name,
        description:
          "This will remove the monolith project from your workspace and clear its live platform domain records.",
      });
    }
  };

  const handleRunBackupRequest = async () => {
    if (!latestDeploymentId) {
      return;
    }

    setTriggeringBackup(true);
    setActionError(null);
    setOperationMessage(null);

    const result = await triggerDatabaseDeploymentBackup(latestDeploymentId);

    setTriggeringBackup(false);

    if (!result.ok || !result.data) {
      setActionError(result.message || "Could not start the backup.");
      return;
    }

    setBackupRefreshNonce((current) => current + 1);
    setOperationMessage("Backup started.");
  };

  const handleRestartDeploymentRequest = async () => {
    if (!latestDeploymentId) {
      return;
    }

    setRestartingDeployment(true);
    setActionError(null);
    setOperationMessage(null);

    const result = await restartDatabaseDeployment(latestDeploymentId);

    setRestartingDeployment(false);

    if (!result.ok || !result.data) {
      setActionError(result.message || "Could not restart this deployment.");
      return;
    }

    await dispatch(loadDatabaseDeployments(true));
    setOperationMessage("Restart started.");
  };

  const handleDeleteProjectConfirm = async () => {
    if (!pendingProjectRemoval) {
      return;
    }

    setDeletingProject(true);
    setActionError(null);

    if (
      pendingProjectRemoval.kind === "microservices" ||
      pendingProjectRemoval.kind === "monolith"
    ) {
      try {
        const deleteResult = await deleteLiveApplicationProject(
          pendingProjectRemoval.projectId,
        );

        if (!deleteResult.ok) {
          setActionError(
            deleteResult.message || "Could not remove the project.",
          );
          setDeletingProject(false);
          return;
        }

        setPendingProjectRemoval(null);
        router.push("/dashboard");
        return;
      } catch {
        setActionError("Could not remove the project.");
        setDeletingProject(false);
        return;
      }
    }

    const deleteResult = await dispatch(
      deleteDatabaseProjectDeployments(projectDeploymentIds),
    );

    if (!deleteResult.ok) {
      setActionError(deleteResult.message || "Could not remove the project.");
      setDeletingProject(false);
      return;
    }

    setPendingProjectRemoval(null);
    router.push("/dashboard");
  };

  const applyMonolithProjectPatch = (
    patch: Partial<LiveMonolithProjectRecord>,
  ) => {
    setMonolithDetail((current) => {
      if (!current) {
        return current;
      }

      return {
        ...current,
        project: {
          ...current.project,
          ...patch,
        },
      };
    });

    setApplicationDetail((current) => {
      if (!current || current.kind !== "monolith") {
        return current;
      }

      return {
        ...current,
        project: {
          ...current.project,
          ...patch,
        },
      };
    });
  };

  const updateMonolithAutomationState = (
    settings: LiveMonolithWebhookRecord,
  ) => {
    setWebhookSettings(settings);
    setAutoDeployEnabled(settings.autoDeployEnabled);
    setAutoDeployTrigger(settings.autoDeployTrigger);
    setAutoDeployBranch(settings.branch || "main");
    setReleaseTagPattern(settings.releaseTagPattern || "");
    setWebhookName(
      settings.name ||
        (monolithProject ? `${monolithProject.name}-webhook` : ""),
    );
    setMonolithDetail((current) => {
      if (!current) {
        return current;
      }
      return {
        ...current,
        project: {
          ...current.project,
          autoDeployEnabled: settings.autoDeployEnabled,
          autoDeployTrigger: settings.autoDeployTrigger,
          releaseTagPattern: settings.releaseTagPattern,
          branch: settings.branch || current.project.branch,
        },
      };
    });
  };

  const handleSaveAutoDeploy = async () => {
    if (!monolithProject) {
      return;
    }

    setSavingAutoDeploy(true);
    setActionError(null);
    setOperationMessage(null);

    const result = await updateLiveMonolithAutoDeploy(monolithProject.id, {
      enabled: effectiveAutoDeployEnabled,
      branch: effectiveAutoDeployBranch.trim(),
      autoDeployTrigger: effectiveAutoDeployTrigger,
      releaseTagPattern: effectiveReleaseTagPattern.trim(),
    });

    if (!result.ok || !result.data) {
      setActionError(
        result.message || "Could not update auto deploy settings.",
      );
      setSavingAutoDeploy(false);
      return;
    }

    updateMonolithAutomationState(result.data);
    setOperationMessage("Auto deploy settings saved.");
    setSavingAutoDeploy(false);
  };

  const handleConfigureWebhook = async () => {
    if (!monolithProject) {
      return;
    }

    setConfiguringWebhook(true);
    setActionError(null);
    setOperationMessage(null);

    const result = await configureLiveMonolithWebhook(monolithProject.id, {
      name: effectiveWebhookName.trim() || `${monolithProject.name}-webhook`,
      branch: effectiveAutoDeployBranch.trim(),
      autoDeployEnabled: effectiveAutoDeployEnabled,
      autoDeployTrigger: effectiveAutoDeployTrigger,
      releaseTagPattern: effectiveReleaseTagPattern.trim(),
    });

    if (!result.ok || !result.data) {
      const message = result.message || "Could not configure the webhook.";
      setActionError(message);
      toast.error(message);
      setConfiguringWebhook(false);
      return;
    }

    updateMonolithAutomationState(result.data);
    setWebhookSecretRevealed(true);
    toast.success("Webhook settings saved.");
    setConfiguringWebhook(false);
  };

  const handleConfigureMicroserviceWebhook = async () => {
    if (!microserviceProject) {
      return;
    }

    setConfiguringWebhook(true);
    setActionError(null);
    setOperationMessage(null);

    const result = await configureLiveMicroserviceWebhook(
      microserviceProject.id,
      {
        name:
          effectiveWebhookName.trim() || `${microserviceProject.name}-webhook`,
        autoDeployEnabled: effectiveAutoDeployEnabled,
      },
    );

    if (!result.ok || !result.data) {
      const message = result.message || "Could not configure the webhook.";
      setActionError(message);
      toast.error(message);
      setConfiguringWebhook(false);
      return;
    }

    setWebhookSettings(result.data);
    setAutoDeployEnabled(result.data.autoDeployEnabled);
    setAutoDeployBranch(
      result.data.branch || microserviceProject.branch || "main",
    );
    setWebhookName(result.data.name || `${microserviceProject.name}-webhook`);
    setWebhookSecretRevealed(true);
    toast.success("Webhook settings saved.");
    setConfiguringWebhook(false);
  };

  const handleSaveMonolithDomain = async (redeployAfterSave = false) => {
    if (!monolithProject) {
      return;
    }

    if (effectiveDomainMode === "cname" && !desiredCustomDomain) {
      setActionError("Enter a domain name or choose the generated domain.");
      return;
    }
    if (effectiveDomainMode === "generated" && !generatedDomainLabelValid) {
      setActionError("Use a single subdomain label like tochratana.");
      return;
    }

    setSavingDomain(true);
    setSavingDomainWithRedeploy(redeployAfterSave);
    setActionError(null);
    setOperationMessage(null);

    const result = await updateLiveMonolithDomain(
      monolithProject.id,
      desiredDomain,
    );

    if (!result.ok || !result.data) {
      setActionError(result.message || "Could not update the custom domain.");
      setSavingDomain(false);
      setSavingDomainWithRedeploy(false);
      return;
    }

    applyMonolithProjectPatch({
      customDomain: result.data.customDomain,
      deployUrl: result.data.url || monolithProject.deployUrl,
      domainRecordTarget:
        result.data.domainRecordTarget || monolithProject.domainRecordTarget,
    });
    const savedDomain = result.data.customDomain;
    const savedDomainIsPlatform = isPlatformManagedHost(
      savedDomain,
      platformDomainRoot,
    );
    setDomainDraftState({
      projectId: monolithProject.id,
      value: savedDomainIsPlatform
        ? extractPlatformSubdomain(savedDomain, platformDomainRoot)
        : savedDomain || "",
    });
    setDomainModeState({
      projectId: monolithProject.id,
      value: savedDomain && !savedDomainIsPlatform ? "cname" : "generated",
    });
    const domainMessage = savedDomain
      ? savedDomainIsPlatform
        ? `Generated domain updated to ${savedDomain}.`
        : `Custom domain updated to ${savedDomain}.`
      : "Using the default generated domain.";

    if (redeployAfterSave) {
      const syncResult = await syncLiveMonolithProject(monolithProject.id);
      if (!syncResult.ok) {
        setActionError(
          syncResult.message ||
            "Domain was updated, but could not trigger a redeploy.",
        );
        setOperationMessage(`${domainMessage} Redeploy was not started.`);
        setSavingDomain(false);
        setSavingDomainWithRedeploy(false);
        return;
      }

      const rawQueueItemId =
        syncResult.data && "queueItemId" in syncResult.data
          ? syncResult.data.queueItemId
          : null;
      const queueItemText =
        typeof rawQueueItemId === "number" || typeof rawQueueItemId === "string"
          ? ` Queue item #${String(rawQueueItemId)}.`
          : "";
      setOperationMessage(`${domainMessage} Redeploy queued.${queueItemText}`);
      setSavingDomain(false);
      setSavingDomainWithRedeploy(false);
      return;
    }

    setOperationMessage(domainMessage);
    setSavingDomain(false);
    setSavingDomainWithRedeploy(false);
  };

  const handleRollbackRelease = async (
    release: LiveMonolithProjectReleaseRecord,
  ) => {
    if (!monolithProject) {
      return;
    }

    const confirmed = window.confirm(
      `Rollback ${monolithProject.name} to ${resolveReleaseLabel(release)}?`,
    );
    if (!confirmed) {
      return;
    }

    setRollbackReleaseId(release.id);
    setActionError(null);
    setOperationMessage(null);

    const result = await rollbackLiveMonolithRelease(
      monolithProject.id,
      release.id,
    );

    if (!result.ok) {
      setActionError(
        result.message || "Could not trigger rollback for this release.",
      );
      setRollbackReleaseId(null);
      return;
    }

    setOperationMessage(`Rollback to ${resolveReleaseLabel(release)} started.`);
    setRollbackReleaseId(null);
    setMonolithRefreshNonce((current) => current + 1);
  };

  const handleRollbackMicroserviceProject = async () => {
    if (!microserviceProject) {
      return;
    }

    const snapshotId = selectedMicroserviceRollbackSnapshotId;
    if (!snapshotId) {
      return;
    }

    setRollingBackMicroservice(true);
    setActionError(null);
    setOperationMessage(null);

    const result = await rollbackLiveMicroserviceProject(
      microserviceProject.id,
      snapshotId,
    );

    if (!result.ok || !result.data || result.data.kind !== "microservices") {
      const message =
        result.message ||
        "Could not trigger rollback for this microservice project.";
      setActionError(message);
      toast.error(message);
      setRollingBackMicroservice(false);
      return;
    }

    setApplicationDetail(result.data);
    toast.success("Microservice rollback started.");
    setMicroserviceRollbackModalOpen(false);
    setSelectedMicroserviceRollbackSnapshotId(null);
    setRollingBackMicroservice(false);
    setApplicationRefreshNonce((current) => current + 1);
  };

  const handleRedeployMicroserviceProject = async () => {
    if (!microserviceProject) {
      return;
    }

    setRedeployingMicroservice(true);
    setActionError(null);
    setOperationMessage(null);

    const result = await redeployLiveMicroserviceProject(
      microserviceProject.id,
    );

    if (!result.ok || !result.data || result.data.kind !== "microservices") {
      const message =
        result.message || "Could not redeploy this microservice project.";
      setActionError(message);
      toast.error(message);
      setRedeployingMicroservice(false);
      return;
    }

    setApplicationDetail(result.data);
    toast.success("Microservice redeploy started.");
    setMicroserviceRedeployModalOpen(false);
    setRedeployingMicroservice(false);
    setApplicationRefreshNonce((current) => current + 1);
  };

  // ── Derived display values ─────────────────────────────────────────────────
  // isLoadingProject: pick the right loading flag for the detected project type
  const isLoadingApplicationProject =
    isLikelyApplicationProjectId &&
    (activeApplicationLoading ||
      (!activeApplicationDetail && !activeApplicationError));
  const isLoadingProject = isUuidProjectId
    ? databaseListLoading || isLoadingApplicationProject
    : isLikelyApplicationProjectId
      ? isLoadingApplicationProject
      : isLikelyMonolithProjectId
        ? monolithLoading
        : databaseListLoading || clusterListLoading;

  // activeError: actionError takes priority, then the load error for the matched type.
  // Resolves the duplicate/conflicting declarations from both branches.
  const activeError =
    actionError ||
    (isLikelyApplicationProjectId
      ? activeApplicationError
      : isLikelyMonolithProjectId
        ? monolithError
        : databaseListError || clusterListError);

  if (isLoadingProject) {
    return (
      <DashboardMascotLoadingScreen
        title="project details"
        description="Preparing the project detail workspace."
      />
    );
  }

  const activeProjectName =
    currentClusterProject?.name ||
    databaseProject?.projectName ||
    monolithProject?.name ||
    microserviceProject?.name ||
    "Project";
  const clusterConnection = buildClusterConnectionArtifacts({
    cluster: currentClusterProject,
    databaseName: clusterQuickAccess?.databaseName,
    username: clusterQuickAccess?.username,
    password: clusterQuickAccess?.password,
    version: clusterQuickAccess?.version,
  });
  const monolithDeployUrl =
    monolithProject?.deployUrl || latestRelease?.url || null;
  const currentCustomDomain =
    monolithProject?.customDomain &&
    monolithProject.customDomain.trim().length > 0
      ? monolithProject.customDomain.trim()
      : null;
  const domainRecordType =
    monolithProject?.domainRecordTarget?.recordType || "CNAME";
  const domainRecordValue =
    monolithProject?.domainRecordTarget?.recordValue ||
    "domains.autonomous-istad.com";
  const platformDomainRoot = resolvePlatformDomainRoot(
    monolithDeployUrl,
    domainRecordValue,
    currentCustomDomain,
  );
  const currentCustomDomainIsPlatform = isPlatformManagedHost(
    currentCustomDomain,
    platformDomainRoot,
  );
  const currentDeployHost = resolveDisplayHost(monolithDeployUrl);
  const platformGeneratedHost = currentCustomDomainIsPlatform
    ? currentCustomDomain
    : isPlatformManagedHost(currentDeployHost, platformDomainRoot)
      ? currentDeployHost
      : "";
  const currentPlatformLabel = extractPlatformSubdomain(
    platformGeneratedHost,
    platformDomainRoot,
  );
  const effectiveDomainMode =
    monolithProject &&
    domainModeState &&
    domainModeState.projectId === monolithProject.id
      ? domainModeState.value
      : currentCustomDomain && !currentCustomDomainIsPlatform
        ? "cname"
        : "generated";
  const effectiveDomainDraft =
    monolithProject &&
    domainDraftState &&
    domainDraftState.projectId === monolithProject.id
      ? domainDraftState.value
      : effectiveDomainMode === "generated"
        ? currentPlatformLabel
        : currentCustomDomain || "";
  const generatedDomainLabel = normalizeGeneratedDomainLabel(
    effectiveDomainDraft,
    platformDomainRoot,
  );
  const generatedDomainLabelValid =
    generatedDomainLabel.length === 0 ||
    isValidGeneratedDomainLabel(generatedDomainLabel);
  const generatedDomainPreview = generatedDomainLabel
    ? `${generatedDomainLabel}.${platformDomainRoot}`
    : platformGeneratedHost || `your-name.${platformDomainRoot}`;
  const desiredGeneratedDomain =
    effectiveDomainMode === "generated" &&
    generatedDomainLabel.length > 0 &&
    generatedDomainLabelValid
      ? generatedDomainPreview
      : null;
  const desiredCustomDomain =
    effectiveDomainMode === "cname" && effectiveDomainDraft.trim().length > 0
      ? effectiveDomainDraft.trim()
      : null;
  const generatedDomainMatchesDefault =
    effectiveDomainMode === "generated" &&
    !currentCustomDomain &&
    desiredGeneratedDomain === platformGeneratedHost;
  const desiredDomain =
    effectiveDomainMode === "generated"
      ? generatedDomainMatchesDefault
        ? null
        : desiredGeneratedDomain
      : desiredCustomDomain;
  const domainChanged = desiredDomain !== currentCustomDomain;
  const canSaveDomain =
    !savingDomain &&
    domainChanged &&
    (effectiveDomainMode === "generated"
      ? generatedDomainLabelValid
      : Boolean(desiredCustomDomain));
  const generatedDomainHost =
    generatedDomainPreview ||
    resolveDisplayHost(monolithDeployUrl) ||
    "Generated after deployment";
  const monolithFramework =
    monolithProject?.framework || latestRelease?.framework || "Pending";
  const effectiveAutoDeployEnabled =
    autoDeployEnabled ??
    webhookSettings?.autoDeployEnabled ??
    monolithProject?.autoDeployEnabled ??
    microserviceProject?.autoDeployEnabled ??
    false;
  const effectiveAutoDeployTrigger =
    autoDeployTrigger ??
    webhookSettings?.autoDeployTrigger ??
    monolithProject?.autoDeployTrigger ??
    "BRANCH";
  const effectiveAutoDeployBranch =
    autoDeployBranch ??
    webhookSettings?.branch ??
    monolithProject?.branch ??
    microserviceProject?.branch ??
    "main";
  const effectiveReleaseTagPattern =
    releaseTagPattern ??
    webhookSettings?.releaseTagPattern ??
    monolithProject?.releaseTagPattern ??
    "";
  const effectiveWebhookName =
    webhookName ??
    webhookSettings?.name ??
    (monolithProject
      ? `${monolithProject.name}-webhook`
      : microserviceProject
        ? `${microserviceProject.name}-webhook`
        : "");
  const webhookUrl = webhookSettings?.webhook?.url || "Not configured";
  const webhookSecret = webhookLoading
    ? "Loading..."
    : webhookSettings?.webhook?.secret || "Unavailable";
  const webhookEvents =
    webhookSettings?.webhook?.events ||
    (effectiveAutoDeployTrigger === "RELEASE"
      ? monolithProject?.repoProvider === "gitlab"
        ? "release, tag_push"
        : "release"
      : "push");

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <section className="grid gap-3.5 w-full" style={{ marginTop: 20 }}>
      {!isLoadingProject && !activeError && databaseProject ? (
        <ProjectDetailHeader
          projectId={databaseProject.id}
          projectName={databaseProject.projectName}
          showActionButton={false}
          showBreadcrumbChevron={false}
          actionContent={
            <ProjectActionMenu
              ariaLabel={`Project actions for ${databaseProject.projectName}`}
              removing={deletingProject}
              items={
                latestDeploymentId
                  ? [
                      {
                        key: "restart",
                        label: "Restart",
                        icon: RefreshCcw,
                        onSelect: handleRestartDeploymentRequest,
                        disabled: restartingDeployment,
                      },
                      {
                        key: "backup-now",
                        label: "Back up now",
                        icon: Archive,
                        onSelect: handleRunBackupRequest,
                        disabled: triggeringBackup,
                      },
                    ]
                  : []
              }
              onRemove={handleDeleteProjectRequest}
            />
          }
        />
      ) : null}

      {!isLoadingProject && !activeError && monolithProject ? (
        <ProjectDetailHeader
          projectId={monolithProject.id}
          projectName={monolithProject.name}
          showActionButton={false}
          showBreadcrumbChevron={false}
          actionContent={
            <ProjectActionMenu
              ariaLabel={`Project actions for ${monolithProject.name}`}
              removing={deletingProject}
              onRemove={handleDeleteProjectRequest}
            />
          }
        />
      ) : null}

      {!isLoadingProject && !activeError && microserviceProject ? (
        <ProjectDetailHeader
          projectId={microserviceProject.id}
          projectName={microserviceProject.name}
          showActionButton={false}
          showBreadcrumbChevron={false}
          actionContent={
            <ProjectActionMenu
              ariaLabel={`Project actions for ${microserviceProject.name}`}
              removing={deletingProject}
              onRemove={handleDeleteProjectRequest}
            />
          }
        />
      ) : null}

      {!isLoadingProject && !activeError && currentClusterProject ? (
        <ProjectDetailHeader
          projectId={currentClusterProject.clusterId}
          projectName={currentClusterProject.name}
          showActionButton={false}
          showBreadcrumbChevron={false}
        />
      ) : null}

      {activeError ? (
        <div
          className="rounded-xl border border-(--dashboard-border)"
          style={{
            padding: "18px",
            background:
              "linear-gradient(180deg, color-mix(in srgb, #ef4444 10%, var(--dashboard-panel) 90%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 92%, transparent) 100%)",
            color: "var(--dashboard-text)",
          }}
        >
          <strong style={{ display: "block", marginBottom: 6 }}>
            Could not load project
          </strong>
          <span style={{ color: "var(--dashboard-muted)" }}>{activeError}</span>
        </div>
      ) : null}

      {/* "Project not found" — merged condition from both branches */}
      {!isLoadingProject &&
      !activeError &&
      !currentClusterProject &&
      !databaseProject &&
      !monolithProject &&
      !microserviceProject ? (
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
            <h3
              style={{
                ...typography.bodyStrong,
                margin: 0,
                color: "var(--dashboard-text)",
              }}
            >
              Project not found
            </h3>
            <p
              style={{
                ...typography.bodySm,
                margin: 0,
                color: "var(--dashboard-muted)",
              }}
            >
              {activeProjectName} does not have a live database deployment or
              application detail yet.
            </p>
          </div>
        </div>
      ) : null}

      {!isLoadingProject && !activeError && currentClusterProject ? (
        <>
          <article
            id="database-cluster-overview"
            className="grid gap-0 overflow-hidden"
            style={{
              scrollMarginTop: 24,
              borderRadius: borderRadius.xl,
              border: "1px solid var(--dashboard-border)",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 96%, white 4%) 0%, var(--dashboard-panel-soft) 100%)",
              boxShadow: "0 18px 34px var(--dashboard-shadow)",
            }}
          >
            <div
              className="flex items-center justify-between gap-3 flex-wrap"
              style={{
                padding: "14px 18px",
                borderBottom: "1px solid var(--dashboard-border)",
              }}
            >
              <h2
                className="type-body-strong m-0"
                style={{ color: "var(--dashboard-text)", fontSize: 16 }}
              >
                Database Cluster
              </h2>
            </div>

            <div
              className="grid gap-4 p-4.5"
              style={{
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
                alignItems: "start",
                borderBottom: "1px solid var(--dashboard-border)",
              }}
            >
              <div className="grid gap-3 content-start">
                <div className="flex items-center gap-3 flex-wrap">
                  {clusterEngineLogoSrc ? (
                    <span
                      className="inline-flex items-center justify-center"
                      style={{
                        width: 58,
                        height: 58,
                        borderRadius: borderRadius.lg,
                        border: "1px solid var(--dashboard-border)",
                        background:
                          "color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent)",
                        flexShrink: 0,
                      }}
                    >
                      <Image
                        src={clusterEngineLogoSrc}
                        alt={`${normalizeDatabaseEngineLabel(currentClusterProject.engine)} logo`}
                        width={30}
                        height={30}
                        style={{ width: 30, height: 30, objectFit: "contain" }}
                      />
                    </span>
                  ) : (
                    <span
                      className="inline-flex items-center justify-center"
                      style={{
                        width: 58,
                        height: 58,
                        borderRadius: borderRadius.lg,
                        border: "1px solid var(--dashboard-border)",
                        background:
                          "color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent)",
                        color: "var(--dashboard-accent)",
                        flexShrink: 0,
                      }}
                    >
                      <Boxes size={26} />
                    </span>
                  )}
                  <div className="grid gap-1">
                    <span
                      className="type-body"
                      style={{ color: "var(--dashboard-muted)" }}
                    >
                      Active cluster
                    </span>
                    <strong
                      className="type-title"
                      style={{
                        color: "var(--dashboard-text)",
                        fontSize: 22,
                        lineHeight: 1.12,
                        letterSpacing: "-0.03em",
                      }}
                    >
                      {currentClusterProject.name}
                    </strong>
                    <span
                      className="type-body"
                      style={{ color: "var(--dashboard-muted)" }}
                    >
                      {normalizeDatabaseEngineLabel(
                        currentClusterProject.engine,
                      )}{" "}
                      ·{" "}
                      {clusterQuickAccess?.databaseName?.trim() ||
                        currentClusterProject.name}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className="inline-flex items-center justify-center"
                    style={{
                      minHeight: 28,
                      padding: "0 10px",
                      borderRadius: borderRadius.pill,
                      border:
                        "1px solid color-mix(in srgb, #45d0bd 26%, var(--dashboard-border) 74%)",
                      background:
                        "color-mix(in srgb, #45d0bd 10%, transparent)",
                      color: "#45d0bd",
                      ...typography.caption,
                    }}
                  >
                    Ready
                  </span>
                  <span
                    className="inline-flex items-center justify-center"
                    style={{
                      minHeight: 28,
                      padding: "0 10px",
                      borderRadius: borderRadius.pill,
                      border: "1px solid var(--dashboard-border)",
                      background: "var(--dashboard-panel)",
                      color: "var(--dashboard-text)",
                      ...typography.caption,
                    }}
                  >
                    Cluster mode
                  </span>
                  <span
                    className="inline-flex items-center justify-center"
                    style={{
                      minHeight: 28,
                      padding: "0 10px",
                      borderRadius: borderRadius.pill,
                      border: "1px solid var(--dashboard-border)",
                      background: "var(--dashboard-panel)",
                      color: "var(--dashboard-text)",
                      ...typography.caption,
                    }}
                  >
                    Version{" "}
                    {clusterQuickAccess?.version?.trim() ||
                      clusterConnection.deployment?.version ||
                      "Pending"}
                  </span>
                </div>
              </div>

              <div
                className="grid gap-3.5"
                style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}
              >
                <DetailMetric
                  label="Engine"
                  value={normalizeDatabaseEngineLabel(
                    currentClusterProject.engine,
                  )}
                  icon={<Database size={14} />}
                />
                <DetailMetric
                  label="Environment"
                  value={currentClusterProject.environment}
                  icon={<FolderKanban size={14} />}
                />
                <DetailMetric
                  label="Namespace"
                  value={currentClusterProject.namespace}
                  monospace
                  icon={<Server size={14} />}
                />
                <DetailMetric
                  label="Target cluster"
                  value={currentClusterProject.targetClusterName}
                  monospace
                  icon={<Boxes size={14} />}
                />
              </div>
            </div>
          </article>

          <div
            className="grid gap-3.5"
            style={{
              gridTemplateColumns:
                "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
              alignItems: "stretch",
            }}
          >
            <DatabaseConnectionProfileCard
              deployment={clusterConnection.deployment}
              credentials={clusterConnection.credentials}
              consoleHref={`/project/${toProjectSlug(currentClusterProject.name)}/console`}
            />

            <article
              className="grid gap-3.5 p-4.5"
              style={{
                height: "100%",
                alignContent: "start",
                borderRadius: borderRadius.xl,
                border: "1px solid var(--dashboard-border)",
                background:
                  "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 95%, white 5%) 0%, var(--dashboard-panel-soft) 100%)",
                boxShadow: "0 16px 32px var(--dashboard-shadow)",
              }}
            >
              <h3
                className="type-body-strong m-0"
                style={{ color: "var(--dashboard-text)", fontSize: 16 }}
              >
                Cluster details
              </h3>

              <div
                className="grid gap-3.5"
                style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}
              >
                <DetailMetric
                  label="Cluster name"
                  value={currentClusterProject.name}
                  icon={<Boxes size={14} />}
                />
                <DetailMetric
                  label="Release"
                  value={currentClusterProject.releaseName}
                  monospace
                  icon={<Rocket size={14} />}
                />
                <DetailMetric
                  label="Database"
                  value={
                    clusterQuickAccess?.databaseName?.trim() ||
                    clusterConnection.deployment?.databaseName ||
                    currentClusterProject.name
                  }
                  icon={<Database size={14} />}
                />
                <DetailMetric
                  label="Username"
                  value={
                    clusterQuickAccess?.username?.trim() ||
                    clusterConnection.deployment?.username ||
                    "Unavailable"
                  }
                  monospace
                  icon={<ShieldCheck size={14} />}
                />
              </div>
            </article>
          </div>
        </>
      ) : null}

      {!isLoadingProject && !activeError && databaseProject ? (
        <>
          <article
            id="database-overview"
            className="grid gap-0 overflow-hidden"
            style={{
              scrollMarginTop: 24,
              borderRadius: borderRadius.xl,
              border: "1px solid var(--dashboard-border)",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 96%, white 4%) 0%, var(--dashboard-panel-soft) 100%)",
              boxShadow: "0 18px 34px var(--dashboard-shadow)",
            }}
          >
            <div
              className="flex items-center justify-between gap-3 flex-wrap"
              style={{
                padding: "14px 18px",
                borderBottom: "1px solid var(--dashboard-border)",
              }}
            >
              <h2
                className="type-body-strong m-0"
                style={{ color: "var(--dashboard-text)", fontSize: 16 }}
              >
                Database Project
              </h2>
            </div>

            <div
              className="grid gap-4 p-4.5"
              style={{
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
                alignItems: "start",
                borderBottom: "1px solid var(--dashboard-border)",
              }}
            >
              <div className="grid gap-3 content-start">
                <div className="flex items-center gap-3 flex-wrap">
                  {projectEngineLogoSrc ? (
                    <span
                      className="inline-flex items-center justify-center"
                      style={{
                        width: 58,
                        height: 58,
                        borderRadius: borderRadius.lg,
                        border: "1px solid var(--dashboard-border)",
                        background:
                          "color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent)",
                        flexShrink: 0,
                      }}
                    >
                      <Image
                        src={projectEngineLogoSrc}
                        alt={`${normalizeDatabaseEngineLabel(databaseProject.engine)} logo`}
                        width={30}
                        height={30}
                        style={{ width: 30, height: 30, objectFit: "contain" }}
                      />
                    </span>
                  ) : (
                    <span
                      className="inline-flex items-center justify-center"
                      style={{
                        width: 58,
                        height: 58,
                        borderRadius: borderRadius.lg,
                        border: "1px solid var(--dashboard-border)",
                        background:
                          "color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent)",
                        color: "var(--dashboard-accent)",
                        flexShrink: 0,
                      }}
                    >
                      <Database size={26} />
                    </span>
                  )}
                  <div className="grid gap-1">
                    <span
                      className="type-body"
                      style={{ color: "var(--dashboard-muted)" }}
                    >
                      Current database
                    </span>
                    <strong
                      className="type-title"
                      style={{
                        color: "var(--dashboard-text)",
                        fontSize: 22,
                        lineHeight: 1.12,
                        letterSpacing: "-0.03em",
                      }}
                    >
                      {databaseProject.projectName}
                    </strong>
                    <span
                      className="type-body"
                      style={{ color: "var(--dashboard-muted)" }}
                    >
                      {normalizeDatabaseEngineLabel(databaseProject.engine)} ·{" "}
                      {databaseProject.databaseName}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {latestStatus ? (
                    <span
                      className="inline-flex items-center justify-center"
                      style={{
                        minHeight: 28,
                        padding: "0 10px",
                        borderRadius: borderRadius.pill,
                        border: `1px solid ${latestStatus.border}`,
                        background: latestStatus.background,
                        color: latestStatus.text,
                        ...typography.caption,
                      }}
                    >
                      {latestStatus.label}
                    </span>
                  ) : null}
                  {latestDeployment ? (
                    <>
                      <span
                        className="inline-flex items-center justify-center"
                        style={{
                          minHeight: 28,
                          padding: "0 10px",
                          borderRadius: borderRadius.pill,
                          border: "1px solid var(--dashboard-border)",
                          background: "var(--dashboard-panel)",
                          color: "var(--dashboard-text)",
                          ...typography.caption,
                        }}
                      >
                        {latestDeployment.deploymentMode}
                      </span>
                      <span
                        className="inline-flex items-center justify-center"
                        style={{
                          minHeight: 28,
                          padding: "0 10px",
                          borderRadius: borderRadius.pill,
                          border: "1px solid var(--dashboard-border)",
                          background: "var(--dashboard-panel)",
                          color: "var(--dashboard-text)",
                          ...typography.caption,
                        }}
                      >
                        Version {latestDeployment.version}
                      </span>
                    </>
                  ) : null}
                </div>
              </div>

              <div
                className="grid gap-3.5"
                style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}
              >
                <DetailMetric
                  label="Engine"
                  value={normalizeDatabaseEngineLabel(databaseProject.engine)}
                  icon={<Database size={14} />}
                />
                <DetailMetric
                  label="Storage"
                  value={
                    latestDeployment
                      ? `${latestDeployment.storageSize}${
                          latestDeployment.storageClassName
                            ? ` · ${latestDeployment.storageClassName}`
                            : ""
                        }`
                      : "Pending"
                  }
                  icon={<HardDrive size={14} />}
                />
                <DetailMetric
                  label="Security"
                  value={
                    latestDeployment
                      ? `${latestDeployment.connectionTlsEnabled ? "TLS on" : "TLS off"} · ${
                          latestDeployment.networkPolicyEnabled
                            ? "NetworkPolicy on"
                            : "NetworkPolicy off"
                        }`
                      : "Pending"
                  }
                  icon={<ShieldCheck size={14} />}
                />
                <DetailMetric
                  label="Deploy time"
                  value={
                    latestDeployment
                      ? `${formatDeploymentTimestamp(latestDeployment.createdAt)} · ${formatDeploymentAge(
                          latestDeployment.createdAt,
                        )}`
                      : "Pending"
                  }
                  icon={<FolderKanban size={14} />}
                />
              </div>
            </div>
          </article>

          <div
            className="grid gap-3.5"
            style={{
              gridTemplateColumns:
                "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
              alignItems: "stretch",
            }}
          >
            <DatabaseConnectionProfileCard
              deployment={latestDeployment}
              credentials={latestDeploymentCredentials}
              credentialsLoading={latestDeploymentCredentialsLoading}
              credentialsError={latestDeploymentCredentialsError}
            />
            <DatabaseBackupCard
              deploymentId={latestDeploymentId}
              refreshNonce={backupRefreshNonce}
              pendingRun={triggeringBackup}
            />
          </div>
        </>
      ) : null}

      {!isLoadingProject && !activeError && monolithProject ? (
        <>
          <article
            className="grid gap-0 overflow-hidden"
            style={{
              borderRadius: borderRadius.xl,
              border: "1px solid var(--dashboard-border)",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 96%, white 4%) 0%, var(--dashboard-panel-soft) 100%)",
              boxShadow: "0 18px 34px var(--dashboard-shadow)",
            }}
          >
            <div
              className="flex items-center justify-between gap-3 flex-wrap"
              style={{
                padding: "14px 18px",
                borderBottom: "1px solid var(--dashboard-border)",
              }}
            >
              <h2
                className="type-body-strong m-0"
                style={{ color: "var(--dashboard-text)", fontSize: 16 }}
              >
                Monolith Project
              </h2>
            </div>

            <div
              className="grid gap-4 p-4.5"
              style={{
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
                borderBottom: "1px solid var(--dashboard-border)",
              }}
            >
              <div className="grid gap-3 content-start">
                <div className="flex items-center gap-3 flex-wrap">
                  <span
                    className="inline-flex items-center justify-center"
                    style={{
                      width: 58,
                      height: 58,
                      borderRadius: borderRadius.lg,
                      border: "1px solid var(--dashboard-border)",
                      background:
                        "color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent)",
                      color: "var(--dashboard-accent)",
                      flexShrink: 0,
                    }}
                  >
                    <FolderGit2 size={26} />
                  </span>

                  <div className="grid gap-1">
                    <span
                      className="type-body"
                      style={{ color: "var(--dashboard-muted)" }}
                    >
                      Current application
                    </span>
                    <strong
                      className="type-title"
                      style={{
                        color: "var(--dashboard-text)",
                        fontSize: 22,
                        lineHeight: 1.12,
                        letterSpacing: "-0.03em",
                      }}
                    >
                      {monolithProject.name}
                    </strong>
                    <span
                      className="type-body"
                      style={{ color: "var(--dashboard-muted)" }}
                    >
                      {monolithProject.repoFullName ||
                        monolithProject.repoUrl ||
                        "Repository pending"}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {monolithStatus ? (
                    <span
                      className="inline-flex items-center justify-center"
                      style={{
                        minHeight: 28,
                        padding: "0 10px",
                        borderRadius: borderRadius.pill,
                        border: `1px solid ${monolithStatus.border}`,
                        background: monolithStatus.background,
                        color: monolithStatus.text,
                        ...typography.caption,
                      }}
                    >
                      {monolithStatus.label}
                    </span>
                  ) : null}

                  {monolithProject.branch ? (
                    <span
                      className="inline-flex items-center justify-center"
                      style={{
                        minHeight: 28,
                        padding: "0 10px",
                        borderRadius: borderRadius.pill,
                        border: "1px solid var(--dashboard-border)",
                        background: "var(--dashboard-panel)",
                        color: "var(--dashboard-text)",
                        ...typography.caption,
                      }}
                    >
                      {monolithProject.branch}
                    </span>
                  ) : null}

                  {monolithProject.appPort ? (
                    <span
                      className="inline-flex items-center justify-center"
                      style={{
                        minHeight: 28,
                        padding: "0 10px",
                        borderRadius: borderRadius.pill,
                        border: "1px solid var(--dashboard-border)",
                        background: "var(--dashboard-panel)",
                        color: "var(--dashboard-text)",
                        ...typography.caption,
                      }}
                    >
                      Port {monolithProject.appPort}
                    </span>
                  ) : null}
                </div>
              </div>

              <div
                className="grid gap-3.5"
                style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}
              >
                <DetailMetric
                  label="Source Control"
                  value={formatRepoProviderLabel(monolithProject.repoProvider)}
                  icon={<FolderGit2 size={14} />}
                />
                <DetailMetric
                  label="Branch"
                  value={monolithProject.branch || "Pending"}
                  icon={<GitBranch size={14} />}
                />
                <DetailMetric
                  label="App Port"
                  value={
                    monolithProject.appPort
                      ? String(monolithProject.appPort)
                      : "Pending"
                  }
                  icon={<Server size={14} />}
                />
                <DetailMetric
                  label="Deploy Time"
                  value={`${formatDeploymentTimestamp(monolithProject.updatedAt)} · ${formatDeploymentAge(monolithProject.updatedAt)}`}
                  icon={<Rocket size={14} />}
                />
              </div>
            </div>

            <div
              className="flex items-center justify-between gap-3 flex-wrap"
              style={{ padding: "14px 18px" }}
            >
              <p
                className="type-body m-0"
                style={{ color: "var(--dashboard-muted)" }}
              >
                {latestRelease
                  ? `Current release ${resolveReleaseLabel(latestRelease)}`
                  : "No current release yet"}
              </p>
            </div>
          </article>

          <div
            className="grid gap-3.5"
            style={{
              gridTemplateColumns: "minmax(0, 1fr)",
              alignItems: "stretch",
            }}
          >
            {/* Overview tab */}
            <article
              className="grid gap-3.5 p-4.5"
              style={{
                display: monolithWorkspaceTab === "overview" ? "grid" : "none",
                height: "100%",
                alignContent: "start",
                borderRadius: borderRadius.xl,
                border: "1px solid var(--dashboard-border)",
                background:
                  "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 95%, white 5%) 0%, var(--dashboard-panel-soft) 100%)",
                boxShadow: "0 16px 32px var(--dashboard-shadow)",
              }}
            >
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <h3
                  className="type-body-strong m-0"
                  style={{ color: "var(--dashboard-text)", fontSize: 16 }}
                >
                  Deployment Profile
                </h3>
              </div>

              <div
                className="grid gap-2.5"
                style={{
                  gridTemplateColumns:
                    "repeat(auto-fit, minmax(min(100%, 190px), 1fr))",
                }}
              >
                <ConnectionMetric
                  label="Repository"
                  value={
                    monolithProject.repoFullName ||
                    monolithProject.repoUrl ||
                    "Not connected yet"
                  }
                  icon={<FolderGit2 size={14} />}
                  fullWidth
                />
                <ProjectLinkMetric
                  label="Deploy URL"
                  value={monolithDeployUrl || "Pending"}
                  icon={<Globe size={14} />}
                  fullWidth
                  monospace
                  onCopy={
                    monolithDeployUrl
                      ? () =>
                          void handleCopy(
                            monolithDeployUrl,
                            "monolith-deploy-url",
                          )
                      : undefined
                  }
                  copied={copiedField === "monolith-deploy-url"}
                />
                <ConnectionMetric
                  label="Framework"
                  value={monolithFramework}
                  icon={<Rocket size={14} />}
                />
                <ConnectionMetric
                  label="Auto Deploy"
                  value={
                    monolithProject.autoDeployEnabled
                      ? `${formatAutoDeployTriggerLabel(monolithProject.autoDeployTrigger)} enabled`
                      : "Manual only"
                  }
                  icon={<ShieldCheck size={14} />}
                />
                <ConnectionMetric
                  label="Current Release"
                  value={
                    latestRelease
                      ? resolveReleaseLabel(latestRelease)
                      : "Pending"
                  }
                  icon={<FolderKanban size={14} />}
                />
                <ConnectionMetric
                  label="Custom Domain"
                  value={monolithProject.customDomain || "Not set"}
                  icon={<Globe size={14} />}
                />
              </div>
            </article>

            {/* Webhook tab */}
            <article
              className="grid gap-3.5 p-4.5"
              style={{
                display: monolithWorkspaceTab === "webhook" ? "grid" : "none",
                height: "100%",
                borderRadius: borderRadius.xl,
                border: "1px solid var(--dashboard-border)",
                background:
                  "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 95%, white 5%) 0%, var(--dashboard-panel-soft) 100%)",
                boxShadow: "0 16px 32px var(--dashboard-shadow)",
                alignContent: "start",
              }}
            >
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <h3
                  className="type-body-strong m-0 inline-flex items-center gap-2"
                  style={{ color: "var(--dashboard-text)", fontSize: 16 }}
                >
                  <Settings2 size={16} />
                  Webhook & Automation
                </h3>

                <button
                  type="button"
                  onClick={handleSaveAutoDeploy}
                  disabled={savingAutoDeploy || configuringWebhook}
                  className="inline-flex min-h-8.5 items-center justify-center gap-2 border-0"
                  style={{
                    padding: "0 12px",
                    borderRadius: borderRadius.lg,
                    background: "var(--dashboard-accent-soft)",
                    color: "var(--dashboard-accent)",
                    cursor:
                      savingAutoDeploy || configuringWebhook
                        ? "wait"
                        : "pointer",
                    ...typography.caption,
                  }}
                >
                  {savingAutoDeploy ? (
                    <LoaderCircle size={14} className="animate-spin" />
                  ) : (
                    <Save size={14} />
                  )}
                  Save
                </button>
              </div>

              <div className="grid gap-3">
                <label
                  className="inline-flex items-center gap-2"
                  style={{
                    ...typography.bodySm,
                    color: "var(--dashboard-text)",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={effectiveAutoDeployEnabled}
                    onChange={(event) =>
                      setAutoDeployEnabled(event.target.checked)
                    }
                    style={{
                      width: 16,
                      height: 16,
                      accentColor: "var(--dashboard-accent)",
                    }}
                  />
                  Auto deploy
                </label>

                <div
                  className="grid gap-2"
                  style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}
                >
                  {(["BRANCH", "RELEASE"] as const).map((trigger) => {
                    const isActive = effectiveAutoDeployTrigger === trigger;
                    return (
                      <button
                        key={trigger}
                        type="button"
                        onClick={() => setAutoDeployTrigger(trigger)}
                        className="inline-flex min-h-9 items-center justify-center gap-2 border-0"
                        style={{
                          borderRadius: borderRadius.lg,
                          background: isActive
                            ? "var(--dashboard-accent-soft)"
                            : "color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent)",
                          color: isActive
                            ? "var(--dashboard-accent)"
                            : "var(--dashboard-muted)",
                          cursor: "pointer",
                          ...typography.caption,
                        }}
                      >
                        {trigger === "BRANCH" ? (
                          <GitBranch size={14} />
                        ) : (
                          <Rocket size={14} />
                        )}
                        {formatAutoDeployTriggerLabel(trigger)}
                      </button>
                    );
                  })}
                </div>

                <label className="grid gap-1.5">
                  <span
                    style={{
                      ...typography.caption,
                      color: "var(--dashboard-muted)",
                    }}
                  >
                    Branch
                  </span>
                  <input
                    type="text"
                    value={effectiveAutoDeployBranch}
                    onChange={(event) =>
                      setAutoDeployBranch(event.target.value)
                    }
                    style={{
                      minHeight: 38,
                      padding: "0 12px",
                      borderRadius: borderRadius.lg,
                      border: "1px solid var(--dashboard-border)",
                      background: "var(--dashboard-panel)",
                      color: "var(--dashboard-text)",
                      outline: "none",
                      ...typography.bodySm,
                    }}
                  />
                </label>

                <label className="grid gap-1.5">
                  <span
                    style={{
                      ...typography.caption,
                      color: "var(--dashboard-muted)",
                    }}
                  >
                    Release Tag Pattern
                  </span>
                  <input
                    type="text"
                    value={effectiveReleaseTagPattern}
                    onChange={(event) =>
                      setReleaseTagPattern(event.target.value)
                    }
                    placeholder="v*"
                    style={{
                      minHeight: 38,
                      padding: "0 12px",
                      borderRadius: borderRadius.lg,
                      border: "1px solid var(--dashboard-border)",
                      background: "var(--dashboard-panel)",
                      color: "var(--dashboard-text)",
                      outline: "none",
                      ...typography.bodySm,
                    }}
                  />
                </label>

                <label className="grid gap-1.5">
                  <span
                    style={{
                      ...typography.caption,
                      color: "var(--dashboard-muted)",
                    }}
                  >
                    Webhook Name
                  </span>
                  <input
                    type="text"
                    value={effectiveWebhookName}
                    onChange={(event) => setWebhookName(event.target.value)}
                    style={{
                      minHeight: 38,
                      padding: "0 12px",
                      borderRadius: borderRadius.lg,
                      border: "1px solid var(--dashboard-border)",
                      background: "var(--dashboard-panel)",
                      color: "var(--dashboard-text)",
                      outline: "none",
                      ...typography.bodySm,
                    }}
                  />
                </label>
              </div>

              <div
                className="grid gap-2.5"
                style={{
                  gridTemplateColumns:
                    "repeat(auto-fit, minmax(min(100%, 190px), 1fr))",
                }}
              >
                <ConnectionMetric
                  label="Webhook URL"
                  value={webhookUrl}
                  icon={<Globe size={14} />}
                  fullWidth
                  monospace
                />
                <ConnectionMetric
                  label="Events"
                  value={webhookEvents}
                  icon={<Rocket size={14} />}
                />
                <ConnectionMetric
                  label="Secret"
                  value={webhookSecret}
                  secret={
                    webhookSecret !== "Unavailable" &&
                    webhookSecret !== "Loading..."
                  }
                  revealSecret={webhookSecretRevealed}
                  onToggleSecret={
                    webhookSecret !== "Unavailable" &&
                    webhookSecret !== "Loading..."
                      ? () => setWebhookSecretRevealed((current) => !current)
                      : undefined
                  }
                  icon={<ShieldCheck size={14} />}
                />
              </div>

              {webhookError ? (
                <p
                  style={{
                    ...typography.bodySm,
                    margin: 0,
                    color: "var(--dashboard-muted)",
                  }}
                >
                  {webhookError}
                </p>
              ) : null}

              <button
                type="button"
                onClick={handleConfigureWebhook}
                disabled={configuringWebhook || savingAutoDeploy}
                className="inline-flex min-h-9.5 items-center justify-center gap-2 border-0"
                style={{
                  borderRadius: borderRadius.lg,
                  background: "var(--dashboard-accent)",
                  color: "var(--dashboard-on-accent, #08111f)",
                  cursor:
                    configuringWebhook || savingAutoDeploy ? "wait" : "pointer",
                  ...typography.bodySm,
                  fontWeight: 700,
                }}
              >
                {configuringWebhook ? (
                  <LoaderCircle size={15} className="animate-spin" />
                ) : (
                  <Settings2 size={15} />
                )}
                Configure Webhook
              </button>
            </article>

            {/* Versions tab */}
            <article
              className="grid gap-3.5 p-4.5"
              style={{
                display: monolithWorkspaceTab === "versions" ? "grid" : "none",
                height: "100%",
                borderRadius: borderRadius.xl,
                border: "1px solid var(--dashboard-border)",
                background:
                  "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 95%, white 5%) 0%, var(--dashboard-panel-soft) 100%)",
                boxShadow: "0 16px 32px var(--dashboard-shadow)",
                alignContent: "start",
              }}
            >
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <h3
                  className="type-body-strong m-0"
                  style={{ color: "var(--dashboard-text)", fontSize: 16 }}
                >
                  Versions
                </h3>
              </div>

              {activeMonolithDetail?.releases.length ? (
                <div className="grid gap-2.5">
                  {activeMonolithDetail.releases.map((release) => (
                    <ReleaseRow
                      key={release.id}
                      release={release}
                      currentReleaseId={monolithProject.currentReleaseId}
                      rollbackReleaseId={rollbackReleaseId}
                      onRollback={handleRollbackRelease}
                    />
                  ))}
                </div>
              ) : (
                <p
                  style={{
                    ...typography.bodySm,
                    margin: 0,
                    color: "var(--dashboard-muted)",
                  }}
                >
                  No releases yet. The next Jenkins run will appear here
                  automatically.
                </p>
              )}
            </article>

            {/* Domains tab */}
            <article
              className="grid gap-3.5 p-4.5"
              style={{
                display: monolithWorkspaceTab === "domains" ? "grid" : "none",
                height: "100%",
                borderRadius: borderRadius.xl,
                border: "1px solid var(--dashboard-border)",
                background:
                  "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 95%, white 5%) 0%, var(--dashboard-panel-soft) 100%)",
                boxShadow: "0 16px 32px var(--dashboard-shadow)",
                alignContent: "start",
              }}
            >
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <h3
                  className="type-body-strong m-0 inline-flex items-center gap-2"
                  style={{ color: "var(--dashboard-text)", fontSize: 16 }}
                >
                  <Globe size={16} />
                  Domains
                </h3>
              </div>

              <div
                className="grid gap-2.5"
                style={{
                  gridTemplateColumns:
                    "repeat(auto-fit, minmax(min(100%, 190px), 1fr))",
                }}
              >
                <ConnectionMetric
                  label="Deploy URL"
                  value={monolithDeployUrl || "Pending"}
                  icon={<Globe size={14} />}
                  fullWidth
                  monospace
                />
                <ConnectionMetric
                  label="Custom Domain"
                  value={monolithProject.customDomain || "Not set"}
                  icon={<Globe size={14} />}
                />
                <ConnectionMetric
                  label="Application Port"
                  value={
                    monolithProject.appPort
                      ? String(monolithProject.appPort)
                      : "Pending"
                  }
                  icon={<Server size={14} />}
                />
                <ConnectionMetric
                  label="Status"
                  value={monolithStatus?.label || "Pending"}
                  icon={<Rocket size={14} />}
                />
                <ConnectionMetric
                  label="Current Release"
                  value={
                    latestRelease
                      ? resolveReleaseLabel(latestRelease)
                      : "Pending"
                  }
                  icon={<FolderKanban size={14} />}
                />
              </div>

              <div
                className="grid gap-2.5"
                style={{
                  padding: "14px",
                  borderRadius: borderRadius.xl,
                  border: "1px solid var(--dashboard-border)",
                  background:
                    "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 96%, white 4%) 0%, var(--dashboard-panel-soft) 100%)",
                }}
              >
                <div className="grid gap-1">
                  <strong
                    style={{
                      ...typography.bodyStrong,
                      color: "var(--dashboard-text)",
                    }}
                  >
                    Domain Routing
                  </strong>
                  <span
                    style={{
                      ...typography.caption,
                      color: "var(--dashboard-muted)",
                    }}
                  >
                    Choose the generated platform host or connect an own domain
                    with CNAME.
                  </span>
                </div>

                <div
                  role="radiogroup"
                  aria-label="Domain mode"
                  className="grid gap-2"
                  style={{
                    gridTemplateColumns:
                      "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
                  }}
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={effectiveDomainMode === "generated"}
                    onClick={() => {
                      setDomainModeState({
                        projectId: monolithProject.id,
                        value: "generated",
                      });
                      setDomainDraftState({
                        projectId: monolithProject.id,
                        value: currentPlatformLabel,
                      });
                    }}
                    disabled={savingDomain}
                    className="grid gap-1 border-0 text-left"
                    style={{
                      padding: "12px",
                      borderRadius: borderRadius.lg,
                      border:
                        effectiveDomainMode === "generated"
                          ? "1px solid var(--dashboard-accent)"
                          : "1px solid var(--dashboard-border)",
                      background:
                        effectiveDomainMode === "generated"
                          ? "var(--dashboard-accent-soft)"
                          : "var(--dashboard-panel)",
                      color: "var(--dashboard-text)",
                      cursor: savingDomain ? "not-allowed" : "pointer",
                    }}
                  >
                    <span
                      className="inline-flex items-center justify-between gap-2"
                      style={{ ...typography.bodyStrong }}
                    >
                      <span className="inline-flex items-center gap-2">
                        <Globe size={15} />
                        A8S generated domain
                      </span>
                      {effectiveDomainMode === "generated" ? (
                        <Check size={15} />
                      ) : null}
                    </span>
                    <span
                      style={{
                        ...typography.caption,
                        color: "var(--dashboard-muted)",
                        overflowWrap: "anywhere",
                      }}
                    >
                      {generatedDomainHost}
                    </span>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={effectiveDomainMode === "cname"}
                    onClick={() => {
                      setDomainModeState({
                        projectId: monolithProject.id,
                        value: "cname",
                      });
                      setDomainDraftState({
                        projectId: monolithProject.id,
                        value: currentCustomDomainIsPlatform
                          ? ""
                          : currentCustomDomain || "",
                      });
                    }}
                    disabled={savingDomain}
                    className="grid gap-1 border-0 text-left"
                    style={{
                      padding: "12px",
                      borderRadius: borderRadius.lg,
                      border:
                        effectiveDomainMode === "cname"
                          ? "1px solid var(--dashboard-accent)"
                          : "1px solid var(--dashboard-border)",
                      background:
                        effectiveDomainMode === "cname"
                          ? "var(--dashboard-accent-soft)"
                          : "var(--dashboard-panel)",
                      color: "var(--dashboard-text)",
                      cursor: savingDomain ? "not-allowed" : "pointer",
                    }}
                  >
                    <span
                      className="inline-flex items-center justify-between gap-2"
                      style={{ ...typography.bodyStrong }}
                    >
                      <span className="inline-flex items-center gap-2">
                        <Globe size={15} />
                        Own domain (CNAME)
                      </span>
                      {effectiveDomainMode === "cname" ? (
                        <Check size={15} />
                      ) : null}
                    </span>
                    <span
                      style={{
                        ...typography.caption,
                        color: "var(--dashboard-muted)",
                        overflowWrap: "anywhere",
                      }}
                    >
                      {desiredCustomDomain ||
                        currentCustomDomain ||
                        "app.example.com"}
                    </span>
                  </button>
                </div>

                {effectiveDomainMode === "cname" ? (
                  <div className="grid gap-2">
                    <label className="grid gap-1.5">
                      <span
                        style={{
                          ...typography.caption,
                          color: "var(--dashboard-muted)",
                        }}
                      >
                        Domain host
                      </span>
                      <input
                        type="text"
                        value={effectiveDomainDraft}
                        onChange={(event) => {
                          setDomainDraftState({
                            projectId: monolithProject.id,
                            value: event.target.value,
                          });
                        }}
                        placeholder="app.example.com"
                        disabled={savingDomain}
                        style={{
                          minHeight: 38,
                          padding: "0 12px",
                          borderRadius: borderRadius.lg,
                          border: "1px solid var(--dashboard-border)",
                          background: "var(--dashboard-panel)",
                          color: "var(--dashboard-text)",
                          outline: "none",
                          ...typography.bodySm,
                        }}
                      />
                    </label>

                    <div
                      className="grid gap-2"
                      style={{
                        gridTemplateColumns:
                          "repeat(auto-fit, minmax(min(100%, 180px), 1fr))",
                      }}
                    >
                      <div
                        className="grid gap-1"
                        style={{
                          padding: "10px 12px",
                          borderRadius: borderRadius.lg,
                          border: "1px solid var(--dashboard-border)",
                          background:
                            "color-mix(in srgb, var(--dashboard-panel-soft) 78%, transparent)",
                        }}
                      >
                        <span
                          style={{
                            ...typography.caption,
                            color: "var(--dashboard-muted)",
                          }}
                        >
                          DNS record
                        </span>
                        <strong
                          style={{
                            ...typography.bodySm,
                            color: "var(--dashboard-text)",
                          }}
                        >
                          {domainRecordType}
                        </strong>
                      </div>
                      <div
                        className="grid gap-1"
                        style={{
                          padding: "10px 12px",
                          borderRadius: borderRadius.lg,
                          border: "1px solid var(--dashboard-border)",
                          background:
                            "color-mix(in srgb, var(--dashboard-panel-soft) 78%, transparent)",
                        }}
                      >
                        <span
                          style={{
                            ...typography.caption,
                            color: "var(--dashboard-muted)",
                          }}
                        >
                          Target
                        </span>
                        <strong
                          style={{
                            ...typography.bodySm,
                            color: "var(--dashboard-text)",
                            overflowWrap: "anywhere",
                            fontFamily:
                              'ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, "Liberation Mono", monospace',
                          }}
                        >
                          {domainRecordValue}
                        </strong>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="grid gap-2">
                    <label className="grid gap-1.5">
                      <span
                        style={{
                          ...typography.caption,
                          color: "var(--dashboard-muted)",
                        }}
                      >
                        Subdomain
                      </span>
                      <div
                        className="grid"
                        style={{
                          gridTemplateColumns:
                            "minmax(0, 1fr) minmax(auto, max-content)",
                          borderRadius: borderRadius.lg,
                          border: `1px solid ${
                            generatedDomainLabelValid
                              ? "var(--dashboard-border)"
                              : "color-mix(in srgb, #ef4444 48%, var(--dashboard-border) 52%)"
                          }`,
                          background: "var(--dashboard-panel)",
                          overflow: "hidden",
                        }}
                      >
                        <input
                          type="text"
                          value={effectiveDomainDraft}
                          onChange={(event) => {
                            const nextValue = event.target.value;
                            setDomainDraftState({
                              projectId: monolithProject.id,
                              value:
                                nextValue.includes(".") ||
                                /^https?:\/\//i.test(nextValue)
                                  ? normalizeGeneratedDomainLabel(
                                      nextValue,
                                      platformDomainRoot,
                                    )
                                  : nextValue.toLowerCase(),
                            });
                          }}
                          placeholder="tochratana"
                          disabled={savingDomain}
                          style={{
                            minHeight: 38,
                            minWidth: 0,
                            padding: "0 12px",
                            border: "none",
                            background: "transparent",
                            color: "var(--dashboard-text)",
                            outline: "none",
                            ...typography.bodySm,
                          }}
                        />
                        <span
                          className="inline-flex items-center"
                          style={{
                            padding: "0 12px",
                            borderLeft: "1px solid var(--dashboard-border)",
                            background:
                              "color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent)",
                            color: "var(--dashboard-muted)",
                            ...typography.caption,
                            whiteSpace: "nowrap",
                          }}
                        >
                          .{platformDomainRoot}
                        </span>
                      </div>
                    </label>

                    {!generatedDomainLabelValid ? (
                      <span
                        style={{
                          ...typography.caption,
                          color: "#ef4444",
                        }}
                      >
                        Use one DNS label only: lowercase letters, numbers, and
                        hyphens.
                      </span>
                    ) : null}

                    <div
                      className="grid gap-1"
                      style={{
                        padding: "10px 12px",
                        borderRadius: borderRadius.lg,
                        border: "1px solid var(--dashboard-border)",
                        background:
                          "color-mix(in srgb, var(--dashboard-panel-soft) 78%, transparent)",
                      }}
                    >
                      <span
                        style={{
                          ...typography.caption,
                          color: "var(--dashboard-muted)",
                        }}
                      >
                        Preview
                      </span>
                      <strong
                        style={{
                          ...typography.bodySm,
                          color: "var(--dashboard-text)",
                          overflowWrap: "anywhere",
                        }}
                      >
                        {generatedDomainHost}
                      </strong>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => {
                      void handleSaveMonolithDomain(false);
                    }}
                    disabled={!canSaveDomain}
                    className="inline-flex min-h-8.5 items-center justify-center gap-2 border-0"
                    style={{
                      padding: "0 12px",
                      borderRadius: borderRadius.lg,
                      background: "var(--dashboard-accent-soft)",
                      color: "var(--dashboard-accent)",
                      cursor: !canSaveDomain ? "not-allowed" : "pointer",
                      opacity: !canSaveDomain ? 0.7 : 1,
                      ...typography.caption,
                    }}
                  >
                    {savingDomain && !savingDomainWithRedeploy ? (
                      <LoaderCircle size={14} className="animate-spin" />
                    ) : (
                      <Save size={14} />
                    )}
                    Save domain
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      void handleSaveMonolithDomain(true);
                    }}
                    disabled={!canSaveDomain}
                    className="inline-flex min-h-8.5 items-center justify-center gap-2 border-0"
                    style={{
                      padding: "0 12px",
                      borderRadius: borderRadius.lg,
                      background: "var(--dashboard-accent)",
                      color: "var(--dashboard-on-accent, #08111f)",
                      cursor: !canSaveDomain ? "not-allowed" : "pointer",
                      opacity: !canSaveDomain ? 0.7 : 1,
                      ...typography.caption,
                    }}
                  >
                    {savingDomain && savingDomainWithRedeploy ? (
                      <LoaderCircle size={14} className="animate-spin" />
                    ) : (
                      <Rocket size={14} />
                    )}
                    Save & Redeploy
                  </button>
                </div>
              </div>
            </article>

            {/* Settings tab */}
            <article
              className="grid gap-3.5 p-4.5"
              style={{
                display: monolithWorkspaceTab === "settings" ? "grid" : "none",
                height: "100%",
                borderRadius: borderRadius.xl,
                border: "1px solid var(--dashboard-border)",
                background:
                  "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 95%, white 5%) 0%, var(--dashboard-panel-soft) 100%)",
                boxShadow: "0 16px 32px var(--dashboard-shadow)",
                alignContent: "start",
              }}
            >
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <h3
                  className="type-body-strong m-0 inline-flex items-center gap-2"
                  style={{ color: "var(--dashboard-text)", fontSize: 16 }}
                >
                  <Settings2 size={16} />
                  Settings
                </h3>
              </div>

              <div
                className="grid gap-2.5"
                style={{
                  gridTemplateColumns:
                    "repeat(auto-fit, minmax(min(100%, 190px), 1fr))",
                }}
              >
                <ConnectionMetric
                  label="Project ID"
                  value={monolithProject.id}
                  icon={<FolderKanban size={14} />}
                  fullWidth
                  monospace
                />
                <ConnectionMetric
                  label="Repository"
                  value={
                    monolithProject.repoFullName ||
                    monolithProject.repoUrl ||
                    "Not connected yet"
                  }
                  icon={<FolderGit2 size={14} />}
                  fullWidth
                />
                <ConnectionMetric
                  label="Source Control"
                  value={formatRepoProviderLabel(monolithProject.repoProvider)}
                  icon={<FolderGit2 size={14} />}
                />
                <ConnectionMetric
                  label="Default Branch"
                  value={effectiveAutoDeployBranch || "main"}
                  icon={<GitBranch size={14} />}
                />
                <ConnectionMetric
                  label="Auto Deploy Trigger"
                  value={formatAutoDeployTriggerLabel(
                    effectiveAutoDeployTrigger,
                  )}
                  icon={<ShieldCheck size={14} />}
                />
                <ConnectionMetric
                  label="Release Tag Pattern"
                  value={effectiveReleaseTagPattern || "Not set"}
                  icon={<Rocket size={14} />}
                />
                <ConnectionMetric
                  label="Updated"
                  value={`${formatDeploymentTimestamp(monolithProject.updatedAt)} · ${formatDeploymentAge(monolithProject.updatedAt)}`}
                  icon={<Rocket size={14} />}
                />
              </div>
            </article>
          </div>
        </>
      ) : null}

      {!isLoadingProject && !activeError && microserviceProject ? (
        <>
          <article
            className="grid gap-0 overflow-hidden"
            style={{
              borderRadius: borderRadius.xl,
              border: "1px solid var(--dashboard-border)",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 96%, white 4%) 0%, var(--dashboard-panel-soft) 100%)",
              boxShadow: "0 18px 34px var(--dashboard-shadow)",
            }}
          >
            <div
              className="flex items-center justify-between gap-3 flex-wrap"
              style={{
                padding: "14px 18px",
                borderBottom: "1px solid var(--dashboard-border)",
              }}
            >
              <h2
                className="type-body-strong m-0"
                style={{ color: "var(--dashboard-text)", fontSize: 16 }}
              >
                Microservices Workspace
              </h2>
            </div>

            <div
              className="grid gap-4 p-4.5"
              style={{
                borderBottom: "1px solid var(--dashboard-border)",
              }}
            >
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div
                  className="grid gap-3 content-start"
                  style={{ flex: "1 1 360px", minWidth: 0 }}
                >
                  <div className="flex items-center gap-3 flex-wrap">
                    <span
                      className="inline-flex items-center justify-center"
                      style={{
                        width: 58,
                        height: 58,
                        borderRadius: borderRadius.lg,
                        border: "1px solid var(--dashboard-border)",
                        background:
                          "color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent)",
                        color: "var(--dashboard-accent)",
                        flexShrink: 0,
                      }}
                    >
                      <Boxes size={26} />
                    </span>

                    <div className="grid gap-1">
                      <span
                        className="type-body"
                        style={{ color: "var(--dashboard-muted)" }}
                      >
                        Workspace
                      </span>
                      <strong
                        className="type-title"
                        style={{
                          color: "var(--dashboard-text)",
                          fontSize: 22,
                          lineHeight: 1.12,
                          letterSpacing: "-0.03em",
                        }}
                      >
                        {microserviceProject.name}
                      </strong>
                      <span
                        className="type-body"
                        style={{ color: "var(--dashboard-muted)" }}
                      >
                        {microserviceProject.readiness?.namespace ||
                          microserviceProject.workspaceNamespace ||
                          "Location pending"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <MicroserviceStatusChip
                      ready={Boolean(microserviceProject.readiness?.ready)}
                      label={
                        microserviceProject.readiness?.ready
                          ? "Ready"
                          : "Reconciling"
                      }
                    />
                    <span
                      className="inline-flex items-center justify-center"
                      style={{
                        minHeight: 28,
                        padding: "0 10px",
                        borderRadius: borderRadius.pill,
                        border: "1px solid var(--dashboard-border)",
                        background: "var(--dashboard-panel)",
                        color: "var(--dashboard-text)",
                        ...typography.caption,
                      }}
                    >
                      {microserviceProject.services.length} services
                    </span>
                  </div>
                </div>

                <div
                  className="grid gap-2 content-start"
                  style={{
                    flex: "0 1 460px",
                    minWidth: "min(100%, 320px)",
                    justifyItems: "stretch",
                  }}
                >
                  <div
                    className="flex items-center gap-2 flex-wrap"
                    style={{ justifyContent: "flex-end" }}
                  >
                    <button
                      type="button"
                      onClick={() => setMicroserviceRedeployModalOpen(true)}
                      disabled={
                        redeployingMicroservice ||
                        rollingBackMicroservice ||
                        microserviceProject.status.trim().toUpperCase() ===
                          "BUILDING"
                      }
                      className="inline-flex min-h-11 items-center justify-center gap-2 border-0"
                      style={{
                        minWidth: 160,
                        padding: "0 18px",
                        borderRadius: borderRadius.lg,
                        background:
                          redeployingMicroservice ||
                          rollingBackMicroservice ||
                          microserviceProject.status.trim().toUpperCase() ===
                            "BUILDING"
                            ? "linear-gradient(135deg, color-mix(in srgb, var(--primary) 32%, white 68%) 0%, color-mix(in srgb, var(--secondary) 28%, white 72%) 100%)"
                            : "linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%)",
                        color: "#fff7ed",
                        boxShadow:
                          redeployingMicroservice ||
                          rollingBackMicroservice ||
                          microserviceProject.status.trim().toUpperCase() ===
                            "BUILDING"
                            ? "none"
                            : "0 16px 30px rgb(var(--primary-rgb) / 0.16)",
                        cursor:
                          redeployingMicroservice ||
                          rollingBackMicroservice ||
                          microserviceProject.status.trim().toUpperCase() ===
                            "BUILDING"
                            ? "not-allowed"
                            : "pointer",
                        ...typography.bodySm,
                        fontWeight: 700,
                      }}
                    >
                      {redeployingMicroservice ? (
                        <LoaderCircle size={16} className="animate-spin" />
                      ) : (
                        <Rocket size={16} />
                      )}
                      Redeploy
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const firstOption =
                          microserviceProject.rollbackOptions[0]?.snapshotId ||
                          null;
                        setSelectedMicroserviceRollbackSnapshotId(firstOption);
                        setMicroserviceRollbackModalOpen(true);
                      }}
                      disabled={
                        rollingBackMicroservice ||
                        redeployingMicroservice ||
                        !microserviceProject.rollbackAvailable ||
                        microserviceProject.status.trim().toUpperCase() ===
                          "BUILDING"
                      }
                      className="inline-flex min-h-11 items-center justify-center gap-2"
                      style={{
                        minWidth: 160,
                        padding: "0 18px",
                        borderRadius: borderRadius.lg,
                        border:
                          rollingBackMicroservice ||
                          redeployingMicroservice ||
                          !microserviceProject.rollbackAvailable ||
                          microserviceProject.status.trim().toUpperCase() ===
                            "BUILDING"
                            ? "1px solid var(--dashboard-border)"
                            : "1px solid color-mix(in srgb, var(--dashboard-accent) 30%, var(--dashboard-border) 70%)",
                        background:
                          rollingBackMicroservice ||
                          redeployingMicroservice ||
                          !microserviceProject.rollbackAvailable ||
                          microserviceProject.status.trim().toUpperCase() ===
                            "BUILDING"
                            ? "color-mix(in srgb, var(--dashboard-panel) 90%, var(--dashboard-panel-soft) 10%)"
                            : "color-mix(in srgb, var(--dashboard-accent-soft) 68%, var(--dashboard-panel) 32%)",
                        color:
                          rollingBackMicroservice ||
                          redeployingMicroservice ||
                          !microserviceProject.rollbackAvailable ||
                          microserviceProject.status.trim().toUpperCase() ===
                            "BUILDING"
                            ? "var(--dashboard-muted)"
                            : "var(--dashboard-accent)",
                        boxShadow:
                          rollingBackMicroservice ||
                          redeployingMicroservice ||
                          !microserviceProject.rollbackAvailable ||
                          microserviceProject.status.trim().toUpperCase() ===
                            "BUILDING"
                            ? "none"
                            : "0 12px 22px color-mix(in srgb, var(--dashboard-accent) 10%, transparent)",
                        cursor:
                          rollingBackMicroservice ||
                          redeployingMicroservice ||
                          !microserviceProject.rollbackAvailable ||
                          microserviceProject.status.trim().toUpperCase() ===
                            "BUILDING"
                            ? "not-allowed"
                            : "pointer",
                        ...typography.bodySm,
                        fontWeight: 700,
                      }}
                    >
                      {rollingBackMicroservice ? (
                        <LoaderCircle size={16} className="animate-spin" />
                      ) : (
                        <RotateCcw size={16} />
                      )}
                      Rollback
                    </button>
                  </div>

                  <div
                    className="grid gap-1"
                    style={{ justifyItems: "end", textAlign: "right" }}
                  >
                    {microserviceProject.status.trim().toUpperCase() ===
                    "BUILDING" ? (
                      <span
                        className="type-caption"
                        style={{
                          color: "var(--dashboard-muted)",
                          maxWidth: 420,
                        }}
                      >
                        An update is already in progress. These actions will be
                        available again when it finishes.
                      </span>
                    ) : null}

                    {!microserviceProject.rollbackAvailable &&
                    microserviceProject.status.trim().toUpperCase() !==
                      "BUILDING" ? (
                      <span
                        className="type-caption"
                        style={{
                          color: "var(--dashboard-muted)",
                          maxWidth: 420,
                        }}
                      >
                        {formatMicroserviceRollbackMessage(
                          microserviceProject.rollbackUnavailableReason,
                        )}
                      </span>
                    ) : (
                      <span
                        className="type-caption"
                        style={{
                          color: "var(--dashboard-muted)",
                          maxWidth: 420,
                        }}
                      ></span>
                    )}
                  </div>
                </div>
              </div>

              <div
                className="grid gap-3.5"
                style={{
                  gridColumn: "1 / -1",
                  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                }}
              >
                <DetailMetric
                  label="Workspace Location"
                  value={
                    microserviceProject.readiness?.namespace ||
                    microserviceProject.workspaceNamespace ||
                    "Pending"
                  }
                  icon={<Server size={14} />}
                />
                <DetailMetric
                  label="Branch"
                  value={microserviceProject.branch || "Pending"}
                  icon={<GitBranch size={14} />}
                />
                <DetailMetric
                  label="Repo Provider"
                  value={formatRepoProviderLabel(
                    microserviceProject.repoProvider,
                  )}
                  icon={<FolderGit2 size={14} />}
                />
                <DetailMetric
                  label="Updated"
                  value={`${formatDeploymentTimestamp(microserviceProject.updatedAt)} · ${formatDeploymentAge(microserviceProject.updatedAt)}`}
                  icon={<FolderKanban size={14} />}
                />
              </div>
            </div>

            <div
              className="flex items-center justify-between gap-3 flex-wrap"
              style={{ padding: "14px 18px" }}
            >
              <p
                className="type-body m-0"
                style={{ color: "var(--dashboard-muted)" }}
              >
                {microserviceProject.readiness?.message ||
                  "The workspace is waiting for cluster readiness data."}
              </p>
            </div>
          </article>

          <div
            className="grid gap-3.5"
            style={{
              gridTemplateColumns:
                "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
              alignItems: "stretch",
            }}
          >
            <article
              className="grid gap-3.5 p-4.5"
              style={{
                height: "100%",
                alignContent: "start",
                borderRadius: borderRadius.xl,
                border: "1px solid var(--dashboard-border)",
                background:
                  "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 95%, white 5%) 0%, var(--dashboard-panel-soft) 100%)",
                boxShadow: "0 16px 32px var(--dashboard-shadow)",
              }}
            >
              <div className="grid gap-1">
                <h3
                  className="type-body-strong m-0"
                  style={{ color: "var(--dashboard-text)", fontSize: 16 }}
                >
                  Webhook
                </h3>
                <span
                  className="type-caption"
                  style={{ color: "var(--dashboard-muted)" }}
                >
                  Use this webhook to trigger a fresh update when your saved
                  service branches change.
                </span>
              </div>

              <div
                className="grid gap-3 rounded-4"
                style={{
                  padding: "13px 14px",
                  borderRadius: borderRadius.lg,
                  border: "1px solid var(--dashboard-border)",
                  background:
                    "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent) 100%)",
                }}
              >
                <div className="flex items-center justify-between gap-3">
                  <span
                    style={{
                      ...typography.bodySm,
                      fontWeight: 700,
                      color: "var(--dashboard-text)",
                      lineHeight: 1.35,
                    }}
                  >
                    Automatic updates
                  </span>

                  <button
                    type="button"
                    onClick={() => setAutoDeployEnabled((current) => !current)}
                    className="inline-flex items-center border-0"
                    style={{
                      padding: 0,
                      background: "transparent",
                      cursor: "pointer",
                    }}
                    aria-pressed={effectiveAutoDeployEnabled}
                    aria-label={
                      effectiveAutoDeployEnabled
                        ? "Disable automatic updates"
                        : "Enable automatic updates"
                    }
                  >
                    <span
                      style={{
                        position: "relative",
                        display: "inline-flex",
                        width: 42,
                        height: 24,
                        flexShrink: 0,
                        borderRadius: 999,
                        border: `1px solid ${
                          effectiveAutoDeployEnabled
                            ? "color-mix(in srgb, var(--dashboard-accent) 42%, var(--dashboard-border) 58%)"
                            : "var(--dashboard-border)"
                        }`,
                        background: effectiveAutoDeployEnabled
                          ? "linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%)"
                          : "color-mix(in srgb, var(--dashboard-panel) 90%, black 10%)",
                        boxShadow: effectiveAutoDeployEnabled
                          ? "0 10px 20px color-mix(in srgb, var(--secondary) 24%, transparent)"
                          : "none",
                        transition: "all 180ms ease",
                      }}
                    >
                      <span
                        style={{
                          position: "absolute",
                          top: 2,
                          left: effectiveAutoDeployEnabled ? 20 : 2,
                          width: 18,
                          height: 18,
                          borderRadius: 999,
                          background: "white",
                          boxShadow: "0 3px 8px rgba(0, 0, 0, 0.18)",
                          transition: "left 180ms ease",
                        }}
                      />
                    </span>
                  </button>
                </div>

                <label className="grid gap-1.5">
                  <span
                    style={{
                      ...typography.caption,
                      color: "var(--dashboard-muted)",
                    }}
                  >
                    Webhook Name
                  </span>
                  <input
                    type="text"
                    value={effectiveWebhookName}
                    onChange={(event) => setWebhookName(event.target.value)}
                    style={{
                      minHeight: 42,
                      padding: "0 12px",
                      borderRadius: borderRadius.lg,
                      border: "1px solid var(--dashboard-border)",
                      background: "var(--dashboard-panel)",
                      color: "var(--dashboard-text)",
                      outline: "none",
                      ...typography.bodySm,
                    }}
                  />
                </label>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleConfigureMicroserviceWebhook}
                    disabled={configuringWebhook}
                    className="inline-flex min-h-10 items-center justify-center gap-2 border-0"
                    style={{
                      minWidth: 118,
                      padding: "0 16px",
                      borderRadius: borderRadius.lg,
                      background:
                        "linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%)",
                      color: "white",
                      cursor: configuringWebhook ? "wait" : "pointer",
                      boxShadow:
                        "0 12px 24px color-mix(in srgb, var(--secondary) 28%, transparent)",
                      ...typography.caption,
                    }}
                  >
                    {configuringWebhook ? (
                      <LoaderCircle size={14} className="animate-spin" />
                    ) : (
                      <Save size={14} />
                    )}
                    Save
                  </button>
                </div>
              </div>

              <div
                className="grid gap-2.5"
                style={{
                  gridTemplateColumns:
                    "repeat(auto-fit, minmax(min(100%, 400px), 1fr))",
                }}
              >
                <ConnectionMetric
                  label="Webhook URL"
                  value={webhookUrl}
                  icon={<Globe size={14} />}
                  fullWidth
                  monospace
                  onCopy={
                    webhookUrl !== "Not configured"
                      ? () =>
                          void handleCopy(
                            webhookUrl,
                            "microservice-webhook-url",
                          )
                      : undefined
                  }
                  copied={copiedField === "microservice-webhook-url"}
                />
                <ConnectionMetric
                  label="Events"
                  value={webhookEvents}
                  icon={<Rocket size={14} />}
                />
                <ConnectionMetric
                  label="Secret"
                  value={webhookSecret}
                  secret={
                    webhookSecret !== "Unavailable" &&
                    webhookSecret !== "Loading..."
                  }
                  revealSecret={webhookSecretRevealed}
                  onToggleSecret={
                    webhookSecret !== "Unavailable" &&
                    webhookSecret !== "Loading..."
                      ? () => setWebhookSecretRevealed((current) => !current)
                      : undefined
                  }
                  onCopy={
                    webhookSecret !== "Unavailable" &&
                    webhookSecret !== "Loading..."
                      ? () =>
                          void handleCopy(
                            webhookSecret,
                            "microservice-webhook-secret",
                          )
                      : undefined
                  }
                  copied={copiedField === "microservice-webhook-secret"}
                  icon={<ShieldCheck size={14} />}
                />
              </div>
            </article>

            <PublicEndpointsCard
              entries={microserviceProject.publicUrls}
              copiedField={copiedField}
              onCopy={handleCopy}
            />

            <article
              className="grid gap-3.5 p-4.5"
              style={{
                height: "100%",
                borderRadius: borderRadius.xl,
                border: "1px solid var(--dashboard-border)",
                background:
                  "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 95%, white 5%) 0%, var(--dashboard-panel-soft) 100%)",
                boxShadow: "0 16px 32px var(--dashboard-shadow)",
                alignContent: "start",
              }}
            >
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <h3
                  className="type-body-strong m-0"
                  style={{ color: "var(--dashboard-text)", fontSize: 16 }}
                >
                  Services
                </h3>
              </div>

              {microserviceProject.services.length ? (
                <div className="grid gap-2.5">
                  {microserviceProject.services.map((service) => {
                    const readiness =
                      microserviceProject.readiness?.services.find(
                        (item) => item.name === service.name,
                      ) || null;

                    return (
                      <div
                        key={service.id}
                        className="grid gap-2 rounded-4"
                        style={{
                          padding: "13px 14px",
                          borderRadius: borderRadius.lg,
                          border: "1px solid var(--dashboard-border)",
                          background:
                            "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent) 100%)",
                        }}
                      >
                        <div className="flex items-start justify-between gap-3 flex-wrap">
                          <div className="grid gap-1">
                            <strong
                              style={{
                                ...typography.bodyStrong,
                                color: "var(--dashboard-text)",
                              }}
                            >
                              {service.name}
                            </strong>
                          </div>
                          <MicroserviceStatusChip
                            ready={Boolean(readiness?.ready)}
                            label={readiness?.ready ? "Ready" : "Waiting"}
                          />
                        </div>

                        <div
                          className="flex items-center justify-between gap-3 flex-wrap"
                          style={{
                            ...typography.bodySm,
                            color: "var(--dashboard-muted)",
                          }}
                        >
                          <span>
                            {service.serviceType || "internal"}
                            {service.appPort
                              ? ` · Port ${service.appPort}`
                              : ""}
                            {service.framework ? ` · ${service.framework}` : ""}
                            {service.exposePublic
                              ? " · Public"
                              : " · Internal only"}
                            {service.primaryPublic ? " · Primary URL" : ""}
                          </span>
                          <span>
                            {service.dependsOn.length > 0
                              ? `Depends on ${service.dependsOn.join(", ")}`
                              : "No dependencies"}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p
                  style={{
                    ...typography.bodySm,
                    margin: 0,
                    color: "var(--dashboard-muted)",
                  }}
                >
                  No services were recorded for this workspace yet.
                </p>
              )}
            </article>
          </div>
        </>
      ) : null}

      <MicroserviceRollbackModal
        open={microserviceRollbackModalOpen && Boolean(microserviceProject)}
        projectName={microserviceProject?.name || "Microservice project"}
        options={microserviceProject?.rollbackOptions || []}
        selectedSnapshotId={selectedMicroserviceRollbackSnapshotId}
        loading={rollingBackMicroservice}
        onSelect={setSelectedMicroserviceRollbackSnapshotId}
        onCancel={() => {
          if (!rollingBackMicroservice) {
            setMicroserviceRollbackModalOpen(false);
            setSelectedMicroserviceRollbackSnapshotId(null);
          }
        }}
        onConfirm={() => void handleRollbackMicroserviceProject()}
      />

      <MicroserviceRedeployConfirmModal
        open={microserviceRedeployModalOpen && Boolean(microserviceProject)}
        projectName={microserviceProject?.name || "Microservice project"}
        namespace={
          microserviceProject?.readiness?.namespace ||
          microserviceProject?.workspaceNamespace ||
          null
        }
        loading={redeployingMicroservice}
        onCancel={() => {
          if (!redeployingMicroservice) {
            setMicroserviceRedeployModalOpen(false);
          }
        }}
        onConfirm={() => void handleRedeployMicroserviceProject()}
      />

      <ProjectRemovalConfirmModal
        open={pendingProjectRemoval != null}
        projectName={pendingProjectRemoval?.projectName || "Project"}
        description={pendingProjectRemoval?.description || ""}
        loading={deletingProject}
        onCancel={() => {
          if (!deletingProject) {
            setPendingProjectRemoval(null);
          }
        }}
        onConfirm={handleDeleteProjectConfirm}
      />
    </section>
  );
}
