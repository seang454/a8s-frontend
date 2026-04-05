import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { typography } from "@/styles/typography";

export function DeploymentDetailStrip({
  icon: Icon,
  children,
}: {
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 10,
        minWidth: 0,
        ...typography.bodySm,
        color: "var(--dashboard-text)",
      }}
    >
      <Icon size={15} color="var(--dashboard-muted)" />
      <span
        style={{
          minWidth: 0,
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
        }}
      >
        {children}
      </span>
    </div>
  );
}
