"use client";

import Link from "next/link";
import { ArrowLeft, Plus, Rocket } from "lucide-react";

type CanvasWorkspaceHeaderProps = {
  description?: string;
  onAddServices: () => void;
  canDeploy: boolean;
  deployLabel: string;
  isDeploying: boolean;
  onDeploy: () => void;
  title?: string;
  variant?: "standalone" | "embedded";
};

export function CanvasWorkspaceHeader({
  description,
  onAddServices,
  canDeploy,
  deployLabel,
  isDeploying,
  onDeploy,
  title = "Service Architecture",
  variant = "standalone",
}: CanvasWorkspaceHeaderProps) {
  if (variant === "embedded") {
    return (
      <div className="flex flex-col gap-3 border-b border-(--dashboard-border) pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex min-h-8 items-center rounded-full border border-[color-mix(in_srgb,var(--dashboard-accent)_18%,var(--dashboard-border)_82%)] bg-(--dashboard-accent-soft) px-3 text-[11px] font-bold uppercase tracking-[0.16em] text-(--dashboard-accent)">
            Architecture
          </span>
          <p className="max-w-3xl text-[13px] leading-6 text-(--dashboard-muted)">
            {description || "Update services and relationships here, then redeploy when you are ready."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onAddServices}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-2xl border border-[color-mix(in_srgb,var(--dashboard-accent)_18%,var(--dashboard-border)_82%)] bg-(--dashboard-accent-soft) px-4 text-[14px] font-bold text-(--dashboard-accent)"
          >
            <Plus size={15} />
            Add Services
          </button>

          <button
            type="button"
            onClick={onDeploy}
            disabled={!canDeploy || isDeploying}
            className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-2xl px-4 text-[14px] font-bold transition-colors ${
              canDeploy && !isDeploying
                ? "bg-(--dashboard-accent) text-white"
                : "cursor-not-allowed bg-[color-mix(in_srgb,var(--dashboard-panel)_80%,transparent)] text-(--dashboard-muted)"
            }`}
          >
            <Rocket size={15} />
            {deployLabel}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-4 lg:flex lg:items-start lg:justify-between">
      <div className="grid gap-3">
        <div className="flex items-center gap-3">
          {variant === "standalone" ? (
            <Link
              href="/project/new/import"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel-soft)_80%,transparent)_0%,color-mix(in_srgb,var(--dashboard-panel)_96%,transparent)_100%)] text-(--dashboard-muted-strong)"
            >
              <ArrowLeft size={16} />
            </Link>
          ) : null}

          <div className="grid gap-1">
            <h1 className="text-[clamp(30px,4vw,44px)] font-extrabold tracking-[-0.04em] text-(--dashboard-text)">
              {title}
            </h1>
          </div>
        </div>

        <p className="max-w-4xl text-[15px] leading-7 text-(--dashboard-muted)">
          {description || (
            <>
              Build the service map first, then deploy from the same workspace. The
              editor stays clean until you open detected services or select a
              service to inspect.
            </>
          )}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onAddServices}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-[color-mix(in_srgb,var(--dashboard-accent)_18%,var(--dashboard-border)_82%)] bg-(--dashboard-accent-soft) px-4 text-[15px] font-bold text-(--dashboard-accent)"
        >
          <Plus size={16} />
          Add Services
        </button>

        <button
          type="button"
          onClick={onDeploy}
          disabled={!canDeploy || isDeploying}
          className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl px-4 text-[15px] font-bold transition-colors ${
            canDeploy && !isDeploying
              ? "bg-(--dashboard-accent) text-white"
              : "cursor-not-allowed bg-[color-mix(in_srgb,var(--dashboard-panel)_80%,transparent)] text-(--dashboard-muted)"
          }`}
        >
          <Rocket size={16} />
          {deployLabel}
        </button>
      </div>
    </div>
  );
}
