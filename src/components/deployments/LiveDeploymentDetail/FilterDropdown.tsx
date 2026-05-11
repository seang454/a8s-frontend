import { OpenFilter } from "@/types/live-deployment";
import { ChevronDown, Search } from "lucide-react";
import { borderRadius } from "@/styles/border";

export function FilterDropdown({
  badge,
  children,
  icon: Icon,
  id,
  isOpen,
  onToggle,
  value,
}: {
  badge?: string;
  children: React.ReactNode;
  icon: typeof Search;
  id: Exclude<OpenFilter, null>;
  isOpen: boolean;
  onToggle: (id: Exclude<OpenFilter, null>) => void;
  value: string;
}) {
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => onToggle(id)}
        className="min-h-11 w-full flex items-center justify-between gap-3 cursor-pointer"
        style={{
          borderRadius: borderRadius.lg,
          padding: "0 13px",
          border: "1px solid var(--dashboard-border)",
          background: isOpen
            ? "color-mix(in srgb, var(--dashboard-panel-soft) 86%, transparent)"
            : "var(--dashboard-panel)",
          color: "var(--dashboard-text)",
        }}
      >
        <span className="inline-flex items-center gap-2.5 min-w-0">
          <Icon size={17} />
          <span
            className="type-body-sm overflow-hidden"
            style={{
              color: "var(--dashboard-text)",
              whiteSpace: "nowrap",
              textOverflow: "ellipsis",
            }}
          >
            {value}
          </span>
        </span>
        <span className="inline-flex items-center gap-2">
          {badge ? (
            <span
              className="min-h-6.5 rounded-full inline-flex items-center justify-center type-caption weight-bold"
              style={{
                padding: "0 9px",
                background:
                  "color-mix(in srgb, var(--dashboard-panel-soft) 88%, transparent)",
                border: "1px solid var(--dashboard-border)",
                color: "var(--dashboard-muted-strong)",
                lineHeight: 1,
              }}
            >
              {badge}
            </span>
          ) : null}
          <ChevronDown size={16} color="var(--dashboard-muted)" />
        </span>
      </button>

      {isOpen ? (
        <div
          className="absolute left-0 z-30 w-[min(280px,100%)] min-w-full p-2.5 rounded-lg"
          style={{
            top: "calc(100% + 8px)",
            border: "1px solid var(--dashboard-border)",
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 95%, white 5%) 0%, var(--dashboard-panel-soft) 100%)",
            boxShadow:
              "0 6px 16px color-mix(in srgb, var(--dashboard-shadow) 52%, transparent)",
          }}
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}