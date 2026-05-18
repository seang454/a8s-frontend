import { FolderSearch2, LoaderCircle } from "lucide-react";
import type { CanvasImportMode } from "@/types/project-canvas";
import { ScanStatus } from "@/types/micro-import-content";

interface EmptyServicesStateProps {
  scanStatus: ScanStatus;
  importMode: CanvasImportMode;
  isLocal?: boolean;
}

export function EmptyServicesState({
  scanStatus,
  importMode,
  isLocal = false,
}: EmptyServicesStateProps) {
  const isLoading = scanStatus === "loading";

  const title = isLoading
    ? isLocal
      ? "Scanning local source"
      : "Scanning repositories..."
    : "No components detected yet";

  const description = isLoading
    ? isLocal
      ? "We are walking the uploaded source tree, checking manifests, Dockerfiles, entrypoints, and ports."
      : importMode === "mono-repo"
        ? "We're scanning the selected repository now. Detected services will appear here as soon as the backend responds."
        : "We're scanning the selected repositories now. The combined service result will appear here as each scan completes."
    : isLocal
      ? "Choose a zip on the left, then run a scan to preview the detected services here."
      : importMode === "mono-repo"
        ? "Run the repository scan and this stage will fill with detected microservices from the selected repo."
        : "Run the repository batch scan and this stage will fill with the combined services from the selected repositories.";

  return (
    <div className="grid min-h-104 place-items-center rounded-3xl border border-dashed border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel)_92%,transparent)_0%,color-mix(in_srgb,var(--dashboard-panel-soft)_88%,transparent)_100%)] p-8 text-center">
      <div className="grid max-w-md gap-4">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-(--dashboard-accent-soft) text-(--dashboard-accent)">
          {isLoading ? (
            <LoaderCircle size={28} className="animate-spin" />
          ) : (
            <FolderSearch2 size={28} />
          )}
        </span>
        <span className="text-[24px] font-bold text-(--dashboard-text)">{title}</span>
        <span className="text-[15px] leading-7 text-(--dashboard-muted)">{description}</span>
      </div>
    </div>
  );
}