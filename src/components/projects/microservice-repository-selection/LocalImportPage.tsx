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
  Workflow,
} from "lucide-react";
import type { CanvasImportedService } from "@/types/project-canvas";
import { Field } from "./Field";

import { ScanProgressBanner } from "./ScanProgressBanner";
import { EmptyServicesState } from "./EmptyServicesState";
import { PROJECT_NAME_MAX_LENGTH, ScanProgress, ScanStatus } from "@/types/micro-import-content";
import { ScanInfoList } from "./buildScanInfoItems";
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
    "min-h-12.5 w-full rounded-2xl border border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel-soft)_86%,transparent)_0%,color-mix(in_srgb,var(--dashboard-panel)_92%,transparent)_100%)] px-4 text-[15px] text-(--dashboard-text) outline-none";

  return (
    <section className="grid w-full gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="grid max-w-4xl gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/project/new/setup?architecture=microservice"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel-soft)_80%,transparent)_0%,color-mix(in_srgb,var(--dashboard-panel)_96%,transparent)_100%)] text-(--dashboard-muted-strong)"
            >
              <ArrowLeft size={16} />
            </Link>
            <h1 className="text-[clamp(28px,4vw,40px)] font-extrabold tracking-[-0.04em] text-(--dashboard-text)">
              Import Local Source
            </h1>
          </div>
          <p className="max-w-3xl text-[15px] leading-7 text-(--dashboard-muted)">
            Upload a local zip file, scan it into the canvas, and then continue shaping the detected services.
          </p>
        </div>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(320px,400px)_minmax(0,1fr)]">
        <section className="grid gap-5 rounded-4xl border border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel)_96%,white_4%)_0%,var(--dashboard-panel-soft)_100%)] p-6 shadow-[0_20px_36px_var(--dashboard-shadow)] lg:sticky lg:top-6">
          <div className="grid gap-2">
            <span className="text-[12px] font-bold uppercase tracking-[0.16em] text-(--dashboard-accent)">
              Selected Sources
            </span>
            <h2 className="text-[24px] font-extrabold tracking-[-0.03em] text-(--dashboard-text)">
              Prepare the workspace scan
            </h2>
            <p className="text-[14px] leading-6 text-(--dashboard-muted)">
              The local source is staged here. This step now focuses on scan controls and the detected output, just like the repository import flow.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-(--dashboard-border) bg-(--dashboard-panel) p-4">
            <div className="grid gap-1">
              <span className="text-[13px] font-semibold uppercase tracking-[0.08em] text-(--dashboard-muted)">
                Workspace mode
              </span>
              <span className="text-[16px] font-bold text-(--dashboard-text)">
                Uploaded Zip
              </span>
            </div>

            <span className="inline-flex min-h-7 items-center justify-center gap-2 rounded-full border border-[color-mix(in_srgb,var(--dashboard-accent)_24%,var(--dashboard-border)_76%)] bg-(--dashboard-accent-soft) px-3 text-[12px] font-semibold text-(--dashboard-accent)">
              <FileArchive size={12} />
              1 source
            </span>
          </div>

          <Field label="Project Name" required>
            <input
              value={projectName}
              onChange={(e) => onProjectNameChange(e.target.value.slice(0, PROJECT_NAME_MAX_LENGTH + 1))}
              onBlur={onProjectNameBlur}
              placeholder="invoice-workspace"
              className={`${inputClassName} ${projectNameError ? "border-[#ff8a7a]" : ""}`}
            />
          </Field>

          <div className="grid gap-3">
            <input
              ref={localArchiveInputRef}
              type="file"
              accept=".zip,application/zip"
              className="hidden"
              onChange={onArchiveSelect}
            />
            <button
              type="button"
              onClick={() => localArchiveInputRef.current?.click()}
              className="inline-flex min-h-11.5 items-center justify-center gap-2 rounded-2xl border border-(--dashboard-border) bg-(--dashboard-panel) px-4 text-[14px] font-bold text-(--dashboard-text)"
            >
              <FileArchive size={16} />
              {localArchiveFile ? "Replace Zip" : "Choose Zip"}
            </button>

            <div className={`grid gap-4 rounded-3xl border border-(--dashboard-border) bg-(--dashboard-panel) p-4
                ${localArchiveFile
                      ? "border border-[color-mix(in_srgb,var(--dashboard-accent)_38%,var(--dashboard-border)_62%)] bg-(--dashboard-accent-soft) text-(--dashboard-accent)"
                      : "border border-(--dashboard-border) bg-(--dashboard-panel-soft) text-(--dashboard-muted-strong)"}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="grid min-w-0 gap-1">
                  <span className="text-[12px] font-semibold uppercase tracking-[0.08em] text-(--dashboard-muted)">
                    Source Archive
                  </span>
                  <span className="truncate text-[18px] font-bold text-(--dashboard-text)">
                    {localArchiveFile ? localArchiveFile.name : "No zip selected yet"}
                  </span>
                </div>

                <span
                  className={`inline-flex min-h-7 items-center justify-center rounded-full px-3 text-[10px] font-semibold ${
                    localArchiveFile
                      ? "border border-[color-mix(in_srgb,var(--dashboard-accent)_18%,var(--dashboard-border)_82%)] bg-(--dashboard-accent-soft) text-(--dashboard-accent)"
                      : "border border-(--dashboard-border) bg-(--dashboard-panel-soft) text-(--dashboard-muted-strong)"
                  }`}
                >
                  {localArchiveFile ? "Ready to scan" : "Awaiting zip"}
                </span>
              </div>

              <span className="text-[13px] leading-6 text-(--dashboard-muted)">
                {localArchiveFile
                  ? "Replace the archive anytime before scanning."
                  : "Upload one project zip to run a stable local microservice scan."}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <button
              type="button"
              disabled={isBusy || !hasLocalSourceSelection || !resolvedUserId}
              onClick={onScan}
              className={`inline-flex min-h-11.5 items-center justify-center gap-2 rounded-2xl px-4 text-[15px] font-bold ${
                isBusy || !hasLocalSourceSelection || !resolvedUserId
                  ? "cursor-not-allowed bg-[linear-gradient(135deg,color-mix(in_srgb,var(--dashboard-accent)_38%,white_62%),#f1c3ab)] text-white/80"
                  : "bg-[linear-gradient(135deg,var(--dashboard-accent),#ff8b45)] text-[#fff7ed] shadow-[0_16px_30px_var(--dashboard-shadow)]"
              }`}
            >
              {scanStatus === "loading" ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : (
                <FolderSearch2 size={16} />
              )}
              Scan Source
            </button>

            <button
              type="button"
              disabled={!canContinue}
              onClick={() => router.push("/project/new/canvas")}
              className={`inline-flex min-h-11.5 items-center justify-center gap-2 rounded-2xl border px-4 text-[15px] font-bold ${
                canContinue
                  ? "border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel)_96%,white_4%)_0%,var(--dashboard-panel-soft)_100%)] text-(--dashboard-text)"
                  : "cursor-not-allowed border-(--dashboard-border) bg-(--dashboard-panel-soft) text-(--dashboard-muted)"
              }`}
            >
              <ArrowRight size={16} />
              Continue to Canvas
            </button>
          </div>

          <ScanInfoList importMode="mono-repo" />
        </section>

        <section className="grid gap-4 overflow-hidden rounded-4xl border border-(--dashboard-border) bg-[radial-gradient(circle_at_top_right,color-mix(in_srgb,var(--dashboard-accent-soft)_72%,transparent)_0%,transparent_34%),linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel)_98%,white_2%)_0%,var(--dashboard-panel-soft)_100%)] p-6 shadow-[0_24px_42px_var(--dashboard-shadow)]">
          <div className="grid gap-3">
            <div className="grid max-w-4xl gap-2">
              <span className="text-[12px] font-bold uppercase tracking-[0.16em] text-(--dashboard-accent)">
                Detection Preview
              </span>
              <h2 className="max-w-3xl text-[clamp(24px,2.6vw,32px)] font-extrabold tracking-[-0.04em] text-(--dashboard-text)">
                {previewServices.length > 0
                  ? "Services ready for mapping"
                  : "Run the scan to generate component candidates"}
              </h2>
              <p className="max-w-3xl text-[15px] leading-6 text-(--dashboard-muted)">
                The scan will verify what the backend detected inside the uploaded zip before you shape the service graph on the canvas.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <span className="inline-flex min-h-7.5 items-center justify-center rounded-full border border-(--dashboard-border) bg-(--dashboard-panel) px-3 text-[12px] font-semibold text-(--dashboard-muted-strong)">
                {previewServices.length} detected
              </span>
              <span className="inline-flex min-h-7.5 items-center justify-center rounded-full border border-(--dashboard-border) bg-(--dashboard-panel) px-3 text-[12px] font-semibold text-(--dashboard-muted-strong)">
                local source
              </span>
              {Object.entries(serviceBreakdown).map(([label, count]) => (
                <span
                  key={label}
                  className="inline-flex min-h-7.5 items-center justify-center rounded-full border border-[color-mix(in_srgb,var(--dashboard-accent)_18%,var(--dashboard-border)_82%)] bg-(--dashboard-accent-soft) px-3 text-[12px] font-semibold text-(--dashboard-accent)"
                >
                  {label}: {count}
                </span>
              ))}
            </div>
          </div>

          {scanProgress && (
            <ScanProgressBanner progress={scanProgress} fallbackLabel="local source" />
          )}

          <div className="grid min-h-0 gap-4 xl:grid-cols-[minmax(0,1fr)_280px]">
            <div className="grid min-h-0 gap-4 content-start">
              {previewServices.length === 0 ? (
                <EmptyServicesState
                  scanStatus={scanStatus}
                  importMode="mono-repo"
                  isLocal
                />
              ) : (
                <div className="grid gap-3">
                  {previewServices.map((service) => (
                    <ServiceCard
                      key={`${service.repoFullName}:${service.path}:${service.name}`}
                      service={service}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="grid h-fit gap-4 rounded-3xl border border-[color-mix(in_srgb,var(--dashboard-accent)_20%,var(--dashboard-border)_80%)] bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-accent-soft)_68%,var(--dashboard-panel)_32%)_0%,color-mix(in_srgb,var(--dashboard-panel)_96%,transparent)_100%)] p-5 xl:sticky xl:top-6">
              <span className="text-[12px] font-bold uppercase tracking-[0.08em] text-(--dashboard-muted)">
                Ready Check
              </span>

              <div className="grid gap-3">
                {[
                  {
                    label: "Zip selected",
                    ready: hasLocalSourceSelection,
                  },
                  {
                    label: "Authenticated session ready",
                    ready: Boolean(resolvedUserId) && !isBusy,
                  },
                  {
                    label: "Components detected",
                    ready: previewServices.length > 0,
                  },
                ].map(({ label, ready }) => (
                  <div
                    key={label}
                    className="flex items-center justify-between gap-3"
                  >
                    <span className="text-[14px] font-medium text-(--dashboard-muted-strong)">
                      {label}
                    </span>
                    <CheckCircle2 size={16} color={readinessTone(ready)} />
                  </div>
                ))}
              </div>

              <button
                type="button"
                disabled={!canContinue}
                onClick={() => router.push("/project/new/canvas")}
                className={`inline-flex min-h-11.5 w-full items-center justify-center gap-2 rounded-2xl px-4 text-[15px] font-bold ${
                  canContinue
                    ? "bg-[linear-gradient(135deg,var(--dashboard-accent),#ff8b45)] text-[#fff7ed] shadow-[0_16px_30px_var(--dashboard-shadow)]"
                    : "cursor-not-allowed bg-[linear-gradient(135deg,color-mix(in_srgb,var(--dashboard-accent)_38%,white_62%),#f1c3ab)] text-white/80"
                }`}
              >
                <Workflow size={16} />
                Continue to Canvas
              </button>
            </div>
          </div>
        </section>
      </div>
    </section>
  );
}
