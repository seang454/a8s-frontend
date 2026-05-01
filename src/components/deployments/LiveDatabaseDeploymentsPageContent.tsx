"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Database } from "lucide-react";
import { DashboardMascotLoadingScreen } from "@/components/loading/DashboardMascotLoadingScreen";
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
} from "@/lib/database-deployment-ui";
import {
  selectDatabaseDeployments,
  selectDatabaseDeploymentsError,
  selectDatabaseDeploymentsLoading,
} from "@/store/selectors/database-deployments-selectors";
import {
  deleteDatabaseDeployment,
  loadDatabaseDeployments,
} from "@/store/slices/database-deployments-slice";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import type { DatabaseDeploymentRecord } from "@/types/database-deployment";

function EmptyDeploymentsState() {
  return (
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
        <Database size={20} />
      </span>
      <div className="grid gap-1.5">
        <h3 style={{ ...typography.bodyStrong, margin: 0, color: "var(--dashboard-text)" }}>
          No deployments yet
        </h3>
        <p style={{ ...typography.bodySm, margin: 0, color: "var(--dashboard-muted)" }}>
          Your real single-database releases will appear here after the first successful request.
        </p>
      </div>
      <div>
        <Link
          href="/project/new/setup?architecture=database"
          className="inline-flex min-h-11 items-center justify-center gap-2 no-underline"
          style={{
            padding: "0 16px",
            borderRadius: borderRadius.lg,
            color: "#fff7ed",
            backgroundImage: "linear-gradient(135deg, var(--primary), var(--secondary))",
            ...typography.button,
          }}
        >
          Deploy your first database
        </Link>
      </div>
    </div>
  );
}

