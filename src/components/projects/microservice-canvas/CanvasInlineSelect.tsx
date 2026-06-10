"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useRef } from "react";

type CanvasInlineSelectOption = {
  value: string;
  label: string;
  description?: string;
};

type CanvasInlineSelectProps = {
  onChange: (value: string) => void;
  open: boolean;
  options: CanvasInlineSelectOption[];
  setOpen: (open: boolean) => void;
  value: string;
};

export function CanvasInlineSelect({
  onChange,
  open,
  options,
  setOpen,
  value,
}: CanvasInlineSelectProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const selectedOption = options.find((option) => option.value === value) || options[0] || null;

  useEffect(() => {
    if (!open) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [open, setOpen]);

  return (
    <div ref={containerRef} className="relative z-20">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="grid min-h-11 w-full grid-cols-[1fr_auto] items-center gap-3 rounded-[14px] border border-(--dashboard-border) bg-[color-mix(in_srgb,var(--dashboard-panel-soft)_86%,transparent)] px-3 py-2 text-left"
      >
        <span className="text-[16px] font-semibold text-(--dashboard-text)">
          {selectedOption?.label || "Select"}
        </span>
        <ChevronDown
          size={16}
          className={`text-(--dashboard-muted-strong) transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open ? (
        <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-30 max-h-64 overflow-auto rounded-[16px] border border-(--dashboard-border) bg-(--dashboard-panel) p-2 shadow-[0_18px_32px_var(--dashboard-shadow)]">
          <div className="grid gap-2">
            {options.map((option) => {
              const active = option.value === value;

              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                className={`rounded-[12px] px-3 py-2 text-left transition-colors ${
                  active
                    ? "bg-(--dashboard-accent-soft)"
                    : "bg-transparent hover:bg-[color-mix(in_srgb,var(--dashboard-panel-soft)_82%,transparent)]"
                }`}
              >
                  <span
                    className={`text-[16px] font-semibold ${
                      active ? "text-(--dashboard-accent)" : "text-(--dashboard-text)"
                    }`}
                >
                  {option.label}
                </span>
              </button>
            );
          })}
        </div>
        </div>
      ) : null}
    </div>
  );
}

export type { CanvasInlineSelectOption };
