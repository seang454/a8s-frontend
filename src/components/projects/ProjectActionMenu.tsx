"use client";

import { Archive, Trash2, type LucideIcon } from "lucide-react";
import { ActionMenu } from "@/components/ui/action-menu";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

type ProjectActionMenuItem = {
  key: string;
  label: string;
  icon?: LucideIcon;
  onSelect: () => void | Promise<void>;
  disabled?: boolean;
  tone?: "default" | "danger";
};

export function ProjectActionMenu({
  onRemove,
  removing = false,
  ariaLabel = "Project actions",
  actionLabel = "Remove project",
  items = [],
  showRemoveAction = true,
  onOpenChange,
}: {
  onRemove: () => void | Promise<void>;
  removing?: boolean;
  ariaLabel?: string;
  actionLabel?: string;
  items?: ProjectActionMenuItem[];
  showRemoveAction?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const { t } = useDashboardI18n();

  return (
    <ActionMenu
      label={t(ariaLabel)}
      busy={removing}
      onOpenChange={onOpenChange}
      items={[
        ...items.map((item) => ({
          key: item.key,
          label: t(item.label),
          icon: item.icon ?? Archive,
          disabled: item.disabled,
          tone: item.tone,
          onSelect: () => void item.onSelect(),
        })),
        ...(showRemoveAction
          ? [
              {
                key: "remove",
                label: t(actionLabel),
                icon: Trash2,
                tone: "danger" as const,
                onSelect: () => void onRemove(),
              },
            ]
          : []),
      ]}
    />
  );
}
