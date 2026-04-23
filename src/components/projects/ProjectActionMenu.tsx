"use client";

import { useEffect, useRef, useState } from "react";
import { LoaderCircle, MoreHorizontal, Trash2 } from "lucide-react";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

export function ProjectActionMenu({
  onRemove,
  removing = false,
  ariaLabel = "Project actions",
  actionLabel = "Remove project",
}: {
  onRemove: () => void | Promise<void>;
  removing?: boolean;
  ariaLabel?: string;
  actionLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    window.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  useEffect(() => {
    if (removing) {
      setOpen(false);
    }
  }, [removing]);

  return (
    <div
      ref={containerRef}
      style={{
        position: "relative",
        flexShrink: 0,
      }}
    >
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="inline-flex items-center justify-center"
        style={{
          width: 36,
          height: 36,
          borderRadius: borderRadius.lg,
          border: "1px solid var(--dashboard-border)",
          background: open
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

      {open ? (
        <div
          className="grid"
          style={{
            position: "absolute",
            top: "calc(100% + 8px)",
            right: 0,
            minWidth: 176,
            padding: 8,
            gap: 4,
            borderRadius: borderRadius.lg,
            border: "1px solid var(--dashboard-border)",
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 96%, white 4%) 0%, var(--dashboard-panel-soft) 100%)",
            boxShadow: "0 8px 20px color-mix(in srgb, var(--dashboard-shadow) 54%, transparent)",
            zIndex: 10,
          }}
        >
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              void onRemove();
            }}
            className="inline-flex items-center gap-2.5"
            style={{
              minHeight: 38,
              padding: "0 12px",
              borderRadius: borderRadius.lg,
              border: "none",
              background: "transparent",
              color: "#ff8e74",
              cursor: removing ? "wait" : "pointer",
              whiteSpace: "nowrap",
              ...typography.bodySm,
            }}
            disabled={removing}
          >
            <Trash2 size={15} />
            {actionLabel}
          </button>
        </div>
      ) : null}
    </div>
  );
}
