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
import { toProjectSlug } from "@/lib/database-deployment-ui";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

type DatabaseDeploymentResponse = {
  id: string;
  releaseName: string;
  namespace: string;
  engine: string;
  deploymentMode: string;
  projectName: string;
  databaseName: string;
  username: string;
  version: string;
  storageSize: string;
  storageClassName: string | null;
  environment: string | null;
  status: string;
  statusMessage: string | null;
  statusLog: string | null;
  serviceName: string | null;
  serviceHost: string | null;
  servicePort: number | null;
  authSecretName: string | null;
  tlsSecretName: string | null;
  tlsEnabled: boolean;
  requireSsl: boolean;
  networkPolicyEnabled: boolean;
  createdAt: string;
  updatedAt: string;
};

type DatabaseDeploymentCredentialsResponse = {
  releaseName: string;
  namespace: string;
  engine: string;
  databaseName: string;
  username: string;
  password: string;
  serviceName: string | null;
  serviceHost: string | null;
  servicePort: number | null;
  authSecretName: string | null;
};

function resolveDatabaseLogoSrc(engine: string | null | undefined) {
  const normalized = (engine || "").trim().toLowerCase();

  switch (normalized) {
    case "postgres":
    case "postgresql":
      return "/project/postgresql.svg";
    case "mysql":
      return "/project/mysql.svg";
    default:
      return null;
  }
}

type CopyState = "idle" | "copied";

