"use client";

import { Plus, Shapes, Sparkles } from "lucide-react";

type CanvasEmptyStateProps = {
  onAddAll: () => void;
  onOpenPalette: () => void;
  serviceCount: number;
};

export function CanvasEmptyState({
  onAddAll,
  onOpenPalette,
  serviceCount,
}: CanvasEmptyStateProps) {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center px-4">
      <div className="grid max-w-xl gap-5 rounded-[28px] border border-(--dashboard-border) bg-[color-mix(in_srgb,var(--dashboard-panel)_92%,white_8%)] px-6 py-7 text-center shadow-[0_22px_40px_var(--dashboard-shadow)] backdrop-blur">
        <div className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-[20px] bg-(--dashboard-accent-soft) text-(--dashboard-accent)">
          <Shapes size={28} />
        </div>

        <div className="grid gap-2">
          <h2 className="text-[28px] font-extrabold tracking-[-0.04em] text-(--dashboard-text)">
            Start placing detected services
          </h2>
          <p className="text-[16px] leading-7 text-(--dashboard-muted)">
            Your import scan found {serviceCount} component
            {serviceCount === 1 ? "" : "s"}. Open the component list to drag
            them in one by one, or add everything and refine the flow after.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onOpenPalette}
            className="pointer-events-auto inline-flex min-h-11 items-center justify-center gap-2 rounded-full border-(--dashboard-border) bg-(--dashboard-panel) px-4 text-[16px] font-bold text-(--dashboard-text)"
          >
            <Sparkles size={16} />
            Open detected components
          </button>

          <button
            type="button"
            onClick={onAddAll}
            className="pointer-events-auto inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-(--dashboard-accent) px-4 text-[16px] font-bold text-white"
          >
            <Plus size={16} />
            Add all services
          </button>
        </div>
      </div>
    </div>
  );
}
