"use client";

import { LoaderCircle } from "lucide-react";
import { ScanProgress } from "@/types/micro-import-content";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

interface ScanProgressBannerProps {
  progress: ScanProgress;
  fallbackLabel?: string;
}

export function ScanProgressBanner({
  progress,
  fallbackLabel = "selected repositories",
}: ScanProgressBannerProps) {
  const { t } = useDashboardI18n();
  const percent =
    progress.total > 0
      ? Math.min(100, Math.max(12, Math.round((progress.current / progress.total) * 100)))
      : 20;

  return (
    <div className="a8s-card-selected grid gap-2.5 rounded-2xl p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
            <LoaderCircle size={14} className="animate-spin" />
          </span>
          <div className="grid min-w-0 gap-0.5">
            <span className="text-[11px] font-semibold text-primary">
              {t("Scanning in progress")}
            </span>
            <span className="truncate text-sm font-semibold text-content">
              {progress.repository || t(fallbackLabel)}
            </span>
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
          {progress.current} / {progress.total}
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--app-surface-strong)]">
        <div
          className="h-full rounded-full bg-primary transition-all duration-200"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
