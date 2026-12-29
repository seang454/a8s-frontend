"use client";

import Link from "next/link";
import { ExternalLink, LoaderCircle } from "lucide-react";
import { formatDetailedDeploymentTimestamp } from "@/lib/database-deployment-ui";
import { getLiveMonolithProjectStatusPalette } from "@/lib/live-project-client";
import { getOnlineBuild } from "@/lib/monolith-deployment";
import type { LiveMonolithProjectReleaseRecord } from "@/types/live-project";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

function resolveReleaseLabel(release: LiveMonolithProjectReleaseRecord) {
  if (release.versionTag) {
    return release.versionTag;
  }
  if (release.versionName) {
    return release.versionName;
  }
  if (typeof release.buildNumber === "number") {
    return `Build #${release.buildNumber}`;
  }
  if (typeof release.versionNumber === "number") {
    return `v1.0.${release.versionNumber}`;
  }
  return release.appName;
}

export function ReleaseRow({
  release,
  currentReleaseId,
  onlineBuild = null,
  rollbackReleaseId,
  onRollback,
  minimal = false,
}: {
  release: LiveMonolithProjectReleaseRecord;
  currentReleaseId: string | null | undefined;
  /** The build whose version visitors see now */
  onlineBuild?: number | null;
  rollbackReleaseId: string | null;
  onRollback: (release: LiveMonolithProjectReleaseRecord) => void;
  minimal?: boolean;
}) {
  const { t } = useDashboardI18n();
  // The build's own status: the project's one may still be about the build before
  const status = getLiveMonolithProjectStatusPalette(release.status);
  const normalizedReleaseStatus = (release.status || "")
    .trim()
    .toUpperCase();
  const isSuccessStatus =
    normalizedReleaseStatus === "DEPLOYED" ||
    normalizedReleaseStatus === "SUCCESS" ||
    normalizedReleaseStatus === "READY";
  const isFailedStatus =
    normalizedReleaseStatus === "FAILED" ||
    normalizedReleaseStatus === "ERROR" ||
    normalizedReleaseStatus === "CANCELED";
  const isCurrentRelease = currentReleaseId === release.id;
  const build = getOnlineBuild(release);
  const isOnline = build !== null && build === onlineBuild;
  const rollbackBusy = rollbackReleaseId === release.id;

  const logsHref = release.projectId
    ? `/project/${release.projectId}/logs?build=${encodeURIComponent(release.id)}`
    : null;

  const details = [
    release.createdAt ? formatDetailedDeploymentTimestamp(release.createdAt) : null,
    release.branch,
    release.framework,
    release.appPort && !minimal ? `:${release.appPort}` : null,
    release.triggerType && !minimal ? release.triggerType.toLowerCase() : null,
  ].filter(Boolean);

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4">
      <div className="grid min-w-0 flex-[1_1_260px] gap-0.5">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3">
          <span className="truncate text-[13.5px] font-medium text-content">
            {release.rollbackTo ? t("Back to build #{0}", [release.rollbackTo]) : t(resolveReleaseLabel(release))}
          </span>
          <span
            className="inline-flex items-center gap-1.5 text-[13px] font-medium"
            style={{ color: status.text }}
          >
            {isSuccessStatus || isFailedStatus ? (
              <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
            ) : (
              <LoaderCircle size={12} className="animate-spin" />
            )}
            {t(status.label)}
          </span>
          {isCurrentRelease ? (
            <span className="rounded-full bg-(--app-surface-strong) px-2 py-0.5 text-[11px] font-medium text-soft">
              {t("Latest")}
            </span>
          ) : null}
        </div>
        <span className="truncate text-[13px] tabular-nums text-muted">{details.join(" · ")}</span>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {!minimal && !isCurrentRelease && isSuccessStatus && build !== null ? (
          <button
            type="button"
            disabled={rollbackBusy || isOnline}
            onClick={() => onRollback(release)}
            className="a8s-btn-glass h-9 px-4 text-[13px] disabled:cursor-not-allowed disabled:opacity-50"
            title={isOnline ? t("This version is already online.") : t("Roll back to this version")}
          >
            {rollbackBusy ? <LoaderCircle size={14} className="animate-spin" /> : null}
            {t("Rollback")}
          </button>
        ) : null}
        {logsHref ? (
          <Link href={logsHref} className="a8s-btn-glass h-9 px-4 text-[13px] no-underline">
            {t("Build Logs")}
          </Link>
        ) : null}
        {!minimal && release.url && !isFailedStatus ? (
          <a
            href={release.url}
            target="_blank"
            rel="noreferrer"
            className="a8s-btn-glass size-9 p-0 no-underline"
            aria-label={t("Open live deployment")}
            title={t("Open live deployment")}
          >
            <ExternalLink size={14} />
          </a>
        ) : null}
      </div>
    </div>
  );
}
