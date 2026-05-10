"use client";

import { useState } from "react";
import {
  BringToFront,
  // Crosshair,
  Hand,
  LayoutGrid,
  MousePointer2,
  // Minus,
  PanelsTopLeft,
  // Plus,
  SlidersHorizontal,
  Trash2,
  // Unplug,
  X,
  ZoomIn,
} from "lucide-react";

type CanvasToolbarProps = {
  canDeleteSelected: boolean;
  className?: string;
  onAutoLayout: () => void;
  onClearCanvas: () => void;
  onClearLinks: () => void;
  onDeleteSelected: () => void;
  onFit: () => void;
  onMiniMapToggle: () => void;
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
  compact?: boolean;
  id: string;
  icon: typeof BringToFront;
  label: string;
  onClick: () => void;
};

function toolbarButtonClassName({
  active = false,
  destructive = false,
  compact = false,
}: {
  active?: boolean;
  destructive?: boolean;
  compact?: boolean;
}) {
  return [
    "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[14px] border font-bold transition-colors",
    compact ? "min-h-10 px-3 text-[12px]" : "min-h-10 px-3 text-[13px] lg:px-3.5 lg:text-[14px]",
    destructive
      ? "border-[color-mix(in_srgb,#ff8a7a_24%,var(--dashboard-border)_76%)] bg-[color-mix(in_srgb,#fff0ed_80%,var(--dashboard-panel)_20%)] text-[#b24a3a]"
      : active
        ? "border-[color-mix(in_srgb,var(--dashboard-accent)_28%,var(--dashboard-border)_72%)] bg-(--dashboard-accent-soft) text-(--dashboard-accent)"
        : "border-(--dashboard-border) bg-(--dashboard-panel) text-(--dashboard-text)",
  ].join(" ");
}

export function CanvasToolbar({
  canDeleteSelected,
  className,
  onAutoLayout,
  // onClearCanvas,
  // onClearLinks,
  onDeleteSelected,
  onFit,
  onMiniMapToggle,
  // onSnapToggle,
  onTogglePalette,
  onToolModeChange,
  // onZoomIn,
  // onZoomOut,
  showMiniMap,
  showPalette,
  // snapToGrid,
  toolMode,
}: CanvasToolbarProps) {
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
    // {
    //   id: "snap",
    //   active: snapToGrid,
    //   icon: Crosshair,
    //   label: "Snap",
    //   onClick: onSnapToggle,
    // },
    {
      id: "auto-layout",
      icon: LayoutGrid,
      label: "Auto layout",
      onClick: onAutoLayout,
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
    // {
    //   id: "zoom-in",
    //   compact: true,
    //   icon: Plus,
    //   label: "",
    //   onClick: onZoomIn,
    // },
    // {
    //   id: "zoom-out",
    //   compact: true,
    //   icon: Minus,
    //   label: "",
    //   onClick: onZoomOut,
    // },
    // {
    //   id: "clear-links",
    //   destructive: true,
    //   icon: Unplug,
    //   label: "Clear links",
    //   onClick: onClearLinks,
    // },
    // {
    //   id: "clear-canvas",
    //   destructive: true,
    //   icon: Trash2,
    //   label: "Clear canvas",
    //   onClick: onClearCanvas,
    // },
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
        className={`${toolbarButtonClassName({
          active: action.active,
          compact: action.compact,
          destructive: action.destructive,
        })} ${action.disabled ? "cursor-not-allowed opacity-60" : ""}`}
      >
        <Icon size={action.compact ? 14 : 15} />
        {action.label}
      </button>
    );
  };

  return (
    <div className={`absolute left-3 top-3 z-20 flex max-w-[calc(100%-24px)] flex-col items-start gap-2 ${className || ""}`}>
      <button
        type="button"
        onClick={() => setIsExpanded((current) => !current)}
        aria-expanded={isExpanded}
        aria-label={isExpanded ? "Collapse architecture tools" : "Open architecture tools"}
        className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-(--dashboard-border) bg-[color-mix(in_srgb,var(--dashboard-panel)_96%,white_4%)] text-(--dashboard-text) shadow-[0_14px_26px_var(--dashboard-shadow)] backdrop-blur transition-colors hover:border-[color-mix(in_srgb,var(--dashboard-accent)_22%,var(--dashboard-border)_78%)] md:hidden"
      >
        {isExpanded ? <X size={16} /> : <SlidersHorizontal size={16} />}
      </button>

      <div className="hidden flex-wrap items-center gap-2 rounded-[18px] border border-(--dashboard-border) bg-[color-mix(in_srgb,var(--dashboard-panel)_96%,white_4%)] p-2 shadow-[0_14px_26px_var(--dashboard-shadow)] backdrop-blur md:flex">
        {actions.map(renderActionButton)}
      </div>

      <div
        className={`grid overflow-hidden rounded-[18px] border border-(--dashboard-border) bg-[color-mix(in_srgb,var(--dashboard-panel)_96%,white_4%)] shadow-[0_14px_26px_var(--dashboard-shadow)] backdrop-blur transition-all duration-200 md:hidden ${
          isExpanded
            ? "max-h-96 w-[min(calc(100vw-24px),22rem)] translate-y-0 p-2 opacity-100"
            : "max-h-0 w-0 -translate-y-2 border-transparent p-0 opacity-0"
        }`}
      >
        <div className="grid grid-cols-2 gap-2">
          {actions.map(renderActionButton)}
        </div>
      </div>
    </div>
  );
}
