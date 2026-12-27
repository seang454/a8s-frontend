"use client";

import Link from "next/link";
import { ExternalLink, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { formatDetailedDeploymentTimestamp } from "@/lib/database-deployment-ui";
import { getLiveMonolithProjectStatusPalette } from "@/lib/live-project-client";
import type { LiveMonolithProjectReleaseRecord } from "@/types/live-project";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { translateNow } from "@/lib/i18n/dashboardCopy";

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
  const { t } = useDashboardI18n();
  const status = getLiveMonolithProjectStatusPalette(
    statusOverride || release.status,
  );
  const normalizedReleaseStatus = (statusOverride || release.status || "")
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
  const rollbackUnavailableReason = getRollbackUnavailableReason(
    release,
    isCurrentRelease,
  );
  const canRollback = rollbackUnavailableReason === null;
  const rollbackBusy = rollbackReleaseId === release.id;

  const logsHref = release.projectId
    ? `/project/${release.projectId}/logs`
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
            {t(resolveReleaseLabel(release))}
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
        {!minimal && !isCurrentRelease ? (
          <button
            type="button"
            disabled={rollbackBusy}
            onClick={() => {
              if (!canRollback) {
                toast.info(rollbackUnavailableReason || translateNow("Rollback unavailable."));
                return;
              }
              onRollback(release);
            }}
            className={`a8s-btn-glass h-9 px-4 text-[13px] ${canRollback ? "" : "opacity-50"}`}
            title={t(rollbackUnavailableReason) || t("Roll back to this version")}
          >
            {rollbackBusy ? <LoaderCircle size={14} className="animate-spin" /> : null}
            Rollback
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
