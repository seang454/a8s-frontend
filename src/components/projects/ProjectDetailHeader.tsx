import { ChevronDown, CircleEllipsis } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { getPublicAssetUrl } from "@/lib/assets";
import { typography } from "@/styles/typography";

export function ProjectDetailHeader({
  projectId,
  projectName,
}: {
  projectId: string;
  projectName: string;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 16,
        flexWrap: "wrap",
      }}
    >
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 12,
          minWidth: 0,
        }}
      >
        <span
          style={{
            width: 24,
            height: 16,
            display: "grid",
            placeItems: "center",
            flexShrink: 0,
          }}
        >
          <Image
            src={getPublicAssetUrl("/logo/Logo.svg")}
            alt="A8S"
            width={24}
            height={16}
            sizes="24px"
            style={{ width: "24px", height: "16px", objectFit: "contain" }}
          />
        </span>
        <Link
          href="/dashboard"
          style={{
            ...typography.bodyStrong,
            color: "var(--dashboard-text)",
            fontSize: 16,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            textDecoration: "none",
          }}
        >
          {projectName}
        </Link>
        <ChevronDown size={16} color="var(--dashboard-muted)" />
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <span
          style={{
            ...typography.bodyStrong,
            color: "var(--dashboard-text)",
            fontSize: 16,
          }}
        >
          Overview
        </span>
        <Link
          href={`/project/${projectId}/deployments`}
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            border: "1px solid var(--dashboard-border)",
            background: "var(--dashboard-panel)",
            display: "grid",
            placeItems: "center",
            color: "var(--dashboard-text)",
            textDecoration: "none",
          }}
        >
          <CircleEllipsis size={18} />
        </Link>
      </div>
    </div>
  );
}
