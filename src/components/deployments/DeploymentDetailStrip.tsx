import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function DeploymentDetailStrip({
  icon: Icon,
  children,
}: {
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <div className="inline-flex items-center gap-2.5 min-w-0 type-body-sm"
      style={{
        color: "var(--dashboard-text)",
      }}
    >
      <Icon size={15} color="var(--dashboard-muted)" />
      <span className="min-w-0 overflow-hidden"
        style={{
          whiteSpace: "nowrap",
          textOverflow: "ellipsis",
        }}
      >
        {children}
      </span>
    </div>
  );
}
