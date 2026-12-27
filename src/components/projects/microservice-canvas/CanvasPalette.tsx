"use client";

import { Check, Layers3, Maximize2, Minimize2, Plus, Search, X } from "lucide-react";
import { renderServiceTypeIcon } from "@/components/projects/canvas/service-card-helpers";
import { getCanvasNodeId, getImportedServiceKey } from "@/lib/project-canvas-identity";
import type { CanvasFlowNode, CanvasImportedService } from "@/types/project-canvas";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

type CanvasPaletteProps = {
  className?: string;
  collapsed?: boolean;
  isExpanded?: boolean;
  nodes: CanvasFlowNode[];
  onAddAll: () => void;
  onAddService: (service: CanvasImportedService) => void;
  onClose?: () => void;
  onSearchChange: (value: string) => void;
  onToggleExpand?: () => void;
  searchValue: string;
  showCloseButton?: boolean;
  services: CanvasImportedService[];
};

export function CanvasPalette({
  className,
  collapsed = false,
  isExpanded = false,
  nodes,
  onAddAll,
  onAddService,
  onClose,
  onSearchChange,
  onToggleExpand,
  searchValue,
  showCloseButton = false,
  services,
}: CanvasPaletteProps) {
  const { t } = useDashboardI18n();
  if (collapsed) {
    return null;
  }

  const placedCount = services.filter((service) =>
    nodes.some((node) => node.id === getCanvasNodeId(service)),
  ).length;

  return (
    <aside
      className={`a8s-glass-card flex h-full min-h-0 w-full min-w-0 max-w-full flex-col overflow-hidden ${
        isExpanded ? "rounded-[24px]" : "rounded-[20px]"
      } ${className || ""}`}
      style={
        isExpanded
          ? { backgroundColor: "color-mix(in srgb, var(--app-surface) 94%, transparent)" }
          : undefined
      }
    >
      {/* Header */}
      <div
        className={`flex shrink-0 items-start justify-between gap-3 ${
          isExpanded
            ? "border-b border-[var(--app-border)] px-6 py-4"
            : "px-4 pt-4 pb-3"
        }`}
      >
        <div className="flex min-w-0 items-center gap-3">
          {isExpanded ? (
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
              <Layers3 size={18} />
            </span>
          ) : null}
          <div className="grid gap-0.5">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-primary">
                Services
              </span>
              <span className="a8s-glass-elevated inline-flex h-5 items-center rounded-full px-2 text-[11px] font-semibold text-muted">
                {placedCount}/{services.length}
              </span>
            </div>
            <span
              className={
                isExpanded
                  ? "text-sm font-semibold tracking-[-0.02em] text-content"
                  : "text-[15px] font-semibold text-content"
              }
            >
              {t("Detected Services")}
            </span>
            <span className="text-xs leading-relaxed text-muted">
              {t("Drag or click a service to place it on the architecture canvas.")}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {onToggleExpand ? (
            <button
              type="button"
              onClick={onToggleExpand}
              title={isExpanded ? t("Minimize services") : t("Expand services")}
              aria-label={isExpanded ? t("Minimize services") : t("Expand services")}
              className="a8s-btn-glass h-8 w-8 shrink-0"
            >
              {isExpanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            </button>
          ) : null}

          {showCloseButton && onClose ? (
            <button
              type="button"
              onClick={onClose}
              aria-label={t("Close services panel")}
              className="a8s-btn-glass h-8 w-8 shrink-0"
            >
              <X size={14} />
            </button>
          ) : null}
        </div>
      </div>

      {/* Controls */}
      <div
        className={`shrink-0 ${
          isExpanded
            ? "flex flex-wrap items-center gap-2.5 px-6 pt-4 pb-3"
            : "grid gap-2.5 px-4 pb-3"
        }`}
      >
        <div className={isExpanded ? "relative min-w-[240px] flex-1" : "relative"}>
          <Search
            size={14}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            value={searchValue}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder={t("Search services...")}
            style={{ paddingLeft: "2.35rem" }}
            className="a8s-form-input h-9.5 w-full rounded-full pr-3 text-xs"
          />
        </div>

        <button
          type="button"
          onClick={onAddAll}
          className={
            isExpanded
              ? "a8s-btn-glass h-9.5 shrink-0 px-4 text-xs font-semibold"
              : "a8s-btn-glass h-9 w-full shrink-0 text-xs font-semibold"
          }
        >
          <Plus size={13} className="text-primary" />
          {t("Add All Services")}
        </button>
      </div>

      {/* Scrollable Service List */}
      <div
        className={`min-h-0 flex-1 overflow-y-auto overflow-x-hidden [scrollbar-width:thin] ${
          isExpanded
            ? "grid content-start gap-2.5 px-6 pb-5 sm:grid-cols-2"
            : "flex flex-col gap-2 px-4 pb-4"
        }`}
      >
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
              title={`${service.name} (${service.serviceType} · ${service.framework})`}
              className={`flex w-full shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-left transition-all cursor-pointer ${
                added
                  ? "a8s-card-selected"
                  : "a8s-glass-subcard hover:border-primary/35"
              }`}
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                {renderServiceTypeIcon(service.serviceType, 15)}
              </span>

              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-[13px] font-semibold leading-snug text-content">
                  {service.name}
                </span>
                <span className="truncate text-[11px] leading-snug text-muted">
                  {service.serviceType} · :{service.appPort}
                </span>
              </div>

              {added ? (
                <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-white">
                  <Check size={11} strokeWidth={3} />
                </span>
              ) : (
                <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--app-surface-strong)] text-muted">
                  <Plus size={11} />
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Expanded Modal Footer */}
      {isExpanded && onToggleExpand ? (
        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-[var(--app-border)] px-6 py-3.5">
          <span className="text-xs text-muted">
            <strong className="font-semibold text-content">{placedCount}</strong>{" "}{t("of")}{" "}
            <strong className="font-semibold text-content">{services.length}</strong>{" "}
            {t("services placed on canvas")}
          </span>
          <button
            type="button"
            onClick={onToggleExpand}
            className="a8s-btn-primary h-9 px-4 text-xs font-semibold"
          >
            {t("Done")}
          </button>
        </div>
      ) : null}
    </aside>
  );
}
