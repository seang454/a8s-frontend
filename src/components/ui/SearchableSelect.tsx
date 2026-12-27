"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Search } from "lucide-react";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

export interface SearchableSelectOption {
  value: string;
  label: string;
  description?: string;
  badge?: string;
  disabled?: boolean;
}

export interface SearchableSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SearchableSelectOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  searchable?: boolean;
  disabled?: boolean;
  size?: "sm" | "md";
  className?: string;
  mono?: boolean;
  id?: string;
  "aria-label"?: string;
}

export function SearchableSelect({
  value,
  onChange,
  options,
  placeholder = "Select an option...",
  searchPlaceholder = "Search...",
  emptyMessage = "No matching options",
  searchable = true,
  disabled = false,
  size = "md",
  className = "",
  mono = false,
  id,
  "aria-label": ariaLabel,
}: SearchableSelectProps) {
  const { t } = useDashboardI18n();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    width: number;
    placement: "top" | "bottom";
  } | null>(null);

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) || null,
    [options, value],
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        opt.value.toLowerCase().includes(q) ||
        (opt.description && opt.description.toLowerCase().includes(q)) ||
        (opt.badge && opt.badge.toLowerCase().includes(q)),
    );
  }, [options, query]);

  const updatePosition = () => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const estimatedHeight = searchable ? 310 : 250;
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const placement: "top" | "bottom" =
      spaceBelow < Math.min(estimatedHeight, 260) && spaceAbove > spaceBelow
        ? "top"
        : "bottom";
    const width = Math.max(rect.width, 210);
    const maxLeft = Math.max(12, window.innerWidth - width - 12);
    const left = Math.min(Math.max(12, rect.left), maxLeft);
    const top = placement === "bottom" ? rect.bottom + 8 : rect.top - 8;
    setCoords({ top, left, width, placement });
  };

  useEffect(() => {
    if (!open) return;
    updatePosition();
    const selectedIdx = filteredOptions.findIndex((o) => o.value === value);
    setActiveIndex(selectedIdx >= 0 ? selectedIdx : 0);

    const frame = requestAnimationFrame(() => {
      if (searchable) searchInputRef.current?.focus();
    });

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handleResize = () => updatePosition();
    const handleScroll = (event: Event) => {
      const target = event.target as Node | null;
      if (popoverRef.current && target && popoverRef.current.contains(target)) {
        return;
      }
      updatePosition();
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleResize);
    window.addEventListener("scroll", handleScroll, true);

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("scroll", handleScroll, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) {
      setQuery("");
    }
  }, [open]);

  const handleSelect = (opt: SearchableSelectOption) => {
    if (opt.disabled) return;
    onChange(opt.value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleTriggerKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setOpen((prev) => !prev);
    }
  };

  const handleListKeyDown = (e: React.KeyboardEvent) => {
    if (filteredOptions.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filteredOptions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + filteredOptions.length) % filteredOptions.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = filteredOptions[activeIndex];
      if (target) handleSelect(target);
    }
  };

  const isCompact = size === "sm";

  return (
    <div className={`relative w-full ${className}`}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t(ariaLabel)}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        onKeyDown={handleTriggerKeyDown}
        className={`w-full flex items-center justify-between gap-2 text-left transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
          isCompact ? "min-h-8 px-3 py-1 text-[13px]" : "min-h-9 px-4 py-1.5 text-[13px]"
        } ${mono ? "font-mono" : ""}`}
        style={{
          borderRadius: 9999,
          backgroundColor: "var(--form-input-bg)",
          color: selectedOption ? "var(--app-text)" : "var(--app-text-muted)",
          border: `1px solid ${open ? "var(--form-input-focus-border)" : "var(--form-input-border)"}`,
          boxShadow: open ? "var(--form-input-focus-ring)" : "none",
        }}
      >
        <span className="truncate font-medium">
          {selectedOption ? t(selectedOption.label) : t(placeholder)}
        </span>
        <ChevronDown
          size={isCompact ? 14 : 16}
          className="shrink-0 transition-transform duration-200"
          style={{
            color: open ? "var(--primary)" : "var(--app-text-muted)",
            transform: open ? "rotate(180deg)" : "rotate(0deg)",
          }}
        />
      </button>

      {open && coords && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={popoverRef}
              role="listbox"
              onKeyDown={handleListKeyDown}
              className="fixed z-[1200] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200"
              style={{
                left: coords.left,
                top: coords.placement === "bottom" ? coords.top : undefined,
                bottom:
                  coords.placement === "top"
                    ? window.innerHeight - coords.top
                    : undefined,
                width: coords.width,
                borderRadius: 16,
                background: "var(--frost-panel-bg)",
                backdropFilter: "var(--frost-panel-blur)",
                WebkitBackdropFilter: "var(--frost-panel-blur)",
                border: "1px solid var(--frost-border)",
                boxShadow: "var(--glass-panel-shadow)",
                padding: 6,
              }}
            >
              {searchable && (
                <div className="relative mb-2">
                  <Search
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
                    style={{ color: "var(--app-text-muted)" }}
                  />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setActiveIndex(0);
                    }}
                    placeholder={t(searchPlaceholder)}
                    className="a8s-bare-input w-full pl-9 pr-3 py-2 text-[13px] outline-none transition-all"
                    style={{
                      borderRadius: 9999,
                      backgroundColor: "var(--form-input-bg)",
                      color: "var(--app-text)",
                      border: "1px solid var(--form-input-focus-border)",
                      boxShadow: "var(--form-input-focus-ring)",
                    }}
                  />
                </div>
              )}

              <div className="a8s-dropdown-scroll max-h-60 overflow-y-auto pr-1 space-y-1">
                {filteredOptions.length === 0 ? (
                  <div
                    className="px-3 py-6 text-center text-xs"
                    style={{ color: "var(--app-text-muted)" }}
                  >
                    {t(emptyMessage)}
                  </div>
                ) : (
                  filteredOptions.map((opt, idx) => {
                    const isSelected = opt.value === value;
                    const isHighlighted = idx === activeIndex;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        disabled={opt.disabled}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => handleSelect(opt)}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-left transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                          mono ? "font-mono" : ""
                        }`}
                        style={{
                          borderRadius: 12,
                          background: isSelected
                            ? "rgb(var(--primary-rgb) / 0.13)"
                            : isHighlighted
                              ? "rgb(var(--primary-rgb) / 0.07)"
                              : "transparent",
                          border: isSelected
                            ? "1px solid rgb(var(--primary-rgb) / 0.30)"
                            : "1px solid transparent",
                          color: "var(--app-text)",
                        }}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span
                              className={`truncate text-[13px] ${
                                isSelected ? "font-semibold" : "font-medium"
                              }`}
                            >
                              {t(opt.label)}
                            </span>
                            {opt.badge ? (
                              <span
                                className="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold"
                                style={{
                                  background: "rgb(var(--primary-rgb) / 0.12)",
                                  color: "var(--primary)",
                                }}
                              >
                                {t(opt.badge)}
                              </span>
                            ) : null}
                          </div>
                          {opt.description ? (
                            <div
                              className="truncate text-[11px] mt-0.5"
                              style={{ color: "var(--app-text-muted)" }}
                            >
                              {t(opt.description)}
                            </div>
                          ) : null}
                        </div>
                        {isSelected ? (
                          <Check
                            size={15}
                            className="shrink-0"
                            style={{ color: "var(--primary)" }}
                          />
                        ) : null}
                      </button>
                    );
                  })
                )}
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
