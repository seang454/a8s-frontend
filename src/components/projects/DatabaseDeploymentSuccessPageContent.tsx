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
  ShieldCheck,
} from "lucide-react";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import {
  normalizeDatabaseEngineLabel,
  resolveDatabaseEngineLogoSrc,
  toProjectSlug,
} from "@/lib/database-deployment-ui";
import { buildDatabaseConnectionProfile } from "@/lib/database-connection-profile";
import {
  selectDatabaseDeploymentById,
  selectDatabaseDeploymentCredentials,
  selectDatabaseDeploymentCredentialsError,
  selectDatabaseDeploymentCredentialsLoading,
  selectDatabaseDeploymentDetailError,
  selectDatabaseDeploymentDetailLoading,
} from "@/store/selectors/database-deployments-selectors";
import {
  loadDatabaseDeployment,
  loadDatabaseDeploymentCredentials,
} from "@/store/slices/database-deployments-slice";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { DatabaseInternetAccessCard } from "@/components/projects/DatabaseInternetAccessCard";
import { SINGLE_DATABASE_TOOLS_READY } from "@/lib/single-database";

type CopyState = "idle" | "copied";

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
      </div>
    </div>
  );
}

export function DatabaseDeploymentSuccessPageContent({
  deploymentId,
}: {
  deploymentId: string | null;
}) {
  const { t } = useDashboardI18n();
  const dispatch = useAppDispatch();
  const deployment = useAppSelector((state) =>
    deploymentId ? selectDatabaseDeploymentById(state, deploymentId) : null,
  );
  const deploymentLoading = useAppSelector((state) =>
    deploymentId
      ? selectDatabaseDeploymentDetailLoading(state, deploymentId)
      : false,
  );
  const deploymentError = useAppSelector((state) =>
    deploymentId
      ? selectDatabaseDeploymentDetailError(state, deploymentId)
      : null,
  );
  const credentials = useAppSelector((state) =>
    deploymentId
      ? selectDatabaseDeploymentCredentials(state, deploymentId)
      : null,
  );
  const credentialsLoading = useAppSelector((state) =>
    deploymentId
      ? selectDatabaseDeploymentCredentialsLoading(state, deploymentId)
      : false,
  );
  const credentialsError = useAppSelector((state) =>
    deploymentId
      ? selectDatabaseDeploymentCredentialsError(state, deploymentId)
      : null,
  );
  const [revealPassword, setRevealPassword] = useState(true);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [oneTimePassword, ] = useState<string | null>(() => {
    if (!deploymentId || typeof window === "undefined") {
      return null;
    }

    const storageKey = `a8s-singledb-success:${deploymentId}`;
    const rawPayload = window.sessionStorage.getItem(storageKey);
    if (!rawPayload) {
      return null;
    }

    try {
      const parsed = JSON.parse(rawPayload) as { password?: unknown };
      return typeof parsed.password === "string" && parsed.password.length > 0
        ? parsed.password
        : null;
    } catch {
      return null;
    } finally {
      window.sessionStorage.removeItem(storageKey);
    }
  });

  useEffect(() => {
    if (!deploymentId) {
      return;
    }

    void dispatch(loadDatabaseDeployment(deploymentId, { force: true }));
    if (SINGLE_DATABASE_TOOLS_READY) {
      void dispatch(loadDatabaseDeploymentCredentials(deploymentId));
    }
  }, [deploymentId, dispatch]);

  // The certificate of a public address comes a little later than the database itself.
  const waitsForAddress = deployment?.publicReady === false;
  useEffect(() => {
    if (!deploymentId || !waitsForAddress) {
      return;
    }
    const intervalId = window.setInterval(() => {
      void dispatch(loadDatabaseDeployment(deploymentId, { force: true }));
    }, 10_000);
    return () => window.clearInterval(intervalId);
  }, [deploymentId, waitsForAddress, dispatch]);

  const loading =
    Boolean(deploymentId) &&
    (deploymentLoading || (!deployment && !deploymentError));

  const error = !deploymentId
    ? "Missing deployment id for the success page."
    : deploymentError;

  const projectHref = deployment
    ? `/project/${toProjectSlug(deployment.projectName)}`
    : "/dashboard";
  const databaseLogoSrc = resolveDatabaseEngineLogoSrc(deployment?.engine);
  const connectionProfile = deployment
    ? buildDatabaseConnectionProfile({
        engine: credentials?.engine || deployment.engine,
        databaseName: credentials?.databaseName || deployment.databaseName,
        username: credentials?.username || deployment.username,
        serviceHost: credentials?.serviceHost || deployment.serviceHost,
        servicePort: credentials?.servicePort || deployment.servicePort,
        connectionTlsEnabled:
          credentials?.connectionTlsEnabled ?? deployment.connectionTlsEnabled,
        connectionServiceName:
          credentials?.connectionServiceName ||
          deployment.connectionServiceName,
      })
    : null;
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
                {t("Loading your deployment details and connection credentials.")}
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {error ? (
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
      ) : null}

      {!loading && !error && deployment ? (
        <article
          className="a8s-glass-card grid w-full gap-5 rounded-2xl"
          style={{
            maxWidth: 760,
            margin: "0 auto",
            padding: "24px",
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
                <Check size={14} />
                {t("Deployment ready")}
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
                  {t("Database deployment successful")}
                </h1>
                <p
                  style={{
                    ...typography.body,
                    margin: 0,
                    color: "var(--dashboard-muted)",
                    maxWidth: 560,
                  }}
                >
                  {t("The database is ready. Use the quick login values below, or open the full details page if you need more connection information.")}
                </p>
                <div className="flex flex-wrap justify-center gap-2 pt-1">
                  {[
                    deployment.projectName,
                    normalizeDatabaseEngineLabel(deployment.engine),
                    `Version ${deployment.version}`,
                  ].map((item) => (
                    <span
                      key={item}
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

          <div className="grid gap-4 relative">
            {credentialsLoading ? (
              <div
                className="absolute inset-0 flex items-center justify-center z-10 rounded-xl"
                style={{
                  background:
                    "color-mix(in srgb, var(--app-background) 62%, transparent)",
                }}
              >
                <div className="a8s-glass-elevated flex items-center gap-3 px-4 py-2 rounded-xl">
                  <LoaderCircle
                    size={16}
                    className="animate-spin text-(--dashboard-accent)"
                  />
                  <span className="type-caption weight-bold text-(--dashboard-muted-strong) letter-spacing-widest">
                    {t("Updating Credentials")}
                  </span>
                </div>
              </div>
            ) : null}
            <div
              className="a8s-glass-subcard flex items-start gap-3 rounded-xl ring-1 ring-amber-500/35"
              style={{
                gridColumn: "1 / -1",
                padding: "14px 15px",
              }}
            >
              <span
                className="inline-flex shrink-0 items-center justify-center"
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: borderRadius.circle,
                  color: "var(--dashboard-warning, #f59e0b)",
                  background:
                    "color-mix(in srgb, var(--dashboard-warning, #f59e0b) 14%, transparent)",
                }}
              >
                <ShieldCheck size={17} />
              </span>
              <div className="grid gap-1">
                <p
                  className="m-0"
                  style={{
                    ...typography.bodyStrong,
                    color: "var(--dashboard-text)",
                  }}
                >
                  {t("Copy this password now. You will not be able to see it again.")}
                </p>
                <p
                  className="m-0"
                  style={{
                    ...typography.bodySm,
                    color: "var(--dashboard-muted)",
                  }}
                >
                  {t("A8S does not show it again after you leave this page.")}
                </p>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <ReadonlyField
                label={t("Username")}
                value={credentials?.username || deployment.username}
                onCopy={() =>
                  handleCopy(
                    "username",
                    credentials?.username || deployment.username,
                  )
                }
                copyState={copiedField === "username" ? "copied" : "idle"}
              />

              <ReadonlyField
                label={t("Password")}
                value={oneTimePassword}
                secret
                revealSecret={revealPassword}
                placeholder={t("Unavailable after leaving success page")}
                onToggleSecret={
                  oneTimePassword
                    ? () => setRevealPassword((current) => !current)
                    : undefined
                }
                onCopy={
                  oneTimePassword
                    ? () => handleCopy("password", oneTimePassword)
                    : undefined
                }
                copyState={copiedField === "password" ? "copied" : "idle"}
              />

              <ReadonlyField
                label="Hostname"
                value={credentials?.serviceHost || deployment.serviceHost}
                fullWidth
                onCopy={() =>
                  handleCopy(
                    "host",
                    credentials?.serviceHost || deployment.serviceHost,
                  )
                }
                copyState={copiedField === "host" ? "copied" : "idle"}
                monospace
                placeholder={t("Pending")}
              />

              <ReadonlyField
                label="Port"
                value={
                  credentials?.servicePort != null
                    ? String(credentials.servicePort)
                    : deployment.servicePort != null
                      ? String(deployment.servicePort)
                      : null
                }
                onCopy={() =>
                  handleCopy(
                    "port",
                    credentials?.servicePort != null
                      ? String(credentials.servicePort)
                      : deployment.servicePort != null
                        ? String(deployment.servicePort)
                        : null,
                  )
                }
                copyState={copiedField === "port" ? "copied" : "idle"}
                placeholder={t("Pending")}
              />

              {connectionProfile?.primaryField ? (
                <ReadonlyField
                  label={connectionProfile.primaryField.label}
                  value={connectionProfile.primaryField.value}
                  onCopy={() =>
                    handleCopy(
                      connectionProfile.primaryField?.id || "primary",
                      connectionProfile.primaryField?.value,
                    )
                  }
                  copyState={
                    copiedField === connectionProfile.primaryField.id
                      ? "copied"
                      : "idle"
                  }
                />
              ) : null}

              {connectionProfile?.connectionFields
                .filter((field) => field.id !== "redisClusterUri")
                .map((field) => (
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
            </div>

            <DatabaseInternetAccessCard deployment={deployment} />

            {credentialsError ? (
              <div
                className="a8s-glass-subcard grid gap-2 rounded-xl ring-1 ring-rose-500/25"
                style={{
                  padding: "14px 16px",
                }}
              >
                <span
                  style={{
                    ...typography.bodyStrong,
                    color: "var(--dashboard-text)",
                  }}
                >
                  {t("Could not load full login credentials")}
                </span>
                <p
                  style={{
                    ...typography.bodySm,
                    margin: 0,
                    color: "var(--dashboard-muted)",
                  }}
                >
                  {t(credentialsError)}
                </p>
              </div>
            ) : null}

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

              {deploymentId && SINGLE_DATABASE_TOOLS_READY ? (
                <Link
                  href={`/database-deployments/${deploymentId}/console`}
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
      ) : null}
    </section>
  );
}
