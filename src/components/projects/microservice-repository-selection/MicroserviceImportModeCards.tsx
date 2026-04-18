"use client";

import { FolderGit2, Layers3 } from "lucide-react";
import type { CanvasImportMode } from "@/types/project-canvas";

type Props = {
  importMode: CanvasImportMode;
  onModeChange: (mode: CanvasImportMode) => void;
};

const modeCards: Array<{
  description: string;
  label: string;
  mode: CanvasImportMode;
}> = [
  {
    mode: "mono-repo",
    label: "Mono Repo",
    description:
      "Choose one repository and detect multiple services from its folders and manifests.",
  },
  {
    mode: "multi-repo",
    label: "Multi Repo",
    description:
      "Combine several repositories into one microservice workspace, then scan them together.",
  },
];

export function MicroserviceImportModeCards({
  importMode,
  onModeChange,
}: Props) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {modeCards.map((card) => {
        const active = importMode === card.mode;

        return (
          <button
            key={card.mode}
            type="button"
            onClick={() => onModeChange(card.mode)}
            className="grid gap-3 rounded-3xl border p-4 text-left transition"
            style={{
              borderColor: active
                ? "color-mix(in srgb, var(--dashboard-accent) 35%, var(--dashboard-border) 65%)"
                : "var(--dashboard-border)",
              background: active
                ? "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-accent-soft) 56%, var(--dashboard-panel) 44%) 0%, color-mix(in srgb, var(--dashboard-panel) 96%, transparent) 100%)"
                : "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 96%, white 4%) 0%, var(--dashboard-panel-soft) 100%)",
            }}
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-[18px] font-bold text-(--dashboard-text)">
                {card.label}
              </span>
              <span
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border"
                style={{
                  borderColor: active
                    ? "color-mix(in srgb, var(--dashboard-accent) 35%, var(--dashboard-border) 65%)"
                    : "var(--dashboard-border)",
                  background: active
                    ? "var(--dashboard-accent-soft)"
                    : "var(--dashboard-panel)",
                  color: active
                    ? "var(--dashboard-accent)"
                    : "var(--dashboard-muted-strong)",
                }}
              >
                {card.mode === "multi-repo" ? (
                  <Layers3 size={16} />
                ) : (
                  <FolderGit2 size={16} />
                )}
              </span>
            </div>

            <p className="m-0 text-[14px] leading-6 text-(--dashboard-muted)">
              {card.description}
            </p>
          </button>
        );
      })}
    </div>
  );
}
