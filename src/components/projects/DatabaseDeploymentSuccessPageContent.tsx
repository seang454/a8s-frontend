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

export function DatabaseDeploymentSuccessPageContent({
  deploymentId,
}: {
  deploymentId: string | null;
}) {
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

    void dispatch(loadDatabaseDeployment(deploymentId));
    void dispatch(loadDatabaseDeploymentCredentials(deploymentId));
  }, [deploymentId, dispatch]);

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
        serviceHosts: deployment.publicHostnames,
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
                Loading your deployment details and connection credentials.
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
                  Database deployment successful
                </h1>
                <p
                  style={{
                    ...typography.body,
                    margin: 0,
                    color: "var(--dashboard-muted)",
                    maxWidth: 560,
                  }}
                >
                  The database is ready. Use the quick login values below, or
                  open the full details page if you need more connection
                  information.
                </p>
                <div className="flex flex-wrap justify-center gap-2 pt-1">
                  {[
                    deployment.projectName,
                    normalizeDatabaseEngineLabel(deployment.engine),
                    `Version ${deployment.version}`,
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

          <div className="grid gap-4 relative">
            {credentialsLoading ? (
              <div
                className="absolute inset-0 flex items-center justify-center z-10"
                style={{
                  background:
                    "color-mix(in srgb, var(--dashboard-panel) 40%, transparent)",
                  backdropFilter: "blur(2px)",
                  borderRadius: borderRadius.xl,
                }}
              >
                <div className="flex items-center gap-3 px-4 py-2 rounded-full border border-(--dashboard-border) bg-(--dashboard-panel) shadow-lg">
                  <LoaderCircle
                    size={16}
                    className="animate-spin text-(--dashboard-accent)"
                  />
                  <span className="type-caption weight-bold text-(--dashboard-muted-strong) uppercase letter-spacing-widest">
                    Updating Credentials
                  </span>
                </div>
              </div>
            ) : null}
            <div
              className="flex items-start gap-3"
              style={{
                gridColumn: "1 / -1",
                padding: "14px 15px",
                borderRadius: borderRadius.xl,
                border:
                  "1px solid color-mix(in srgb, var(--dashboard-warning, #f59e0b) 40%, var(--dashboard-border))",
                background:
                  "color-mix(in srgb, var(--dashboard-warning, #f59e0b) 10%, var(--dashboard-panel))",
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
                  Copy this password now. You will not be able to see it again.
                </p>
                <p
                  className="m-0"
                  style={{
                    ...typography.bodySm,
                    color: "var(--dashboard-muted)",
                  }}
                >
                  After you leave this page, the dashboard can only verify or
                  rotate the password.
                </p>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <ReadonlyField
                label="Username"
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
                label="Password"
                value={oneTimePassword}
                secret
                revealSecret={revealPassword}
                placeholder="Unavailable after leaving success page"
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
                placeholder="Pending"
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
                placeholder="Pending"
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

              {connectionProfile?.connectionFields.map((field) => (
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

            {credentialsError ? (
              <div
                className="grid gap-2 rounded-xl border border-(--dashboard-border)"
                style={{
                  padding: "14px 16px",
                  background:
                    "linear-gradient(180deg, color-mix(in srgb, #ef4444 8%, var(--dashboard-panel) 92%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 92%, transparent) 100%)",
                }}
              >
                <span
                  style={{
                    ...typography.bodyStrong,
                    color: "var(--dashboard-text)",
                  }}
                >
                  Could not load full login credentials
                </span>
                <p
                  style={{
                    ...typography.bodySm,
                    margin: 0,
                    color: "var(--dashboard-muted)",
                  }}
                >
                  {credentialsError}
                </p>
              </div>
            ) : null}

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

              {deploymentId ? (
                <Link
                  href={`/database-deployments/${deploymentId}/console`}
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
