"use client";

import { type ReactNode, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Database,
  Eye,
  EyeOff,
  FolderKanban,
  HardDrive,
  LoaderCircle,
  Server,
  ShieldCheck,
} from "lucide-react";
import { ProjectActionMenu } from "@/components/projects/ProjectActionMenu";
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
import { ProjectDetailHeader } from "@/components/projects/ProjectDetailHeader";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

type LiveProjectDetailPageContentProps = {
  projectId: string;
};

function DetailMetric({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon?: ReactNode;
}) {
  return (
    <div
      className="grid gap-1.5 rounded-4"
      style={{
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
  onToggleSecret,
}: {
  label: string;
  value: string;
  icon?: ReactNode;
  secret?: boolean;
  revealSecret?: boolean;
  onToggleSecret?: () => void;
}) {
  const displayedValue =
    secret && !revealSecret ? "•".repeat(Math.max(12, value.length || 12)) : value;

  return (
    <div
      className="grid gap-1.5 rounded-4"
      style={{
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

export function LiveProjectDetailPageContent({
  projectId,
}: LiveProjectDetailPageContentProps) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const deployments = useAppSelector(selectDatabaseDeployments);
  const loading = useAppSelector(selectDatabaseDeploymentsLoading);
  const error = useAppSelector(selectDatabaseDeploymentsError);
  const [revealedPasswordDeploymentId, setRevealedPasswordDeploymentId] =
    useState<string | null>(null);
  const [deletingProject, setDeletingProject] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    void dispatch(loadDatabaseDeployments());
  }, [dispatch]);

  const project = useMemo(
    () => groupDeploymentsByProject(deployments).find((item) => item.id === projectId),
    [deployments, projectId],
  );
  const projectDeploymentIds = useMemo(
    () =>
      deployments
        .filter((deployment) => toProjectSlug(deployment.projectName) === projectId)
        .map((deployment) => deployment.id),
    [deployments, projectId],
  );
  const projectEngineLogoSrc = resolveDatabaseEngineLogoSrc(project?.engine);
  const latestDeployment = project?.latestDeployment ?? null;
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

  const handleDeleteProject = async () => {
    if (!project) {
      return;
    }

    const confirmed = window.confirm(
      `Remove project "${project.projectName}"? This will remove ${project.deploymentCount} deployment${
        project.deploymentCount === 1 ? "" : "s"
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
  const revealPassword =
    latestDeploymentId != null &&
    revealedPasswordDeploymentId === latestDeploymentId;

  return (
    <section className="grid gap-3.5 w-full">
      {!loading && !error && project ? (
        <ProjectDetailHeader
          projectId={project.id}
          projectName={project.projectName}
          showActionButton={false}
          showBreadcrumbChevron={false}
          actionContent={
            <ProjectActionMenu
              ariaLabel={`Project actions for ${project.projectName}`}
              removing={deletingProject}
              onRemove={handleDeleteProject}
            />
          }
        />
      ) : null}

      {loading ? (
        <div className="inline-flex items-center gap-2" style={{ color: "var(--dashboard-muted)" }}>
          <LoaderCircle size={16} className="animate-spin" />
          Loading project deployments...
        </div>
      ) : null}

      {error || actionError ? (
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
          <span style={{ color: "var(--dashboard-muted)" }}>{actionError || error}</span>
        </div>
      ) : null}

      {!loading && !error && !project ? (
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
              This project does not have any live deployments yet, or the deployment history was reset.
            </p>
          </div>
        </div>
      ) : null}

      {!loading && !error && project ? (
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
                        alt={`${normalizeDatabaseEngineLabel(project.engine)} logo`}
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
                      style={{
                        color: "var(--dashboard-muted)",
                      }}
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
                      {project.projectName}
                    </strong>
                    <span
                      className="type-body"
                      style={{
                        color: "var(--dashboard-muted)",
                      }}
                    >
                      {normalizeDatabaseEngineLabel(project.engine)} · {project.databaseName}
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
                  label="Connection"
                  value={
                    latestDeployment?.serviceHost
                      ? `${latestDeployment.serviceHost}:${latestDeployment.servicePort}`
                      : "Not ready yet"
                  }
                  icon={<Server size={14} />}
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
              <p
                className="type-body m-0"
                style={{
                  color: "var(--dashboard-muted)",
                }}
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
                />
                <ConnectionMetric
                  label="Port"
                  value={latestDeployment ? String(latestDeployment.servicePort) : "Pending"}
                  icon={<Server size={14} />}
                />
                <ConnectionMetric
                  label="Database"
                  value={latestDeployment?.databaseName || project.databaseName}
                  icon={<Database size={14} />}
                />
                <ConnectionMetric
                  label="Engine"
                  value={normalizeDatabaseEngineLabel(project.engine)}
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
                <ConnectionMetric
                  label="Deployment mode"
                  value={latestDeployment?.deploymentMode || "Pending"}
                  icon={<FolderKanban size={14} />}
                />
                <ConnectionMetric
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
    </section>
  );
}
