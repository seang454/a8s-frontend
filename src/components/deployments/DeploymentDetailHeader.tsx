import Link from "next/link";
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
  const showRepositoryButton = /^https?:\/\//i.test(repoUrl);
  return (
    <div className="flex items-center justify-between gap-4 flex-wrap"
    >
      <div className="grid gap-1.5">
        <div className="flex items-center gap-1.5 flex-wrap type-body-sm"
          style={{
            color: "var(--dashboard-muted)",
          }}
        >
          <Link className="no-underline" href="/deployments" style={{
            color: "inherit",
          }}>
            Deployment
          </Link>
          <span>/</span>
          <Link className="no-underline" href={projectHref} style={{
            color: "inherit",
          }}>
            {projectName}
          </Link>
          <span>/</span>
        </div>
        <h2 className="type-body-strong m-0"
          style={{
            color: "var(--dashboard-text)",
            fontSize: 20,
          }}
        >
          {deploymentId}
        </h2>
      </div>

      <div className="flex items-center gap-2.5 flex-wrap"
      >
        <DeploymentStatusBadge
          label={statusLabel}
          tone={healthTone === "success" ? "success" : "warning"}
        />
        {showRepositoryButton ? (
          <DeploymentActionButton
            label="Repository"
            href={repoUrl}
            tone="primary"
            external
            showArrow
          />
        ) : null}
      </div>
    </div>
  );
}
