"use client";

import { useRef, type ChangeEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileArchive,
  FolderSearch2,
  LoaderCircle,
  Sparkles,
  Upload,
  Workflow,
} from "lucide-react";
import type { CanvasImportedService } from "@/types/project-canvas";
import {
  PROJECT_NAME_MAX_LENGTH,
  ScanProgress,
  ScanStatus,
} from "@/types/micro-import-content";
import { Field } from "./Field";
import { ScanProgressBanner } from "./ScanProgressBanner";
import { EmptyServicesState } from "./EmptyServicesState";
import { ServiceCard } from "./ServiceCard";

interface LocalImportPageProps {
  projectName: string;
  onProjectNameChange: (value: string) => void;
  projectNameError: string | null;
  onProjectNameBlur: () => void;
  localArchiveFile: File | null;
  onArchiveSelect: (event: ChangeEvent<HTMLInputElement>) => void;
  onScan: () => void;
  scanStatus: ScanStatus;
  scanProgress: ScanProgress | null;
  previewServices: CanvasImportedService[];
  serviceBreakdown: Record<string, number>;
  canContinue: boolean;
  isBusy: boolean;
  resolvedUserId: string | null | undefined;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function LocalImportPage({
  projectName,
  onProjectNameChange,
  projectNameError,
  onProjectNameBlur,
  localArchiveFile,
  onArchiveSelect,
  onScan,
  scanStatus,
  scanProgress,
  previewServices,
  serviceBreakdown,
  canContinue,
  isBusy,
  resolvedUserId,
}: LocalImportPageProps) {
  const router = useRouter();
  const localArchiveInputRef = useRef<HTMLInputElement | null>(null);
  const hasLocalSourceSelection = Boolean(localArchiveFile);
  const readinessTone = (ready: boolean) =>
    ready ? "#59b45a" : "var(--dashboard-muted)";

  const inputClassName =
    "a8s-form-input h-10 w-full rounded-[14px] px-3.5 text-sm";

  const canQuickScan =
    !isBusy && hasLocalSourceSelection && Boolean(resolvedUserId);

  return (
    <section className="grid w-full gap-5">
      {/* Header Card (Matches Import Repository Scan 1-to-1) */}
      <header className="a8s-glass-card flex flex-wrap items-center justify-between gap-4 rounded-[24px] p-5">
        <div className="flex min-w-0 items-start gap-3.5">
          <Link
            href="/project/new/setup?architecture=microservice"
            className="a8s-btn-glass mt-0.5 h-9 w-9 shrink-0 no-underline"
            aria-label="Back to repository selection"
          >
            <ArrowLeft size={16} />
          </Link>

          <div className="grid min-w-0 gap-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1
                className="m-0 font-extrabold tracking-[-0.03em] text-content"
                style={{ fontSize: "var(--type-size-title)" }}
              >
                Import Local Source
              </h1>
              <span className="inline-flex h-6 items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-2.5 text-[11px] font-bold uppercase tracking-[0.08em] text-primary">
                <Sparkles size={11} />
                Step 3 of 4
              </span>
            </div>
            <p className="m-0 text-[13px] leading-relaxed text-muted">
              Upload a local project zip archive to automatically detect deployable microservices before mapping them on the canvas.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/project/new/setup?architecture=microservice"
            className="a8s-btn-glass h-9 px-4 text-xs font-semibold no-underline"
          >
            Use Git Repository
          </Link>
        </div>
      </header>

      {/* Main 2-Column Workspace */}
      <div className="grid items-start gap-5 lg:grid-cols-[360px_minmax(0,1fr)]">
        {/* Left: Scan Configuration + Integrated Readiness */}
        <aside className="a8s-glass-card grid gap-4 rounded-[24px] p-5 lg:sticky lg:top-6">
          <div className="flex items-center justify-between gap-2">
            <div className="grid gap-0.5">
              <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-primary">
                Scan Configuration
              </span>
              <h2 className="m-0 text-[16px] font-bold text-content">
                Local Archive Source
              </h2>
            </div>

            <span className="a8s-glass-elevated inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold text-primary">
              <FileArchive size={12} />
              Uploaded Zip
            </span>
          </div>

          {/* Source Archive Card + File Picker */}
          <div className="grid gap-2.5">
            <input
              ref={localArchiveInputRef}
              type="file"
              accept=".zip,application/zip"
              className="hidden"
              onChange={onArchiveSelect}
            />

            <div
              className={`grid gap-2.5 rounded-[16px] p-3.5 transition-all ${
                localArchiveFile
                  ? "a8s-card-selected"
                  : "a8s-glass-subcard border-dashed"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="grid min-w-0 gap-0.5">
                  <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-muted">
                    Source Archive
                  </span>
                  <span
                    className="truncate text-sm font-bold text-content"
                    title={localArchiveFile?.name || "No zip selected yet"}
                  >
                    {localArchiveFile ? localArchiveFile.name : "No zip selected yet"}
                  </span>
                  <span className="text-xs text-muted">
                    {localArchiveFile
                      ? `${formatFileSize(localArchiveFile.size)} · Ready to scan`
                      : "Select a .zip archive containing your microservices"}
                  </span>
                </div>

                <span
                  className={`inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-[10px] font-semibold ${
                    localArchiveFile
                      ? "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
                      : "a8s-glass-elevated text-muted"
                  }`}
                >
                  {localArchiveFile ? "Ready" : "Awaiting"}
                </span>
              </div>

              <button
                type="button"
                onClick={() => localArchiveInputRef.current?.click()}
                className="a8s-btn-glass h-8.5 w-full text-xs font-semibold"
              >
                <Upload size={13} className="text-primary" />
                {localArchiveFile ? "Replace Zip File" : "Choose Zip File"}
              </button>
            </div>
          </div>

          {/* Project Name */}
          <Field label="Project Name" required>
            <input
              value={projectName}
              onChange={(event) =>
                onProjectNameChange(
                  event.target.value.slice(0, PROJECT_NAME_MAX_LENGTH + 1),
                )
              }
              onBlur={onProjectNameBlur}
              placeholder="my-microservice-app"
              className={`${inputClassName} ${projectNameError ? "border-red-500/60" : ""}`}
            />
            <span className="flex items-center justify-between gap-2 text-xs">
              <span className={projectNameError ? "text-red-500" : "text-muted"}>
                {projectNameError ?? "Lowercase letters, numbers, and hyphens."}
              </span>
              <span
                className={
                  projectName.trim().length > PROJECT_NAME_MAX_LENGTH
                    ? "shrink-0 text-red-500"
                    : "shrink-0 text-muted"
                }
              >
                {projectName.trim().length}/{PROJECT_NAME_MAX_LENGTH}
              </span>
            </span>
          </Field>

          {/* Primary Scan Action */}
          <button
            type="button"
            disabled={!canQuickScan}
            onClick={onScan}
            className="a8s-btn-primary h-10 w-full px-4 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
          >
            {scanStatus === "loading" ? (
              <LoaderCircle size={15} className="animate-spin" />
            ) : (
              <FolderSearch2 size={15} />
            )}
            {scanStatus === "loading"
              ? "Scanning..."
              : previewServices.length > 0
                ? "Rescan Zip Archive"
                : "Scan Zip Archive"}
          </button>

          {/* Integrated Readiness Checklist */}
          <div className="grid gap-2.5 border-t border-[var(--app-border)] pt-3.5">
            <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-muted">
              Readiness Check
            </span>
            <div className="grid gap-2">
              {[
                {
                  label: "Zip archive selected",
                  ready: hasLocalSourceSelection,
                },
                {
                  label: "Authenticated session",
                  ready: Boolean(resolvedUserId) && !isBusy,
                },
                {
                  label: "Valid project name",
                  ready:
                    projectName.trim().length >= 2 && !projectNameError,
                },
                {
                  label: "Services detected",
                  ready: previewServices.length > 0,
                },
              ].map(({ label, ready }) => (
                <div
                  key={label}
                  className="flex items-center justify-between gap-2 text-[13px]"
                >
                  <span className={ready ? "font-medium text-content" : "text-muted"}>
                    {label}
                  </span>
                  <CheckCircle2 size={15} color={readinessTone(ready)} />
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* Right: Detection Preview & Single Continue Footer */}
        <section className="a8s-glass-card flex flex-col gap-4 rounded-[24px] p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="grid gap-1">
              <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-primary">
                Detection Preview
              </span>
              <h2 className="m-0 text-[18px] font-bold tracking-[-0.02em] text-content">
                {previewServices.length > 0
                  ? `${previewServices.length} service${previewServices.length === 1 ? "" : "s"} ready for the canvas`
                  : "Detected services will appear here"}
              </h2>
              <p className="m-0 text-[13px] leading-relaxed text-muted">
                Review detected services, frameworks, and ports inside your zip archive before shaping the deployment graph.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="a8s-glass-elevated inline-flex h-7 items-center rounded-full px-3 text-xs font-semibold text-content">
                {previewServices.length} detected
              </span>
              {Object.entries(serviceBreakdown).map(([label, count]) => (
                <span
                  key={label}
                  className="inline-flex h-7 items-center rounded-full border border-primary/20 bg-primary/10 px-3 text-xs font-semibold text-primary"
                >
                  {label}: {count}
                </span>
              ))}
            </div>
          </div>

          {scanProgress ? (
            <ScanProgressBanner
              progress={scanProgress}
              fallbackLabel="local zip archive"
            />
          ) : null}

          <div className="min-h-0 flex-1">
            {previewServices.length === 0 ? (
              <EmptyServicesState
                scanStatus={scanStatus}
                importMode="mono-repo"
                isLocal
                onQuickScan={hasLocalSourceSelection ? onScan : undefined}
                canQuickScan={canQuickScan}
              />
            ) : (
              <div className="grid max-h-[400px] gap-3 overflow-y-auto pr-1.5 [scrollbar-width:thin] sm:grid-cols-2">
                {previewServices.map((service, index) => (
                  <ServiceCard
                    key={`${service.repoFullName}:${service.path}:${service.name}`}
                    service={service}
                    index={index}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Single Footer Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--app-border)] pt-4">
            <div className="grid gap-0.5">
              <span className="text-sm font-bold text-content">
                {canContinue
                  ? "Ready to open the visual canvas"
                  : "Scan required before continuing"}
              </span>
              <span className="text-xs text-muted">
                {canContinue
                  ? "All detected services will be preloaded into your microservice workspace."
                  : "Upload a zip, run a scan, and make sure your project name is valid to unlock the canvas."}
              </span>
            </div>

            <button
              type="button"
              disabled={!canContinue}
              onClick={() => router.push("/project/new/canvas")}
              className={`inline-flex h-10 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition-all ${
                canContinue
                  ? "a8s-btn-primary cursor-pointer"
                  : "border border-[var(--app-border)] bg-[var(--app-surface-strong)] text-muted opacity-70 cursor-not-allowed"
              }`}
            >
              <Workflow size={15} />
              Continue to Canvas
              <ArrowRight size={15} />
            </button>
          </div>
        </section>
      </div>
    </section>
  );
}
