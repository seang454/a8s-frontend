"use client";

import { GitBranch, GitCommitHorizontal } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { FlattenedDeployment } from "@/data/deployments/deployment-types";
import { getStatusPalette } from "@/data/deployments/deployment-data";
import { getPublicAssetUrl } from "@/lib/assets";
import { fontWeights, typography } from "@/styles/typography";

export function DeploymentCard({
  row,
  isFirst = false,
}: {
  row: FlattenedDeployment;
  isFirst?: boolean;
}) {
  const status = getStatusPalette(row.status);
  const initials =
    row.author
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0]?.toUpperCase())
      .join("")
      .slice(0, 2) || "A8";

  return (
    <Link
      href={`/deployments/${row.id}`}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 16,
        flexWrap: "wrap",
        padding: "14px 18px",
        borderTop: isFirst ? "none" : "1px solid var(--dashboard-border)",
        color: "inherit",
        textDecoration: "none",
      }}
    >
      <div
        style={{
          flex: "1 1 142px",
          minWidth: 0,
          display: "grid",
          gap: 4,
        }}
      >
        <strong
          style={{
            ...typography.bodyStrong,
            margin: 0,
            color: "var(--dashboard-text)",
            fontSize: 13,
          }}
        >
          {row.id}
        </strong>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 7,
            flexWrap: "wrap",
          }}
        >
          <span
            style={{
              ...typography.bodySm,
              color: "var(--dashboard-muted)",
              fontSize: 12,
            }}
          >
            {row.environment}
          </span>
          {row.isCurrent ? (
            <span
              style={{
                minHeight: 20,
                padding: "0 8px",
                borderRadius: 999,
                background: "color-mix(in srgb, #2670ff 14%, transparent)",
                border: "1px solid color-mix(in srgb, #2670ff 34%, var(--dashboard-border) 66%)",
                color: "#4a97ff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: "fit-content",
                ...typography.caption,
                fontWeight: fontWeights.bold,
                fontSize: 11,
                lineHeight: 1,
                textAlign: "center",
              }}
            >
              Current
            </span>
          ) : null}
        </div>
      </div>

      <div
        style={{
          flex: "0 1 112px",
          minWidth: 96,
          display: "grid",
          gap: 4,
        }}
      >
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 7,
            ...typography.bodyStrong,
            color: status.text,
            fontSize: 13,
          }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: 999,
              background: status.dot,
              boxShadow: `0 0 0 2px color-mix(in srgb, ${status.dot} 16%, transparent)`,
            }}
          />
          {status.label}
        </span>
        <span
          style={{
            ...typography.bodySm,
            color: "var(--dashboard-muted)",
            fontSize: 12,
          }}
        >
          {row.duration}
        </span>
      </div>

      <div
        style={{
          flex: "1 1 200px",
          minWidth: 0,
          display: "grid",
          gap: 4,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            minWidth: 0,
          }}
        >
          <span
            style={{
              width: 22,
              height: 14,
              display: "grid",
              placeItems: "center",
              flexShrink: 0,
            }}
          >
            <Image
              src={getPublicAssetUrl("/logo/Logo.svg")}
              alt="A8S"
              width={22}
              height={14}
              sizes="22px"
              style={{ width: "22px", height: "14px", objectFit: "contain" }}
            />
          </span>
          <strong
            style={{
              ...typography.bodyStrong,
              minWidth: 0,
              color: "var(--dashboard-text)",
              fontSize: 13,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {row.projectName}
          </strong>
        </div>
        <span
          style={{
            ...typography.bodySm,
            color: "var(--dashboard-muted)",
            fontSize: 12,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {row.domain}
        </span>
      </div>

      <div
        style={{
          flex: "1 1 224px",
          minWidth: 0,
          display: "grid",
          gap: 4,
        }}
      >
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 7,
            minWidth: 0,
            ...typography.bodySm,
            color: "var(--dashboard-text)",
            fontSize: 12.5,
          }}
        >
          <GitBranch size={14} />
          <span
            style={{
              minWidth: 0,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {row.branch}
          </span>
        </span>
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 7,
            minWidth: 0,
            ...typography.bodySm,
            color: "var(--dashboard-muted)",
            fontSize: 12.5,
          }}
        >
          <GitCommitHorizontal size={14} />
          <span
            style={{
              minWidth: 0,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {row.commit} {row.message}
          </span>
        </span>
      </div>

      <div
        style={{
          flex: "0 1 152px",
          minWidth: 132,
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-end",
          gap: 7,
          marginLeft: "auto",
        }}
      >
        <span
          style={{
            ...typography.bodySm,
            color: "var(--dashboard-muted)",
            whiteSpace: "nowrap",
            fontSize: 12,
          }}
        >
          {row.createdAt}
        </span>
        <span
          style={{
            width: 24,
            height: 24,
            borderRadius: 999,
            display: "grid",
            placeItems: "center",
            background:
              "radial-gradient(circle at 30% 30%, #7ec3ff 0%, #3779ff 46%, #1941c4 100%)",
            color: "#ffffff",
            ...typography.caption,
            fontWeight: fontWeights.bold,
            fontSize: 11,
          }}
        >
          {initials}
        </span>
      </div>
    </Link>
  );
}
