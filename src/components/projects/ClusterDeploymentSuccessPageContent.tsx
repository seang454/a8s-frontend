"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  FolderKanban,
  LoaderCircle,
  Server,
} from "lucide-react";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import { fetchClusterConsoleCredentials } from "@/lib/cluster-console-client";
import { DatabaseInternetAccessCard } from "@/components/projects/DatabaseInternetAccessCard";
import { DATABASE_CONSOLE_READY } from "@/lib/single-database";
import { buildClusterConnectionArtifacts } from "@/lib/cluster-connection-profile";
import { buildDatabaseConnectionProfile } from "@/lib/database-connection-profile";
import {
  normalizeDatabaseEngineLabel,
  resolveDatabaseEngineLogoSrc,
} from "@/lib/database-deployment-ui";
import {
  selectClusterDeploymentById,
  selectClusterDeploymentDetailErrorById,
  selectClusterDeploymentDetailLoadingById,
} from "@/store/selectors/cluster-deployments-selectors";
import { loadClusterDeployment } from "@/store/slices/cluster-deployments-slice";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import type { DatabaseDeploymentCredentialsRecord } from "@/types/database-deployment";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

type CopyState = "idle" | "copied";

type QuickAccess = {
  projectName: string;
  databaseName: string;
  username: string;
  password: string;
  version: string;
  engine: string;
  cloneFromBackup?: boolean;
};

function connectionFieldLabels(engine: string | null | undefined) {
  switch ((engine || "").toLowerCase()) {
    case "postgresql":
      return { database: "Bootstrap database", username: "Bootstrap owner" };
    case "mysql":
      return { database: "Database name", username: "Username" };
    case "mongodb":
      return { database: "Database name", username: "Admin username" };
    case "redis":
      return { database: "Database index", username: "ACL username" };
    case "cassandra":
      return { database: "Keyspace name", username: "Role name" };
    default:
      return { database: "Database", username: "Username" };
  }
}

function defaultUsernameForEngine(engine: string | null | undefined) {
  switch ((engine || "").toLowerCase()) {
    case "postgresql":
      return "app_postgres";
    case "mongodb":
      return "databaseAdmin";
    case "mysql":
      return "appuser";
    case "redis":
      return "default";
    case "cassandra":
      return "cassandra";
    default:
      return "app_user";
  }
}

