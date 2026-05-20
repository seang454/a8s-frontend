import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { ProjectLogOption } from "./LogsSections.types";
import { projectKindLabel, formatProjectOptionLabel, isRunningPod } from "./LogsSections.helpers";
import { typography } from "@/styles/typography";

export default function ProjectPicker({
  options,
  selectedId,
  onSelect,
}: {
  options: ProjectLogOption[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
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
        className="flex items-center justify-between w-full px-3.5 py-1.5 rounded-lg border transition-all duration-200 group"
        style={{
          minHeight: 38,
          background: "var(--dashboard-panel)",
          borderColor: isOpen ? "var(--dashboard-accent)" : "var(--dashboard-border)",
          boxShadow: isOpen ? "0 0 0 3px color-mix(in srgb, var(--dashboard-accent) 10%, transparent)" : "none",
        }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="truncate font-medium text-[13px] text-(--dashboard-text)">
            {selectedOption?.project.name || "Select project"}
          </span>
          <span
            className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider shrink-0"
            style={{
              background: "color-mix(in srgb, var(--dashboard-accent) 12%, transparent)",
              color: "var(--dashboard-accent)",
              border: "1px solid color-mix(in srgb, var(--dashboard-accent) 20%, transparent)",
            }}
          >
            {selectedOption ? projectKindLabel(selectedOption.project) : "N/A"}
          </span>
          <span className="truncate text-[11px] text-(--dashboard-muted) hidden sm:inline">
            {selectedOption ? formatProjectOptionLabel(selectedOption).split(" · ").pop() : ""}
          </span>
        </div>
        <ChevronDown
          size={16}
          className={`shrink-0 transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}
          style={{ color: "var(--dashboard-muted)" }}
        />
      </button>

      {isOpen && (
        <div
          className="absolute left-0 right-0 top-full mt-2 z-50 overflow-hidden rounded-2xl border border-(--dashboard-border) shadow-2xl animate-in fade-in slide-in-from-top-2 duration-200"
          style={{ background: "var(--dashboard-panel)", backdropFilter: "blur(12px)" }}
        >
          <div className="max-h-72 overflow-y-auto p-1.5 custom-scrollbar">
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
                  className="flex flex-col w-full px-3 py-2.5 rounded-xl transition-all text-left hover:bg-white/5 active:scale-[0.98]"
                  style={{
                    background: isActive ? "color-mix(in srgb, var(--dashboard-accent) 8%, transparent)" : "transparent",
                  }}
                >
                  <div className="flex items-center justify-between gap-3 w-full">
                    <span className={`truncate text-sm font-medium ${isActive ? "text-(--dashboard-accent)" : "text-(--dashboard-text)"}`}>
                      {option.project.name}
                    </span>
                    <span
                      style={{
                        ...typography.caption,
                        color: option.pods.some(isRunningPod) ? "#45d0bd" : "var(--dashboard-muted)",
                        fontSize: 10,
                      }}
                    >
                      {option.pods.filter(isRunningPod).length}/{option.pods.length} active
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[10px] text-(--dashboard-muted) font-medium">
                      {projectKindLabel(option.project)}
                    </span>
                    <div className="w-1 h-1 rounded-full bg-(--dashboard-border)" />
                    <span className="text-[10px] text-(--dashboard-muted)">
                      {option.project.namespace || "no namespace"}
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