export function LiveDatabaseDeploymentsPageContent() {
  const dispatch = useAppDispatch();
  const deployments = useAppSelector(selectDatabaseDeployments);
  const loading = useAppSelector(selectDatabaseDeploymentsLoading);
  const loadError = useAppSelector(selectDatabaseDeploymentsError);
  const [deletingDeploymentId, setDeletingDeploymentId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    void dispatch(loadDatabaseDeployments());
  }, [dispatch]);

  const handleDeleteDeployment = async (deployment: DatabaseDeploymentRecord) => {
    const confirmed = window.confirm(
      `Remove deployment "${deployment.projectName}"? This will uninstall the release and delete its database PVCs.`,
    );
    if (!confirmed) {
      return;
    }

    setDeletingDeploymentId(deployment.id);
    setActionError(null);

    const deleteResult = await dispatch(deleteDatabaseDeployment(deployment.id));

    if (!deleteResult.ok) {
      setActionError(
        deleteResult.message || "Could not remove the database deployment.",
      );
    }

    setDeletingDeploymentId(null);
  };

  const projectCount = useMemo(
    () => groupDeploymentsByProject(deployments).length,
    [deployments],
  );
  const sortedDeployments = useMemo(
    () => [...deployments].sort((left, right) => right.createdAt.localeCompare(left.createdAt)),
    [deployments],
  );

  if (loading && deployments.length === 0 && !loadError && !actionError) {
    return (
      <DashboardMascotLoadingScreen
        title="deployments"
        description="Preparing your database deployment overview."
      />
    );
  }

  return (
    <section className="grid gap-5 w-full">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="grid gap-2">
          <h2
            className="type-body-strong m-0"
            style={{
              color: "var(--dashboard-text)",
              fontSize: 22,
            }}
          >
            Deployments
          </h2>
          <p
            className="type-body-sm m-0"
            style={{
              color: "var(--dashboard-muted)",
            }}
          >
            Live database deployment records from the backend, without the old static sample data.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap justify-end">
          <span
            className="min-h-8 rounded-full inline-flex items-center justify-center"
            style={{
              padding: "0 12px",
              border: "1px solid var(--dashboard-border)",
              background: "var(--dashboard-panel)",
              color: "var(--dashboard-text)",
              ...typography.caption,
            }}
          >
            {projectCount} projects
          </span>
          <span
            className="min-h-8 rounded-full inline-flex items-center justify-center"
            style={{
              padding: "0 12px",
              border: "1px solid var(--dashboard-border)",
              background: "var(--dashboard-panel)",
              color: "var(--dashboard-text)",
              ...typography.caption,
            }}
          >
            {deployments.length} deployments
          </span>
        </div>
      </div>

      {loadError || actionError ? (
        <div
          className="rounded-xl border border-(--dashboard-border)"
          style={{
            padding: "18px",
            background:
              "linear-gradient(180deg, color-mix(in srgb, #ef4444 10%, var(--dashboard-panel) 90%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 92%, transparent) 100%)",
            color: "var(--dashboard-text)",
          }}
        >
          <strong style={{ display: "block", marginBottom: 6 }}>Could not load deployments</strong>
          <span style={{ color: "var(--dashboard-muted)" }}>
            {actionError || loadError}
          </span>
        </div>
      ) : null}

      {!loading && !loadError && !actionError && sortedDeployments.length === 0 ? (
        <EmptyDeploymentsState />
      ) : null}

      {!loading && !loadError && sortedDeployments.length > 0 ? (
        <div className="grid gap-3">
          {sortedDeployments.map((deployment) => {
            const status = getDatabaseDeploymentStatusPalette(deployment.status);
            const engineLogoSrc = resolveDatabaseEngineLogoSrc(deployment.engine);
            const engineLabel = normalizeDatabaseEngineLabel(deployment.engine);
            const serviceLabel =
              deployment.serviceHost && deployment.servicePort
                ? `${deployment.serviceHost}:${deployment.servicePort}`
                : "Service not ready yet";
            const storageLabel = deployment.storageClassName
              ? `${deployment.storageSize} · ${deployment.storageClassName}`
              : deployment.storageSize;

            return (
              <article
                key={deployment.id}
                className="relative grid gap-2.5"
                style={{
                  borderRadius: borderRadius.xl,
                  padding: "12px 14px",
                  border: "1px solid var(--dashboard-border)",
                  background:
                    "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 97%, white 3%) 0%, var(--dashboard-panel-soft) 100%)",
                  boxShadow:
                    "0 3px 10px color-mix(in srgb, var(--dashboard-shadow) 36%, transparent)",
                }}
              >
                <div
                  className="grid gap-2.5"
                  style={{
                    paddingRight: 46,
                  }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0">
                      <span
                        className="inline-flex items-center justify-center"
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: borderRadius.lg,
                          border: "1px solid var(--dashboard-border)",
                          background:
                            "color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent)",
                          flexShrink: 0,
                        }}
                      >
                        {engineLogoSrc ? (
                          <Image
                            src={engineLogoSrc}
                            alt={`${engineLabel} logo`}
                            width={18}
                            height={18}
                            style={{ width: 18, height: 18, objectFit: "contain" }}
                          />
                        ) : (
                          <Database size={16} color="var(--dashboard-muted)" />
                        )}
                      </span>

                      <div className="grid gap-1 min-w-0">
                        <h3
                          style={{
                            ...typography.bodyStrong,
                            margin: 0,
                            color: "var(--dashboard-text)",
                            fontSize: 16,
                            whiteSpace: "nowrap",
                            textOverflow: "ellipsis",
                            overflow: "hidden",
                          }}
                        >
                          {deployment.projectName}
                        </h3>
                        <span
                          style={{
                            ...typography.bodySm,
                            color: "var(--dashboard-muted)",
                            fontSize: 12.5,
                          }}
                        >
                          {engineLabel} · {deployment.databaseName}
                        </span>
                      </div>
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
                        fontSize: 11,
                      }}
                    >
                      {status.label}
                    </span>
                  </div>

                  <div
                    className="flex items-center gap-3 flex-wrap"
                    style={{
                      ...typography.bodySm,
                      color: "var(--dashboard-muted)",
                      fontSize: 12.5,
                    }}
                  >
                    <span>
                      {deployment.deploymentMode} · Version {deployment.version}
                    </span>
                    <span style={{ marginLeft: "auto", textAlign: "right" }}>
                      {formatDeploymentTimestamp(deployment.createdAt)} · {formatDeploymentAge(deployment.updatedAt)}
                    </span>
                  </div>

                  <div
                    className="flex items-center gap-3 flex-wrap"
                    style={{
                      ...typography.bodySm,
                      color: "var(--dashboard-muted)",
                      fontSize: 12.5,
                    }}
                  >
                    <span>{serviceLabel}</span>
                    <span style={{ marginLeft: "auto", textAlign: "right" }}>
                      {storageLabel}
                    </span>
                  </div>
                </div>

                <div
                  style={{
                    position: "absolute",
                    top: 12,
                    right: 14,
                  }}
                >
                  <ProjectActionMenu
                    ariaLabel={`Deployment actions for ${deployment.projectName}`}
                    actionLabel="Remove deployment"
                    removing={deletingDeploymentId === deployment.id}
                    onRemove={() => void handleDeleteDeployment(deployment)}
                  />
                </div>
              </article>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}
