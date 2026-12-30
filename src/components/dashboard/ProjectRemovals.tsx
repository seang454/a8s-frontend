"use client";

import { useEffect, useRef } from "react";
import { CircleAlert, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import useSWR from "swr";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { fetchJson } from "@/lib/app-runtime";

export const PROJECT_REMOVALS_KEY = "/api/projects/removals";
const POLL_MS = 5_000;

type ProjectRemoval = {
  projectId: string;
  projectName: string | null;
  state: "WAITING" | "REMOVING" | "FAILED";
  message: string | null;
};

/** Deleted projects leave the list at once, but their app needs a little longer. This shows until it is really gone. */
export function ProjectRemovals() {
  const { t } = useDashboardI18n();
  const shown = useRef<ProjectRemoval[]>([]);
  const { data } = useSWR<ProjectRemoval[]>(PROJECT_REMOVALS_KEY, fetchJson, {
    refreshInterval: (latest) => (latest?.length ? POLL_MS : 0),
    // An error ends the polling, so go on by hand while something is still shown.
    onErrorRetry: (_error, _key, _config, revalidate, options) => {
      if (shown.current.length) {
        window.setTimeout(() => void revalidate(options), POLL_MS);
      }
    },
  });
  const removals = Array.isArray(data) ? data : null;

  useEffect(() => {
    if (!removals) {
      return;
    }
    for (const earlier of shown.current) {
      if (!removals.some((removal) => removal.projectId === earlier.projectId)) {
        toast.success(t("{0} is gone from the cluster.", [earlier.projectName || t("The app")]));
      }
    }
    shown.current = removals;
  }, [removals, t]);

  if (!removals?.length) {
    return null;
  }

  return (
    <ul className="m-0 grid list-none gap-2.5 p-0" aria-label={t("Projects being removed")} aria-live="polite">
      {removals.map((removal) => {
        const failed = removal.state === "FAILED";
        return (
          <li key={removal.projectId} className="a8s-glass-card flex items-start gap-3 rounded-2xl px-4 py-3">
            {failed ? (
              <CircleAlert size={18} className="mt-0.5 shrink-0 text-(--danger-fg)" aria-hidden="true" />
            ) : (
              <LoaderCircle size={18} className="mt-0.5 shrink-0 animate-spin text-muted motion-reduce:animate-none" aria-hidden="true" />
            )}
            <div className="grid min-w-0 gap-0.5">
              <span className="text-sm font-semibold text-(--dashboard-text) [overflow-wrap:anywhere]">
                {t(failed ? "{0} is not removed yet" : "Removing {0}…", [removal.projectName || t("The app")])}
              </span>
              <span className="text-[13px] text-muted [overflow-wrap:anywhere]">
                {t(removal.message || "Its app is being stopped in the cluster. This usually takes a few minutes.")}
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
