"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  Database,
  Eye,
  EyeOff,
  Globe,
  Server,
  ShieldCheck,
} from "lucide-react";
import { buildDatabaseConnectionProfile } from "@/lib/database-connection-profile";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import type {
  DatabaseDeploymentCredentialsRecord,
  DatabaseDeploymentRecord,
} from "@/types/database-deployment";

type DatabaseConnectionProfileCardProps = {
  deployment: DatabaseDeploymentRecord | null;
  credentials: DatabaseDeploymentCredentialsRecord | null;
  credentialsLoading?: boolean;
  credentialsError?: string | null;
  consoleHref?: string | null;
};

function ConnectionMetric({
  label,
  value,
  icon,
  secret = false,
  revealSecret = false,
  fullWidth = false,
  monospace = false,
  onToggleSecret,
}: {
  label: string;
  value: string;
  icon?: ReactNode;
  secret?: boolean;
  revealSecret?: boolean;
  fullWidth?: boolean;
  monospace?: boolean;
  onToggleSecret?: () => void;
}) {
  const displayedValue =
    secret && !revealSecret
      ? "•".repeat(Math.max(12, value.length || 12))
      : value;

  return (
    <div
      className="grid gap-1.5 rounded-4"
      style={{
        gridColumn: fullWidth ? "1 / -1" : undefined,
        padding: "13px 14px",
        borderRadius: borderRadius.lg,
        border: "1px solid var(--dashboard-border)",
        background:
          "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent) 100%)",
      }}
    >
      <span
        className="inline-flex items-center gap-2"
        style={{ ...typography.caption, color: "var(--dashboard-muted)" }}
      >
        {icon}
        {label}
      </span>
      <div className="flex items-center justify-between gap-2">
        <span
          style={{
            ...typography.bodySm,
            color: "var(--dashboard-text)",
            overflowWrap: "anywhere",
            fontFamily:
              !secret && monospace
                ? 'ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, "Liberation Mono", monospace'
                : undefined,
            fontSize: !secret && monospace ? 13 : undefined,
            lineHeight: !secret && monospace ? 1.6 : undefined,
          }}
        >
          {displayedValue}
        </span>
        {secret && onToggleSecret ? (
          <button
            type="button"
            onClick={onToggleSecret}
            className="inline-flex h-8 w-8 items-center justify-center border-0"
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
      </div>
    </div>
  );
}

function resolveConnectionMetricIcon(
  tone: "database" | "security" | "connection" | undefined,
) {
  switch (tone) {
    case "security":
      return <ShieldCheck size={14} />;
    case "connection":
      return <Globe size={14} />;
    case "database":
    default:
      return <Database size={14} />;
  }
}

export function DatabaseConnectionProfileCard({
  deployment,
  credentials,
  credentialsLoading = false,
  credentialsError = null,
  consoleHref,
}: DatabaseConnectionProfileCardProps) {
  const [revealPassword, setRevealPassword] = useState(false);

  const usernameValue =
    credentials?.username || deployment?.username || "Pending";
  const passwordValue = credentialsLoading
    ? "Loading..."
    : credentials?.password || "Unavailable";

  const connectionProfile = useMemo(() => {
    if (!deployment) {
      return null;
    }

    return buildDatabaseConnectionProfile({
      engine: credentials?.engine || deployment.engine,
      databaseName:
        credentials?.databaseName || deployment.databaseName || null,
      username: credentials?.username || deployment.username || null,
      serviceHost: credentials?.serviceHost || deployment.serviceHost,
      servicePort: credentials?.servicePort || deployment.servicePort,
      connectionTlsEnabled:
        credentials?.connectionTlsEnabled ?? deployment.connectionTlsEnabled,
      connectionServiceName:
        credentials?.connectionServiceName || deployment.connectionServiceName,
    });
  }, [credentials, deployment]);

  return (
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
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h3
          className="type-body-strong m-0"
          style={{ color: "var(--dashboard-text)", fontSize: 16 }}
        >
          Connection Profile
        </h3>
        {deployment?.id ? (
          <Link
            href={consoleHref || `/database-deployments/${deployment.id}/console`}
            className="inline-flex min-h-10 items-center justify-center gap-2 no-underline"
            style={{
              padding: "0 12px",
              borderRadius: borderRadius.lg,
              border: "1px solid var(--dashboard-border)",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 84%, transparent) 100%)",
              color: "var(--dashboard-text)",
              ...typography.caption,
            }}
          >
            <Server size={14} />
            Open Console
          </Link>
        ) : null}
      </div>

      <div
        className="grid gap-2.5"
        style={{
          gridTemplateColumns:
            "repeat(auto-fit, minmax(min(100%, 190px), 1fr))",
        }}
      >
        <ConnectionMetric
          label="Hostname"
          value={deployment?.serviceHost || "Not ready yet"}
          icon={<Server size={14} />}
          fullWidth
          monospace
        />
        <ConnectionMetric
          label="Port"
          value={
            deployment?.servicePort != null
              ? String(deployment.servicePort)
              : "Pending"
          }
          icon={<Server size={14} />}
        />
        {connectionProfile?.primaryField ? (
          <ConnectionMetric
            label={connectionProfile.primaryField.label}
            value={connectionProfile.primaryField.value}
            icon={resolveConnectionMetricIcon(connectionProfile.primaryField.tone)}
          />
        ) : null}
        <ConnectionMetric
          label="Username"
          value={usernameValue}
          icon={<Database size={14} />}
        />
        <ConnectionMetric
          label="Password"
          value={passwordValue}
          secret={
            passwordValue !== "Unavailable" && passwordValue !== "Loading..."
          }
          revealSecret={revealPassword}
          onToggleSecret={
            passwordValue !== "Unavailable" && passwordValue !== "Loading..."
              ? () => setRevealPassword((current) => !current)
              : undefined
          }
          icon={<ShieldCheck size={14} />}
        />
        {connectionProfile?.secondaryFields
          .filter((field) => field.id !== "sslMode")
          .map((field) => (
            <ConnectionMetric
              key={field.id}
              label={field.label}
              value={field.value}
              icon={resolveConnectionMetricIcon(field.tone)}
            />
          ))}
        {connectionProfile?.secondaryFields.find((f) => f.id === "sslMode") && (
          <ConnectionMetric
            label="SSL mode"
            value={
              connectionProfile.secondaryFields.find((f) => f.id === "sslMode")
                ?.value || "require"
            }
            icon={<ShieldCheck size={14} />}
            fullWidth
          />
        )}
        {connectionProfile?.connectionField ? (
          <ConnectionMetric
            label={connectionProfile.connectionField.label}
            value={connectionProfile.connectionField.value}
            icon={resolveConnectionMetricIcon(
              connectionProfile.connectionField.tone,
            )}
            fullWidth
            monospace
          />
        ) : null}
      </div>

      {credentialsError ? (
        <p
          style={{
            ...typography.bodySm,
            margin: 0,
            color: "var(--dashboard-muted)",
          }}
        >
          {credentialsError}
        </p>
      ) : null}
    </article>
  );
}
