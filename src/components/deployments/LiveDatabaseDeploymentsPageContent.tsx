"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Database, LoaderCircle, Server, ShieldCheck, Trash2 } from "lucide-react";
import {
  formatDeploymentAge,
  formatDeploymentTimestamp,
  getDatabaseDeploymentStatusPalette,
  groupDeploymentsByProject,
  normalizeDatabaseEngineLabel,
  type DatabaseDeploymentRecord,
} from "@/lib/database-deployment-ui";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

function EmptyDeploymentsState() {
  return (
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
  const [deployments, setDeployments] = useState<DatabaseDeploymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingDeploymentId, setDeletingDeploymentId] = useState<string | null>(null);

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
              : "Could not load database deployments.",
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
              : "Could not load database deployments.",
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

  const handleDeleteDeployment = async (deployment: DatabaseDeploymentRecord) => {
    const confirmed = window.confirm(
      `Remove database deployment "${deployment.projectName}" (${deployment.releaseName})?\n\nThis will uninstall the Helm release and delete its database PVCs.`,
    );
    if (!confirmed) {
      return;
    }

    setDeletingDeploymentId(deployment.id);
    setError(null);

    try {
      const response = await fetch(
        `/api/database-deployments/${encodeURIComponent(deployment.id)}`,
        {
          method: "DELETE",
        },
      );
      const payload = (await response.json().catch(() => null)) as
        | { message?: string }
        | null;

      if (!response.ok) {
        throw new Error(
          payload && typeof payload.message === "string" && payload.message.trim().length > 0
            ? payload.message.trim()
            : "Could not remove the database deployment.",
        );
      }

      setDeployments((current) =>
        current.filter((currentDeployment) => currentDeployment.id !== deployment.id),
      );
    } catch (deleteError) {
      setError(
        deleteError instanceof Error && deleteError.message.trim().length > 0
          ? deleteError.message.trim()
          : "Could not remove the database deployment.",
      );
    } finally {
      setDeletingDeploymentId(null);
    }
  };

  const projectCount = useMemo(
    () => groupDeploymentsByProject(deployments).length,
    [deployments],
  );
  const sortedDeployments = useMemo(
    () => [...deployments].sort((left, right) => right.createdAt.localeCompare(left.createdAt)),
    [deployments],
  );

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

      {loading ? (
        <div className="inline-flex items-center gap-2" style={{ color: "var(--dashboard-muted)" }}>
          <LoaderCircle size={16} className="animate-spin" />
          Loading real deployment history...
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
          <strong style={{ display: "block", marginBottom: 6 }}>Could not load deployments</strong>
          <span style={{ color: "var(--dashboard-muted)" }}>{error}</span>
        </div>
      ) : null}

      {!loading && !error && sortedDeployments.length === 0 ? <EmptyDeploymentsState /> : null}

      {!loading && !error && sortedDeployments.length > 0 ? (
        <div className="grid gap-3">
          {sortedDeployments.map((deployment) => {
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
                      <h3 style={{ ...typography.bodyStrong, margin: 0, color: "var(--dashboard-text)", fontSize: 16 }}>
                        {deployment.projectName}
                      </h3>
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
                      {normalizeDatabaseEngineLabel(deployment.engine)} · {deployment.databaseName} · {deployment.releaseName}
                    </span>
                  </div>

                  <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
                    {formatDeploymentTimestamp(deployment.createdAt)} · {formatDeploymentAge(deployment.updatedAt)}
                  </span>
                </div>

                <div
                  className="grid gap-3"
                  style={{
                    gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
                  }}
                >
                  <div className="grid gap-1.5">
                    <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>Namespace</span>
                    <span style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}>{deployment.namespace}</span>
                  </div>
                  <div className="grid gap-1.5">
                    <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>Service</span>
                    <span style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}>
                      {deployment.serviceHost ? `${deployment.serviceHost}:${deployment.servicePort}` : "Not ready yet"}
                    </span>
                  </div>
                  <div className="grid gap-1.5">
                    <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>Storage</span>
                    <span style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}>
                      {deployment.storageSize}
                      {deployment.storageClassName ? ` · ${deployment.storageClassName}` : " · default storage class"}
                    </span>
                  </div>
                  <div className="grid gap-1.5">
                    <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>Security</span>
                    <span style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}>
                      {deployment.tlsEnabled ? "TLS enabled" : "TLS disabled"} · {deployment.networkPolicyEnabled ? "NetworkPolicy on" : "NetworkPolicy off"}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap" style={{ color: "var(--dashboard-muted)" }}>
                  <Server size={14} />
                  <span style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}>
                    {deployment.statusMessage || "Waiting for the next deployment update."}
                  </span>
                  <ShieldCheck size={14} style={{ marginLeft: 8 }} />
                  <span style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}>
                    Auth secret {deployment.authSecretName || "pending"}
                  </span>
                </div>

                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => void handleDeleteDeployment(deployment)}
                    disabled={deletingDeploymentId === deployment.id}
                    className="inline-flex min-h-10 items-center justify-center gap-2"
                    style={{
                      padding: "0 14px",
                      borderRadius: borderRadius.lg,
                      border: "1px solid color-mix(in srgb, #ef4444 30%, var(--dashboard-border) 70%)",
                      background:
                        deletingDeploymentId === deployment.id
                          ? "color-mix(in srgb, #ef4444 10%, var(--dashboard-panel) 90%)"
                          : "transparent",
                      color:
                        deletingDeploymentId === deployment.id
                          ? "#fca5a5"
                          : "#f87171",
                      cursor:
                        deletingDeploymentId === deployment.id
                          ? "progress"
                          : "pointer",
                      ...typography.button,
                    }}
                  >
                    {deletingDeploymentId === deployment.id ? (
                      <LoaderCircle size={15} className="animate-spin" />
                    ) : (
                      <Trash2 size={15} />
                    )}
                    {deletingDeploymentId === deployment.id ? "Removing..." : "Remove deployment"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}
