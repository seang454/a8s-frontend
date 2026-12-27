"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useRef } from "react";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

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
  const { t } = useDashboardI18n();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const selectedOption =
    options.find((option) => option.value === value) || options[0] || null;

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
        className="a8s-form-input flex h-9.5 w-full items-center justify-between gap-2 rounded-full px-3 text-left text-sm font-medium text-content cursor-pointer"
      >
        <span className="truncate">{t(selectedOption?.label) || t("Select")}</span>
        <ChevronDown
          size={14}
          className={`shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open ? (
        <div className="a8s-glass-card absolute left-0 right-0 top-[calc(100%+6px)] z-30 max-h-60 overflow-auto rounded-2xl p-1.5 shadow-[var(--glass-panel-shadow)] [scrollbar-width:thin]">
          <div className="grid gap-1">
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
                  className={`rounded-full px-2.5 py-2 text-left transition-colors cursor-pointer ${
                    active
                      ? "bg-primary/12 text-primary"
                      : "bg-transparent text-content hover:bg-[var(--app-surface-strong)]"
                  }`}
                >
                  <span className="block text-xs font-semibold">
                    {t(option.label)}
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
