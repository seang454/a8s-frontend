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
      className="grid gap-1"
      style={{
        gridColumn: fullWidth ? "1 / -1" : undefined,
        padding: "10px 12px",
        borderRadius: borderRadius.md,
        border: "1px solid var(--dashboard-border)",
        background: "rgba(255, 255, 255, 0.02)",
      }}
    >
      <span
        className="inline-flex items-center gap-1.5 opacity-60"
        style={{ ...typography.caption, fontSize: 11 }}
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
            fontWeight: 500,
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
              background: "rgba(255, 255, 255, 0.05)",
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
    if (!deployment && !credentials) {
      return null;
    }

    return buildDatabaseConnectionProfile({
      engine: credentials?.engine || deployment?.engine || "postgresql",
      databaseName:
        credentials?.databaseName || deployment?.databaseName || null,
      username: credentials?.username || deployment?.username || null,
      serviceHost: credentials?.serviceHost || deployment?.serviceHost,
      servicePort: credentials?.servicePort || deployment?.servicePort,
      connectionTlsEnabled:
        credentials?.connectionTlsEnabled ?? deployment?.connectionTlsEnabled ?? false,
      connectionServiceName:
        credentials?.connectionServiceName || deployment?.connectionServiceName,
    });
  }, [credentials, deployment]);

  return (
    <article
      className="grid gap-5 p-5"
      style={{
        height: "100%",
        alignContent: "start",
        borderRadius: borderRadius.xl,
        border: "1px solid var(--dashboard-border)",
        background: "linear-gradient(180deg, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0.02) 100%)",
        boxShadow: "0 10px 30px rgba(0, 0, 0, 0.2)",
      }}
    >

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h3
          className="m-0"
          style={{ ...typography.bodyStrong, fontSize: 16, opacity: 0.8 }}
        >
          Connection Profile
        </h3>
        {deployment?.id || consoleHref ? (
          <Link
            href={consoleHref || `/database-deployments/${deployment?.id}/console`}
            className="inline-flex h-9 items-center justify-center gap-2 no-underline px-3 transition-all hover:bg-white/10"
            style={{
              borderRadius: borderRadius.md,
              border: "1px solid var(--dashboard-border)",
              background: "rgba(255, 255, 255, 0.05)",
              color: "var(--dashboard-text)",
              ...typography.caption,
              fontWeight: 600,
              fontSize: 12,
            }}
          >

            <Server size={14} />
            Open Console
          </Link>
        ) : null}
      </div>

      <div
        className="grid gap-3"
        style={{
          gridTemplateColumns: "repeat(2, 1fr)",
        }}
      >
        <div style={{ gridColumn: "1 / -1" }}>
          <ConnectionMetric
            label="Hostname"
            value={credentials?.serviceHost || deployment?.serviceHost || "Not ready yet"}
            icon={<Server size={14} />}
            monospace
          />
        </div>
        <ConnectionMetric
          label="Port"
          value={
            credentials?.servicePort != null
              ? String(credentials.servicePort)
              : deployment?.servicePort != null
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
          <div style={{ gridColumn: "1 / -1" }}>
            <ConnectionMetric
              label="SSL mode"
              value={
                connectionProfile.secondaryFields.find((f) => f.id === "sslMode")
                  ?.value || "require"
              }
              icon={<ShieldCheck size={14} />}
            />
          </div>
        )}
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
