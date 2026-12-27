"use client";

import { Archive, type LucideIcon } from "lucide-react";
import { ActionMenu } from "@/components/ui/action-menu";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

type DeploymentActionMenuItem = {
  key: string;
  label: string;
  icon?: LucideIcon;
  onSelect: () => void | Promise<void>;
  disabled?: boolean;
  tone?: "default" | "danger";
};

export function DeploymentActionMenu({
  removing = false,
  ariaLabel = "Deployment actions",
  items = [],
  onOpenChange,
}: {
  removing?: boolean;
  ariaLabel?: string;
  items?: DeploymentActionMenuItem[];
  onOpenChange?: (open: boolean) => void;
}) {
  const { t } = useDashboardI18n();

  return (
    <ActionMenu
      label={t(ariaLabel)}
      busy={removing}
      onOpenChange={onOpenChange}
      items={items.map((item) => ({
        key: item.key,
        label: t(item.label),
        icon: item.icon ?? Archive,
        disabled: item.disabled,
        tone: item.tone,
        onSelect: () => void item.onSelect(),
      }))}
    />
  );
}
