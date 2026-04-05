import { ArrowUpRight, Clock3 } from "lucide-react";
import Link from "next/link";
import { getStatusPalette } from "@/data/deployments/deployment-data";
import type { ProjectDeployment } from "@/data/deployments/deployment-types";
import { fontWeights, typography } from "@/styles/typography";

export function ProjectVersionRow({
  deployment,
  versionLabel,
  isCurrent,
  compact = false,
}: {
  deployment: ProjectDeployment;
  versionLabel: string;
  isCurrent: boolean;
  compact?: boolean;
}) {
  const deploymentStatus = getStatusPalette(deployment.status);

  return (
    <Link
      href={`/deployments/${deployment.id}`}
      style={{
        display: compact ? "flex" : "grid",
        gridTemplateColumns: compact
          ? undefined
          : "minmax(0, 1.2fr) minmax(140px, 0.6fr) minmax(220px, 0.9fr) auto",
        alignItems: compact ? undefined : "center",
        justifyContent: compact ? "space-between" : undefined,
        gap: compact ? 16 : 16,
        flexWrap: compact ? "wrap" : undefined,
        minHeight: compact ? 68 : 78,
        padding: compact ? "12px 14px" : "14px 16px",
        borderRadius: compact ? 14 : 18,
        border: "1px solid var(--dashboard-border)",
        background: isCurrent
          ? "color-mix(in srgb, var(--dashboard-panel-soft) 88%, transparent)"
          : "var(--dashboard-panel)",
        color: "inherit",
        textDecoration: "none",
      }}
    >
      <div style={{ display: "grid", gap: 6, minWidth: 0 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            flexWrap: "wrap",
          }}
        >
          <strong
            style={{
              ...typography.bodyStrong,
              color: "var(--dashboard-text)",
              fontSize: compact ? 14 : 16,
            }}
          >
            {versionLabel}
          </strong>
          <span
            style={{
              minHeight: 24,
              padding: "0 8px",
              borderRadius: 999,
              border: `1px solid ${deploymentStatus.border}`,
              background: deploymentStatus.background,
              color: deploymentStatus.text,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: "fit-content",
              ...typography.caption,
              fontWeight: fontWeights.bold,
              lineHeight: 1,
              textAlign: "center",
            }}
          >
            {deploymentStatus.label}
          </span>
          {isCurrent ? (
            <span
              style={{
                minHeight: 24,
                padding: "0 8px",
                borderRadius: 999,
                background: "color-mix(in srgb, #2670ff 14%, transparent)",
                border: "1px solid color-mix(in srgb, #2670ff 34%, var(--dashboard-border) 66%)",
                color: "#7fb8ff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: "fit-content",
                ...typography.caption,
                fontWeight: fontWeights.bold,
                lineHeight: 1,
                textAlign: "center",
              }}
            >
              Current
            </span>
          ) : null}
        </div>
        <span
          style={{
            ...typography.bodySm,
            color: "var(--dashboard-muted)",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {compact
            ? `${deployment.branch} • ${deployment.commit} • ${deployment.message}`
            : deployment.message}
        </span>
      </div>

      {compact ? (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            flexShrink: 0,
          }}
        >
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              ...typography.bodySm,
              color: "var(--dashboard-muted)",
            }}
          >
            <Clock3 size={14} />
            {deployment.createdAt}
          </span>
          <ArrowUpRight size={15} color="var(--dashboard-muted)" />
        </div>
      ) : (
        <>
          <div
            style={{
              display: "grid",
              gap: 6,
              minWidth: 0,
            }}
          >
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                ...typography.bodySm,
                color: "var(--dashboard-text)",
              }}
            >
              {deployment.environment}
            </span>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                ...typography.bodySm,
                color: "var(--dashboard-muted)",
              }}
            >
              <Clock3 size={14} />
              {deployment.createdAt}
            </span>
          </div>

          <div
            style={{
              display: "grid",
              gap: 6,
              minWidth: 0,
            }}
          >
            <span
              style={{
                ...typography.bodySm,
                color: "var(--dashboard-text)",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {deployment.branch}
            </span>
            <span
              style={{
                ...typography.bodySm,
                color: "var(--dashboard-muted)",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {deployment.commit}
            </span>
          </div>

          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              ...typography.bodySm,
              color: "var(--dashboard-muted)",
              flexShrink: 0,
            }}
          >
            Open
            <ArrowUpRight size={14} />
          </span>
        </>
      )}
    </Link>
  );
}
