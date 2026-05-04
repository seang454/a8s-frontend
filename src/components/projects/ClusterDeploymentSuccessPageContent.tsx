"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  FolderKanban,
  LoaderCircle,
  Server,
} from "lucide-react";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import {
  normalizeDatabaseEngineLabel,
  resolveDatabaseEngineLogoSrc,
  toProjectSlug,
} from "@/lib/database-deployment-ui";
import { DatabaseConnectionProfileCard } from "@/components/projects/DatabaseConnectionProfileCard";
import { buildClusterConnectionArtifacts } from "@/lib/cluster-connection-profile";
import {
  selectClusterDeploymentById,
  selectClusterDeploymentDetailErrorById,
  selectClusterDeploymentDetailLoadingById,
} from "@/store/selectors/cluster-deployments-selectors";
import { loadClusterDeployment } from "@/store/slices/cluster-deployments-slice";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

type CopyState = "idle" | "copied";

type QuickAccess = {
  projectName: string;
  databaseName: string;
  username: string;
  password: string;
  version: string;
  engine: string;
};

function ReadonlyField({
  label,
  value,
  secret = false,
  revealSecret = false,
  fullWidth = false,
  monospace = false,
  placeholder = "Unavailable",
  onToggleSecret,
  onCopy,
  copyState,
}: {
  label: string;
  value: string | null | undefined;
  secret?: boolean;
  revealSecret?: boolean;
  fullWidth?: boolean;
  monospace?: boolean;
  placeholder?: string;
  onToggleSecret?: () => void;
  onCopy?: () => void;
  copyState?: CopyState;
}) {
  const normalizedValue =
    typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
  const displayedValue = normalizedValue
    ? secret && !revealSecret
      ? "•".repeat(Math.max(12, Math.min(normalizedValue.length, 18)))
      : normalizedValue
    : placeholder;
  const isPlaceholder = !normalizedValue;
  const valueTypography = isPlaceholder
    ? typography.bodySm
    : typography.bodyStrong;

  return (
    <div
      className="grid gap-2"
      style={{
        gridColumn: fullWidth ? "1 / -1" : undefined,
      }}
    >
      <div
        className="flex items-center gap-2"
        style={{
          minHeight: 88,
          padding: "14px 14px 13px 15px",
          borderRadius: borderRadius.xl,
          border: "1px solid var(--dashboard-border)",
          background:
            "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 98%, transparent) 100%)",
        }}
      >
        <div
          style={{
            width: "100%",
            minWidth: 0,
            display: "grid",
            gap: 8,
          }}
        >
          <span
            style={{
              ...typography.caption,
              color: "var(--dashboard-muted)",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
            }}
          >
            {label}
          </span>
          <div
            style={{
              ...valueTypography,
              minWidth: 0,
              wordBreak: monospace ? "break-all" : "break-word",
              whiteSpace: monospace ? "pre-wrap" : "normal",
              overflowWrap: "anywhere",
              fontFamily: monospace
                ? 'ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, "Liberation Mono", monospace'
                : valueTypography.fontFamily,
              fontSize: monospace ? 13 : 15,
              lineHeight: monospace ? 1.6 : 1.45,
              color: isPlaceholder
                ? "var(--dashboard-muted)"
                : "var(--dashboard-text)",
            }}
          >
            {displayedValue}
          </div>
        </div>
        {secret && onToggleSecret ? (
          <button
            type="button"
            onClick={onToggleSecret}
            className="inline-flex h-10 w-10 items-center justify-center border-0"
            style={{
              borderRadius: borderRadius.lg,
              background:
                "color-mix(in srgb, var(--dashboard-panel) 92%, transparent)",
              color: "var(--dashboard-muted)",
              cursor: "pointer",
              flexShrink: 0,
            }}
            aria-label={revealSecret ? "Hide password" : "Show password"}
            title={revealSecret ? "Hide password" : "Show password"}
          >
            {revealSecret ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        ) : null}
        {onCopy ? (
          <button
            type="button"
            onClick={onCopy}
            className="inline-flex h-10 w-10 items-center justify-center border-0"
            style={{
              borderRadius: borderRadius.lg,
              background:
                "color-mix(in srgb, var(--dashboard-panel) 92%, transparent)",
              color:
                copyState === "copied"
                  ? "var(--dashboard-accent)"
                  : "var(--dashboard-text)",
              cursor: "pointer",
              flexShrink: 0,
            }}
            aria-label={copyState === "copied" ? "Copied" : `Copy ${label}`}
            title={copyState === "copied" ? "Copied" : `Copy ${label}`}
          >
            <Copy size={15} />
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function ClusterDeploymentSuccessPageContent({
  clusterId,
}: {
  clusterId: string | null;
}) {
  const dispatch = useAppDispatch();
  const deployment = useAppSelector((state) =>
    clusterId ? selectClusterDeploymentById(state, clusterId) : null,
  );
  const deploymentLoading = useAppSelector((state) =>
    clusterId
      ? selectClusterDeploymentDetailLoadingById(state, clusterId)
      : false,
  );
  const deploymentError = useAppSelector((state) =>
    clusterId ? selectClusterDeploymentDetailErrorById(state, clusterId) : null,
  );
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const quickAccess = (() => {
    if (!clusterId || typeof window === "undefined") {
      return null;
    }

    const raw = window.sessionStorage.getItem(
      `a8s-dbcluster-success:${clusterId}`,
    );
    if (!raw) {
      return null;
    }

    try {
      const parsed = JSON.parse(raw) as Partial<QuickAccess>;

      return {
        projectName: parsed.projectName?.trim() || "",
        databaseName: parsed.databaseName?.trim() || "",
        username: parsed.username?.trim() || "",
        password: parsed.password || "",
        version: parsed.version?.trim() || "",
        engine: parsed.engine?.trim() || "",
      };
    } catch {
      return null;
    }
  })();

  useEffect(() => {
    if (!clusterId) {
      return;
    }

    void dispatch(loadClusterDeployment(clusterId));
  }, [clusterId, dispatch]);

  const loading =
    Boolean(clusterId) &&
    (deploymentLoading || (!deployment && !deploymentError));
  const error = !clusterId
    ? "Missing deployment id for the success page."
    : deploymentError;
  const projectSlug = deployment ? toProjectSlug(deployment.name) : null;
  const projectHref = deployment ? `/project/${projectSlug}` : "/dashboard";
  const consoleHref = projectSlug ? `/project/${projectSlug}/console` : null;
  const databaseLogoSrc = resolveDatabaseEngineLogoSrc(deployment?.engine);
  const clusterConnection = buildClusterConnectionArtifacts({
    cluster: deployment,
    databaseName: quickAccess?.databaseName,
    username: quickAccess?.username,
    password: quickAccess?.password,
    version: quickAccess?.version,
  });
  const handleCopy = async (
    field: string,
    value: string | null | undefined,
  ) => {
    if (!value) {
      return;
    }

    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => {
        setCopiedField((current) => (current === field ? null : current));
      }, 1600);
    } catch {
      // best effort
    }
  };

  return (
    <section
      className="grid w-full"
      style={{
        maxWidth: 920,
        margin: "0 auto",
        minHeight: "calc(100vh - 150px)",
        alignContent: "center",
        padding: "24px 0 40px",
      }}
    >
      {loading ? (
        <div className="grid w-full justify-items-center">
          <div
            className="grid justify-items-center gap-4 rounded-xl border border-(--dashboard-border)"
            style={{
              width: "min(100%, 460px)",
              padding: "28px 24px",
              textAlign: "center",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 88%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 98%, transparent) 100%)",
            }}
          >
            <span
              className="inline-flex items-center justify-center"
              style={{
                width: 56,
                height: 56,
                borderRadius: borderRadius.circle,
                background: "var(--dashboard-accent-soft)",
                color: "var(--dashboard-accent)",
              }}
            >
              <LoaderCircle size={24} className="animate-spin" />
            </span>

            <div className="grid gap-1.5">
              <h1
                style={{
                  ...typography.subtitle,
                  margin: 0,
                  color: "var(--dashboard-text)",
                  fontSize: "clamp(24px, 2.8vw, 30px)",
                }}
              >
                Opening success page
              </h1>
              <p
                style={{
                  ...typography.bodySm,
                  margin: 0,
                  color: "var(--dashboard-muted)",
                }}
              >
                Loading your deployment summary and next-step actions.
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {error ? (
        <div className="grid w-full justify-items-center">
          <div
            className="grid w-full gap-3 rounded-xl border border-(--dashboard-border)"
            style={{
              width: "min(100%, 560px)",
              padding: "22px 20px",
              textAlign: "center",
              background:
                "linear-gradient(180deg, color-mix(in srgb, #ef4444 10%, var(--dashboard-panel) 90%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 92%, transparent) 100%)",
            }}
          >
            <h2
              style={{
                ...typography.subtitle,
                margin: 0,
                color: "var(--dashboard-text)",
              }}
            >
              Could not load success page
            </h2>
            <p
              style={{
                ...typography.bodySm,
                margin: 0,
                color: "var(--dashboard-muted)",
              }}
            >
              {error}
            </p>
          </div>
        </div>
      ) : null}

      {!loading && !error && deployment ? (
        <article
          className="grid w-full gap-5 rounded-xl border border-(--dashboard-border)"
          style={{
            maxWidth: 760,
            margin: "0 auto",
            padding: "24px",
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-accent-soft) 12%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 90%, transparent) 20%, color-mix(in srgb, var(--dashboard-panel) 98%, transparent) 100%)",
            alignSelf: "center",
          }}
        >
          <div
            className="grid gap-4"
            style={{
              paddingBottom: 18,
              borderBottom: "1px solid var(--dashboard-border-soft)",
            }}
          >
            <div
              className="grid justify-items-center gap-4"
              style={{ textAlign: "center" }}
            >
              <span
                className="inline-flex items-center justify-center gap-2 rounded-(--radius-pill) border border-(--dashboard-border)"
                style={{
                  width: "fit-content",
                  minHeight: 34,
                  padding: "0 12px",
                  background:
                    "color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent)",
                  color: "var(--dashboard-accent)",
                  ...typography.caption,
                }}
              >
                <Check size={14} />
                Deployment ready
              </span>

              {databaseLogoSrc ? (
                <div
                  className="inline-flex items-center justify-center"
                  style={{
                    width: 58,
                    height: 58,
                    borderRadius: borderRadius.circle,
                    background:
                      "color-mix(in srgb, var(--dashboard-accent-soft) 40%, transparent)",
                    border:
                      "1px solid color-mix(in srgb, var(--dashboard-accent) 18%, var(--dashboard-border) 82%)",
                    overflow: "hidden",
                    flexShrink: 0,
                  }}
                >
                  <Image
                    src={databaseLogoSrc}
                    alt={`${normalizeDatabaseEngineLabel(deployment.engine)} logo`}
                    width={32}
                    height={32}
                    style={{
                      width: 32,
                      height: 32,
                      objectFit: "contain",
                    }}
                  />
                </div>
              ) : (
                <div
                  className="inline-flex items-center justify-center"
                  style={{
                    width: 58,
                    height: 58,
                    borderRadius: borderRadius.circle,
                    background: "var(--dashboard-accent-soft)",
                    color: "var(--dashboard-accent)",
                    flexShrink: 0,
                  }}
                >
                  <Check size={22} />
                </div>
              )}

              <div className="grid gap-1.5 justify-items-center">
                <h1
                  style={{
                    ...typography.subtitle,
                    margin: 0,
                    color: "var(--dashboard-text)",
                    fontSize: "clamp(28px, 3vw, 36px)",
                  }}
                >
                  Database cluster deployment successful
                </h1>
                <p
                  style={{
                    ...typography.body,
                    margin: 0,
                    color: "var(--dashboard-muted)",
                    maxWidth: 560,
                  }}
                >
                  The cluster is ready. Open the project details page for the
                  full workspace view, or jump into the cluster console for the
                  live runtime surface.
                </p>
                <div className="flex flex-wrap justify-center gap-2 pt-1">
                  {[
                    deployment.name,
                    normalizeDatabaseEngineLabel(deployment.engine),
                    quickAccess?.version
                      ? `Version ${quickAccess.version}`
                      : deployment.environment,
                  ].map((item) => (
                    <span
                      key={item}
                      className="inline-flex min-h-8 items-center justify-center"
                      style={{
                        padding: "0 10px",
                        borderRadius: borderRadius.pill,
                        border: "1px solid var(--dashboard-border)",
                        background:
                          "color-mix(in srgb, var(--dashboard-panel) 90%, transparent)",
                        color: "var(--dashboard-text)",
                        ...typography.caption,
                      }}
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-4">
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
                consoleHref={consoleHref}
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

                <div className="grid gap-3 sm:grid-cols-2">
                  <ReadonlyField
                    label="Cluster name"
                    value={deployment.name}
                    onCopy={() => handleCopy("cluster-name", deployment.name)}
                    copyState={
                      copiedField === "cluster-name" ? "copied" : "idle"
                    }
                  />
                  <ReadonlyField
                    label="Engine"
                    value={normalizeDatabaseEngineLabel(deployment.engine)}
                    onCopy={() =>
                      handleCopy(
                        "engine",
                        normalizeDatabaseEngineLabel(deployment.engine),
                      )
                    }
                    copyState={copiedField === "engine" ? "copied" : "idle"}
                  />
                  <ReadonlyField
                    label="Namespace"
                    value={deployment.namespace}
                    fullWidth
                    monospace
                    onCopy={() => handleCopy("namespace", deployment.namespace)}
                    copyState={copiedField === "namespace" ? "copied" : "idle"}
                  />
                  <ReadonlyField
                    label="Release name"
                    value={deployment.releaseName}
                    monospace
                    onCopy={() =>
                      handleCopy("release-name", deployment.releaseName)
                    }
                    copyState={
                      copiedField === "release-name" ? "copied" : "idle"
                    }
                  />
                  <ReadonlyField
                    label="Environment"
                    value={deployment.environment}
                    onCopy={() =>
                      handleCopy("environment", deployment.environment)
                    }
                    copyState={
                      copiedField === "environment" ? "copied" : "idle"
                    }
                  />
                  <ReadonlyField
                    label="Target cluster"
                    value={deployment.targetClusterName}
                    monospace
                    onCopy={() =>
                      handleCopy("target-cluster", deployment.targetClusterName)
                    }
                    copyState={
                      copiedField === "target-cluster" ? "copied" : "idle"
                    }
                  />
                </div>
              </article>
            </div>

            <div className="flex justify-end gap-2 flex-wrap pt-1">
              <Link
                href={projectHref}
                className="inline-flex min-h-12 items-center justify-center gap-2 no-underline"
                style={{
                  padding: "0 18px",
                  borderRadius: borderRadius.lg,
                  border: "1px solid var(--dashboard-border)",
                  color: "var(--dashboard-text)",
                  background:
                    "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent) 100%)",
                  ...typography.button,
                  fontWeight: 700,
                }}
              >
                <FolderKanban size={16} />
                View Details
              </Link>

              {consoleHref ? (
                <Link
                  href={consoleHref}
                  className="inline-flex min-h-12 items-center justify-center gap-2 no-underline"
                  style={{
                    padding: "0 18px",
                    borderRadius: borderRadius.lg,
                    color: "#fff7ed",
                    backgroundImage:
                      "linear-gradient(135deg, var(--primary), var(--secondary))",
                    boxShadow: "0 12px 24px rgb(255 106 24 / 0.18)",
                    ...typography.button,
                    fontWeight: 700,
                  }}
                >
                  <Server size={16} />
                  Open Console
                </Link>
              ) : null}
            </div>
          </div>
        </article>
      ) : null}
    </section>
  );
}
