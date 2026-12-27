"use client";

import type { ReactNode } from "react";
import { ChevronDown, CircleEllipsis } from "lucide-react";
import Link from "next/link";
import { NotificationBellDropdown } from "@/components/dashboard/NotificationBellDropdown";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

export function ProjectDetailHeader({
  projectId,
  projectName,
  showActionButton = true,
  showBreadcrumbChevron = true,
  actionContent,
  sectionLabel = "Overview",
}: {
  projectId: string;
  projectName: string;
  showActionButton?: boolean;
  showBreadcrumbChevron?: boolean;
  actionContent?: ReactNode;
  sectionLabel?: string;
}) {
  const { t } = useDashboardI18n();
  return (
    <div className="a8s-glass-card flex items-center justify-between gap-4 flex-wrap mt-5 rounded-2xl"
      style={{ padding: "16px 24px" }}
    >
      <div className="inline-flex items-center gap-3 min-w-0"
        style={{ flex: "1 1 0%", overflow: "hidden" }}
      >
        <Link 
          href="/dashboard"
          className="type-body-strong no-underline opacity-50 hover:opacity-100 transition-opacity"
          style={{
            color: "var(--dashboard-text)",
            fontSize: 14,
          }}
        >
          {t("Projects")}
        </Link>
        <span style={{ color: "var(--dashboard-muted)", fontSize: 14 }}>/</span>

        <span 
          className="type-body-strong overflow-hidden"
          style={{
            color: "var(--dashboard-text)",
            fontSize: 14,
            whiteSpace: "nowrap",
            textOverflow: "ellipsis",
          }}
        >
          {projectName}
        </span>

        {showBreadcrumbChevron ? (
          <ChevronDown size={16} color="var(--dashboard-muted)" />
        ) : null}
      </div>

      <div className="flex items-center gap-3 flex-wrap"
      >
        <span className="type-body-strong"
          style={{
            color: "var(--dashboard-text)",
            fontSize: 14,
          }}
        >
          {t(sectionLabel)}
        </span>
        {actionContent ? (
          actionContent
        ) : showActionButton ? (
          <Link className="a8s-btn-glass w-9 h-9 grid no-underline"
            href={`/project/${projectId}/deployments`}
            style={{
              placeItems: "center",
              color: "var(--dashboard-text)",
            }}
          >
            <CircleEllipsis size={18} />
          </Link>
        ) : null}
      </div>
    </div>
  );
}
