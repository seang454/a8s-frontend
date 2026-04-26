"use client";

import { type ReactNode, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Database,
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
  fetchLiveMonolithProjectDetail,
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
  LiveMonolithProjectDetailRecord,
  LiveMonolithProjectReleaseRecord,
} from "@/types/live-project";

type LiveProjectDetailPageContentProps = {
  projectId: string;
};

const monolithProjectIdPattern =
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

export function LiveProjectDetailPageContent({
  projectId,
}: LiveProjectDetailPageContentProps) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const deployments = useAppSelector(selectDatabaseDeployments);
  const databaseListLoading = useAppSelector(selectDatabaseDeploymentsLoading);
  const databaseListError = useAppSelector(selectDatabaseDeploymentsError);
  const [monolithDetail, setMonolithDetail] =
    useState<LiveMonolithProjectDetailRecord | null>(null);
  const [monolithLoading, setMonolithLoading] = useState(false);
  const [monolithError, setMonolithError] = useState<string | null>(null);
  const [revealedPasswordDeploymentId, setRevealedPasswordDeploymentId] =
    useState<string | null>(null);
  const [deletingProject, setDeletingProject] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    void dispatch(loadDatabaseDeployments());
  }, [dispatch]);

  const databaseProject = useMemo(
    () => groupDeploymentsByProject(deployments).find((item) => item.id === projectId),
    [deployments, projectId],
  );
  const isLikelyMonolithProjectId = monolithProjectIdPattern.test(projectId);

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
        setMonolithError(result.message || "Could not load the monolith project.");
        setMonolithLoading(false);
        return;
      }

      setMonolithDetail(result.data);
      setMonolithError(null);
      setMonolithLoading(false);
    }

    void loadMonolithDetail();

    return () => {
      cancelled = true;
    };
  }, [isLikelyMonolithProjectId, projectId]);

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

  const activeMonolithDetail = isLikelyMonolithProjectId ? monolithDetail : null;
  const activeMonolithLoading = isLikelyMonolithProjectId ? monolithLoading : false;
  const activeMonolithError = isLikelyMonolithProjectId ? monolithError : null;
  const monolithProject = activeMonolithDetail?.project ?? null;
  const latestRelease =
    activeMonolithDetail?.releases.find((release) => release.id === monolithProject?.currentReleaseId) ||
    activeMonolithDetail?.releases[0] ||
    null;
  const monolithStatus = monolithProject
    ? getLiveMonolithProjectStatusPalette(monolithProject.status)
    : null;

  const handleDeleteProject = async () => {
    if (!databaseProject) {
      return;
    }

    const confirmed = window.confirm(
      `Remove project "${databaseProject.projectName}"? This will remove ${databaseProject.deploymentCount} deployment${
        databaseProject.deploymentCount === 1 ? "" : "s"
      } for this project.`,
    );
    if (!confirmed) {
      return;
    }

    setDeletingProject(true);
    setActionError(null);

    const deleteResult = await dispatch(
      deleteDatabaseProjectDeployments(projectDeploymentIds),
    );

    if (!deleteResult.ok) {
      setActionError(deleteResult.message || "Could not remove the project.");
      setDeletingProject(false);
      return;
    }

    router.push("/dashboard");
  };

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
  const isLoadingProject = isLikelyMonolithProjectId
    ? activeMonolithLoading
    : databaseListLoading;
  const activeError = actionError || (isLikelyMonolithProjectId ? activeMonolithError : databaseListError);
  const activeProjectName =
    databaseProject?.projectName || monolithProject?.name || "Project";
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
              onRemove={handleDeleteProject}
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

      {!isLoadingProject && !activeError && !databaseProject && !monolithProject ? (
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
              {activeProjectName} does not have a live database deployment or monolith release yet.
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
    </section>
  );
}
