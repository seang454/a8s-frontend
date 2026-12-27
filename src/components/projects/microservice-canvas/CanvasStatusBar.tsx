"use client";

import { useDashboardI18n } from "@/hooks/useDashboardI18n";

type CanvasStatusBarProps = {
  branch: string;
  className?: string;
  deployMessage: string | null;
  deployTone: "default" | "error" | "success";
  edgeCount: number;
  nodeCount: number;
  projectName: string;
  scannedAtLabel: string | null;
};

function toneClassName(tone: CanvasStatusBarProps["deployTone"]) {
  if (tone === "error") {
    return "border-[color-mix(in_srgb,#ff8a7a_30%,var(--dashboard-border)_70%)] bg-[color-mix(in_srgb,#fff0ed_84%,var(--dashboard-panel)_16%)] text-[#a54336]";
  }

  if (tone === "success") {
    return "border-[color-mix(in_srgb,var(--dashboard-accent)_24%,var(--dashboard-border)_76%)] bg-(--dashboard-accent-soft) text-(--dashboard-muted-strong)";
  }

  return "border-(--dashboard-border) bg-[color-mix(in_srgb,var(--dashboard-panel)_96%,white_4%)] text-(--dashboard-muted-strong)";
}

export function CanvasStatusBar({
  branch,
  className,
  deployMessage,
  deployTone,
  edgeCount,
  nodeCount,
  projectName,
  scannedAtLabel,
}: CanvasStatusBarProps) {
  const { t } = useDashboardI18n();
  return (
    <div className={`absolute bottom-3 left-3 right-3 z-20 flex flex-wrap items-center gap-2 ${className || ""}`}>
      <span className="inline-flex min-h-10 items-center justify-center rounded-full border border-(--dashboard-border) bg-[color-mix(in_srgb,var(--dashboard-panel)_96%,white_4%)] px-4 text-sm font-semibold text-(--dashboard-muted-strong)">
        {projectName} · {branch}
      </span>

      <span className="inline-flex min-h-10 items-center justify-center rounded-full border border-(--dashboard-border) bg-[color-mix(in_srgb,var(--dashboard-panel)_96%,white_4%)] px-4 text-sm font-semibold text-(--dashboard-muted-strong)">
        {nodeCount} node{nodeCount === 1 ? "" : t("s")} · {edgeCount} link{edgeCount === 1 ? "" : t("s")}
      </span>

      {scannedAtLabel ? (
        <span className="inline-flex min-h-10 items-center justify-center rounded-full border border-(--dashboard-border) bg-[color-mix(in_srgb,var(--dashboard-panel)_96%,white_4%)] px-4 text-sm font-semibold text-(--dashboard-muted-strong)">
          {t("Scanned")}{" "}{t(scannedAtLabel)}
        </span>
      ) : null}

      <span
        className={`inline-flex min-h-10 flex-1 items-center rounded-full border px-4 text-sm font-semibold ${toneClassName(deployTone)}`}
      >
        {t(deployMessage) || t("Select a node to edit deployment details or connect services to define flow.")}
      </span>
    </div>
  );
}
