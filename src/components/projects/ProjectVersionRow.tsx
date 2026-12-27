"use client";

import { ArrowUpRight, Clock3 } from "lucide-react";
import Link from "next/link";
import { getStatusPalette } from "@/data/deployments/deployment-data";
import type { ProjectDeployment } from "@/data/deployments/deployment-types";
import { borderRadius } from "@/styles/border";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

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
  const { t } = useDashboardI18n();
  const deploymentStatus = getStatusPalette(deployment.status);

  return (
    <Link
      className="no-underline"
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
        borderRadius: compact ? borderRadius.md : borderRadius.lg,
        border: "1px solid var(--dashboard-border)",
        background: isCurrent
          ? "color-mix(in srgb, var(--dashboard-panel-soft) 88%, transparent)"
          : "var(--dashboard-panel)",
        color: "inherit",
      }}
    >
      <div className="grid gap-1.5 min-w-0">
        <div className="flex items-center gap-2.5 flex-wrap">
          <strong
            className="type-body-strong"
            style={{
              color: "var(--dashboard-text)",
              fontSize: compact ? 14 : 16,
            }}
          >
            {t(versionLabel)}
          </strong>
          <span
            className="min-h-6 rounded-full flex items-center justify-center type-caption weight-bold text-center"
            style={{
              padding: "0 8px",
              border: `1px solid ${deploymentStatus.border}`,
              background: deploymentStatus.background,
              color: deploymentStatus.text,
              width: "fit-content",
              lineHeight: 1,
            }}
          >
            {t(deploymentStatus.label)}
          </span>
          {isCurrent ? (
            <span
              className="min-h-6 rounded-full flex items-center justify-center type-caption weight-bold text-center"
              style={{
                padding: "0 8px",
                background: "color-mix(in srgb, #2670ff 14%, transparent)",
                border:
                  "1px solid color-mix(in srgb, #2670ff 34%, var(--dashboard-border) 66%)",
                color: "#7fb8ff",
                width: "fit-content",
                lineHeight: 1,
              }}
            >
              {t("Current")}
            </span>
          ) : null}
        </div>
        <span
          className="type-body-sm overflow-hidden"
          style={{
            color: "var(--dashboard-muted)",
            whiteSpace: "nowrap",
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
          className="flex items-center gap-3"
          style={{
            flexShrink: 0,
          }}
        >
          <span
            className="inline-flex items-center gap-2 type-body-sm"
            style={{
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
          <div className="grid gap-1.5 min-w-0">
            <span
              className="inline-flex items-center gap-2 type-body-sm"
              style={{
                color: "var(--dashboard-text)",
              }}
            >
              {deployment.environment}
            </span>
            <span
              className="inline-flex items-center gap-2 type-body-sm"
              style={{
                color: "var(--dashboard-muted)",
              }}
            >
              <Clock3 size={14} />
              {deployment.createdAt}
            </span>
          </div>

          <div className="grid gap-1.5 min-w-0">
            <span
              className="type-body-sm overflow-hidden"
              style={{
                color: "var(--dashboard-text)",
                whiteSpace: "nowrap",
                textOverflow: "ellipsis",
              }}
            >
              {deployment.branch}
            </span>
            <span
              className="type-body-sm overflow-hidden"
              style={{
                color: "var(--dashboard-muted)",
                whiteSpace: "nowrap",
                textOverflow: "ellipsis",
              }}
            >
              {deployment.commit}
            </span>
          </div>

          <span
            className="inline-flex items-center gap-2 type-body-sm"
            style={{
              color: "var(--dashboard-muted)",
              flexShrink: 0,
            }}
          >
            {t("Open")}
            <ArrowUpRight size={14} />
          </span>
        </>
      )}
    </Link>
  );
}