function defaultDatabaseForEngine(engine: string | null | undefined) {
  switch ((engine || "").toLowerCase()) {
    case "redis":
      return "0";
    case "cassandra":
      return "app_keyspace";
    default:
      return "appdb";
  }
}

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
  actionIcon,
  onAction,
  actionLabel,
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
  actionIcon?: React.ReactNode;
  onAction?: () => void;
  actionLabel?: string;
}) {
  const { t } = useDashboardI18n();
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
        className="a8s-glass-subcard flex items-center gap-2 rounded-xl"
        style={{
          minHeight: 88,
          padding: "14px 14px 13px 15px",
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
              letterSpacing: 0,
            }}
          >
            {t(label)}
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
            className="a8s-glass-tray inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors"
            style={{
              color: "var(--dashboard-muted)",
              cursor: "pointer",
              flexShrink: 0,
            }}
            aria-label={revealSecret ? t("Hide password") : t("Show password")}
            title={revealSecret ? t("Hide password") : t("Show password")}
          >
            {revealSecret ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        ) : null}
        {onCopy ? (
          <button
            type="button"
            onClick={onCopy}
            className="a8s-glass-tray inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors"
            style={{
              color:
                copyState === "copied"
                  ? "#10b981"
                  : "var(--dashboard-text)",
              cursor: "pointer",
              flexShrink: 0,
            }}
            aria-label={copyState === "copied" ? t("Copied") : t("Copy {0}", [label])}
            title={copyState === "copied" ? t("Copied") : t("Copy {0}", [label])}
          >
            <Copy size={15} />
          </button>
        ) : null}
        {onAction && actionIcon ? (
          <button
            type="button"
            onClick={onAction}
            className="a8s-glass-tray inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors"
            style={{
              color: "#10b981",
              cursor: "pointer",
              flexShrink: 0,
            }}
            aria-label={t(actionLabel) || t("Action")}
            title={t(actionLabel) || t("Action")}
          >
            {actionIcon}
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
  const { t } = useDashboardI18n();
  const dispatch = useAppDispatch();
  const router = useRouter();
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
  
  const [mounted, setMounted] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [revealPassword, setRevealPassword] = useState(false);
  const [clusterCredentials, setClusterCredentials] =
    useState<DatabaseDeploymentCredentialsRecord | null>(null);
  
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
        cloneFromBackup: parsed.cloneFromBackup === true,
      };
    } catch {
      return null;
    }
  })();

  useEffect(() => {
    queueMicrotask(() => setMounted(true));
    if (!clusterId && typeof window !== "undefined") {
      const lastCloneId = window.sessionStorage.getItem("a8s-dbcluster-last-clone-id");
      if (lastCloneId) {
        router.replace(
          `/project/new/success?architecture=dbcluster&clusterId=${encodeURIComponent(lastCloneId)}`,
        );
      }
    }

    if (!clusterId) {
      return;
    }

    void dispatch(loadClusterDeployment(clusterId));
  }, [clusterId, dispatch, router]);

  useEffect(() => {
    const resolvedNamespace = deployment?.namespace?.trim() || "";
    if (!clusterId || resolvedNamespace.length === 0) {
      return;
    }
    const resolvedClusterId = clusterId;

    let cancelled = false;

    async function loadCredentials() {
      const result = await fetchClusterConsoleCredentials(
        resolvedNamespace,
        resolvedClusterId,
      );
      if (cancelled || !result.ok || !result.data) {
        return;
      }
      setClusterCredentials(result.data);
    }

    void loadCredentials();

    return () => {
      cancelled = true;
    };
  }, [clusterId, deployment?.namespace]);

  const loading =
    Boolean(clusterId) &&
    (deploymentLoading || (!deployment && !deploymentError));
  
  const error = !clusterId
    ? "Missing cluster id for the success page."
    : deploymentError;
    
  const resolvedClusterId = deployment?.clusterId || clusterId;
  const projectHref = resolvedClusterId
    ? `/project/${encodeURIComponent(resolvedClusterId)}?kind=dbcluster`
    : "/dashboard";
  const consoleHref = resolvedClusterId && DATABASE_CONSOLE_READY
    ? `/project/${encodeURIComponent(resolvedClusterId)}/console?kind=dbcluster`
    : null;
  const resolvedEngine = deployment?.engine || quickAccess?.engine;
  const accessLabels = connectionFieldLabels(resolvedEngine);
  const databaseLogoSrc = resolveDatabaseEngineLogoSrc(resolvedEngine);
  const passwordValue = clusterCredentials?.password || quickAccess?.password || null;
  const usernameValue =
    clusterCredentials?.username ||
    deployment?.username ||
    quickAccess?.username ||
    defaultUsernameForEngine(resolvedEngine);
  const databaseValue =
    clusterCredentials?.databaseName ||
    deployment?.databaseName ||
    quickAccess?.databaseName ||
    defaultDatabaseForEngine(resolvedEngine);
  // An address on the shared public port has its own box below.
  const deploymentHostnames =
    (deployment?.publicPort ? [] : deployment?.publicHostnames)
      ?.map((hostname) => hostname.trim())
      .filter((hostname) => hostname.length > 0) ?? [];
  const hostnamesValue =
    deploymentHostnames.length > 0
      ? deploymentHostnames.join("\n")
      : deployment?.serviceHost || null;
  const connectionProfile = buildDatabaseConnectionProfile({
    engine: resolvedEngine,
    databaseName: databaseValue,
    username: usernameValue,
    serviceHost: clusterCredentials?.serviceHost || deployment?.serviceHost || deploymentHostnames[0] || null,
    serviceHosts: deploymentHostnames,
    servicePort: clusterCredentials?.servicePort || deployment?.servicePort || null,
    connectionTlsEnabled:
      clusterCredentials?.connectionTlsEnabled ?? Boolean(deployment?.tlsEnabled),
    connectionServiceName: clusterCredentials?.connectionServiceName || null,
  });
  const versionBadge = quickAccess?.version || deployment?.version;
  const readyPods =
    typeof deployment?.readyPods === "number" ? deployment.readyPods : null;
  const totalPods =
    typeof deployment?.totalPods === "number" ? deployment.totalPods : null;
  const podsReady =
    readyPods != null &&
    totalPods != null &&
    totalPods > 0 &&
    readyPods >= totalPods;
  const isCloneSuccessPage = quickAccess?.cloneFromBackup === true;
  const deploymentReady =
    deployment?.status === "DEPLOYED" || (!isCloneSuccessPage && podsReady);
  const deploymentPending =
    Boolean(clusterId) &&
    deployment?.status != null &&
    !deploymentReady;
  const cloneRestorePending =
    deploymentPending && isCloneSuccessPage;
  const deploymentStartupPending = deploymentPending && !cloneRestorePending;
  const waitsForAddress = deployment?.publicReady === false;

  useEffect(() => {
    if (!clusterId || !(deploymentPending || waitsForAddress)) {
      return;
    }

    const intervalId = window.setInterval(() => {
      void dispatch(loadClusterDeployment(clusterId, { force: true }));
    }, 5000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [clusterId, deploymentPending, waitsForAddress, dispatch]);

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

  const handleDownloadSSL = async () => {
    const namespace = deployment?.namespace;
    const certificateClusterId = deployment?.clusterId || clusterId;
    if (!namespace || !certificateClusterId) {
      window.alert("Cluster namespace is not ready yet. Please wait for the cluster details to load and try again.");
      return;
    }

    const response = await fetch(
      `/api/cluster-deployments/${encodeURIComponent(namespace)}/${encodeURIComponent(certificateClusterId)}/certificate`,
      {
        method: "GET",
        cache: "no-store",
      },
    );

    if (!response.ok) {
      const payload = await response.json().catch(() => null);
      const message =
        payload &&
        typeof payload === "object" &&
        "message" in payload &&
        typeof payload.message === "string"
          ? payload.message
          : "Could not download the database CA certificate.";
      window.alert(message);
      return;
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${quickAccess?.projectName || deployment?.name || "cluster"}-ca.crt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };


  if (!mounted) {
    return null;
  }

  // Fast bypass: if we have the data, don't show the opening screen
  const showOpeningScreen = loading && !quickAccess && !deployment;

  if (showOpeningScreen) {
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
        <div className="grid w-full justify-items-center">
          <div
            className="a8s-glass-card grid justify-items-center gap-4 rounded-2xl"
            style={{
              width: "min(100%, 460px)",
              padding: "28px 24px",
              textAlign: "center",
            }}
          >
            <span
              className="inline-flex items-center justify-center"
              style={{
                width: 56,
                height: 56,
                borderRadius: borderRadius.circle,
                background: "color-mix(in srgb, #10b981 12%, transparent)",
                color: "#10b981",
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
                {t("Opening success page")}
              </h1>
              <p
                style={{
                  ...typography.bodySm,
                  margin: 0,
                  color: "var(--dashboard-muted)",
                }}
              >
                {t("Loading your deployment summary and next-step actions.")}
              </p>
            </div>
          </div>
        </div>
      </section>
    );
  }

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
      {error && !deployment && !quickAccess ? (
        <div className="grid w-full justify-items-center">
          <div
            className="a8s-glass-card grid w-full gap-3 rounded-2xl ring-1 ring-rose-500/25"
            style={{
              width: "min(100%, 560px)",
              padding: "22px 20px",
              textAlign: "center",
            }}
          >
            <h2
              style={{
                ...typography.subtitle,
                margin: 0,
                color: "var(--dashboard-text)",
              }}
            >
              {t("Could not load success page")}
            </h2>
            <p
              style={{
                ...typography.bodySm,
                margin: 0,
                color: "var(--dashboard-muted)",
              }}
            >
              {t(error)}
            </p>
          </div>
        </div>
      ) : (
        <article
          className="a8s-glass-card grid w-full gap-6 rounded-2xl"
          style={{
            maxWidth: 760,
            margin: "0 auto",
            padding: "32px",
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
                className="a8s-glass-tray inline-flex items-center justify-center gap-2 rounded-xl"
                style={{
                  width: "fit-content",
                  minHeight: 34,
                  padding: "0 12px",
                  color: "#10b981",
                  ...typography.caption,
                }}
              >
                {deploymentPending ? (
                  <LoaderCircle size={14} className="animate-spin" />
                ) : (
                  <Check size={14} />
                )}
                {deploymentPending
                  ? cloneRestorePending
                    ? t("Restore in progress")
                    : t("Deployment in progress")
                  : t("Deployment ready")}
              </span>

              {databaseLogoSrc ? (
                <div
                  className="inline-flex items-center justify-center"
                  style={{
                    width: 58,
                    height: 58,
                    borderRadius: borderRadius.circle,
                    background:
                      "color-mix(in srgb, color-mix(in srgb, #10b981 12%, transparent) 40%, transparent)",
                    border:
                      "1px solid color-mix(in srgb, #10b981 18%, var(--dashboard-border) 82%)",
                    overflow: "hidden",
                    flexShrink: 0,
                  }}
                >
                  <Image
                    src={databaseLogoSrc}
                    alt={`${normalizeDatabaseEngineLabel(deployment?.engine || quickAccess?.engine)} logo`}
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
                    background: "color-mix(in srgb, #10b981 12%, transparent)",
                    color: "#10b981",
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
                  {quickAccess?.projectName || deployment?.name || "Database cluster"}{" "}
                  {cloneRestorePending
                    ? t("is still restoring")
                    : deploymentStartupPending
                      ? t("is still starting")
                      : t("deployment successful")}
                </h1>
                <p
                  style={{
                    ...typography.body,
                    margin: 0,
                    color: "var(--dashboard-muted)",
                    maxWidth: 560,
                  }}
                >
                  {cloneRestorePending
                    ? t(deployment?.statusMessage) || t("The new cluster is online, but the backup restore is still running. Wait until restore completes before opening the console.")
                    : deploymentStartupPending
                      ? t(deployment?.statusMessage) || t("Database resource exists but is not ready yet.")
                    : t("The cluster is ready. Use the quick login values below, or open the full details page if you need more connection information.")}
                </p>
                <div className="flex flex-wrap justify-center gap-2 pt-1">
                  {[
                    quickAccess?.projectName || deployment?.name,
                    normalizeDatabaseEngineLabel(resolvedEngine),
                    versionBadge
                      ? `Version ${versionBadge}`
                      : deployment?.environment,
                  ].filter(Boolean).map((item) => (
                    <span
                      key={item as string}
                      className="a8s-glass-tray inline-flex min-h-8 items-center justify-center rounded-full"
                      style={{
                        padding: "0 10px",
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

          <div className="grid gap-6">
            <div className="grid gap-1.5 relative">
               {loading && !deployment ? (
                <div
                  className="absolute inset-0 flex items-center justify-center z-10 rounded-xl"
                  style={{
                    background: "color-mix(in srgb, var(--app-background) 62%, transparent)",
                  }}
                >
                  <div className="a8s-glass-elevated flex items-center gap-3 px-4 py-2 rounded-xl">
                    <LoaderCircle size={16} className="animate-spin text-(--dashboard-accent)" />
                    <span className="type-caption weight-bold text-(--dashboard-muted-strong) letter-spacing-widest">
                      {t("Updating Details")}
                    </span>
                  </div>
                </div>
              ) : null}
              <h3
                className="type-caption weight-bold text-(--dashboard-muted-strong) letter-spacing-widest"
                style={{ fontSize: 14 }}
              >
                {t("Access Details")}
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <ReadonlyField
                  label={accessLabels.database}
                  value={databaseValue}
                  onCopy={() => handleCopy("database", databaseValue)}
                  copyState={copiedField === "database" ? "copied" : "idle"}
                />
                <ReadonlyField
                  label={accessLabels.username}
                  value={usernameValue}
                  onCopy={() => handleCopy("username", usernameValue)}
                  copyState={copiedField === "username" ? "copied" : "idle"}
                />
                <ReadonlyField
                  label={t("Password")}
                  value={passwordValue}
                  secret
                  revealSecret={revealPassword}
                  onToggleSecret={() => setRevealPassword((current) => !current)}
                  onCopy={() => handleCopy("password", passwordValue)}
                  copyState={copiedField === "password" ? "copied" : "idle"}
                />
                <ReadonlyField
                  label={deploymentHostnames.length > 1 ? "Hostnames" : "Hostname"}
                  value={hostnamesValue}
                  fullWidth
                  monospace
                  onCopy={() => handleCopy("host", hostnamesValue)}
                  copyState={copiedField === "host" ? "copied" : "idle"}
                  placeholder={t("Service pending...")}
                />
                <ReadonlyField
                  label="Port"
                  value={deployment?.servicePort != null ? String(deployment.servicePort) : null}
                  onCopy={() => handleCopy("port", deployment?.servicePort != null ? String(deployment.servicePort) : null)}
                  copyState={copiedField === "port" ? "copied" : "idle"}
                  placeholder="15432"
                  fullWidth
                />

                {connectionProfile.connectionFields.map((field) => (
                  <ReadonlyField
                    key={field.id}
                    label={field.label}
                    value={field.value}
                    fullWidth
                    monospace={field.monospace}
                    onCopy={() => handleCopy(field.id, field.value)}
                    copyState={copiedField === field.id ? "copied" : "idle"}
                  />
                ))}

                <ReadonlyField
                  label="SSL mode"
                  value={
                    deployment?.tlsEnabled
                      ? "verify-ca (use downloaded CA)"
                      : "disable"
                  }
                  onCopy={() =>
                    handleCopy(
                      "sslMode",
                      deployment?.tlsEnabled ? "verify-ca" : "disable",
                    )
                  }
                  copyState={copiedField === "sslMode" ? "copied" : "idle"}
                  fullWidth
                />

                {deployment?.tlsEnabled ? (
                  <ReadonlyField
                    label="SSL Certificate"
                    value="CA Root Certificate (TLS)"
                    onAction={handleDownloadSSL}
                    actionIcon={<Download size={15} />}
                    actionLabel={t("Download Certificate")}
                    fullWidth
                  />
                ) : null}
              </div>
              {deployment ? (
                <div className="grid pt-3">
                  <DatabaseInternetAccessCard
                    deployment={buildClusterConnectionArtifacts({ cluster: deployment }).deployment}
                  />
                </div>
              ) : null}
            </div>

            <div className="flex justify-end gap-2 flex-wrap pt-1">
              <Link
                href={projectHref}
                className="a8s-btn-glass min-h-9 px-[18px] no-underline"
                style={{
                  ...typography.button,
                  fontWeight: 600,
                }}
              >
                <FolderKanban size={16} />
                {t("View Details")}
              </Link>

              {consoleHref ? (
                <Link
                  href={consoleHref}
                  className="a8s-btn-primary min-h-9 px-[18px] no-underline"
                  style={{
                    ...typography.button,
                    fontWeight: 600,
                  }}
                >
                  <Server size={16} />
                  {t("Open Console")}
                </Link>
              ) : null}
            </div>
          </div>
        </article>
      )}
    </section>
  );
}
