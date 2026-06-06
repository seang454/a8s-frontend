"use client";

import { LoaderCircle, RotateCcw, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { formatDetailedDeploymentTimestamp } from "@/lib/database-deployment-ui";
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
    return `v1.0.${release.versionNumber}`;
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
  if (!release.versionTag) {
    return "This release is missing a saved image tag.";
  }
  return null;
}

export function ReleaseRow({
  release,
  currentReleaseId,
  rollbackReleaseId,
  onRollback,
  minimal = false,
  statusOverride,
}: {
  release: LiveMonolithProjectReleaseRecord;
  currentReleaseId: string | null | undefined;
  rollbackReleaseId: string | null;
  onRollback: (release: LiveMonolithProjectReleaseRecord) => void;
  minimal?: boolean;
  statusOverride?: string | null;
}) {
  const status = getLiveMonolithProjectStatusPalette(statusOverride || release.status);
  const normalizedReleaseStatus = (statusOverride || release.status || "").trim().toUpperCase();
  const isFailedStatus = normalizedReleaseStatus === "FAILED";
  const isCurrentRelease = currentReleaseId === release.id;
  const rollbackUnavailableReason = getRollbackUnavailableReason(
    release,
    isCurrentRelease,
  );
  const canRollback = rollbackUnavailableReason === null;
  const rollbackBusy = rollbackReleaseId === release.id;

  /* ─── Minimal variant: overview card ─── */
  if (minimal) {
    return (
      <div
        className="flex flex-col sm:flex-row sm:items-center gap-3 px-4 py-2.5 border-b last:border-b-0"
        style={{ borderColor: "var(--dashboard-border-soft)" }}
      >
        {/* Label + "Current" pill */}
        <div className="flex-grow min-w-0 flex flex-wrap items-center gap-2 overflow-hidden">
          <span
            className="truncate font-medium"
            style={{ fontSize: 13, color: "var(--dashboard-text)" }}
          >
            {resolveReleaseLabel(release)}
          </span>
          {isCurrentRelease && (
            <span
              className="shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
              style={{
                background: "color-mix(in srgb, var(--dashboard-accent) 15%, transparent)",
                color: "var(--dashboard-accent)",
              }}
            >
              Current
            </span>
          )}
        </div>

        {/* Timestamp */}
        {release.createdAt && (
          <span
            className="shrink-0"
            style={{ fontSize: 11, color: "var(--dashboard-muted)" }}
          >
            {formatDetailedDeploymentTimestamp(release.createdAt)}
          </span>
        )}

        <div className="flex items-center gap-3 self-start sm:self-auto shrink-0">
          {/* Status badge */}
          <span
          className="shrink-0 inline-flex items-center justify-center"
          style={{
            height: 20,
            padding: "0 7px",
            borderRadius: 999,
            border: `1px solid ${status.border}`,
            background: status.background,
            color: status.text,
            fontSize: 10,
            fontWeight: 600,
            whiteSpace: "nowrap",
          }}
        >
          {status.label}
        </span>
        </div>
      </div>
    );
  }

  /* ─── Full variant: versions tab ─── */
  const metaParts = [
    release.branch ? `Branch ${release.branch}` : null,
    release.triggerType || null,
    release.appPort ? `Port ${release.appPort}` : null,
    release.buildNumber ? `Build #${release.buildNumber}` : null,
  ].filter(Boolean);

  return (
    <div
      className="flex flex-col sm:flex-row sm:items-center gap-3 px-4 py-2.5 border-b last:border-b-0"
      style={{ borderColor: "var(--dashboard-border-soft)" }}
    >
      {/* Left: label + meta */}
      <div className="flex-grow min-w-0 grid gap-0.5 overflow-hidden">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="font-semibold truncate"
            style={{ ...typography.bodySm, color: "var(--dashboard-text)", fontSize: 13 }}
          >
            {resolveReleaseLabel(release)}
          </span>
          {isCurrentRelease && (
            <span
              className="text-[10px] font-medium px-1.5 py-0.5 rounded-full shrink-0"
              style={{
                background: "color-mix(in srgb, var(--dashboard-accent) 15%, transparent)",
                color: "var(--dashboard-accent)",
              }}
            >
              Current
            </span>
          )}
        </div>

        <div
          className="flex items-center gap-1.5 flex-wrap"
          style={{ fontSize: 11, color: "var(--dashboard-muted)" }}
        >
          {metaParts.map((part, i) => (
            <span key={i} className="flex items-center gap-1.5">
              {i > 0 && <span className="opacity-30">·</span>}
              {part}
            </span>
          ))}
          {release.createdAt && (
            <>
              {metaParts.length > 0 && <span className="opacity-30">·</span>}
              <span>{formatDetailedDeploymentTimestamp(release.createdAt)}</span>
            </>
          )}
        </div>

        {release.statusMessage ? (
          <span
            className="truncate"
            style={{
              fontSize: 11,
              color: isFailedStatus ? "#f87171" : "var(--dashboard-muted-strong)",
            }}
            title={release.statusMessage}
          >
            {release.statusMessage}
          </span>
        ) : null}

        {release.url && (
          <a
            href={release.url}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1 hover:underline w-fit max-w-full"
            style={{ fontSize: 11, color: "var(--dashboard-accent)", textDecoration: "none" }}
          >
            <ExternalLink size={10} className="shrink-0" />
            <span className="truncate">{release.url}</span>
          </a>
        )}
      </div>

      <div className="flex items-center gap-3 self-start sm:self-auto shrink-0 mt-2 sm:mt-0 flex-wrap">
        {/* Status badge */}
        <span
        className="inline-flex items-center justify-center shrink-0"
        style={{
          height: 22,
          padding: "0 8px",
          borderRadius: 999,
          border: `1px solid ${status.border}`,
          background: status.background,
          color: status.text,
          fontSize: 10,
          fontWeight: 600,
          whiteSpace: "nowrap",
        }}
      >
        {status.label}
      </span>

      {/* Rollback button */}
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
        className="inline-flex items-center gap-1.5 border shrink-0"
        style={{
          height: 28,
          padding: "0 10px",
          borderRadius: 8,
          background: "var(--dashboard-panel)",
          borderColor: "var(--dashboard-border)",
          color: "var(--dashboard-text)",
          fontSize: 11,
          fontWeight: 500,
          cursor: rollbackBusy ? "progress" : canRollback ? "pointer" : "not-allowed",
          opacity: rollbackBusy || !canRollback ? 0.5 : 1,
        }}
      >
        {rollbackBusy ? (
          <LoaderCircle size={11} className="animate-spin" />
        ) : (
          <RotateCcw size={11} />
        )}
        Roll back
      </button>
      </div>
    </div>
  );
}
