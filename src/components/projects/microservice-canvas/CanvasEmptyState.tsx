"use client";

import { Layers, Plus, Shapes } from "lucide-react";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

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
  const { t } = useDashboardI18n();
  return (
    <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center px-4">
      <div className="grid max-w-xl gap-5 rounded-2xl border border-(--dashboard-border) bg-[color-mix(in_srgb,var(--dashboard-panel)_92%,white_8%)] px-6 py-7 text-center">
        <div className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-xl bg-(--dashboard-accent-soft) text-(--dashboard-accent)">
          <Shapes size={28} />
        </div>

        <div className="grid gap-2">
          <h2 className="text-2xl font-semibold tracking-[-0.04em] text-(--dashboard-text)">
            {t("Start placing detected services")}
          </h2>
          <p className="text-sm leading-7 text-(--dashboard-muted)">
            {t("Your import scan found")}{" "}{serviceCount} component
            {serviceCount === 1 ? "" : t("s")}{t(". Open the component list to drag them in one by one, or add everything and refine the flow after.")}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onOpenPalette}
            className="pointer-events-auto inline-flex min-h-11 items-center justify-center gap-2 rounded-full border-(--dashboard-border) bg-(--dashboard-panel) px-4 text-sm font-semibold text-(--dashboard-text)"
          >
            <Layers size={16} />
            {t("Open detected components")}
          </button>

          <button
            type="button"
            onClick={onAddAll}
            className="pointer-events-auto inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-(--dashboard-accent) px-4 text-sm font-semibold text-white"
          >
            <Plus size={16} />
            {t("Add all services")}
          </button>
        </div>
      </div>
    </div>
  );
}
