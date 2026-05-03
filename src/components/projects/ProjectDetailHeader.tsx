import type { ReactNode } from "react";
import { ChevronDown, CircleEllipsis } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { getPublicAssetUrl } from "@/lib/assets";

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
      >
        <span className="w-6 h-4 grid"
          style={{
            placeItems: "center",
            flexShrink: 0,
          }}
        >
          <Image className="object-contain"
            src={getPublicAssetUrl("/logo/Logo.svg")}
            alt="A8S"
            width={24}
            height={16}
            sizes="24px"
          />
        </span>
        <Link className="type-body-strong overflow-hidden no-underline"
          href="/dashboard"
          style={{
            color: "var(--dashboard-text)",
            fontSize: 16,
            whiteSpace: "nowrap",
            textOverflow: "ellipsis",
          }}
        >
          {projectName}
        </Link>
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
      </div>
    </div>
  );
}
