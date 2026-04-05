import Link from "next/link";
import { typography } from "@/styles/typography";
import { DeploymentActionButton } from "@/components/deployments/DeploymentActionButton";
import { DeploymentStatusBadge } from "@/components/deployments/DeploymentStatusBadge";

export function DeploymentDetailHeader({
  projectHref,
  projectName,
  deploymentId,
  repoUrl,
  statusLabel,
  healthTone,
}: {
  projectHref: string;
  projectName: string;
  deploymentId: string;
  repoUrl: string;
  statusLabel: string;
  healthTone: "success" | "warning" | "neutral";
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
      <div style={{ display: "grid", gap: 6 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            flexWrap: "wrap",
            ...typography.bodySm,
            color: "var(--dashboard-muted)",
          }}
        >
          <Link href="/deployments" style={{ color: "inherit", textDecoration: "none" }}>
            Deployment
          </Link>
          <span>/</span>
          <Link href={projectHref} style={{ color: "inherit", textDecoration: "none" }}>
            {projectName}
          </Link>
          <span>/</span>
        </div>
        <h2
          style={{
            ...typography.bodyStrong,
            margin: 0,
            color: "var(--dashboard-text)",
            fontSize: 20,
          }}
        >
          {deploymentId}
        </h2>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          flexWrap: "wrap",
        }}
      >
        <DeploymentStatusBadge
          label={statusLabel}
          tone={healthTone === "success" ? "success" : "warning"}
        />
        <DeploymentActionButton
          label="Repository"
          href={repoUrl}
          tone="primary"
          external
          showArrow
        />
      </div>
    </div>
  );
}
