"use client";

import { useEffect, useRef, useState } from "react";
import {
  Archive,
  LoaderCircle,
  MoreHorizontal,
  type LucideIcon,
} from "lucide-react";
import { borderRadius } from "@/styles/border";

type DeploymentActionMenuItem = {
  key: string;
  label: string;
  icon?: LucideIcon;
  onSelect: () => void | Promise<void>;
  disabled?: boolean;
  tone?: "default" | "danger";
};

export function DeploymentActionMenu({
  removing = false,
  ariaLabel = "Deployment actions",
  items = [],
  onOpenChange,
}: {
  removing?: boolean;
  ariaLabel?: string;
  items?: DeploymentActionMenuItem[];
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
        className={`inline-flex items-center justify-center transition ${isOpen ? "a8s-glass-elevated" : "a8s-btn-glass"}`}
        style={{
          width: 36,
          height: 36,
          borderRadius: 12,
          color: "var(--app-text)",
          cursor: removing ? "wait" : "pointer",
        }}
        disabled={removing}
      >
        {removing ? <LoaderCircle size={16} className="animate-spin" /> : <MoreHorizontal size={16} />}
      </button>

      {isOpen ? (
        <div
          className="grid a8s-glass-panel"
          style={{
            position: "absolute",
            top: "calc(100% + 8px)",
            right: 0,
            minWidth: 160,
            padding: 6,
            gap: 2,
            borderRadius: 16,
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
                className={`inline-flex items-center gap-2 transition-colors focus-visible:outline-none ${
                  item.tone === "danger"
                    ? "hover:bg-red-500/12 focus-visible:bg-red-500/12 text-red-600 dark:text-red-400"
                    : "hover:bg-white/60 dark:hover:bg-white/[0.08] focus-visible:bg-white/60 dark:focus-visible:bg-white/[0.08] text-content"
                }`}
                style={{
                  minHeight: 34,
                  padding: "0 10px",
                  borderRadius: 10,
                  border: "none",
                  background: "transparent",
                  cursor: item.disabled ? "not-allowed" : "pointer",
                  whiteSpace: "nowrap",
                  opacity: item.disabled ? 0.55 : 1,
                  fontSize: 13.5,
                  fontWeight: 600,
                }}
                disabled={item.disabled}
              >
                <Icon size={14} />
                {item.label}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
