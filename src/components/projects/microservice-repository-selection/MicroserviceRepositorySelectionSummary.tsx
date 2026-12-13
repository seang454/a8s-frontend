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
  children?: React.ReactNode;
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
  children,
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
    <div className="a8s-glass-card grid gap-4 rounded-[24px] p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="grid gap-1">
          <span className="text-[15px] font-bold text-content">
            {hasLocalSourceDraft
              ? "Local source workspace"
              : importMode === "mono-repo"
              ? "Mono repo workspace"
              : "Multi repo workspace"}
          </span>
          <span className="text-[13px] leading-relaxed text-muted">
            {hasLocalSourceDraft
              ? "This path scans one uploaded zip file and detects the services inside it before opening the canvas."
              : importMode === "mono-repo"
              ? "This path scans one repository and detects multiple services inside it."
              : "This path collects several repositories, scans them one by one, and merges the detected services into one canvas."}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="a8s-glass-elevated inline-flex h-8 items-center justify-center rounded-full px-3 text-xs font-semibold text-content">
            {hasLocalSourceDraft
              ? `${resolvedLocalSourceDraft?.detectedServices ?? 0} detected`
              : `${selectedRepositories.length} selected`}
          </span>
          {selectedRepositories.length > 0 ? (
            <button
              type="button"
              onClick={onClearSelection}
              className="a8s-btn-glass h-8 px-3 text-xs font-semibold"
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
              className="inline-flex h-8 items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 text-xs font-semibold text-primary"
            >
              <RepoProviderMark provider={repository.provider} compact />
              <span className="max-w-88 truncate">
                {repository.fullName}
              </span>
              <button
                type="button"
                onClick={() => onRemoveRepository(repository)}
                className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary/15 text-primary hover:bg-primary/25 cursor-pointer"
                aria-label={`Remove ${repository.fullName}`}
                title={`Remove ${repository.fullName}`}
              >
                <X size={11} />
              </button>
            </span>
          ))}
        </div>
      ) : hasLocalSourceDraft ? (
        <div className="flex flex-wrap gap-2">
          <span className="inline-flex h-8 items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 text-xs font-semibold text-primary">
            <Sparkles size={12} />
            <span className="max-w-96 truncate">
              {resolvedLocalSourceDraft?.sourceLabel || "Uploaded zip"}
            </span>
          </span>
        </div>
      ) : (
        <div className="a8s-glass-subcard rounded-[14px] border-dashed px-4 py-3 text-[13px] text-muted">
          {importMode === "mono-repo"
            ? "Select one repository above to continue into the scan step."
            : "Add the repositories that belong to this microservice workspace, then continue to scan them together."}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--app-border)] pt-3.5">
        <div className="grid gap-0.5">
          <span className="text-sm font-bold text-content">
            {hasLocalSourceDraft
              ? "Resume the local source scan or switch back to repositories."
              : importMode === "mono-repo"
              ? "Pick the repository you want to scan next."
              : "Build the repo set you want to scan together."}
          </span>
          <span className="text-[13px] text-muted">
            {hasLocalSourceDraft
              ? "Your uploaded source is already staged. Open the local scan page to rescan it or continue into the canvas."
              : selectedRepositories.length > 0
              ? "You can remove repos here or change the selection directly from the list."
              : "The scan step will stay disabled until at least one repository is selected."}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onImportLocal}
            className="a8s-btn-glass h-10 px-4 text-sm font-semibold"
          >
            <Sparkles size={14} className="text-primary" />
            {importLocalLabel}
          </button>
          {children}
          <button
            type="button"
            onClick={onContinue}
            disabled={!canContinue}
            className={`inline-flex h-10 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition-all ${
              canContinue
                ? "a8s-btn-primary cursor-pointer"
                : "border border-[var(--app-border)] bg-[var(--app-surface-strong)] text-muted opacity-70 cursor-not-allowed"
            }`}
          >
            <Sparkles size={14} />
            {continueLabel}
            <ArrowRight size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
