"use client";

import { LoaderCircle, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { formatDetailedDeploymentTimestamp } from "@/lib/database-deployment-ui";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import { getLiveMonolithProjectStatusPalette } from "@/lib/live-project-client";
import type { LiveMonolithProjectReleaseRecord } from "@/types/live-project";

function resolveReleaseLabel(release: LiveMonolithProjectReleaseRecord) {
  if (release.versionTag) {
    return release.versionTag;
  }
  if (release.versionName) {
    return release.versionName;
  }
  if (typeof release.versionNumber === "number") {
    return `Release ${release.versionNumber}`;
  }
  return release.appName;
}

function getRollbackUnavailableReason(
  release: LiveMonolithProjectReleaseRecord,
  isCurrentRelease: boolean,
) {
  if (isCurrentRelease) {
    return "This release is already current.";
  }
  if (release.status.toUpperCase() !== "DEPLOYED") {
    return "Rollback is only available for deployed releases.";
  }
  if (!release.versionTag) {
    return "This release is missing a saved image tag.";
  }
  if (!release.framework) {
    return "This release is missing a saved framework.";
  }
  return null;
}

export function ReleaseRow({
  release,
  currentReleaseId,
  rollbackReleaseId,
  onRollback,
}: {
  release: LiveMonolithProjectReleaseRecord;
  currentReleaseId: string | null | undefined;
  rollbackReleaseId: string | null;
  onRollback: (release: LiveMonolithProjectReleaseRecord) => void;
}) {
  const status = getLiveMonolithProjectStatusPalette(release.status);
  const isCurrentRelease = currentReleaseId === release.id;
  const rollbackUnavailableReason = getRollbackUnavailableReason(
    release,
    isCurrentRelease,
  );
  const canRollback = rollbackUnavailableReason === null;
  const rollbackBusy = rollbackReleaseId === release.id;
  const secondaryLine = [
    release.branch ? `Branch ${release.branch}` : null,
    release.framework || null,
    release.triggerType || null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div
      className="grid gap-2 rounded-4"
      style={{
        padding: "13px 14px",
        borderRadius: borderRadius.lg,
        border: "1px solid var(--dashboard-border)",
        background:
          "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent) 100%)",
      }}
    >
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="grid gap-1">
          <strong
            style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}
          >
            {resolveReleaseLabel(release)}
          </strong>
          {secondaryLine ? (
            <span
              style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}
            >
              {secondaryLine}
            </span>
          ) : null}
        </div>

        <span
          className="inline-flex items-center justify-center"
          style={{
            minHeight: 28,
            padding: "0 10px",
            borderRadius: borderRadius.pill,
            border: `1px solid ${status.border}`,
            background: status.background,
            color: status.text,
            ...typography.caption,
            flexShrink: 0,
          }}
        >
          {status.label}
        </span>
      </div>

      <div
        className="flex items-center justify-between gap-3 flex-wrap"
        style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}
      >
        <span>
          {release.appPort ? `Port ${release.appPort}` : "Port pending"}
          {release.buildNumber ? ` · Build #${release.buildNumber}` : ""}
        </span>
        <span className="inline-flex items-center gap-2 flex-wrap">
          <span>
            {release.createdAt
              ? formatDetailedDeploymentTimestamp(release.createdAt)
              : "Just now"}
          </span>
          {isCurrentRelease ? (
            <span style={{ color: "var(--dashboard-accent)" }}>Current</span>
          ) : null}
        </span>
      </div>

      {release.url ? (
        <a
          href={release.url}
          target="_blank"
          rel="noreferrer"
          style={{
            ...typography.bodySm,
            color: "var(--dashboard-accent)",
            textDecoration: "none",
            overflowWrap: "anywhere",
          }}
        >
          {release.url}
        </a>
      ) : null}

      <button
        type="button"
        onClick={() => {
          if (rollbackUnavailableReason) {
            toast.info(rollbackUnavailableReason);
            return;
          }
          onRollback(release);
        }}
        disabled={rollbackBusy}
        aria-disabled={!canRollback || rollbackBusy}
        title={rollbackUnavailableReason || "Roll back to this release"}
        className="inline-flex items-center gap-2 border-0"
        style={{
          justifySelf: "start",
          minHeight: 34,
          padding: "0 14px",
          borderRadius: borderRadius.lg,
          background: "var(--dashboard-panel)",
          color: "var(--dashboard-text)",
          cursor: rollbackBusy ? "progress" : canRollback ? "pointer" : "not-allowed",
          opacity: rollbackBusy || !canRollback ? 0.62 : 1,
        }}
      >
        {rollbackBusy ? (
          <LoaderCircle size={14} className="animate-spin" />
        ) : (
          <RotateCcw size={14} />
        )}
        Roll back
      </button>
    </div>
  );
}
