"use client";

import type { LucideIcon } from "lucide-react";
import { LoaderCircle, MoreHorizontal } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { cn } from "@/lib/utils";

export type ActionMenuItem =
  | {
      key: string;
      label: string;
      icon?: LucideIcon;
      onSelect: () => void;
      disabled?: boolean;
      loading?: boolean;
      tone?: "default" | "danger";
    }
  | { key: string; separator: true };

/** Secondary and destructive actions behind one "more" button. */
export function ActionMenu({
  label,
  items,
  icon: TriggerIcon = MoreHorizontal,
  busy = false,
  className,
  onOpenChange,
}: {
  /** Accessible name, e.g. "Actions for prod-singapore". */
  label: string;
  items: ActionMenuItem[];
  icon?: LucideIcon;
  busy?: boolean;
  className?: string;
  onOpenChange?: (open: boolean) => void;
}) {
  return (
    <DropdownMenu.Root modal={false} onOpenChange={onOpenChange}>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label={label}
          disabled={busy}
          className={cn(
            "a8s-btn-glass size-9 shrink-0 p-0 data-[state=open]:bg-(--app-surface-strong)",
            className,
          )}
        >
          {busy ? (
            <LoaderCircle size={16} className="animate-spin" />
          ) : (
            <TriggerIcon size={16} />
          )}
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          collisionPadding={12}
          className="a8s-frost-panel a8s-pop z-[900] min-w-52 rounded-2xl p-1.5"
        >
          {items.map((item) =>
            "separator" in item ? (
              <DropdownMenu.Separator
                key={item.key}
                className="mx-2 my-1.5 h-px bg-(--app-border)"
              />
            ) : (
              <DropdownMenu.Item
                key={item.key}
                disabled={item.disabled || item.loading}
                onSelect={item.onSelect}
                className={cn(
                  "flex h-9 cursor-pointer select-none items-center gap-2.5 whitespace-nowrap rounded-xl px-3 text-[13px] font-medium outline-none data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50",
                  item.tone === "danger"
                    ? "text-rose-700 data-[highlighted]:bg-rose-500/10 dark:text-rose-300"
                    : "text-content data-[highlighted]:bg-(--app-surface-strong)",
                )}
              >
                {item.loading ? (
                  <LoaderCircle size={15} className="animate-spin" />
                ) : item.icon ? (
                  <item.icon
                    size={15}
                    strokeWidth={1.75}
                    className={
                      item.tone === "danger" ? undefined : "text-(--app-text-muted)"
                    }
                  />
                ) : null}
                {item.label}
              </DropdownMenu.Item>
            ),
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
