"use client";

import { type ReactNode, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Database,
  Boxes,
  Eye,
  EyeOff,
  FolderGit2,
  FolderKanban,
  GitBranch,
  Globe,
  HardDrive,
  LoaderCircle,
  RotateCcw,
  Rocket,
  Save,
  Server,
  Settings2,
  ShieldCheck,
} from "lucide-react";
import { ProjectActionMenu } from "@/components/projects/ProjectActionMenu";
import { ProjectDetailHeader } from "@/components/projects/ProjectDetailHeader";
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
import { buildDatabaseConnectionProfile } from "@/lib/database-connection-profile";
import {
  deleteLiveApplicationProject,
  fetchLiveApplicationProjectDetail,
  configureLiveMonolithWebhook,
  fetchLiveMonolithProjectDetail,
  fetchLiveMonolithWebhook,
  getLiveMonolithProjectStatusPalette,
  rollbackLiveMonolithRelease,
  syncLiveMonolithProject,
  updateLiveMonolithDomain,
  updateLiveMonolithAutoDeploy,
} from "@/lib/live-project-client";
import {
  selectDatabaseDeploymentCredentials,
  selectDatabaseDeploymentCredentialsError,
  selectDatabaseDeploymentCredentialsLoading,
  selectDatabaseDeployments,
  selectDatabaseDeploymentsError,
  selectDatabaseDeploymentsLoading,
} from "@/store/selectors/database-deployments-selectors";
import {
  deleteDatabaseProjectDeployments,
  loadDatabaseDeploymentCredentials,
  loadDatabaseDeployments,
} from "@/store/slices/database-deployments-slice";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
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

type MonolithDomainMode = "generated" | "cname";

const applicationProjectIdPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const monolithProjectIdPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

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

function ConnectionMetric({
  label,
  value,
  icon,
  secret = false,
  revealSecret = false,
  fullWidth = false,
  monospace = false,
  onToggleSecret,
}: {
  label: string;
  value: string;
  icon?: ReactNode;
  secret?: boolean;
  revealSecret?: boolean;
  fullWidth?: boolean;
  monospace?: boolean;
  onToggleSecret?: () => void;
}) {
  const displayedValue =
    secret && !revealSecret
      ? "•".repeat(Math.max(12, value.length || 12))
      : value;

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
      <div className="flex items-center justify-between gap-2">
        <span
          style={{
            ...typography.bodySm,
            color: "var(--dashboard-text)",
            overflowWrap: "anywhere",
            fontFamily:
              !secret && monospace
                ? 'ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, "Liberation Mono", monospace'
                : undefined,
            fontSize: !secret && monospace ? 13 : undefined,
            lineHeight: !secret && monospace ? 1.6 : undefined,
          }}
        >
          {displayedValue}
        </span>
        {secret && onToggleSecret ? (
          <button
            type="button"
            onClick={onToggleSecret}
            className="inline-flex h-8 w-8 items-center justify-center border-0"
            style={{
              borderRadius: borderRadius.lg,
              background: "transparent",
              color: "var(--dashboard-muted)",
              cursor: "pointer",
              flexShrink: 0,
            }}
            aria-label={revealSecret ? "Hide password" : "Show password"}
          >
            {revealSecret ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        ) : null}
      </div>
    </div>
  );
}

function resolveConnectionMetricIcon(
  tone: "database" | "security" | "connection" | undefined,
) {
  switch (tone) {
    case "security":
      return <ShieldCheck size={14} />;
    case "connection":
      return <Globe size={14} />;
    case "database":
    default:
      return <Database size={14} />;
  }
}

