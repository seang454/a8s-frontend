"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { ProjectLogOption } from "./LogsSections.types";
import { projectKindLabel, formatProjectOptionLabel, isRunningPod } from "./LogsSections.helpers";
import { typography } from "@/styles/typography";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

export default function ProjectPicker({
  options,
  selectedId,
  onSelect,
}: {
  options: ProjectLogOption[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const { t } = useDashboardI18n();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const selectedOption = useMemo(
    () => options.find((opt) => opt.project.id === selectedId) || options[0],
    [options, selectedId],
  );

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative w-full" ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-between w-full px-3.5 py-2 rounded-xl transition-all duration-200 group cursor-pointer"
        style={{
          minHeight: 42,
          background: "var(--form-input-bg)",
          border: `1px solid ${isOpen ? "var(--form-input-focus-border)" : "var(--form-input-border)"}`,
          boxShadow: isOpen ? "var(--form-input-focus-ring)" : "none",
        }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="truncate font-semibold text-sm text-content">
            {selectedOption?.project.name || t("Select project")}
          </span>
          <span
            className="a8s-glass-tray px-2 py-0.5 rounded-full text-[11px] font-semibold shrink-0 text-primary"
          >
            {selectedOption ? t(projectKindLabel(selectedOption.project)) : "N/A"}
          </span>
          <span className="truncate text-xs text-muted hidden sm:inline">
            {selectedOption ? formatProjectOptionLabel(selectedOption).split(" · ").pop() : ""}
          </span>
        </div>
        <ChevronDown
          size={16}
          className={`shrink-0 transition-transform duration-200 ${isOpen ? "rotate-180" : ""} text-muted`}
        />
      </button>

      {isOpen && (
        <div
          className="absolute left-0 right-0 top-full mt-2 z-50 overflow-hidden rounded-xl a8s-glass-panel animate-in fade-in slide-in-from-top-2 duration-200"
        >
          <div className="max-h-72 overflow-y-auto p-1.5 a8s-dropdown-scroll">
            {options.map((option) => {
              const isActive = option.project.id === selectedId;
              return (
                <button
                  key={option.project.id}
                  type="button"
                  onClick={() => {
                    onSelect(option.project.id);
                    setIsOpen(false);
                  }}
                  className={`flex flex-col w-full px-3 py-2.5 rounded-xl transition-colors text-left cursor-pointer ${
                    isActive
                      ? "a8s-glass-elevated"
                      : "hover:bg-white/55 dark:hover:bg-white/[0.06]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 w-full">
                    <span className={`truncate text-sm font-semibold ${isActive ? "text-primary" : "text-content"}`}>
                      {option.project.name}
                    </span>
                    <span
                      className={`text-xs font-semibold ${option.pods.some(isRunningPod) ? "text-emerald-700 dark:text-emerald-300" : "text-muted"}`}
                    >
                      {option.pods.filter(isRunningPod).length}/{option.pods.length}{" "}{t("active")}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-muted font-medium">
                      {t(projectKindLabel(option.project))}
                    </span>
                    <div className="w-1 h-1 rounded-full bg-[var(--app-border-strong)]" />
                    <span className="text-xs text-muted">
                      {option.project.namespace || t("no namespace")}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
