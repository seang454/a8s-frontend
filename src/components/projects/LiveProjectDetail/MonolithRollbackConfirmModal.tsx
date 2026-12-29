"use client";

import { useEffect } from "react";
import { LoaderCircle, RotateCcw, X } from "lucide-react";
import { ViewportPortal } from "@/components/ui/viewport-portal";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { formatDetailedDeploymentTimestamp } from "@/lib/database-deployment-ui";
import { getOnlineBuild } from "@/lib/monolith-deployment";
import type { LiveMonolithProjectReleaseRecord } from "@/types/live-project";

/** Asks before an earlier version replaces the one that visitors see now. */
export function MonolithRollbackConfirmModal({
  release,
  projectName,
  loading,
  onCancel,
  onConfirm,
}: {
  release: LiveMonolithProjectReleaseRecord | null;
  projectName: string;
  loading: boolean;
  onCancel: () => void;
  onConfirm: (release: LiveMonolithProjectReleaseRecord) => void;
}) {
  const { t } = useDashboardI18n();
  const open = release !== null;

  useEffect(() => {
    if (!open) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !loading) {
        onCancel();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [loading, onCancel, open]);

  if (!release) {
    return null;
  }

  return (
    <ViewportPortal>
      <div
        className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-950/50 p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="monolith-rollback-title"
        onClick={() => {
          if (!loading) {
            onCancel();
          }
        }}
      >
        <div
          className="a8s-glass-panel grid w-full max-w-[480px] gap-4 rounded-2xl p-6"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="grid min-w-0 gap-1">
              <h2 id="monolith-rollback-title" className="m-0 text-base font-semibold text-content">
                {t("Go back to build #{0}?", [getOnlineBuild(release) ?? ""])}
              </h2>
              <p className="m-0 truncate text-[13px] tabular-nums text-muted">
                {projectName} · {formatDetailedDeploymentTimestamp(release.createdAt)}
              </p>
            </div>
            <button
              type="button"
              onClick={onCancel}
              disabled={loading}
              className="a8s-form-close-btn shrink-0 disabled:opacity-50"
              aria-label={t("Close")}
            >
              <X size={18} />
            </button>
          </div>

          <ul className="m-0 grid list-disc gap-1.5 pl-5 text-[13.5px] leading-relaxed text-soft">
            <li>{t("Your app runs this earlier version again after about a minute. Nothing is built.")}</li>
            <li>{t("Environment variables stay as they are now, and data in databases does not change.")}</li>
            <li>{t("The next deployment puts the newest code online again.")}</li>
          </ul>

          <div className="flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={onCancel}
              disabled={loading}
              className="a8s-form-cancel-btn disabled:cursor-not-allowed disabled:opacity-50"
            >
              {t("Cancel")}
            </button>
            <button
              type="button"
              onClick={() => onConfirm(release)}
              disabled={loading}
              className="a8s-form-submit-btn"
            >
              {loading ? <LoaderCircle size={16} className="animate-spin" /> : <RotateCcw size={16} />}
              {t("Rollback")}
            </button>
          </div>
        </div>
      </div>
    </ViewportPortal>
  );
}
