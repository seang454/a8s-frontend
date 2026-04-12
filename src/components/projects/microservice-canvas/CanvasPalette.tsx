"use client";

import { Search, X } from "lucide-react";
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
      className={`grid min-h-72 gap-4 overflow-hidden rounded-3xl border border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel)_97%,white_3%)_0%,var(--dashboard-panel-soft)_100%)] p-4 shadow-[0_18px_32px_var(--dashboard-shadow)] ${className || ""}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="grid gap-2">
          <span className="text-[12px] font-bold uppercase tracking-[0.18em] text-(--dashboard-accent)">
            Components
          </span>
          <span className="text-[20px] font-extrabold text-(--dashboard-text)">
            Detected Services
          </span>
          <span className="text-[14px] leading-6 text-(--dashboard-muted)">
            Drag or click to place scanned components on the canvas.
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
          placeholder="Search components"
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

      <div className="grid min-h-0 gap-3 overflow-y-auto pr-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden lg:max-h-[calc(100vh-26rem)]">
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
              className={`grid gap-3 rounded-[18px] border p-3 text-left transition-colors ${
                added
                  ? "border-[color-mix(in_srgb,var(--dashboard-accent)_26%,var(--dashboard-border)_74%)] bg-(--dashboard-accent-soft)"
                  : "border-(--dashboard-border) bg-(--dashboard-panel)"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="grid gap-1">
                  <span className="text-[16px] font-bold text-(--dashboard-text)">
                    {service.name}
                  </span>
                  <span className="text-[12px] font-medium uppercase tracking-[0.12em] text-(--dashboard-muted)">
                    {service.serviceType} · {service.framework}
                  </span>
                </div>

                <span className="inline-flex min-h-6 items-center justify-center rounded-full bg-(--dashboard-panel) px-2.5 text-[12px] font-medium text-(--dashboard-muted-strong)">
                  :{service.appPort}
                </span>
              </div>

              <span className="text-[13px] leading-5 text-(--dashboard-muted)">
                {service.path} · {service.manifest}
              </span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
