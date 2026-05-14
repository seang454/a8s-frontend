"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Boxes, FolderKanban, LoaderCircle, RefreshCcw, Server } from "lucide-react";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import { normalizeDatabaseEngineLabel } from "@/lib/database-deployment-ui";

type ClusterConsoleProject = {
  name: string;
  namespace: string;
  releaseName: string;
  targetClusterName: string;
  engine: string;
};

type KubernetesPodRecord = {
  name: string;
  phase: string;
  podIP: string | null;
  nodeName: string | null;
};

type KubernetesPodSummaryRecord = {
  namespace: string;
  total: number;
  pods: KubernetesPodRecord[];
};

function isKubernetesPodSummaryRecord(
  value: KubernetesPodSummaryRecord | { message?: string } | null,
): value is KubernetesPodSummaryRecord {
  return Boolean(
    value
      && typeof value === "object"
      && "namespace" in value
      && "total" in value
      && "pods" in value
      && Array.isArray(value.pods),
  );
}

import { useProjectWorkspaceData } from "@/components/projects/workspace/useProjectWorkspaceData";

function isConsoleReadyDatabaseDeployment(status: string | null | undefined) {
  return status?.trim().toUpperCase() === "DEPLOYED";
}

export function ProjectConsoleRedirectPageContent({
  projectId,
}: {
  projectId: string;
}) {
  const router = useRouter();
  const {
    databaseProject,
    clusterProject: matchingCluster,
    loading: workspaceLoading,
    error: workspaceError,
  } = useProjectWorkspaceData(projectId);

  const [podsLoading, setPodsLoading] = useState(false);
  const [podsError, setPodsError] = useState<string | null>(null);
  const [podSummary, setPodSummary] = useState<KubernetesPodSummaryRecord | null>(null);
  const [podsRefreshNonce, setPodsRefreshNonce] = useState(0);
  const [clusterProjectState, setClusterProjectState] = useState<ClusterConsoleProject | null>(null);
  const [databaseConsoleError, setDatabaseConsoleError] = useState<string | null>(null);

  useEffect(() => {
    if (workspaceLoading) return;

    if (databaseProject) {
      const preferredDeployment = isConsoleReadyDatabaseDeployment(databaseProject.latestDeployment.status)
        ? databaseProject.latestDeployment
        : null;
      if (preferredDeployment) {
        router.replace(`/database-deployments/${preferredDeployment.id}/console`);
        return;
      }
      queueMicrotask(() => setDatabaseConsoleError(
        "Database console is available after the database deploys successfully.",
      ));
      return;
    }

    if (matchingCluster) {
      if (
        typeof matchingCluster.engine === "string"
        && matchingCluster.engine.trim().toLowerCase() === "postgresql"
        && matchingCluster.clusterId
        && matchingCluster.namespace
      ) {
        router.replace(
          `/cluster-deployments/${encodeURIComponent(matchingCluster.namespace)}/${encodeURIComponent(matchingCluster.clusterId)}/console`,
        );
        return;
      }

      queueMicrotask(() => {
        setClusterProjectState({
          name: matchingCluster.name,
          namespace: matchingCluster.namespace,
          releaseName: matchingCluster.releaseName,
          targetClusterName: matchingCluster.targetClusterName,
          engine: matchingCluster.engine,
        });
        setDatabaseConsoleError(null);
      });
      return;
    }
  }, [databaseProject, matchingCluster, workspaceLoading, router]);

  useEffect(() => {
    if (!clusterProjectState) {
      return;
    }

    let cancelled = false;
    const activeClusterProject = clusterProjectState;
    const namespace = activeClusterProject.namespace;

    async function loadPods() {
      setPodsLoading(true);
      setPodsError(null);

      try {
        const podsUrl = new URL(
          `/api/kubernetes/namespaces/${encodeURIComponent(namespace)}/pods`,
          window.location.origin,
        );
        const targetClusterName = activeClusterProject.targetClusterName?.trim();
        if (targetClusterName) {
          podsUrl.searchParams.set("targetClusterName", targetClusterName);
        }
        const response = await fetch(podsUrl.toString(), {
          cache: "no-store",
        });

        const payload = (await response.json().catch(() => null)) as
          | KubernetesPodSummaryRecord
          | { message?: string }
          | null;

        if (cancelled) {
          return;
        }

        if (!response.ok || !isKubernetesPodSummaryRecord(payload)) {
          setPodSummary(null);
          setPodsError(
            (payload && typeof payload === "object" && "message" in payload
              ? payload.message
              : null) || "Could not load runtime pods for this cluster.",
          );
          setPodsLoading(false);
          return;
        }

        setPodSummary(payload);
        setPodsError(null);
        setPodsLoading(false);
      } catch {
        if (cancelled) {
          return;
        }

        setPodSummary(null);
        setPodsError("Could not load runtime pods for this cluster.");
        setPodsLoading(false);
      }
    }

    void loadPods();

    return () => {
      cancelled = true;
    };
  }, [clusterProjectState, podsRefreshNonce]);

  if (clusterProjectState) {
    return (
      <section
        className="grid place-items-center"
        style={{
          minHeight: "calc(100vh - 180px)",
          padding: "20px 0 36px",
        }}
      >
        <div
          className="grid gap-5"
          style={{
            width: "min(100%, 880px)",
          }}
        >
          <div
            className="grid gap-3"
            style={{
              padding: "24px",
              borderRadius: borderRadius.xl,
              border: "1px solid var(--dashboard-border)",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-accent-soft) 10%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 88%, transparent) 24%, color-mix(in srgb, var(--dashboard-panel) 98%, transparent) 100%)",
            }}
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="grid gap-1.5">
                <span
                  className="inline-flex items-center gap-2"
                  style={{
                    width: "fit-content",
                    minHeight: 30,
                    padding: "0 10px",
                    borderRadius: borderRadius.pill,
                    border: "1px solid var(--dashboard-border)",
                    background: "var(--dashboard-accent-soft)",
                    color: "var(--dashboard-accent)",
                    ...typography.caption,
                  }}
                >
                  <Boxes size={14} />
                  Cluster console
                </span>
                <h1
                  style={{
                    ...typography.subtitle,
                    margin: 0,
                    color: "var(--dashboard-text)",
                  }}
                >
                  {clusterProjectState.name}
                </h1>
                <p
                  style={{
                    ...typography.bodySm,
                    margin: 0,
                    color: "var(--dashboard-muted)",
                    maxWidth: 620,
                  }}
                >
                  Runtime view for this database cluster. Use the project page for
                  full details, and this console page for the live namespace and pod state.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <Link
                  href={`/project/${projectId}`}
                  className="inline-flex min-h-11 items-center justify-center gap-2 no-underline"
                  style={{
                    padding: "0 16px",
                    borderRadius: borderRadius.lg,
                    border: "1px solid var(--dashboard-border)",
                    background:
                      "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent) 100%)",
                    color: "var(--dashboard-text)",
                    ...typography.button,
                  }}
                >
                  <FolderKanban size={16} />
                  View Details
                </Link>
                <button
                  type="button"
                  onClick={() => setPodsRefreshNonce((current) => current + 1)}
                  className="inline-flex min-h-11 items-center justify-center gap-2 border-0"
                  style={{
                    padding: "0 16px",
                    borderRadius: borderRadius.lg,
                    backgroundImage:
                      "linear-gradient(135deg, var(--primary), var(--secondary))",
                    color: "#fff7ed",
                    boxShadow: "0 12px 24px rgb(255 106 24 / 0.18)",
                    cursor: "pointer",
                    ...typography.button,
                  }}
                >
                  <RefreshCcw size={16} />
                  Refresh Runtime
                </button>
              </div>
            </div>

            <div
              className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
              style={{ paddingTop: 6 }}
            >
              {[
                ["Engine", normalizeDatabaseEngineLabel(clusterProjectState.engine)],
                ["Namespace", clusterProjectState.namespace],
                ["Release", clusterProjectState.releaseName],
                ["Target cluster", clusterProjectState.targetClusterName],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="grid gap-1.5"
                  style={{
                    padding: "14px 15px",
                    borderRadius: borderRadius.lg,
                    border: "1px solid var(--dashboard-border)",
                    background:
                      "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent) 100%)",
                  }}
                >
                  <span
                    style={{
                      ...typography.caption,
                      color: "var(--dashboard-muted)",
                      textTransform: "uppercase",
                      letterSpacing: "0.08em",
                    }}
                  >
                    {label}
                  </span>
                  <span
                    style={{
                      ...typography.bodyStrong,
                      color: "var(--dashboard-text)",
                      overflowWrap: "anywhere",
                    }}
                  >
                    {value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div
            className="grid gap-3"
            style={{
              padding: "22px 24px",
              borderRadius: borderRadius.xl,
              border: "1px solid var(--dashboard-border)",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 88%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 98%, transparent) 100%)",
            }}
          >
            <div className="grid gap-1">
              <h2
                style={{
                  ...typography.bodyStrong,
                  margin: 0,
                  color: "var(--dashboard-text)",
                }}
              >
                Runtime pods
              </h2>
              <p
                style={{
                  ...typography.bodySm,
                  margin: 0,
                  color: "var(--dashboard-muted)",
                }}
              >
                {podsLoading
                  ? "Refreshing live pods in this namespace."
                  : "Latest pod list for the cluster namespace."}
              </p>
            </div>

            {podsError ? (
              <div
                style={{
                  padding: "14px 16px",
                  borderRadius: borderRadius.lg,
                  border: "1px solid var(--dashboard-border)",
                  background:
                    "linear-gradient(180deg, color-mix(in srgb, #ef4444 8%, var(--dashboard-panel) 92%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 92%, transparent) 100%)",
                  color: "var(--dashboard-text)",
                  ...typography.bodySm,
                }}
              >
                {podsError}
              </div>
            ) : null}

            {podsLoading ? (
              <div
                className="flex items-center gap-2"
                style={{ color: "var(--dashboard-muted)" }}
              >
                <LoaderCircle size={18} className="animate-spin" />
                <span style={typography.bodySm}>Loading pods…</span>
              </div>
            ) : podSummary?.pods.length ? (
              <div className="grid gap-2">
                {podSummary.pods.map((pod) => (
                  <div
                    key={pod.name}
                    className="grid gap-2 sm:grid-cols-[minmax(0,1.5fr)_auto_auto]"
                    style={{
                      padding: "14px 15px",
                      borderRadius: borderRadius.lg,
                      border: "1px solid var(--dashboard-border)",
                      background:
                        "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent) 100%)",
                    }}
                  >
                    <div className="grid gap-1">
                      <span
                        style={{
                          ...typography.bodyStrong,
                          color: "var(--dashboard-text)",
                          overflowWrap: "anywhere",
                        }}
                      >
                        {pod.name}
                      </span>
                      <span
                        style={{
                          ...typography.caption,
                          color: "var(--dashboard-muted)",
                        }}
                      >
                        {pod.nodeName || "Node pending"}
                      </span>
                    </div>
                    <span
                      className="inline-flex items-center justify-center"
                      style={{
                        minHeight: 30,
                        padding: "0 10px",
                        borderRadius: borderRadius.pill,
                        border: "1px solid var(--dashboard-border)",
                        background:
                          pod.phase.toLowerCase() === "running"
                            ? "color-mix(in srgb, #45d0bd 12%, transparent)"
                            : "color-mix(in srgb, var(--dashboard-accent) 10%, transparent)",
                        color:
                          pod.phase.toLowerCase() === "running"
                            ? "#45d0bd"
                            : "var(--dashboard-accent)",
                        ...typography.caption,
                      }}
                    >
                      {pod.phase}
                    </span>
                    <span
                      style={{
                        ...typography.caption,
                        color: "var(--dashboard-muted)",
                        justifySelf: "end",
                      }}
                    >
                      {pod.podIP || "No IP yet"}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div
                style={{
                  padding: "14px 16px",
                  borderRadius: borderRadius.lg,
                  border: "1px solid var(--dashboard-border)",
                  background:
                    "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent) 100%)",
                  color: "var(--dashboard-muted)",
                  ...typography.bodySm,
                }}
              >
                No pods are reported for this namespace yet.
              </div>
            )}
          </div>
        </div>
      </section>
    );
  }

  if (workspaceError) {
    return (
      <section
        className="grid place-items-center"
        style={{
          minHeight: "calc(100vh - 180px)",
        }}
      >
        <div
          className="grid gap-4"
          style={{
            width: "min(100%, 520px)",
            padding: "24px",
            borderRadius: borderRadius.xl,
            border: "1px solid var(--dashboard-border)",
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 88%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 98%, transparent) 100%)",
            textAlign: "center",
          }}
        >
          <div
            className="inline-flex items-center justify-center"
            style={{
              width: 52,
              height: 52,
              margin: "0 auto",
              borderRadius: borderRadius.circle,
              background: "var(--dashboard-accent-soft)",
              color: "var(--dashboard-accent)",
            }}
          >
            <Server size={20} />
          </div>
          <div className="grid gap-1.5">
            <h1
              style={{
                ...typography.subtitle,
                margin: 0,
                color: "var(--dashboard-text)",
              }}
            >
              Could not open project console
            </h1>
            <p
              style={{
                ...typography.bodySm,
                margin: 0,
                color: "var(--dashboard-muted)",
              }}
            >
              {workspaceError}
            </p>
          </div>
          <div className="flex justify-center">
            <Link
              href={`/project/${projectId}`}
              className="inline-flex min-h-11 items-center justify-center gap-2 no-underline"
              style={{
                padding: "0 16px",
                borderRadius: borderRadius.lg,
                border: "1px solid var(--dashboard-border)",
                background:
                  "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent) 100%)",
                color: "var(--dashboard-text)",
                ...typography.button,
              }}
            >
              <FolderKanban size={16} />
              Back to Project
            </Link>
          </div>
        </div>
      </section>
    );
  }

  if (databaseConsoleError) {
    return (
      <section
        className="grid place-items-center"
        style={{
          minHeight: "calc(100vh - 180px)",
          padding: "20px 0 36px",
        }}
      >
        <div
          className="grid gap-4"
          style={{
            width: "min(100%, 620px)",
            padding: "24px",
            borderRadius: borderRadius.xl,
            border: "1px solid var(--dashboard-border)",
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 88%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 98%, transparent) 100%)",
            textAlign: "center",
          }}
        >
          <div
            className="inline-flex items-center justify-center"
            style={{
              width: 52,
              height: 52,
              margin: "0 auto",
              borderRadius: borderRadius.circle,
              background: "var(--dashboard-accent-soft)",
              color: "var(--dashboard-accent)",
            }}
          >
            <Server size={20} />
          </div>
          <div className="grid gap-1.5">
            <h1
              style={{
                ...typography.subtitle,
                margin: 0,
                color: "var(--dashboard-text)",
              }}
            >
              Console is not ready yet
            </h1>
            <p
              style={{
                ...typography.bodySm,
                margin: 0,
                color: "var(--dashboard-muted)",
              }}
            >
              {databaseConsoleError}
            </p>
          </div>
          <div className="flex justify-center">
            <Link
              href={`/project/${projectId}`}
              className="inline-flex min-h-11 items-center justify-center gap-2 no-underline"
              style={{
                padding: "0 16px",
                borderRadius: borderRadius.lg,
                border: "1px solid var(--dashboard-border)",
                background:
                  "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent) 100%)",
                color: "var(--dashboard-text)",
                ...typography.button,
              }}
            >
              <FolderKanban size={16} />
              Back to Project
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      className="grid place-items-center"
      style={{
        minHeight: "calc(100vh - 180px)",
      }}
    >
      <div
        className="grid gap-3 justify-items-center"
        style={{
          color: "var(--dashboard-muted)",
          textAlign: "center",
        }}
      >
        <LoaderCircle size={24} className="animate-spin" />
        <span style={typography.body}>Opening database console…</span>
      </div>
    </section>
  );
}
