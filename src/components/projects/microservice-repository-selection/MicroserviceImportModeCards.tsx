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
            className={`grid gap-2.5 rounded-[18px] border p-4 text-left transition-all cursor-pointer ${
              active ? "a8s-card-selected" : "a8s-glass-subcard hover:border-primary/40"
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-[15px] font-bold text-content">
                {card.label}
              </span>
              <span
                className={`inline-flex h-8 w-8 items-center justify-center rounded-full ${
                  active ? "bg-primary text-white" : "a8s-glass-elevated text-primary"
                }`}
              >
                {card.mode === "multi-repo" ? (
                  <Layers3 size={15} />
                ) : (
                  <FolderGit2 size={15} />
                )}
              </span>
            </div>

            <p className="m-0 text-[13px] leading-relaxed text-muted">
              {card.description}
            </p>
          </button>
        );
      })}
    </div>
  );
}
