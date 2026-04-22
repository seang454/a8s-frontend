"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Database, FolderKanban, LoaderCircle, Server, ShieldCheck } from "lucide-react";
import {
  formatDeploymentAge,
  formatDeploymentTimestamp,
  getDatabaseDeploymentStatusPalette,
  groupDeploymentsByProject,
  normalizeDatabaseEngineLabel,
  toProjectSlug,
  type DatabaseDeploymentRecord,
} from "@/lib/database-deployment-ui";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

type LiveProjectDetailPageContentProps = {
  projectId: string;
};

export function LiveProjectDetailPageContent({
  projectId,
}: LiveProjectDetailPageContentProps) {
  const [deployments, setDeployments] = useState<DatabaseDeploymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadDeployments() {
      try {
        const response = await fetch("/api/database-deployments", {
          cache: "no-store",
        });
        const payload = (await response.json().catch(() => null)) as
          | DatabaseDeploymentRecord[]
          | { message?: string }
          | null;

        if (!response.ok) {
          throw new Error(
            payload && !Array.isArray(payload) && typeof payload.message === "string"
              ? payload.message
              : "Could not load project deployments.",
          );
        }

        if (!cancelled) {
          setDeployments(Array.isArray(payload) ? payload : []);
          setError(null);
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error && loadError.message.trim().length > 0
              ? loadError.message.trim()
              : "Could not load project deployments.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadDeployments();
    return () => {
      cancelled = true;
    };
  }, []);

  const project = useMemo(
    () => groupDeploymentsByProject(deployments).find((item) => item.id === projectId),
    [deployments, projectId],
  );

  const projectDeployments = useMemo(() => {
    if (!project) {
      return [];
    }

    return deployments
      .filter((deployment) => toProjectSlug(deployment.projectName) === project.id)
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt));
  }, [deployments, project]);

  return (
    <section className="grid gap-5 w-full">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="grid gap-2">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 no-underline"
            style={{ color: "var(--dashboard-muted)", ...typography.bodySm }}
          >
            <ArrowLeft size={16} />
            Back to projects
          </Link>
          <h2
            className="type-body-strong m-0"
            style={{
              color: "var(--dashboard-text)",
              fontSize: 22,
            }}
          >
            Project details
          </h2>
          <p
            className="type-body-sm m-0"
            style={{
              color: "var(--dashboard-muted)",
            }}
          >
            One project can include multiple database deployment versions over time.
          </p>
        </div>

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
          New deployment
        </Link>
      </div>

      {loading ? (
        <div className="inline-flex items-center gap-2" style={{ color: "var(--dashboard-muted)" }}>
          <LoaderCircle size={16} className="animate-spin" />
          Loading project deployments...
        </div>
      ) : null}

      {error ? (
        <div
          className="rounded-[var(--radius-xl)] border border-(--dashboard-border)"
          style={{
            padding: "18px",
            background:
              "linear-gradient(180deg, color-mix(in srgb, #ef4444 10%, var(--dashboard-panel) 90%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 92%, transparent) 100%)",
            color: "var(--dashboard-text)",
          }}
        >
          <strong style={{ display: "block", marginBottom: 6 }}>Could not load project</strong>
          <span style={{ color: "var(--dashboard-muted)" }}>{error}</span>
        </div>
      ) : null}

      {!loading && !error && !project ? (
        <div
          className="grid gap-3 rounded-[var(--radius-xl)] border border-(--dashboard-border)"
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
            className="grid gap-4"
            style={{
              borderRadius: borderRadius.lg,
              padding: "18px",
              border: "1px solid var(--dashboard-border)",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 96%, white 4%) 0%, var(--dashboard-panel-soft) 100%)",
              boxShadow:
                "0 4px 12px color-mix(in srgb, var(--dashboard-shadow) 42%, transparent)",
            }}
          >
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div className="grid gap-2">
                <h3 style={{ ...typography.bodyStrong, margin: 0, color: "var(--dashboard-text)", fontSize: 20 }}>
                  {project.projectName}
                </h3>
                <span style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}>
                  {normalizeDatabaseEngineLabel(project.engine)} · namespace {project.namespace} · database {project.databaseName}
                </span>
              </div>

              <span
                className="inline-flex items-center justify-center gap-2"
                style={{
                  minHeight: 34,
                  padding: "0 12px",
                  borderRadius: borderRadius.pill,
                  border: "1px solid var(--dashboard-border)",
                  background: "var(--dashboard-panel)",
                  color: "var(--dashboard-text)",
                  ...typography.caption,
                }}
              >
                <FolderKanban size={14} />
                {project.deploymentCount} deployments
              </span>
            </div>

            <div
              className="grid gap-3"
              style={{
                gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
              }}
            >
              <div className="grid gap-1.5">
                <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>Latest release</span>
                <span style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}>
                  {project.latestDeployment.releaseName}
                </span>
              </div>
              <div className="grid gap-1.5">
                <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>Service</span>
                <span style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}>
                  {project.latestDeployment.serviceHost
                    ? `${project.latestDeployment.serviceHost}:${project.latestDeployment.servicePort}`
                    : "Not ready yet"}
                </span>
              </div>
              <div className="grid gap-1.5">
                <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>Storage</span>
                <span style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}>
                  {project.latestDeployment.storageSize}
                  {project.latestDeployment.storageClassName
                    ? ` · ${project.latestDeployment.storageClassName}`
                    : " · default storage class"}
                </span>
              </div>
              <div className="grid gap-1.5">
                <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>Security</span>
                <span style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}>
                  {project.latestDeployment.tlsEnabled ? "TLS enabled" : "TLS disabled"} ·{" "}
                  {project.latestDeployment.networkPolicyEnabled ? "NetworkPolicy on" : "NetworkPolicy off"}
                </span>
              </div>
            </div>
          </article>

          <section className="grid gap-3.5">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="grid gap-1.25">
                <h3
                  className="type-body-strong m-0"
                  style={{
                    color: "var(--dashboard-text)",
                    fontSize: 17,
                  }}
                >
                  Deployment versions
                </h3>
                <span
                  className="type-body-sm"
                  style={{
                    color: "var(--dashboard-muted)",
                  }}
                >
                  Every deploy request for this project is listed here.
                </span>
              </div>

              <span
                className="min-h-7.5 rounded-full inline-flex items-center justify-center type-caption weight-bold"
                style={{
                  padding: "0 12px",
                  border: "1px solid var(--dashboard-border)",
                  background: "var(--dashboard-panel)",
                  color: "var(--dashboard-text)",
                  lineHeight: 1,
                }}
              >
                {projectDeployments.length} versions
              </span>
            </div>

            <div className="grid gap-3">
              {projectDeployments.map((deployment) => {
                const status = getDatabaseDeploymentStatusPalette(deployment.status);

                return (
                  <article
                    key={deployment.id}
                    className="grid gap-3"
                    style={{
                      borderRadius: borderRadius.lg,
                      padding: "14px 16px",
                      border: "1px solid var(--dashboard-border)",
                      background:
                        "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 96%, white 4%) 0%, var(--dashboard-panel-soft) 100%)",
                      boxShadow:
                        "0 4px 12px color-mix(in srgb, var(--dashboard-shadow) 42%, transparent)",
                    }}
                  >
                    <div className="flex items-start justify-between gap-4 flex-wrap">
                      <div className="grid gap-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 style={{ ...typography.bodyStrong, margin: 0, color: "var(--dashboard-text)", fontSize: 16 }}>
                            {deployment.releaseName}
                          </h4>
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
                            }}
                          >
                            {status.label}
                          </span>
                        </div>
                        <span style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}>
                          {normalizeDatabaseEngineLabel(deployment.engine)} · {deployment.databaseName} · version {deployment.version}
                        </span>
                      </div>

                      <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                        {formatDeploymentTimestamp(deployment.createdAt)} · {formatDeploymentAge(deployment.updatedAt)}
                      </span>
                    </div>

                    <div
                      className="grid gap-3"
                      style={{
                        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 200px), 1fr))",
                      }}
                    >
                      <div className="grid gap-1.5">
                        <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>Service</span>
                        <span style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}>
                          {deployment.serviceHost
                            ? `${deployment.serviceHost}:${deployment.servicePort}`
                            : "Not ready yet"}
                        </span>
                      </div>
                      <div className="grid gap-1.5">
                        <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>Storage</span>
                        <span style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}>
                          {deployment.storageSize}
                          {deployment.storageClassName
                            ? ` · ${deployment.storageClassName}`
                            : " · default storage class"}
                        </span>
                      </div>
                      <div className="grid gap-1.5">
                        <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>Namespace</span>
                        <span style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}>{deployment.namespace}</span>
                      </div>
                      <div className="grid gap-1.5">
                        <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>Auth secret</span>
                        <span style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}>
                          {deployment.authSecretName || "pending"}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap" style={{ color: "var(--dashboard-muted)" }}>
                      <Database size={14} />
                      <span style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}>
                        {deployment.statusMessage || "Waiting for the next deployment update."}
                      </span>
                      <Server size={14} style={{ marginLeft: 8 }} />
                      <span style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}>
                        {deployment.deploymentMode}
                      </span>
                      <ShieldCheck size={14} style={{ marginLeft: 8 }} />
                      <span style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}>
                        {deployment.tlsEnabled ? "TLS on" : "TLS off"}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </>
      ) : null}
    </section>
  );
}