function ReadonlyField({
  label,
  value,
  secret = false,
  revealSecret = false,
  onToggleSecret,
  onCopy,
  copyState,
}: {
  label: string;
  value: string;
  secret?: boolean;
  revealSecret?: boolean;
  onToggleSecret?: () => void;
  onCopy?: () => void;
  copyState?: CopyState;
}) {
  const displayedValue =
    secret && !revealSecret ? "•".repeat(Math.max(12, value.length)) : value;

  return (
    <div className="grid gap-2">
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
          minHeight: 54,
          padding: "0 12px 0 14px",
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
            fontSize: 16,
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
              background: "var(--dashboard-panel)",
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
  const [deployment, setDeployment] = useState<DatabaseDeploymentResponse | null>(null);
  const [credentials, setCredentials] =
    useState<DatabaseDeploymentCredentialsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [credentialsError, setCredentialsError] = useState<string | null>(null);
  const [revealPassword, setRevealPassword] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  useEffect(() => {
    if (!deploymentId) {
      setError("Missing deployment id for the success page.");
      setLoading(false);
      return;
    }

    const safeDeploymentId = deploymentId;

    let cancelled = false;

    async function loadSuccessData() {
      try {
        const [deploymentResponse, credentialsResponse] = await Promise.all([
          fetch(`/api/database-deployments/${encodeURIComponent(safeDeploymentId)}`, {
            cache: "no-store",
          }),
          fetch(`/api/database-deployments/${encodeURIComponent(safeDeploymentId)}/credentials`, {
            cache: "no-store",
          }),
        ]);

        const deploymentPayload = (await deploymentResponse.json().catch(() => null)) as
          | DatabaseDeploymentResponse
          | { message?: string }
          | null;
        const credentialsPayload = (await credentialsResponse.json().catch(() => null)) as
          | DatabaseDeploymentCredentialsResponse
          | { message?: string }
          | null;

        if (!deploymentResponse.ok || !deploymentPayload || !("id" in deploymentPayload)) {
          throw new Error(
            deploymentPayload &&
              "message" in deploymentPayload &&
              typeof deploymentPayload.message === "string"
              ? deploymentPayload.message
              : "Could not load deployment details.",
          );
        }

        if (!cancelled) {
          setDeployment(deploymentPayload);
          setError(null);
        }

        if (
          credentialsResponse.ok &&
          credentialsPayload &&
          "username" in credentialsPayload
        ) {
          if (!cancelled) {
            setCredentials(credentialsPayload);
            setCredentialsError(null);
          }
        } else if (!cancelled) {
          setCredentialsError(
            credentialsPayload &&
              "message" in credentialsPayload &&
              typeof credentialsPayload.message === "string"
              ? credentialsPayload.message
              : "Could not load deployment credentials.",
          );
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error && loadError.message.trim().length > 0
              ? loadError.message.trim()
              : "Could not load deployment details.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadSuccessData();
    return () => {
      cancelled = true;
    };
  }, [deploymentId]);

  const projectHref = deployment
    ? `/project/${toProjectSlug(deployment.projectName)}`
    : "/dashboard";

  const databaseLogoSrc = resolveDatabaseLogoSrc(deployment?.engine);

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
      className="grid w-full justify-items-center gap-6"
      style={{
        maxWidth: 940,
        margin: "0 auto",
      }}
    >
      {loading ? (
        <div className="inline-flex items-center gap-2" style={{ color: "var(--dashboard-muted)" }}>
          <LoaderCircle size={16} className="animate-spin" />
          Loading deployment success details...
        </div>
      ) : null}

      {error ? (
        <div
          className="grid w-full gap-3 rounded-[var(--radius-xl)] border border-(--dashboard-border)"
          style={{
            padding: "20px",
            background:
              "linear-gradient(180deg, color-mix(in srgb, #ef4444 10%, var(--dashboard-panel) 90%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 92%, transparent) 100%)",
          }}
        >
          <h2 style={{ ...typography.subtitle, margin: 0, color: "var(--dashboard-text)" }}>
            Could not load success page
          </h2>
          <p style={{ ...typography.bodySm, margin: 0, color: "var(--dashboard-muted)" }}>{error}</p>
        </div>
      ) : null}

      {!loading && !error && deployment ? (
        <>
          <article
            className="grid w-full justify-items-center gap-4 rounded-[var(--radius-xl)] border border-(--dashboard-border)"
            style={{
              padding: "28px 24px",
              textAlign: "center",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-accent-soft) 42%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
            }}
          >
            {databaseLogoSrc ? (
              <div
                className="inline-flex items-center justify-center"
                style={{
                  width: 92,
                  height: 92,
                  borderRadius: borderRadius.circle,
                  background: "color-mix(in srgb, var(--dashboard-accent-soft) 52%, transparent)",
                  border: "1px solid color-mix(in srgb, var(--dashboard-accent) 18%, var(--dashboard-border) 82%)",
                  overflow: "hidden",
                }}
              >
                <Image
                  src={databaseLogoSrc}
                  alt={`${deployment.engine} logo`}
                  width={52}
                  height={52}
                  style={{
                    width: 52,
                    height: 52,
                    objectFit: "contain",
                  }}
                />
              </div>
            ) : (
              <div
                className="inline-flex items-center justify-center"
                style={{
                  width: 68,
                  height: 68,
                  borderRadius: borderRadius.circle,
                  background: "var(--dashboard-accent-soft)",
                  color: "var(--dashboard-accent)",
                }}
              >
                <Check size={30} />
              </div>
            )}

            <div className="grid gap-1.5">
              <h1
                style={{
                  ...typography.subtitle,
                  margin: 0,
                  color: "var(--dashboard-text)",
                  fontSize: "clamp(28px, 3vw, 38px)",
                }}
              >
                Database deployment successful
              </h1>
              <p style={{ ...typography.body, margin: 0, color: "var(--dashboard-muted)" }}>
                {deployment.projectName} is live. Use these login details to connect to the database.
              </p>
            </div>
          </article>

          <div
            className="grid w-full gap-5"
            style={{
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))",
              alignItems: "start",
            }}
          >
            <article
              className="grid gap-4 rounded-[var(--radius-xl)] border border-(--dashboard-border)"
              style={{
                padding: "22px",
                background:
                  "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 88%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
              }}
            >
              <div className="flex items-center gap-2">
                <Server size={16} style={{ color: "var(--dashboard-accent)" }} />
                <span style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}>
                  Connection details
                </span>
              </div>

              <ReadonlyField
                label="Database name"
                value={credentials?.databaseName || deployment.databaseName}
                onCopy={() =>
                  handleCopy("database", credentials?.databaseName || deployment.databaseName)
                }
                copyState={copiedField === "database" ? "copied" : "idle"}
              />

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
                label="Host"
                value={credentials?.serviceHost || deployment.serviceHost || "Pending"}
                onCopy={() =>
                  handleCopy("host", credentials?.serviceHost || deployment.serviceHost)
                }
                copyState={copiedField === "host" ? "copied" : "idle"}
              />

              <ReadonlyField
                label="Port"
                value={String(credentials?.servicePort || deployment.servicePort || "")}
                onCopy={() =>
                  handleCopy(
                    "port",
                    String(credentials?.servicePort || deployment.servicePort || ""),
                  )
                }
                copyState={copiedField === "port" ? "copied" : "idle"}
              />
            </article>

            <article
              className="grid gap-4 rounded-[var(--radius-xl)] border border-(--dashboard-border)"
              style={{
                padding: "22px",
                background:
                  "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 88%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)",
              }}
            >
              <div className="flex items-center gap-2">
                <ShieldCheck size={16} style={{ color: "var(--dashboard-accent)" }} />
                <span style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}>
                  Deployment summary
                </span>
              </div>

              <div className="grid gap-3">
                {[
                  ["Release", deployment.releaseName],
                  ["Namespace", deployment.namespace],
                  ["Engine", deployment.engine],
                  ["Version", deployment.version],
                  ["Auth secret", credentials?.authSecretName || deployment.authSecretName || "Pending"],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between gap-4"
                    style={{
                      paddingBottom: 12,
                      borderBottom: "1px solid var(--dashboard-border-soft)",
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
                    <span
                      style={{
                        ...typography.bodySm,
                        color: "var(--dashboard-text)",
                        textAlign: "right",
                      }}
                    >
                      {value}
                    </span>
                  </div>
                ))}
              </div>

              <p style={{ ...typography.bodySm, margin: 0, color: "var(--dashboard-muted)" }}>
                Use the host, port, username, and password shown here in your database client.
              </p>
            </article>
          </div>

          {credentialsError ? (
            <div
              className="grid w-full gap-2 rounded-[var(--radius-xl)] border border-(--dashboard-border)"
              style={{
                padding: "16px 18px",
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

          <div className="flex flex-wrap items-center justify-center gap-3">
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
        </>
      ) : null}
    </section>
  );
}
