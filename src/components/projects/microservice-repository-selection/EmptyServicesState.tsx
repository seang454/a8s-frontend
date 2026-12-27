"use client";

import { FolderSearch2, LoaderCircle } from "lucide-react";
import type { CanvasImportMode } from "@/types/project-canvas";
import { ScanStatus } from "@/types/micro-import-content";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

interface EmptyServicesStateProps {
  scanStatus: ScanStatus;
  importMode: CanvasImportMode;
  isLocal?: boolean;
  onQuickScan?: () => void;
  canQuickScan?: boolean;
}

export function EmptyServicesState({
  scanStatus,
  importMode,
  isLocal = false,
  onQuickScan,
  canQuickScan = false,
}: EmptyServicesStateProps) {
  const { t } = useDashboardI18n();
  const isLoading = scanStatus === "loading";

  const title = isLoading
    ? isLocal
      ? "Scanning local archive..."
      : "Scanning repository..."
    : "Ready to detect services";

  const description = isLoading
    ? isLocal
      ? "Inspecting your uploaded archive for deployable services and manifests."
      : importMode === "mono-repo"
        ? "Analyzing folders, build manifests, and Dockerfiles to detect deployable microservices."
        : "Scanning each selected repository and merging detected services into one workspace."
    : isLocal
      ? "Upload a zip file on the left, then start the scan to preview detected services here."
      : importMode === "mono-repo"
        ? "Run a quick scan to automatically detect deployable microservices, frameworks, and ports."
        : "Run a batch scan to detect and merge services from all selected repositories.";

  return (
    <div className="a8s-glass-subcard grid min-h-[290px] place-items-center rounded-xl border-dashed p-8 text-center">
      <div className="grid max-w-sm justify-items-center gap-3">
        <span className="grid h-13 w-13 place-items-center rounded-xl bg-primary/10 text-primary">
          {isLoading ? (
            <LoaderCircle size={24} className="animate-spin" />
          ) : (
            <FolderSearch2 size={24} />
          )}
        </span>
        <div className="grid gap-1">
          <span className="text-sm font-semibold text-content">{t(title)}</span>
          <span className="text-[13px] leading-relaxed text-muted">
            {t(description)}
          </span>
        </div>
        {!isLoading && onQuickScan ? (
          <button
            type="button"
            disabled={!canQuickScan}
            onClick={onQuickScan}
            className="a8s-btn-primary mt-1 h-9 px-4 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FolderSearch2 size={14} />
            {importMode === "mono-repo" ? t("Start Scan Now") : t("Scan All Repos")}
          </button>
        ) : null}
      </div>
    </div>
  );
}