function ReleaseRow({
  release,
  currentReleaseId,
  rollbackReleaseId,
  onRollback,
}: {
  release: LiveMonolithProjectReleaseRecord;
  currentReleaseId: string | null | undefined;
  rollbackReleaseId: string | null;
  onRollback: (release: LiveMonolithProjectReleaseRecord) => void;
}) {
  const status = getLiveMonolithProjectStatusPalette(release.status);
  const isCurrentRelease = currentReleaseId === release.id;
  const canRollback =
    !isCurrentRelease &&
    Boolean(release.versionTag) &&
    Boolean(release.framework) &&
    release.status.toUpperCase() === "DEPLOYED";
  const rollbackBusy = rollbackReleaseId === release.id;
  const secondaryLine = [
    release.branch ? `Branch ${release.branch}` : null,
    release.framework || null,
    release.triggerType || null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div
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
            style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}
          >
            {resolveReleaseLabel(release)}
          </strong>
          {secondaryLine ? (
            <span
              style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}
            >
              {secondaryLine}
            </span>
          ) : null}
        </div>

        <span
          className="inline-flex items-center justify-center"
          style={{
            minHeight: 28,
            padding: "0 10px",
            borderRadius: borderRadius.pill,
            border: `1px solid ${status.border}`,
            background: status.background,
            color: status.text,
            ...typography.caption,
            flexShrink: 0,
          }}
        >
          {status.label}
        </span>
      </div>

      <div
        className="flex items-center justify-between gap-3 flex-wrap"
        style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}
      >
        <span>
          {release.appPort ? `Port ${release.appPort}` : "Port pending"}
          {release.buildNumber ? ` · Build #${release.buildNumber}` : ""}
        </span>
        <span className="inline-flex items-center gap-2 flex-wrap">
          <span>
            {formatDeploymentTimestamp(release.deployedAt || release.createdAt)}{" "}
            · {formatDeploymentAge(release.deployedAt || release.createdAt)}
          </span>
          <button
            type="button"
            onClick={() => onRollback(release)}
            disabled={!canRollback || rollbackBusy}
            className="inline-flex min-h-8 items-center justify-center gap-2 border-0"
            style={{
              padding: "0 10px",
              borderRadius: borderRadius.lg,
              background: canRollback
                ? "var(--dashboard-accent-soft)"
                : "color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent)",
              color: canRollback
                ? "var(--dashboard-accent)"
                : "var(--dashboard-muted)",
              cursor: canRollback && !rollbackBusy ? "pointer" : "not-allowed",
              opacity: rollbackBusy ? 0.72 : 1,
              ...typography.caption,
            }}
            aria-label={`Rollback to ${resolveReleaseLabel(release)}`}
            title={
              isCurrentRelease
                ? "Current release"
                : canRollback
                  ? "Rollback"
                  : "Rollback unavailable"
            }
          >
            {rollbackBusy ? (
              <LoaderCircle size={14} className="animate-spin" />
            ) : (
              <RotateCcw size={14} />
            )}
            Rollback
          </button>
        </span>
      </div>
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
  const deployments = useAppSelector(selectDatabaseDeployments);
  const databaseListLoading = useAppSelector(selectDatabaseDeploymentsLoading);
  const databaseListError = useAppSelector(selectDatabaseDeploymentsError);

  // ── HEAD state ─────────────────────────────────────────────────────────────
  const [applicationDetail, setApplicationDetail] =
    useState<LiveApplicationProjectDetailRecord | null>(null);
  const [applicationLoading, setApplicationLoading] = useState(false);
  const [applicationError, setApplicationError] = useState<string | null>(null);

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
  const [monolithWorkspaceTab, setMonolithWorkspaceTab] =
    useState<MonolithWorkspaceTabId>("overview");

  // ── shared state ───────────────────────────────────────────────────────────
  const [revealedPasswordDeploymentId, setRevealedPasswordDeploymentId] =
    useState<string | null>(null);
  const [deletingProject, setDeletingProject] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pendingProjectRemoval, setPendingProjectRemoval] =
    useState<PendingProjectRemoval | null>(null);

  useEffect(() => {
    void dispatch(loadDatabaseDeployments());
  }, [dispatch]);

  const databaseProject = useMemo(
    () =>
      groupDeploymentsByProject(deployments).find(
        (item) => item.id === projectId,
      ),
    [deployments, projectId],
  );

  const isLikelyApplicationProjectId =
    applicationProjectIdPattern.test(projectId);
  const isLikelyMonolithProjectId = monolithProjectIdPattern.test(projectId);

  // ── Load application project detail (HEAD) ─────────────────────────────────
  useEffect(() => {
    if (!isLikelyApplicationProjectId) {
      return;
    }

    let cancelled = false;

    async function loadApplicationDetail() {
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

    void loadApplicationDetail();

    return () => {
      cancelled = true;
    };
  }, [isLikelyApplicationProjectId, projectId]);

  // ── Load monolith project detail (feature/monolithic) ──────────────────────
  useEffect(() => {
    if (!isLikelyMonolithProjectId) {
      return;
    }

    let cancelled = false;

    async function loadMonolithDetail() {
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

    void loadMonolithDetail();

    return () => {
      cancelled = true;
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
  const latestDeployment = databaseProject?.latestDeployment ?? null;
  const latestDeploymentId = latestDeployment?.id ?? null;
  const latestDeploymentCredentials = useAppSelector((state) =>
    latestDeploymentId
      ? selectDatabaseDeploymentCredentials(state, latestDeploymentId)
      : null,
  );
  const latestDeploymentCredentialsLoading = useAppSelector((state) =>
    latestDeploymentId
      ? selectDatabaseDeploymentCredentialsLoading(state, latestDeploymentId)
      : false,
  );
  const latestDeploymentCredentialsError = useAppSelector((state) =>
    latestDeploymentId
      ? selectDatabaseDeploymentCredentialsError(state, latestDeploymentId)
      : null,
  );
  const latestStatus = latestDeployment
    ? getDatabaseDeploymentStatusPalette(latestDeployment.status)
    : null;

  useEffect(() => {
    if (!latestDeploymentId) {
      return;
    }
    void dispatch(loadDatabaseDeploymentCredentials(latestDeploymentId));
  }, [dispatch, latestDeploymentId]);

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

  // ── Webhook settings loader ────────────────────────────────────────────────
  useEffect(() => {
    if (!monolithProject?.id) {
      return;
    }

    let cancelled = false;
    const monolithProjectId = monolithProject.id;
    const monolithProjectBranch = monolithProject.branch;
    const monolithProjectName = monolithProject.name;

    async function loadWebhookSettings() {
      setWebhookLoading(true);
      setWebhookError(null);

      const result = await fetchLiveMonolithWebhook(monolithProjectId);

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
        result.data.branch || monolithProjectBranch || "main",
      );
      setReleaseTagPattern(result.data.releaseTagPattern || "");
      setWebhookName(result.data.name || `${monolithProjectName}-webhook`);
      setWebhookError(null);
      setWebhookLoading(false);
    }

    void loadWebhookSettings();

    return () => {
      cancelled = true;
    };
  }, [
    monolithProject?.branch,
    monolithProject?.id,
    monolithProject?.name,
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
          setActionError(deleteResult.message || "Could not remove the project.");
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
      setActionError(result.message || "Could not configure the webhook.");
      setConfiguringWebhook(false);
      return;
    }

    updateMonolithAutomationState(result.data);
    setWebhookSecretRevealed(true);
    setOperationMessage("Webhook configuration saved.");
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

    setSavingDomain(true);
    setSavingDomainWithRedeploy(redeployAfterSave);
    setActionError(null);
    setOperationMessage(null);

    const result = await updateLiveMonolithDomain(
      monolithProject.id,
      desiredCustomDomain,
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
    setDomainDraftState({
      projectId: monolithProject.id,
      value: result.data.customDomain || "",
    });
    setDomainModeState({
      projectId: monolithProject.id,
      value: result.data.customDomain ? "cname" : "generated",
    });
    const domainMessage =
      result.data.customDomain
        ? `Custom domain updated to ${result.data.customDomain}.`
        : "Custom domain cleared. Using platform default domain.";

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

  // ── Derived display values ─────────────────────────────────────────────────
  const usernameValue =
    latestDeploymentCredentials?.username ||
    latestDeployment?.username ||
    "Pending";
  const passwordValue = latestDeploymentCredentialsLoading
    ? "Loading..."
    : latestDeploymentCredentials?.password || "Unavailable";
  const connectionProfile = latestDeployment
    ? buildDatabaseConnectionProfile({
        engine: latestDeploymentCredentials?.engine || latestDeployment.engine,
        databaseName:
          latestDeploymentCredentials?.databaseName ||
          latestDeployment.databaseName ||
          databaseProject?.databaseName,
        username: latestDeploymentCredentials?.username || latestDeployment.username,
        serviceHost:
          latestDeploymentCredentials?.serviceHost || latestDeployment.serviceHost,
        servicePort:
          latestDeploymentCredentials?.servicePort || latestDeployment.servicePort,
        connectionTlsEnabled:
          latestDeploymentCredentials?.connectionTlsEnabled ??
          latestDeployment.connectionTlsEnabled,
        connectionServiceName:
          latestDeploymentCredentials?.connectionServiceName ||
          latestDeployment.connectionServiceName,
      })
    : null;
  const revealPassword =
    latestDeploymentId != null &&
    revealedPasswordDeploymentId === latestDeploymentId;

  // isLoadingProject: pick the right loading flag for the detected project type
  const isLoadingProject = isLikelyApplicationProjectId
    ? activeApplicationLoading
    : isLikelyMonolithProjectId
      ? monolithLoading
      : databaseListLoading;

  // activeError: actionError takes priority, then the load error for the matched type.
  // Resolves the duplicate/conflicting declarations from both branches.
  const activeError =
    actionError ||
    (isLikelyApplicationProjectId
      ? activeApplicationError
      : isLikelyMonolithProjectId
        ? monolithError
        : databaseListError);

  const activeProjectName =
    databaseProject?.projectName ||
    monolithProject?.name ||
    microserviceProject?.name ||
    "Project";
  const monolithDeployUrl =
    monolithProject?.deployUrl || latestRelease?.url || null;
  const effectiveDomainDraft =
    monolithProject &&
    domainDraftState &&
    domainDraftState.projectId === monolithProject.id
      ? domainDraftState.value
      : monolithProject?.customDomain || "";
  const currentCustomDomain =
    monolithProject?.customDomain && monolithProject.customDomain.trim().length > 0
      ? monolithProject.customDomain.trim()
      : null;
  const effectiveDomainMode =
    monolithProject &&
    domainModeState &&
    domainModeState.projectId === monolithProject.id
      ? domainModeState.value
      : currentCustomDomain
        ? "cname"
        : "generated";
  const desiredCustomDomain =
    effectiveDomainMode === "cname" && effectiveDomainDraft.trim().length > 0
      ? effectiveDomainDraft.trim()
      : null;
  const domainChanged = desiredCustomDomain !== currentCustomDomain;
  const canSaveDomain =
    !savingDomain &&
    domainChanged &&
    (effectiveDomainMode === "generated" || Boolean(desiredCustomDomain));
  const domainRecordType =
    monolithProject?.domainRecordTarget?.recordType || "CNAME";
  const domainRecordValue =
    monolithProject?.domainRecordTarget?.recordValue ||
    "domains.autonomous-istad.com";
  const generatedDomainHost =
    effectiveDomainMode === "generated" && currentCustomDomain
      ? "Will update after save"
      : resolveDisplayHost(monolithDeployUrl) || "Generated after deployment";
  const monolithFramework =
    monolithProject?.framework || latestRelease?.framework || "Pending";
  const effectiveAutoDeployEnabled =
    autoDeployEnabled ??
    webhookSettings?.autoDeployEnabled ??
    monolithProject?.autoDeployEnabled ??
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
    "main";
  const effectiveReleaseTagPattern =
    releaseTagPattern ??
    webhookSettings?.releaseTagPattern ??
    monolithProject?.releaseTagPattern ??
    "";
  const effectiveWebhookName =
    webhookName ??
    webhookSettings?.name ??
    (monolithProject ? `${monolithProject.name}-webhook` : "");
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

  const monolithWorkspaceTabs: Array<{
    id: MonolithWorkspaceTabId;
    label: string;
    icon: ReactNode;
    meta?: string;
  }> = [
    { id: "overview", label: "Overview", icon: <FolderGit2 size={15} /> },
    {
      id: "versions",
      label: "Versions",
      icon: <FolderKanban size={15} />,
      meta: activeMonolithDetail?.releases.length
        ? String(activeMonolithDetail.releases.length)
        : undefined,
    },
    {
      id: "webhook",
      label: "Webhook",
      icon: <ShieldCheck size={15} />,
      meta: effectiveAutoDeployEnabled ? "On" : "Off",
    },
    { id: "domains", label: "Domains", icon: <Globe size={15} /> },
    { id: "settings", label: "Settings", icon: <Settings2 size={15} /> },
  ];

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <section className="grid gap-3.5 w-full">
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

      {isLoadingProject ? (
        <div
          className="inline-flex items-center gap-2"
          style={{ color: "var(--dashboard-muted)" }}
        >
          <LoaderCircle size={16} className="animate-spin" />
          Loading project details...
        </div>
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

      {!activeError && operationMessage ? (
        <div
          className="rounded-xl border border-(--dashboard-border)"
          style={{
            padding: "14px 16px",
            background:
              "linear-gradient(180deg, color-mix(in srgb, #45d0bd 10%, var(--dashboard-panel) 90%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 92%, transparent) 100%)",
            color: "var(--dashboard-text)",
          }}
        >
          <span
            className="inline-flex items-center gap-2"
            style={typography.bodySm}
          >
            <Check size={15} />
            {operationMessage}
          </span>
        </div>
      ) : null}

      {/* "Project not found" — merged condition from both branches */}
      {!isLoadingProject &&
      !activeError &&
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

      {!isLoadingProject && !activeError && databaseProject ? (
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
                Database Project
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

            <div
              className="flex items-center justify-between gap-3 flex-wrap"
              style={{ padding: "14px 18px" }}
            >
              <p
                className="type-body m-0"
                style={{ color: "var(--dashboard-muted)" }}
              >
                Use the connection profile to connect from your database client.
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
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <h3
                  className="type-body-strong m-0"
                  style={{ color: "var(--dashboard-text)", fontSize: 16 }}
                >
                  Connection Profile
                </h3>
                {latestDeploymentId ? (
                  <Link
                    href={`/database-deployments/${latestDeploymentId}/console`}
                    className="inline-flex min-h-10 items-center justify-center gap-2 no-underline"
                    style={{
                      padding: "0 12px",
                      borderRadius: borderRadius.lg,
                      border: "1px solid var(--dashboard-border)",
                      background:
                        "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent) 100%)",
                      color: "var(--dashboard-text)",
                      ...typography.caption,
                    }}
                  >
                    <Server size={14} />
                    Open Console
                  </Link>
                ) : null}
              </div>

              <div
                className="grid gap-2.5"
                style={{
                  gridTemplateColumns:
                    "repeat(auto-fit, minmax(min(100%, 190px), 1fr))",
                }}
              >
                <ConnectionMetric
                  label="Hostname"
                  value={latestDeployment?.serviceHost || "Not ready yet"}
                  icon={<Server size={14} />}
                  fullWidth
                  monospace
                />
                <ConnectionMetric
                  label="Port"
                  value={
                    latestDeployment?.servicePort != null
                      ? String(latestDeployment.servicePort)
                      : "Pending"
                  }
                  icon={<Server size={14} />}
                />
                {connectionProfile?.primaryField ? (
                  <ConnectionMetric
                    label={connectionProfile.primaryField.label}
                    value={connectionProfile.primaryField.value}
                    icon={resolveConnectionMetricIcon(connectionProfile.primaryField.tone)}
                  />
                ) : null}
                <ConnectionMetric
                  label="Username"
                  value={usernameValue}
                  icon={<Database size={14} />}
                />
                <ConnectionMetric
                  label="Password"
                  value={passwordValue}
                  secret={
                    passwordValue !== "Unavailable" &&
                    passwordValue !== "Loading..."
                  }
                  revealSecret={revealPassword}
                  onToggleSecret={
                    passwordValue !== "Unavailable" &&
                    passwordValue !== "Loading..." &&
                    latestDeploymentId
                      ? () =>
                          setRevealedPasswordDeploymentId((current) =>
                            current === latestDeploymentId
                              ? null
                              : latestDeploymentId,
                          )
                      : undefined
                  }
                  icon={<ShieldCheck size={14} />}
                />
                {connectionProfile?.secondaryFields.map((field) => (
                  <ConnectionMetric
                    key={field.id}
                    label={field.label}
                    value={field.value}
                    icon={resolveConnectionMetricIcon(field.tone)}
                  />
                ))}
                {connectionProfile?.connectionField ? (
                  <ConnectionMetric
                    label={connectionProfile.connectionField.label}
                    value={connectionProfile.connectionField.value}
                    icon={resolveConnectionMetricIcon(connectionProfile.connectionField.tone)}
                    fullWidth
                    monospace
                  />
                ) : null}
              </div>

              {latestDeploymentCredentialsError ? (
                <p
                  style={{
                    ...typography.bodySm,
                    margin: 0,
                    color: "var(--dashboard-muted)",
                  }}
                >
                  {latestDeploymentCredentialsError}
                </p>
              ) : null}
            </article>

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
                  Backup History
                </h3>
              </div>

              <p
                style={{
                  ...typography.bodySm,
                  margin: 0,
                  color: "var(--dashboard-muted)",
                }}
              >
                No backups yet.
              </p>
            </article>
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
            className="flex items-center gap-2 overflow-x-auto"
            role="tablist"
            aria-label="Monolith deployment sections"
            style={{
              padding: 4,
              borderRadius: borderRadius.xl,
              border: "1px solid var(--dashboard-border)",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 94%, white 6%) 0%, var(--dashboard-panel-soft) 100%)",
              boxShadow: "0 12px 24px var(--dashboard-shadow)",
            }}
          >
            {monolithWorkspaceTabs.map((tab) => {
              const isActive = monolithWorkspaceTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setMonolithWorkspaceTab(tab.id)}
                  className="inline-flex min-h-10 items-center justify-center gap-2 border-0"
                  style={{
                    padding: "0 14px",
                    minWidth: 112,
                    borderRadius: borderRadius.lg,
                    background: isActive
                      ? "var(--dashboard-accent-soft)"
                      : "transparent",
                    color: isActive
                      ? "var(--dashboard-accent)"
                      : "var(--dashboard-muted)",
                    cursor: "pointer",
                    flexShrink: 0,
                    ...typography.caption,
                  }}
                >
                  {tab.icon}
                  {tab.label}
                  {tab.meta ? (
                    <span
                      className="inline-flex items-center justify-center"
                      style={{
                        minWidth: 22,
                        height: 22,
                        padding: "0 7px",
                        borderRadius: borderRadius.pill,
                        background: isActive
                          ? "color-mix(in srgb, var(--dashboard-accent) 16%, transparent)"
                          : "color-mix(in srgb, var(--dashboard-panel-soft) 86%, transparent)",
                        color: isActive
                          ? "var(--dashboard-accent)"
                          : "var(--dashboard-muted)",
                      }}
                    >
                      {tab.meta}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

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
                <ConnectionMetric
                  label="Deploy URL"
                  value={monolithDeployUrl || "Pending"}
                  icon={<Globe size={14} />}
                  fullWidth
                  monospace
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
                        value: "",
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
                        Generated domain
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
                        value: currentCustomDomain || effectiveDomainDraft,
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
                      Platform host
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
                    <Boxes size={26} />
                  </span>

                  <div className="grid gap-1">
                    <span
                      className="type-body"
                      style={{ color: "var(--dashboard-muted)" }}
                    >
                      Current workspace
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
                        "Namespace pending"}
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
                  {microserviceProject.branch ? (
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
                      {microserviceProject.branch}
                    </span>
                  ) : null}
                </div>
              </div>

              <div
                className="grid gap-3.5"
                style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}
              >
                <DetailMetric
                  label="Namespace"
                  value={
                    microserviceProject.readiness?.namespace ||
                    microserviceProject.workspaceNamespace ||
                    "Pending"
                  }
                  icon={<Server size={14} />}
                />
                <DetailMetric
                  label="Ready Services"
                  value={`${microserviceProject.readiness?.readyServices || 0}/${
                    microserviceProject.readiness?.expectedServices ||
                    microserviceProject.services.length
                  }`}
                  icon={<Rocket size={14} />}
                />
                <DetailMetric
                  label="Auto Deploy"
                  value={
                    microserviceProject.autoDeployEnabled
                      ? "Enabled"
                      : "Manual only"
                  }
                  icon={<ShieldCheck size={14} />}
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
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <h3
                  className="type-body-strong m-0"
                  style={{ color: "var(--dashboard-text)", fontSize: 16 }}
                >
                  Workspace Profile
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
                  value={microserviceProject.deployUrl || "Pending"}
                  icon={<Globe size={14} />}
                  fullWidth
                  monospace
                />
                <ConnectionMetric
                  label="Public Endpoints"
                  value={String(microserviceProject.publicUrls.length)}
                  icon={<Globe size={14} />}
                />
                <ConnectionMetric
                  label="Architecture"
                  value="Microservices"
                  icon={<Boxes size={14} />}
                />
                <ConnectionMetric
                  label="Branch"
                  value={microserviceProject.branch || "Pending"}
                  icon={<GitBranch size={14} />}
                />
                <ConnectionMetric
                  label="Repo Provider"
                  value={formatRepoProviderLabel(
                    microserviceProject.repoProvider,
                  )}
                  icon={<FolderGit2 size={14} />}
                />
                <ConnectionMetric
                  label="Kubernetes"
                  value={
                    microserviceProject.readiness?.kubernetesReachable
                      ? "Connected"
                      : "Unavailable"
                  }
                  icon={<ShieldCheck size={14} />}
                />
              </div>
            </article>

            {microserviceProject.publicUrls.length ? (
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
                    style={{
                      color: "var(--dashboard-text)",
                      fontSize: 16,
                    }}
                  >
                    Public Endpoints
                  </h3>
                </div>

                <div className="grid gap-2.5">
                  {microserviceProject.publicUrls.map((entry) => (
                    <div
                      key={`${entry.serviceName}:${entry.url || "pending"}`}
                      className="grid gap-1.5 rounded-4"
                      style={{
                        padding: "13px 14px",
                        borderRadius: borderRadius.lg,
                        border: "1px solid var(--dashboard-border)",
                        background:
                          "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent) 100%)",
                      }}
                    >
                      <div className="flex items-start justify-between gap-3 flex-wrap">
                        <strong
                          style={{
                            ...typography.bodyStrong,
                            color: "var(--dashboard-text)",
                          }}
                        >
                          {entry.serviceName}
                        </strong>
                        {entry.primary ? (
                          <span
                            style={{
                              ...typography.bodySm,
                              color: "var(--dashboard-accent)",
                            }}
                          >
                            Primary
                          </span>
                        ) : null}
                      </div>
                      <span
                        style={{
                          ...typography.bodySm,
                          color: "var(--dashboard-muted)",
                        }}
                      >
                        {entry.serviceType || "public"}
                      </span>
                      <span
                        style={{
                          ...typography.bodySm,
                          color: "var(--dashboard-text)",
                        }}
                      >
                        {entry.url || "Pending"}
                      </span>
                    </div>
                  ))}
                </div>
              </article>
            ) : null}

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
                            <span
                              style={{
                                ...typography.bodySm,
                                color: "var(--dashboard-muted)",
                              }}
                            >
                              {service.repoFullName ||
                                service.repoUrl ||
                                "Repository pending"}
                            </span>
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
