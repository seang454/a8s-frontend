"use client";

import { useState } from "react";
import {
  BringToFront,
  Hand,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Minus,
  MousePointer2,
  PanelsTopLeft,
  Plus,
  SlidersHorizontal,
  Trash2,
  X,
  ZoomIn,
} from "lucide-react";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

type CanvasToolbarProps = {
  canDeleteSelected: boolean;
  className?: string;
  isFullscreen?: boolean;
  onAutoLayout: () => void;
  onClearCanvas: () => void;
  onClearLinks: () => void;
  onDeleteSelected: () => void;
  onFit: () => void;
  onMiniMapToggle: () => void;
  onToggleFullscreen?: () => void;
  onTogglePalette: () => void;
  onToolModeChange: (value: "select" | "pan") => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  showMiniMap: boolean;
  showPalette: boolean;
  snapToGrid: boolean;
  toolMode: "select" | "pan";
  onSnapToggle: () => void;
};

type ToolbarAction = {
  active?: boolean;
  destructive?: boolean;
  disabled?: boolean;
  iconOnly?: boolean;
  id: string;
  icon: typeof BringToFront;
  label: string;
  onClick: () => void;
};

function toolbarButtonClassName({
  active = false,
  destructive = false,
  iconOnly = false,
}: {
  active?: boolean;
  destructive?: boolean;
  iconOnly?: boolean;
}) {
  return [
    "inline-flex h-8 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border text-xs font-semibold transition-all cursor-pointer",
    iconOnly ? "w-8 px-0" : "px-2.5",
    destructive
      ? "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300 hover:bg-rose-500/15"
      : active
        ? "border-primary/30 bg-primary/12 text-primary"
        : "border-transparent bg-transparent text-muted hover:bg-[var(--app-surface-strong)] hover:text-content",
  ].join(" ");
}

export function CanvasToolbar({
  canDeleteSelected,
  className,
  isFullscreen = false,
  onAutoLayout,
  onDeleteSelected,
  onFit,
  onMiniMapToggle,
  onToggleFullscreen,
  onTogglePalette,
  onToolModeChange,
  onZoomIn,
  onZoomOut,
  showMiniMap,
  showPalette,
  toolMode,
}: CanvasToolbarProps) {
  const { t } = useDashboardI18n();
  const [isExpanded, setIsExpanded] = useState(false);

  const actions: ToolbarAction[] = [
    {
      id: "services",
      active: showPalette,
      icon: BringToFront,
      label: "Services",
      onClick: onTogglePalette,
    },
    {
      id: "select",
      active: toolMode === "select",
      icon: MousePointer2,
      label: "Select",
      onClick: () => onToolModeChange("select"),
    },
    {
      id: "pan",
      active: toolMode === "pan",
      icon: Hand,
      label: "Pan",
      onClick: () => onToolModeChange("pan"),
    },
    {
      id: "auto-layout",
      icon: LayoutGrid,
      label: "Auto layout",
      onClick: onAutoLayout,
    },
    {
      id: "zoom-out",
      iconOnly: true,
      icon: Minus,
      label: "Zoom out",
      onClick: onZoomOut,
    },
    {
      id: "zoom-in",
      iconOnly: true,
      icon: Plus,
      label: "Zoom in",
      onClick: onZoomIn,
    },
    {
      id: "fit",
      icon: ZoomIn,
      label: "Fit",
      onClick: onFit,
    },
    {
      id: "mini-map",
      active: showMiniMap,
      icon: PanelsTopLeft,
      label: "Mini map",
      onClick: onMiniMapToggle,
    },
    ...(onToggleFullscreen
      ? [
          {
            id: "fullscreen",
            active: isFullscreen,
            icon: isFullscreen ? Minimize2 : Maximize2,
            label: isFullscreen ? "Exit Full" : "Fullscreen",
            onClick: onToggleFullscreen,
          },
        ]
      : []),
    {
      id: "delete-selected",
      destructive: true,
      disabled: !canDeleteSelected,
      icon: Trash2,
      label: "Delete",
      onClick: onDeleteSelected,
    },
  ];

  const renderActionButton = (action: ToolbarAction) => {
    const Icon = action.icon;

    return (
      <button
        key={action.id}
        type="button"
        onClick={action.onClick}
        disabled={Boolean(action.disabled)}
        title={t(action.label)}
        aria-label={t(action.label)}
        className={`${toolbarButtonClassName({
          active: action.active,
          destructive: action.destructive,
          iconOnly: action.iconOnly,
        })} ${action.disabled ? "cursor-not-allowed opacity-45" : ""}`}
      >
        <Icon size={13} />
        {action.iconOnly ? null : t(action.label)}
      </button>
    );
  };

  return (
    <div
      className={`z-20 flex shrink-0 flex-col border-b border-[var(--app-border)] bg-[var(--app-surface)]/80 px-3 py-2.5 ${className || ""}`}
    >
      <div className="flex items-center justify-between md:hidden">
        <button
          type="button"
          onClick={() => setIsExpanded((current) => !current)}
          aria-expanded={isExpanded}
          aria-label={isExpanded ? t("Collapse architecture tools") : t("Open architecture tools")}
          className="a8s-btn-glass inline-flex h-8.5 items-center gap-1.5 px-3 text-xs font-semibold"
        >
          {isExpanded ? <X size={14} /> : <SlidersHorizontal size={14} />}
          {t("Tools")}
        </button>
      </div>

      <div className="hidden flex-wrap items-center gap-1.5 md:flex">
        {actions.map(renderActionButton)}
      </div>

      <div
        className={`grid overflow-hidden transition-all duration-200 md:hidden ${
          isExpanded
            ? "mt-2 max-h-96 opacity-100"
            : "max-h-0 opacity-0"
        }`}
      >
        <div className="grid grid-cols-2 gap-1.5">
          {actions.map(renderActionButton)}
        </div>
      </div>
    </div>
  );
}
