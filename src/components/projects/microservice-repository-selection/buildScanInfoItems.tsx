"use client";

import { FolderGit2, GitBranch, ShieldCheck, type LucideIcon } from "lucide-react";
import type { CanvasImportMode } from "@/types/project-canvas";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

interface ScanInfoItem {
  icon: LucideIcon;
  label: string;
  value: string;
}

function buildScanInfoItems(importMode: CanvasImportMode): ScanInfoItem[] {
  return [
    {
      icon: FolderGit2,
      label:
        importMode === "mono-repo"
          ? "One repository source"
          : "Many repository sources",
      value:
        importMode === "mono-repo"
          ? "This scan stays focused on one repo and detects all deployable components inside it."
          : "This scan loops through each selected repo and combines everything into one shared workspace result.",
    },
    {
      icon: GitBranch,
      label: "Branch-aware scan",
      value:
        importMode === "mono-repo"
          ? "You can override the branch before scanning."
          : "Each selected repo starts from its default branch during the initial scan.",
    },
    {
      icon: ShieldCheck,
      label: "Canvas handoff",
      value: "Detected components are stored and ready for the next canvas step.",
    },
  ];
}

interface ScanInfoListProps {
  importMode: CanvasImportMode;
}

export function ScanInfoList({ importMode }: ScanInfoListProps) {
  const { t } = useDashboardI18n();
  const items = buildScanInfoItems(importMode);

  return (
    <div className="grid gap-3 border-t border-(--dashboard-border-soft) pt-3">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div key={item.label} className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-(--dashboard-accent-soft) text-(--dashboard-accent)">
              <Icon size={18} />
            </span>
            <div className="grid gap-1">
              <span className="text-sm font-semibold text-(--dashboard-text)">
                {t(item.label)}
              </span>
              <span className="text-sm leading-6 text-(--dashboard-muted)">
                {item.value}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}