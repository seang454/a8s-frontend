import type { ReactNode } from "react";
import { ChevronDown, CircleEllipsis } from "lucide-react";
import Link from "next/link";
import { NotificationBellDropdown } from "@/components/dashboard/NotificationBellDropdown";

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
  return (
    <div className="flex items-center justify-between gap-4 flex-wrap mt-5"
    >
      <div className="inline-flex items-center gap-3 min-w-0"
        style={{ flex: "1 1 0%", overflow: "hidden" }}
      >
        <Link 
          href="/dashboard"
          className="type-body-strong no-underline opacity-50 hover:opacity-100 transition-opacity"
          style={{
            color: "var(--dashboard-text)",
            fontSize: 16,
          }}
        >
          Projects
        </Link>
        <span style={{ color: "var(--dashboard-muted)", fontSize: 16 }}>/</span>

        <span 
          className="type-body-strong overflow-hidden"
          style={{
            color: "var(--dashboard-text)",
            fontSize: 16,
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
            fontSize: 16,
          }}
        >
          {sectionLabel}
        </span>
        {actionContent ? (
          actionContent
        ) : showActionButton ? (
          <Link className="w-11 h-11 rounded-3 grid no-underline"
            href={`/project/${projectId}/deployments`}
            style={{
              border: "1px solid var(--dashboard-border)",
              background: "var(--dashboard-panel)",
              placeItems: "center",
              color: "var(--dashboard-text)",
            }}
          >
            <CircleEllipsis size={18} />
          </Link>
        ) : null}
        <NotificationBellDropdown />
      </div>
    </div>
  );
}
