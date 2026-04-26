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
  onToggleSecret,
  onCopy,
  copyState,
}: {
  label: string;
  value: string;
  secret?: boolean;
  revealSecret?: boolean;
  fullWidth?: boolean;
  monospace?: boolean;
  onToggleSecret?: () => void;
  onCopy?: () => void;
  copyState?: CopyState;
}) {
  const displayedValue =
    secret && !revealSecret ? "•".repeat(Math.max(12, value.length)) : value;

  return (
    <div
      className="grid gap-2"
      style={{
        gridColumn: fullWidth ? "1 / -1" : undefined,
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
        className="flex items-center gap-2"
        style={{
          minHeight: 50,
          padding: "0 10px 0 13px",
          borderRadius: borderRadius.lg,
          border: "1px solid var(--dashboard-border)",
          background:
            "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 88%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
        }}
      >
        <input
          readOnly
          value={displayedValue}
          style={{
            width: "100%",
            border: "none",
            outline: "none",
            background: "transparent",
            color: "var(--dashboard-text)",
            ...typography.bodyStrong,
            fontSize: monospace ? 13 : 15,
            lineHeight: monospace ? 1.6 : undefined,
            fontFamily: monospace
              ? 'ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, "Liberation Mono", monospace'
              : undefined,
          }}
        />
        {secret && onToggleSecret ? (
          <button
            type="button"
            onClick={onToggleSecret}
            className="inline-flex h-9 w-9 items-center justify-center border-0"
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
        {onCopy ? (
          <button
            type="button"
            onClick={onCopy}
            className="inline-flex min-h-9 items-center justify-center gap-1.5 border-0"
            style={{
              padding: "0 10px",
              borderRadius: borderRadius.lg,
              background:
                "color-mix(in srgb, var(--dashboard-panel) 94%, transparent)",
              color: copyState === "copied" ? "var(--dashboard-accent)" : "var(--dashboard-text)",
              cursor: "pointer",
              flexShrink: 0,
              ...typography.caption,
            }}
          >
            <Copy size={14} />
            {copyState === "copied" ? "Copied" : "Copy"}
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
    deploymentId ? selectDatabaseDeploymentDetailLoading(state, deploymentId) : false,
  );
  const deploymentError = useAppSelector((state) =>
    deploymentId ? selectDatabaseDeploymentDetailError(state, deploymentId) : null,
  );
  const credentials = useAppSelector((state) =>
    deploymentId ? selectDatabaseDeploymentCredentials(state, deploymentId) : null,
  );
  const credentialsLoading = useAppSelector((state) =>
    deploymentId
      ? selectDatabaseDeploymentCredentialsLoading(state, deploymentId)
      : false,
  );
  const credentialsError = useAppSelector((state) =>
    deploymentId ? selectDatabaseDeploymentCredentialsError(state, deploymentId) : null,
  );
  const [revealPassword, setRevealPassword] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  useEffect(() => {
    if (!deploymentId) {
      return;
    }

    void dispatch(loadDatabaseDeployment(deploymentId));
    void dispatch(loadDatabaseDeploymentCredentials(deploymentId));
  }, [deploymentId, dispatch]);

  const loading =
    Boolean(deploymentId) &&
    (deploymentLoading ||
      credentialsLoading ||
      (!deployment && !deploymentError) ||
      (!credentials && !credentialsError));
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
          credentials?.connectionServiceName || deployment.connectionServiceName,
      })
    : null;
  const handleCopy = async (field: string, value: string | null | undefined) => {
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
        maxWidth: 1040,
        margin: "0 auto",
        minHeight: "calc(100vh - 150px)",
        alignContent: "center",
      }}
    >
      {loading ? (
        <div className="grid w-full justify-items-center">
          <div
            className="grid justify-items-center gap-4 rounded-[var(--radius-xl)] border border-(--dashboard-border)"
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
            className="grid w-full gap-3 rounded-[var(--radius-xl)] border border-(--dashboard-border)"
            style={{
              width: "min(100%, 560px)",
              padding: "22px 20px",
              textAlign: "center",
              background:
                "linear-gradient(180deg, color-mix(in srgb, #ef4444 10%, var(--dashboard-panel) 90%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 92%, transparent) 100%)",
            }}
          >
            <h2 style={{ ...typography.subtitle, margin: 0, color: "var(--dashboard-text)" }}>
              Could not load success page
            </h2>
            <p style={{ ...typography.bodySm, margin: 0, color: "var(--dashboard-muted)" }}>{error}</p>
          </div>
        </div>
      ) : null}

      {!loading && !error && deployment ? (
        <article
          className="grid w-full gap-5 rounded-[var(--radius-xl)] border border-(--dashboard-border)"
          style={{
            maxWidth: 860,
            margin: "0 auto",
            padding: "22px",
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-accent-soft) 18%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 88%, transparent) 26%, color-mix(in srgb, var(--dashboard-panel) 98%, transparent) 100%)",
          }}
        >
          <div
            className="grid justify-items-center gap-3"
            style={{
              paddingBottom: 18,
              borderBottom: "1px solid var(--dashboard-border-soft)",
              textAlign: "center",
            }}
          >
            <span
              className="inline-flex items-center justify-center gap-2 rounded-[var(--radius-pill)] border border-(--dashboard-border)"
              style={{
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
                  width: 54,
                  height: 54,
                  borderRadius: borderRadius.circle,
                  background: "color-mix(in srgb, var(--dashboard-accent-soft) 40%, transparent)",
                  border: "1px solid color-mix(in srgb, var(--dashboard-accent) 18%, var(--dashboard-border) 82%)",
                  overflow: "hidden",
                }}
              >
                <Image
                  src={databaseLogoSrc}
                  alt={`${normalizeDatabaseEngineLabel(deployment.engine)} logo`}
                  width={30}
                  height={30}
                  style={{
                    width: 30,
                    height: 30,
                    objectFit: "contain",
                  }}
                />
              </div>
            ) : (
              <div
                className="inline-flex items-center justify-center"
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: borderRadius.circle,
                  background: "var(--dashboard-accent-soft)",
                  color: "var(--dashboard-accent)",
                }}
              >
                <Check size={22} />
              </div>
            )}

            <div className="grid gap-1">
              <h1
                style={{
                  ...typography.subtitle,
                  margin: 0,
                  color: "var(--dashboard-text)",
                  fontSize: "clamp(24px, 2.5vw, 34px)",
                }}
              >
                Database deployment successful
              </h1>
              <p style={{ ...typography.body, margin: 0, color: "var(--dashboard-muted)" }}>
                Use these connection details in your database client.
              </p>
            </div>

            <div className="flex flex-wrap justify-center gap-2">
              {[
                deployment.projectName,
                normalizeDatabaseEngineLabel(deployment.engine),
                `Version ${deployment.version}`,
              ].map((item) => (
                <span
                  key={item}
                  className="inline-flex min-h-7 items-center justify-center"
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

          <div className="grid gap-0.5">
            <div className="flex items-center gap-2">
              <Server size={16} style={{ color: "var(--dashboard-accent)" }} />
              <span style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}>
                Connection details
              </span>
            </div>
            <span
              style={{
                ...typography.bodySm,
                color: "var(--dashboard-muted)",
              }}
            >
              Use these values to sign in from your database client.
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <ReadonlyField
              label="Username"
              value={credentials?.username || deployment.username}
              onCopy={() => handleCopy("username", credentials?.username || deployment.username)}
              copyState={copiedField === "username" ? "copied" : "idle"}
            />

            <ReadonlyField
              label="Password"
              value={credentials?.password || ""}
              secret
              revealSecret={revealPassword}
              onToggleSecret={() => setRevealPassword((current) => !current)}
              onCopy={() => handleCopy("password", credentials?.password)}
              copyState={copiedField === "password" ? "copied" : "idle"}
            />

            <ReadonlyField
              label="Port"
              value={
                credentials?.servicePort != null
                  ? String(credentials.servicePort)
                  : deployment.servicePort != null
                    ? String(deployment.servicePort)
                    : "Pending"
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
                  copiedField === connectionProfile.primaryField.id ? "copied" : "idle"
                }
              />
            ) : null}

            <ReadonlyField
              label="Hostname"
              value={credentials?.serviceHost || deployment.serviceHost || "Pending"}
              fullWidth
              onCopy={() =>
                handleCopy("host", credentials?.serviceHost || deployment.serviceHost)
              }
              copyState={copiedField === "host" ? "copied" : "idle"}
            />

            {connectionProfile?.secondaryFields.map((field) => (
              <ReadonlyField
                key={field.id}
                label={field.label}
                value={field.value}
                onCopy={() => handleCopy(field.id, field.value)}
                copyState={copiedField === field.id ? "copied" : "idle"}
              />
            ))}

            {connectionProfile?.connectionField ? (
              <ReadonlyField
                label={connectionProfile.connectionField.label}
                value={connectionProfile.connectionField.value}
                fullWidth
                monospace
                onCopy={() =>
                  handleCopy(
                    connectionProfile.connectionField?.id || "connection",
                    connectionProfile.connectionField?.value,
                  )
                }
                copyState={
                  copiedField === connectionProfile.connectionField.id ? "copied" : "idle"
                }
              />
            ) : null}
          </div>

          {credentialsError ? (
            <div
              className="grid gap-2 rounded-[var(--radius-xl)] border border-(--dashboard-border)"
              style={{
                padding: "14px 16px",
                background:
                  "linear-gradient(180deg, color-mix(in srgb, #ef4444 8%, var(--dashboard-panel) 92%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 92%, transparent) 100%)",
              }}
            >
              <span style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}>
                Could not load full login credentials
              </span>
              <p style={{ ...typography.bodySm, margin: 0, color: "var(--dashboard-muted)" }}>
                {credentialsError}
              </p>
            </div>
          ) : null}

            <div className="flex justify-end pt-1">
            <div className="flex justify-end gap-2 flex-wrap">
              {deploymentId ? (
                <Link
                  href={`/database-deployments/${deploymentId}/console`}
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
                  <Server size={16} />
                  Open Console
                </Link>
              ) : null}

              <Link
                href={projectHref}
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
                <FolderKanban size={16} />
                Back to Project
              </Link>
            </div>
          </div>
        </article>
      ) : null}
    </section>
  );
}
