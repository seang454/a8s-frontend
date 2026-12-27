"use client";

import { GitBranch, GitCommitHorizontal } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { FlattenedDeployment } from "@/data/deployments/deployment-types";
import { getStatusPalette } from "@/data/deployments/deployment-data";
import { getPublicAssetUrl } from "@/lib/assets";
import { borderRadius } from "@/styles/border";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

export function DeploymentCard({ row }: { row: FlattenedDeployment }) {
  const { t } = useDashboardI18n();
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
      className="a8s-glass-card flex items-center gap-4 flex-wrap no-underline transition-transform duration-200"
      href={`/deployments/${row.id}`}
      style={{
        borderRadius: 16,
        padding: "16px 20px",
        color: "inherit",
      }}
    >
      <div
        className="min-w-0 grid gap-1"
        style={{
          flex: "1 1 142px",
        }}
      >
        <strong
          className="type-body-strong m-0"
          style={{
            color: "var(--dashboard-text)",
            fontSize: 14,
          }}
        >
          {row.id}
        </strong>
        <div className="flex items-center gap-1.75 flex-wrap">
          <span
            className="type-body-sm"
            style={{
              color: "var(--dashboard-muted)",
              fontSize: 14,
            }}
          >
            {row.environment}
          </span>
          {row.isCurrent ? (
            <span
              className="min-h-5 rounded-full flex items-center justify-center type-caption weight-bold text-center"
              style={{
                padding: "0 8px",
                background: "color-mix(in srgb, #2670ff 14%, transparent)",
                border:
                  "1px solid color-mix(in srgb, #2670ff 34%, var(--dashboard-border) 66%)",
                color: "#4a97ff",
                width: "fit-content",
                fontSize: 14,
                lineHeight: 1,
              }}
            >
              {t("Current")}
            </span>
          ) : null}
        </div>
      </div>

      <div
        className="min-w-24 grid gap-1"
        style={{
          flex: "0 1 112px",
        }}
      >
        <span
          className="inline-flex items-center gap-1.75 type-body-strong"
          style={{
            color: status.text,
            fontSize: 14,
          }}
        >
          <span
            className="w-2 h-2 rounded-full"
            style={{
              background: status.dot,
              boxShadow: `0 0 0 2px color-mix(in srgb, ${status.dot} 16%, transparent)`,
            }}
          />
          {t(status.label)}
        </span>
        <span
          className="type-body-sm"
          style={{
            color: "var(--dashboard-muted)",
            fontSize: 14,
          }}
        >
          {row.duration}
        </span>
      </div>

      <div
        className="min-w-0 grid gap-1"
        style={{
          flex: "1 1 200px",
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="w-5.5 h-5.5 grid"
            style={{
              placeItems: "center",
              flexShrink: 0,
            }}
          >
            <Image
              className="object-contain"
              src={getPublicAssetUrl("/logo/a8s-cloud-logo.png")}
              alt="A8S"
              width={22}
              height={22}
              sizes="22px"
            />
          </span>
          <strong
            className="type-body-strong min-w-0 overflow-hidden"
            style={{
              color: "var(--dashboard-text)",
              fontSize: 14,
              whiteSpace: "nowrap",
              textOverflow: "ellipsis",
            }}
          >
            {row.projectName}
          </strong>
        </div>
        <span
          className="type-body-sm overflow-hidden"
          style={{
            color: "var(--dashboard-muted)",
            fontSize: 14,
            whiteSpace: "nowrap",
            textOverflow: "ellipsis",
          }}
        >
          {row.domain}
        </span>
      </div>

      <div
        className="min-w-0 grid gap-1"
        style={{
          flex: "1 1 224px",
        }}
      >
        <span
          className="inline-flex items-center gap-1.75 min-w-0 type-body-sm"
          style={{
            color: "var(--dashboard-text)",
            fontSize: 14,
          }}
        >
          <GitBranch size={14} />
          <span
            className="min-w-0 overflow-hidden"
            style={{
              whiteSpace: "nowrap",
              textOverflow: "ellipsis",
            }}
          >
            {row.branch}
          </span>
        </span>
        <span
          className="inline-flex items-center gap-1.75 min-w-0 type-body-sm"
          style={{
            color: "var(--dashboard-muted)",
            fontSize: 14,
          }}
        >
          <GitCommitHorizontal size={14} />
          <span
            className="min-w-0 overflow-hidden"
            style={{
              whiteSpace: "nowrap",
              textOverflow: "ellipsis",
            }}
          >
            {row.commit} {row.message}
          </span>
        </span>
      </div>

      <div
        className="min-w-33 flex items-center justify-end gap-1.75 ml-auto"
        style={{
          flex: "0 1 152px",
        }}
      >
        <span
          className="type-body-sm"
          style={{
            color: "var(--dashboard-muted)",
            whiteSpace: "nowrap",
            fontSize: 14,
          }}
        >
          {row.createdAt}
        </span>
        <span
          className="w-6 h-6 rounded-full grid type-caption weight-bold"
          style={{
            placeItems: "center",
            background:
              "var(--primary-fill)",
            color: "#ffffff",
            fontSize: 11,
          }}
        >
          {initials}
        </span>
      </div>
    </Link>
  );
}
