"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  Database,
  Globe,
  Server,
  ShieldCheck,
} from "lucide-react";
import { buildDatabaseConnectionProfile } from "@/lib/database-connection-profile";
import { typography } from "@/styles/typography";
import type {
  DatabaseDeploymentCredentialsRecord,
  DatabaseDeploymentRecord,
} from "@/types/database-deployment";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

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
  onCopy,
  copied = false,
}: {
  label: string;
  value: string;
  icon?: ReactNode;
  secret?: boolean;
  revealSecret?: boolean;
  fullWidth?: boolean;
  monospace?: boolean;
  onCopy?: () => void;
  copied?: boolean;
}) {
  const { t } = useDashboardI18n();
  const displayedValue =
    secret && !revealSecret
      ? "•".repeat(Math.max(12, value.length || 12))
      : value;

  return (
    <div
      className="a8s-glass-subcard rounded-xl grid gap-1"
      style={{
        gridColumn: fullWidth ? "1 / -1" : undefined,
        padding: "10px 12px",
      }}
    >
      <span
        className="inline-flex items-center gap-1.5"
        style={{ ...typography.caption, fontSize: 15, color: "var(--app-text-muted)" }}
      >

        {icon}
        {t(label)}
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
        {onCopy ? (
          <button
            type="button"
            onClick={onCopy}
            className="a8s-glass-elevated rounded-full inline-flex h-8 w-8 shrink-0 items-center justify-center transition-all hover:border-[var(--app-border-strong)]"
            style={{
              color: copied ? "var(--dashboard-accent)" : "var(--dashboard-muted)",
              cursor: "pointer",
            }}
            aria-label={copied ? t("Copied") : t("Copy {0}", [label])}
            title={copied ? t("Copied") : t("Copy {0}", [label])}
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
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
  const { t } = useDashboardI18n();
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const isSingleDatabase = deployment?.deploymentMode === "single-instance";
  const usernameValue =
    credentials?.username || deployment?.username || (isSingleDatabase ? t("Unknown") : "Pending");
  const passwordValue = credentialsLoading
    ? "Loading..."
    : isSingleDatabase
      ? t("The one you chose")
      : "•".repeat(12);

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
      // an address on the shared public port has its own card
      serviceHosts: isSingleDatabase || deployment?.publicPort ? undefined : deployment?.publicHostnames,
      servicePort: credentials?.servicePort || deployment?.servicePort,
      connectionTlsEnabled:
        credentials?.connectionTlsEnabled ?? deployment?.connectionTlsEnabled ?? false,
      connectionServiceName:
        credentials?.connectionServiceName || deployment?.connectionServiceName,
    });
  }, [credentials, deployment, isSingleDatabase]);

  const handleCopy = async (field: string, value: string) => {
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
    <article
      className="a8s-glass-card rounded-2xl grid gap-5 p-5"
      style={{
        height: "100%",
        alignContent: "start",
      }}
    >

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h3
          className="m-0"
          style={{ ...typography.bodyStrong, fontSize: 14, color: "var(--app-text)" }}
        >
          {t("Connection Profile")}
        </h3>
        {consoleHref ? (
          <Link
            href={consoleHref}
            className="a8s-btn-glass inline-flex h-9 items-center justify-center gap-2 no-underline px-3.5"
            style={{
              ...typography.caption,
              fontWeight: 600,
              fontSize: 14,
            }}
          >

            <Server size={14} />
            {t("Open Console")}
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
          label={t("Username")}
          value={usernameValue}
          icon={<Database size={14} />}
        />
        <ConnectionMetric
          label={t("Password")}
          value={passwordValue}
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
        {connectionProfile?.connectionFields
          .filter((field) => !(isSingleDatabase && field.id === "redisClusterUri"))
          .map((field) => (
          <div key={field.id} style={{ gridColumn: "1 / -1" }}>
            <ConnectionMetric
              label={field.label}
              value={field.value}
              icon={resolveConnectionMetricIcon(field.tone)}
              monospace={field.monospace}
              onCopy={() => handleCopy(field.id, field.value)}
              copied={copiedField === field.id}
            />
          </div>
        ))}
      </div>

      {credentialsError ? (
        <p
          style={{
            ...typography.bodySm,
            margin: 0,
            color: "var(--dashboard-muted)",
          }}
        >
          {t(credentialsError)}
        </p>
      ) : null}
    </article>
  );
}
