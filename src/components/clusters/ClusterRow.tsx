"use client";

import type { ReactNode } from "react";
import { Server } from "lucide-react";
import { ActionMenu, type ActionMenuItem } from "@/components/ui/action-menu";
import { cn } from "@/lib/utils";

export type ClusterRowTone = "success" | "progress" | "warning" | "danger";

const DOT: Record<ClusterRowTone, string> = {
  success: "bg-emerald-500",
  progress: "bg-sky-500 motion-safe:animate-pulse",
  warning: "bg-amber-500 motion-safe:animate-pulse",
  danger: "bg-rose-500",
};

const TEXT: Record<ClusterRowTone, string> = {
  success: "text-emerald-700 dark:text-emerald-300",
  progress: "text-sky-700 dark:text-sky-300",
  warning: "text-amber-700 dark:text-amber-300",
  danger: "text-rose-700 dark:text-rose-300",
};

export type ClusterFact = { label: string; value: ReactNode; mono?: boolean };

/**
 * One cluster: identity and state on the left, a single next action on the
 * right, everything occasional in the menu, and its facts on one aligned line.
 */
export function ClusterRow({
  name,
  tag,
  status,
  tone,
  facts,
  action,
  menuLabel,
  menuItems,
  busy,
  children,
}: {
  name: string;
  tag?: string;
  status: string;
  tone: ClusterRowTone;
  facts: ClusterFact[];
  action?: ReactNode;
  menuLabel: string;
  menuItems: ActionMenuItem[];
  busy?: boolean;
  /** Live extras, such as an open port-forward. */
  children?: ReactNode;
}) {
  return (
    <article className="a8s-glass-card min-w-0 rounded-2xl">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 px-5 pb-4 pt-5">
        <div className="flex min-w-0 flex-1 basis-64 items-center gap-3.5">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-(--app-surface-strong) text-(--app-text-soft)">
            <Server size={18} strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex min-w-0 items-center gap-2.5">
              <h3 className="m-0 truncate text-[15px] font-semibold text-content">
                {name}
              </h3>
              {tag ? (
                <span className="shrink-0 rounded-full bg-(--app-surface-strong) px-2 py-0.5 text-[11px] font-medium text-(--app-text-soft)">
                  {tag}
                </span>
              ) : null}
            </div>
            <p
              className={cn(
                "m-0 mt-0.5 flex items-center gap-1.5 text-[13px] font-medium",
                TEXT[tone],
              )}
            >
              <span
                aria-hidden="true"
                className={cn("size-1.5 shrink-0 rounded-full", DOT[tone])}
              />
              <span className="truncate">{status}</span>
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {action}
          <ActionMenu label={menuLabel} items={menuItems} busy={busy} />
        </div>
      </div>

      <dl
        className={cn(
          "m-0 grid grid-cols-2 gap-x-6 gap-y-3.5 border-t border-(--app-border) px-5 py-4",
          facts.length > 5
            ? "lg:grid-cols-3 xl:grid-cols-[repeat(3,minmax(0,1fr))_minmax(0,1.6fr)_minmax(0,1.5fr)_minmax(0,1.1fr)]"
            : "lg:grid-cols-[repeat(3,minmax(0,1fr))_minmax(0,1.6fr)_minmax(0,1.6fr)]",
        )}
      >
        {facts.map((fact) => (
          <div key={fact.label} className="min-w-0">
            <dt className="text-xs text-(--app-text-muted)">{fact.label}</dt>
            <dd
              className={cn(
                "m-0 mt-0.5 truncate text-[13px] font-medium tabular-nums text-content",
                fact.mono && "font-mono font-normal",
              )}
            >
              {fact.value}
            </dd>
          </div>
        ))}
      </dl>

      {children}
    </article>
  );
}

/** A forwarded admin UI that is open right now: where it is, how to log in, how to stop it. */
export function PortForwardLine({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-(--app-border) px-5 py-3 text-[13px]">
      {children}
    </div>
  );
}
