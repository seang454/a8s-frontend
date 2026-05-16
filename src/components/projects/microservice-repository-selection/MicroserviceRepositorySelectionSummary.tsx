"use client";

import { ArrowRight, Sparkles, X } from "lucide-react";
import { RepoProviderMark } from "@/components/dashboard/RepoProviderMark";
import type {
  CanvasImportMode,
  CanvasSelectedRepository,
} from "@/types/project-canvas";
import { repositoryKey } from "./selection-helpers";

type LocalSourceDraft = {
  detectedServices: number;
  sourceLabel: string;
};

type Props = {
  canContinue: boolean;
  importMode: CanvasImportMode;
  localSourceDraft: LocalSourceDraft | null;
  selectedRepositories: CanvasSelectedRepository[];
  onClearSelection: () => void;
  onContinue: () => void;
  onImportLocal: () => void;
  onRemoveRepository: (repository: CanvasSelectedRepository) => void;
};

export function MicroserviceRepositorySelectionSummary({
  canContinue,
  importMode,
  localSourceDraft,
  selectedRepositories,
  onClearSelection,
  onContinue,
  onImportLocal,
  onRemoveRepository,
}: Props) {
  const hasLocalSourceDraft =
    selectedRepositories.length === 0 && Boolean(localSourceDraft);
  const resolvedLocalSourceDraft = hasLocalSourceDraft ? localSourceDraft : null;
  const continueLabel = hasLocalSourceDraft
    ? "Open Local Scan"
    : "Continue to Scan";
  const importLocalLabel = hasLocalSourceDraft
    ? "Replace Zip"
    : "Import Zip";

  return (
    <div className="grid gap-4 rounded-3xl border border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel)_96%,white_4%)_0%,var(--dashboard-panel-soft)_100%)] p-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="grid gap-1">
          <span className="text-[14px] font-semibold text-(--dashboard-text)">
            {hasLocalSourceDraft
              ? "Local source workspace"
              : importMode === "mono-repo"
              ? "Mono repo workspace"
              : "Multi repo workspace"}
          </span>
          <span className="text-[13px] leading-6 text-(--dashboard-muted)">
            {hasLocalSourceDraft
              ? "This path scans one uploaded zip file and detects the services inside it before opening the canvas."
              : importMode === "mono-repo"
              ? "This path scans one repository and detects multiple services inside it."
              : "This path collects several repositories, scans them one by one, and merges the detected services into one canvas."}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex min-h-7.5 items-center justify-center rounded-full border border-(--dashboard-border) bg-(--dashboard-panel) px-3 text-[12px] font-semibold text-(--dashboard-muted-strong)">
            {hasLocalSourceDraft
              ? `${resolvedLocalSourceDraft?.detectedServices ?? 0} detected`
              : `${selectedRepositories.length} selected`}
          </span>
          {selectedRepositories.length > 0 ? (
            <button
              type="button"
              onClick={onClearSelection}
              className="inline-flex min-h-7.5 items-center justify-center rounded-full border border-(--dashboard-border) bg-[color-mix(in_srgb,var(--dashboard-panel-soft)_72%,transparent)] px-3 text-[12px] font-semibold text-(--dashboard-muted-strong)"
            >
              Clear selection
            </button>
          ) : null}
        </div>
      </div>

      {selectedRepositories.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {selectedRepositories.map((repository) => (
            <span
              key={repositoryKey(repository)}
              className="inline-flex min-h-8 items-center gap-2 rounded-full border border-[color-mix(in_srgb,var(--dashboard-accent)_22%,var(--dashboard-border)_78%)] bg-(--dashboard-accent-soft) px-3 text-[12px] font-semibold text-(--dashboard-accent)"
            >
              <RepoProviderMark provider={repository.provider} compact />
              <span className="max-w-88 truncate">
                {repository.fullName}
              </span>
              <button
                type="button"
                onClick={() => onRemoveRepository(repository)}
                className="inline-flex h-5.5 w-5.5 items-center justify-center rounded-full border border-[color-mix(in_srgb,var(--dashboard-accent)_24%,transparent)] bg-[color-mix(in_srgb,var(--dashboard-panel)_84%,transparent)] text-(--dashboard-accent)"
                aria-label={`Remove ${repository.fullName}`}
                title={`Remove ${repository.fullName}`}
              >
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
      ) : hasLocalSourceDraft ? (
        <div className="flex flex-wrap gap-2">
          <span className="inline-flex min-h-8 items-center gap-2 rounded-full border border-[color-mix(in_srgb,var(--dashboard-accent)_22%,var(--dashboard-border)_78%)] bg-(--dashboard-accent-soft) px-3 text-[12px] font-semibold text-(--dashboard-accent)">
            <Sparkles size={13} />
            <span className="max-w-96 truncate">
              {resolvedLocalSourceDraft?.sourceLabel || "Uploaded zip"}
            </span>
          </span>
        </div>
      ) : (
        <div className="rounded-[18px] border border-dashed border-(--dashboard-border) bg-[color-mix(in_srgb,var(--dashboard-panel)_84%,transparent)] px-4 py-3 text-[13px] leading-6 text-(--dashboard-muted)">
          {importMode === "mono-repo"
            ? "Select one repository to continue into the scan step."
            : "Add the repositories that belong to this microservice workspace, then continue to scan them together."}
        </div>
      )}

      {/* {primaryRepository ? (
        <div className="rounded-[18px] border border-(--dashboard-border) bg-(--dashboard-panel) px-4 py-3 text-[13px] leading-6 text-(--dashboard-muted)">
          Lead repository:{" "}
          <span className="font-semibold text-(--dashboard-text)">
            {primaryRepository.fullName}
          </span>
          . Its default branch will seed the workspace draft, while each detected service still keeps its own repository and branch metadata.
        </div>
      ) : null} */}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-(--dashboard-border) pt-2.5">
        <div className="grid gap-1">
          <span className="text-[14px] font-semibold text-(--dashboard-text)">
            {hasLocalSourceDraft
              ? "Resume the local source scan or switch back to repositories."
              : importMode === "mono-repo"
              ? "Pick the repository you want to scan next."
              : "Build the repo set you want to scan together."}
          </span>
          <span className="text-[12px] text-(--dashboard-muted)">
            {hasLocalSourceDraft
              ? "Your uploaded source is already staged. Open the local scan page to rescan it or continue into the canvas."
              : selectedRepositories.length > 0
              ? "You can remove repos here or change the selection directly from the list."
              : "The scan step will stay disabled until at least one repository is selected."}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={onImportLocal}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-[18px] border border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel)_96%,white_4%)_0%,var(--dashboard-panel-soft)_100%)] px-4 text-[14px] font-bold text-(--dashboard-text)"
          >
            <Sparkles size={15} />
            {importLocalLabel}
          </button>
          <button
            type="button"
            onClick={onContinue}
            disabled={!canContinue}
            className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-[18px] px-4 text-[14px] font-bold ${
              canContinue
                ? "bg-[linear-gradient(135deg,var(--primary),var(--secondary))] text-[#fff7ed] shadow-[0_6px_14px_rgb(255_106_24/0.14)]"
                : "cursor-not-allowed bg-[color-mix(in_srgb,var(--dashboard-panel-soft)_80%,white_20%)] text-white/80"
            }`}
          >
            <Sparkles size={15} />
            {continueLabel}
            <ArrowRight size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
