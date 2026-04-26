"use client";

import { type ReactNode, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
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
  Rocket,
  Server,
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
import {
  fetchLiveApplicationProjectDetail,
  getLiveMonolithProjectStatusPalette,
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
  LiveMonolithProjectReleaseRecord,
} from "@/types/live-project";

type LiveProjectDetailPageContentProps = {
  projectId: string;
};

type PendingProjectRemoval =
  | {
      kind: "database";
      projectName: string;
      description: string;
    }
  | {
      kind: "microservices";
      projectId: string;
      projectName: string;
      description: string;
    };

const applicationProjectIdPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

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
    secret && !revealSecret ? "•".repeat(Math.max(12, value.length || 12)) : value;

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

function ReleaseRow({
  release,
}: {
  release: LiveMonolithProjectReleaseRecord;
}) {
  const status = getLiveMonolithProjectStatusPalette(release.status);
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
          <strong style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}>
            {resolveReleaseLabel(release)}
          </strong>
          {secondaryLine ? (
            <span style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}>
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
        <span>
          {formatDeploymentTimestamp(release.deployedAt || release.createdAt)} ·{" "}
          {formatDeploymentAge(release.deployedAt || release.createdAt)}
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
  const [applicationDetail, setApplicationDetail] =
    useState<LiveApplicationProjectDetailRecord | null>(null);
  const [applicationLoading, setApplicationLoading] = useState(false);
  const [applicationError, setApplicationError] = useState<string | null>(null);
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
    () => groupDeploymentsByProject(deployments).find((item) => item.id === projectId),
    [deployments, projectId],
  );
  const isLikelyApplicationProjectId = applicationProjectIdPattern.test(projectId);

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
    }

    void loadApplicationDetail();

    return () => {
      cancelled = true;
    };
  }, [isLikelyApplicationProjectId, projectId]);

  const projectDeploymentIds = useMemo(
    () =>
      deployments
        .filter((deployment) => toProjectSlug(deployment.projectName) === projectId)
        .map((deployment) => deployment.id),
    [deployments, projectId],
  );
  const projectEngineLogoSrc = resolveDatabaseEngineLogoSrc(databaseProject?.engine);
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

  const activeApplicationDetail = isLikelyApplicationProjectId ? applicationDetail : null;
  const activeApplicationLoading = isLikelyApplicationProjectId ? applicationLoading : false;
  const activeApplicationError = isLikelyApplicationProjectId ? applicationError : null;
  const monolithProject =
    activeApplicationDetail?.kind === "monolith" ? activeApplicationDetail.project : null;
  const activeMonolithDetail =
    activeApplicationDetail?.kind === "monolith"
      ? ({
          project: activeApplicationDetail.project,
          releases: activeApplicationDetail.releases,
        } satisfies LiveMonolithProjectDetailRecord)
      : null;
  const microserviceProject =
    activeApplicationDetail?.kind === "microservices"
      ? activeApplicationDetail.project
      : null;
  const latestRelease =
    activeMonolithDetail?.releases.find((release) => release.id === monolithProject?.currentReleaseId) ||
    activeMonolithDetail?.releases[0] ||
    null;
  const monolithStatus = monolithProject
    ? getLiveMonolithProjectStatusPalette(monolithProject.status)
    : null;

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
    }
  };

  const handleDeleteProjectConfirm = async () => {
    if (!pendingProjectRemoval) {
      return;
    }

    setDeletingProject(true);
    setActionError(null);

    if (pendingProjectRemoval.kind === "microservices") {
      try {
        const response = await fetch(
          `/api/projects/live/${encodeURIComponent(pendingProjectRemoval.projectId)}`,
          {
            method: "DELETE",
          },
        );

        if (!response.ok) {
          const contentType = response.headers.get("content-type") || "";
          const payload = contentType.includes("application/json")
            ? await response.json().catch(() => null)
            : await response.text().catch(() => null);
          const message =
            payload &&
            typeof payload === "object" &&
            "message" in payload &&
            typeof payload.message === "string" &&
            payload.message.trim().length > 0
              ? payload.message.trim()
              : typeof payload === "string" && payload.trim().length > 0
                ? payload.trim()
                : "Could not remove the project.";
          setActionError(message);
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

  const usernameValue =
    latestDeploymentCredentials?.username ||
    latestDeployment?.username ||
    "Pending";
  const passwordValue = latestDeploymentCredentialsLoading
    ? "Loading..."
    : latestDeploymentCredentials?.password || "Unavailable";
  const revealPassword =
    latestDeploymentId != null &&
    revealedPasswordDeploymentId === latestDeploymentId;
  const isLoadingProject = isLikelyApplicationProjectId
    ? activeApplicationLoading
    : databaseListLoading;
  const activeError = actionError || (isLikelyApplicationProjectId ? activeApplicationError : databaseListError);
  const activeProjectName =
    databaseProject?.projectName || monolithProject?.name || microserviceProject?.name || "Project";
  const monolithDeployUrl = monolithProject?.deployUrl || latestRelease?.url || null;
  const monolithFramework =
    monolithProject?.framework || latestRelease?.framework || "Pending";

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
        <div className="inline-flex items-center gap-2" style={{ color: "var(--dashboard-muted)" }}>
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
          <strong style={{ display: "block", marginBottom: 6 }}>Could not load project</strong>
          <span style={{ color: "var(--dashboard-muted)" }}>{activeError}</span>
        </div>
      ) : null}

      {!isLoadingProject && !activeError && !databaseProject && !monolithProject && !microserviceProject ? (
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
            <h3 style={{ ...typography.bodyStrong, margin: 0, color: "var(--dashboard-text)" }}>
              Project not found
            </h3>
            <p style={{ ...typography.bodySm, margin: 0, color: "var(--dashboard-muted)" }}>
              {activeProjectName} does not have a live database deployment or application detail yet.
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
                style={{
                  color: "var(--dashboard-text)",
                  fontSize: 16,
                }}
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
                    <span className="type-body" style={{ color: "var(--dashboard-muted)" }}>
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
                    <span className="type-body" style={{ color: "var(--dashboard-muted)" }}>
                      {normalizeDatabaseEngineLabel(databaseProject.engine)} · {databaseProject.databaseName}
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
                style={{
                  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                }}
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
              style={{
                padding: "14px 18px",
              }}
            >
              <p className="type-body m-0" style={{ color: "var(--dashboard-muted)" }}>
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
                  style={{
                    color: "var(--dashboard-text)",
                    fontSize: 16,
                  }}
                >
                  Connection Profile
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
                  label="Hostname"
                  value={latestDeployment?.serviceHost || "Not ready yet"}
                  icon={<Server size={14} />}
                  fullWidth
                  monospace
                />
                <ConnectionMetric
                  label="Port"
                  value={latestDeployment ? String(latestDeployment.servicePort) : "Pending"}
                  icon={<Server size={14} />}
                />
                <ConnectionMetric
                  label="Database"
                  value={latestDeployment?.databaseName || databaseProject.databaseName}
                  icon={<Database size={14} />}
                />
                <ConnectionMetric
                  label="Username"
                  value={usernameValue}
                  icon={<Database size={14} />}
                />
                <ConnectionMetric
                  label="Password"
                  value={passwordValue}
                  secret={passwordValue !== "Unavailable" && passwordValue !== "Loading..."}
                  revealSecret={revealPassword}
                  onToggleSecret={
                    passwordValue !== "Unavailable" &&
                    passwordValue !== "Loading..." &&
                    latestDeploymentId
                      ? () =>
                          setRevealedPasswordDeploymentId((current) =>
                            current === latestDeploymentId ? null : latestDeploymentId,
                          )
                      : undefined
                  }
                  icon={<ShieldCheck size={14} />}
                />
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
                  style={{
                    color: "var(--dashboard-text)",
                    fontSize: 16,
                  }}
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
                style={{
                  color: "var(--dashboard-text)",
                  fontSize: 16,
                }}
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
                    <span className="type-body" style={{ color: "var(--dashboard-muted)" }}>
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
                    <span className="type-body" style={{ color: "var(--dashboard-muted)" }}>
                      {monolithProject.repoFullName || monolithProject.repoUrl || "Repository pending"}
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
                style={{
                  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                }}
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
                  value={monolithProject.appPort ? String(monolithProject.appPort) : "Pending"}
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
              style={{
                padding: "14px 18px",
              }}
            >
              <p className="type-body m-0" style={{ color: "var(--dashboard-muted)" }}>
                Review the repository profile and recent releases for this monolith deployment.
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
                  style={{
                    color: "var(--dashboard-text)",
                    fontSize: 16,
                  }}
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
                  value={monolithProject.autoDeployEnabled ? "Enabled" : "Manual only"}
                  icon={<ShieldCheck size={14} />}
                />
                <ConnectionMetric
                  label="Current Release"
                  value={latestRelease ? resolveReleaseLabel(latestRelease) : "Pending"}
                  icon={<FolderKanban size={14} />}
                />
                <ConnectionMetric
                  label="Custom Domain"
                  value={monolithProject.customDomain || "Not set"}
                  icon={<Globe size={14} />}
                />
              </div>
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
                  style={{
                    color: "var(--dashboard-text)",
                    fontSize: 16,
                  }}
                >
                  Recent Releases
                </h3>
              </div>

              {activeMonolithDetail?.releases.length ? (
                <div className="grid gap-2.5">
                  {activeMonolithDetail.releases.map((release) => (
                    <ReleaseRow key={release.id} release={release} />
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
                  No releases yet. The next Jenkins run will appear here automatically.
                </p>
              )}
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
                style={{
                  color: "var(--dashboard-text)",
                  fontSize: 16,
                }}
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
                    <span className="type-body" style={{ color: "var(--dashboard-muted)" }}>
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
                    <span className="type-body" style={{ color: "var(--dashboard-muted)" }}>
                      {microserviceProject.readiness?.namespace || microserviceProject.workspaceNamespace || "Namespace pending"}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <MicroserviceStatusChip
                    ready={Boolean(microserviceProject.readiness?.ready)}
                    label={microserviceProject.readiness?.ready ? "Ready" : "Reconciling"}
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
                style={{
                  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                }}
              >
                <DetailMetric
                  label="Namespace"
                  value={microserviceProject.readiness?.namespace || microserviceProject.workspaceNamespace || "Pending"}
                  icon={<Server size={14} />}
                />
                <DetailMetric
                  label="Ready Services"
                  value={`${microserviceProject.readiness?.readyServices || 0}/${microserviceProject.readiness?.expectedServices || microserviceProject.services.length}`}
                  icon={<Rocket size={14} />}
                />
                <DetailMetric
                  label="Auto Deploy"
                  value={microserviceProject.autoDeployEnabled ? "Enabled" : "Manual only"}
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
              style={{
                padding: "14px 18px",
              }}
            >
              <p className="type-body m-0" style={{ color: "var(--dashboard-muted)" }}>
                {microserviceProject.readiness?.message || "The workspace is waiting for cluster readiness data."}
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
                  style={{
                    color: "var(--dashboard-text)",
                    fontSize: 16,
                  }}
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
                  value={formatRepoProviderLabel(microserviceProject.repoProvider)}
                  icon={<FolderGit2 size={14} />}
                />
                <ConnectionMetric
                  label="Kubernetes"
                  value={microserviceProject.readiness?.kubernetesReachable ? "Connected" : "Unavailable"}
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
                        <strong style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}>
                          {entry.serviceName}
                        </strong>
                        {entry.primary ? (
                          <span style={{ ...typography.bodySm, color: "var(--dashboard-accent)" }}>
                            Primary
                          </span>
                        ) : null}
                      </div>
                      <span style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}>
                        {entry.serviceType || "public"}
                      </span>
                      <span style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}>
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
                  style={{
                    color: "var(--dashboard-text)",
                    fontSize: 16,
                  }}
                >
                  Services
                </h3>
              </div>

              {microserviceProject.services.length ? (
                <div className="grid gap-2.5">
                  {microserviceProject.services.map((service) => {
                    const readiness =
                      microserviceProject.readiness?.services.find((item) => item.name === service.name) || null;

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
                            <strong style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}>
                              {service.name}
                            </strong>
                            <span style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}>
                              {service.repoFullName || service.repoUrl || "Repository pending"}
                            </span>
                          </div>
                          <MicroserviceStatusChip
                            ready={Boolean(readiness?.ready)}
                            label={readiness?.ready ? "Ready" : "Waiting"}
                          />
                        </div>

                        <div
                          className="flex items-center justify-between gap-3 flex-wrap"
                          style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}
                        >
                          <span>
                            {service.serviceType || "internal"}
                            {service.appPort ? ` · Port ${service.appPort}` : ""}
                            {service.framework ? ` · ${service.framework}` : ""}
                            {service.exposePublic ? " · Public" : " · Internal only"}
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
