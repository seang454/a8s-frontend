"use client";

import { Search, X } from "lucide-react";
import {
  compactServiceCardTitle,
  renderServiceTypeIcon,
} from "@/components/projects/canvas/service-card-helpers";
import { getCanvasNodeId, getImportedServiceKey } from "@/lib/project-canvas-identity";
import type { CanvasFlowNode, CanvasImportedService } from "@/types/project-canvas";

type CanvasPaletteProps = {
  className?: string;
  collapsed?: boolean;
  nodes: CanvasFlowNode[];
  onAddAll: () => void;
  onAddService: (service: CanvasImportedService) => void;
  onClose?: () => void;
  onSearchChange: (value: string) => void;
  searchValue: string;
  showCloseButton?: boolean;
  services: CanvasImportedService[];
};

export function CanvasPalette({
  className,
  collapsed = false,
  nodes,
  onAddAll,
  onAddService,
  onClose,
  onSearchChange,
  searchValue,
  showCloseButton = false,
  services,
}: CanvasPaletteProps) {
  if (collapsed) {
    return null;
  }

  return (
    <aside
      className={`grid h-full min-h-72 w-full min-w-0 max-w-full content-start gap-4 overflow-x-hidden overflow-y-auto rounded-3xl border border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel)_97%,white_3%)_0%,var(--dashboard-panel-soft)_100%)] p-4 shadow-[0_18px_32px_var(--dashboard-shadow)] [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden ${className || ""}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="grid gap-2">
          <span className="text-[12px] font-bold uppercase tracking-[0.18em] text-(--dashboard-accent)">
            Services
          </span>
          <span className="text-[20px] font-extrabold text-(--dashboard-text)">
            Detected Services
          </span>
          <span className="text-[14px] leading-6 text-(--dashboard-muted)">
            Drag or click to place scanned services into the architecture view.
          </span>
        </div>

        {showCloseButton && onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] border border-(--dashboard-border) bg-(--dashboard-panel) text-(--dashboard-muted-strong) transition-colors hover:border-[color-mix(in_srgb,var(--dashboard-accent)_22%,var(--dashboard-border)_78%)] hover:text-(--dashboard-text)"
          >
            <X size={16} />
          </button>
        ) : null}
      </div>

      <div className="relative">
        <Search
          size={16}
          color="var(--dashboard-muted)"
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
        />
        <input
          value={searchValue}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search services"
          className="min-h-11 w-full rounded-[14px] border border-(--dashboard-border) bg-[color-mix(in_srgb,var(--dashboard-panel-soft)_86%,transparent)] pl-9 pr-3 text-[14px] text-(--dashboard-text) outline-none"
        />
      </div>

      <button
        type="button"
        onClick={onAddAll}
        className="inline-flex min-h-10 items-center justify-center rounded-[14px] border border-(--dashboard-border) bg-(--dashboard-panel) px-4 text-[15px] font-bold text-(--dashboard-text)"
      >
        Add All Services
      </button>

      <div className="grid min-w-0 gap-3 overflow-x-hidden pr-1">
        {services.map((service) => {
          const added = nodes.some((node) => node.id === getCanvasNodeId(service));

          return (
            <button
              key={getImportedServiceKey(service)}
              type="button"
              draggable
              onDragStart={(event) => {
                const serializedService = JSON.stringify(service);
                event.dataTransfer.setData("application/a8s-canvas-service", serializedService);
                event.dataTransfer.setData("text/plain", serializedService);
                event.dataTransfer.effectAllowed = "move";
              }}
              onClick={() => onAddService(service)}
              className={`flex min-h-22 w-full min-w-0 max-w-full items-center gap-3 overflow-hidden rounded-[20px] border px-3.5 py-3 text-left transition-colors ${
                added
                  ? "border-[color-mix(in_srgb,var(--dashboard-accent)_34%,var(--dashboard-border)_66%)] bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-accent-soft)_74%,var(--dashboard-panel)_26%)_0%,var(--dashboard-panel)_100%)]"
                  : "border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel)_97%,white_3%)_0%,var(--dashboard-panel-soft)_100%)]"
              }`}
            >
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-[color-mix(in_srgb,var(--dashboard-accent)_26%,var(--dashboard-border)_74%)] bg-(--dashboard-accent-soft) text-(--dashboard-accent)">
                {renderServiceTypeIcon(service.serviceType, 18)}
              </span>

              <div className="grid min-w-0 flex-1 gap-1">
                <span className="truncate whitespace-nowrap text-[15px] font-bold leading-5 text-(--dashboard-text)">
                  {compactServiceCardTitle(service.name, 16)}
                </span>
                <span className="truncate whitespace-nowrap text-[12px] leading-5 text-(--dashboard-muted)">
                  {service.serviceType} · {service.framework}
                </span>
              </div>

              <span className="inline-flex min-h-6 shrink-0 items-center justify-center whitespace-nowrap rounded-full border border-(--dashboard-border) bg-[color-mix(in_srgb,var(--dashboard-panel-soft)_80%,transparent)] px-2.5 text-[12px] font-semibold text-(--dashboard-muted-strong)">
                :{service.appPort}
              </span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
