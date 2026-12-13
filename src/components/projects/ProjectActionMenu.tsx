"use client";

import { useEffect, useRef, useState } from "react";
import {
  Archive,
  LoaderCircle,
  MoreHorizontal,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { borderRadius } from "@/styles/border";

type ProjectActionMenuItem = {
  key: string;
  label: string;
  icon?: LucideIcon;
  onSelect: () => void | Promise<void>;
  disabled?: boolean;
  tone?: "default" | "danger";
};

export function ProjectActionMenu({
  onRemove,
  removing = false,
  ariaLabel = "Project actions",
  actionLabel = "Remove project",
  items = [],
  showRemoveAction = true,
  onOpenChange,
}: {
  onRemove: () => void | Promise<void>;
  removing?: boolean;
  ariaLabel?: string;
  actionLabel?: string;
  items?: ProjectActionMenuItem[];
  showRemoveAction?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isOpen = open && !removing;

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
        onOpenChange?.(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        onOpenChange?.(false);
      }
    };

    window.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, onOpenChange]);

  return (
    <div
      ref={containerRef}
      style={{
        position: "relative",
        flexShrink: 0,
        zIndex: isOpen ? 50 : "auto",
      }}
    >
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        onClick={() => {
          const next = !open;
          setOpen(next);
          onOpenChange?.(next);
        }}
        className="inline-flex items-center justify-center"
        style={{
          width: 36,
          height: 36,
          borderRadius: borderRadius.lg,
          border: "1px solid var(--dashboard-border)",
          background: isOpen
            ? "color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent)"
            : "var(--dashboard-panel)",
          color: "var(--dashboard-text)",
          cursor: removing ? "wait" : "pointer",
          transition: "background-color 160ms ease, border-color 160ms ease",
        }}
        disabled={removing}
      >
        {removing ? <LoaderCircle size={16} className="animate-spin" /> : <MoreHorizontal size={16} />}
      </button>

      {isOpen ? (
        <div
          className="grid"
          style={{
            position: "absolute",
            top: "calc(100% + 8px)",
            right: 0,
            minWidth: 148,
            padding: 6,
            gap: 2,
            borderRadius: borderRadius.lg,
            border: "1px solid var(--dashboard-border)",
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 96%, white 4%) 0%, var(--dashboard-panel-soft) 100%)",
            boxShadow: "0 8px 20px color-mix(in srgb, var(--dashboard-shadow) 54%, transparent)",
            zIndex: 80,
          }}
        >
          {items.map((item) => {
            const Icon = item.icon ?? Archive;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenChange?.(false);
                  void item.onSelect();
                }}
                className="inline-flex items-center gap-2 transition-colors hover:bg-[var(--glass-elevated-bg)] focus-visible:bg-[var(--glass-elevated-bg)] focus-visible:outline-none"
                style={{
                  minHeight: 32,
                  padding: "0 10px",
                  borderRadius: borderRadius.md,
                  border: "none",
                  background: "transparent",
                  color:
                    item.tone === "danger"
                      ? "#ff8e74"
                      : "var(--dashboard-text)",
                  cursor: item.disabled ? "not-allowed" : "pointer",
                  whiteSpace: "nowrap",
                  opacity: item.disabled ? 0.55 : 1,
                  fontSize: 16,
                  fontWeight: 600,
                }}
                disabled={item.disabled}
              >
                <Icon size={14} />
                {item.label}
              </button>
            );
          })}

          {showRemoveAction ? (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onOpenChange?.(false);
                void onRemove();
              }}
              className="inline-flex items-center gap-2 transition-colors hover:bg-red-500/10 focus-visible:bg-red-500/10 focus-visible:outline-none"
              style={{
                minHeight: 32,
                padding: "0 10px",
                borderRadius: borderRadius.md,
                border: "none",
                background: "transparent",
                color: "#ff8e74",
                cursor: removing ? "wait" : "pointer",
                whiteSpace: "nowrap",
                fontSize: 16,
                fontWeight: 600,
              }}
              disabled={removing}
            >
              <Trash2 size={14} />
              {actionLabel}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}