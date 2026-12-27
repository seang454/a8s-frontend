"use client";

import { useEffect, useState } from "react";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { cn } from "@/lib/utils";

type MetricsStatus = {
  state: "RECEIVING" | "NOT_RECEIVING" | "NO_ADDRESS" | "WAITING" | "UNKNOWN";
  mode: "remote_write" | "thanos_sidecar" | string;
  lastSeenSecondsAgo: number | null;
  address?: string | null;
};

const REFRESH_MS = 30_000;

const LABELS: Record<MetricsStatus["state"], string> = {
  RECEIVING: "Receiving",
  NOT_RECEIVING: "Not receiving",
  NO_ADDRESS: "Address missing",
  WAITING: "Waiting for A8S",
  UNKNOWN: "Can't tell",
};

/** Whether central monitoring really receives this cluster's metrics, not just whether a port is open. */
export function LiveMetricsStatus({ clusterId, onEdit }: { clusterId: string; onEdit?: () => void }) {
  const { t } = useDashboardI18n();
  const [status, setStatus] = useState<MetricsStatus | "failed" | null>(null);

  useEffect(() => {
    let current = true;
    const check = async () => {
      try {
        const res = await fetch(`/api/clusters/${encodeURIComponent(clusterId)}/metrics-status`, { cache: "no-store" });
        const data = await res.json().catch(() => null);
        if (current) setStatus(res.ok && data?.state ? (data as MetricsStatus) : "failed");
      } catch {
        if (current) setStatus("failed");
      }
    };
    void check();
    const timer = window.setInterval(() => void check(), REFRESH_MS);
    return () => {
      current = false;
      window.clearInterval(timer);
    };
  }, [clusterId]);

  if (!status) return <span className="text-muted">{t("Checking...")}</span>;

  const state = status === "failed" ? "UNKNOWN" : status.state;
  const seen = status === "failed" ? null : status.lastSeenSecondsAgo;
  const ago =
    seen === null
      ? null
      : seen < 90
        ? t("Last seen {0} seconds ago", [seen])
        : seen < 5400
          ? t("Last seen {0} minutes ago", [Math.round(seen / 60)])
          : t("Last seen {0} hours ago", [Math.round(seen / 3600)]);

  const detail =
    state === "RECEIVING"
      ? ago
      : state === "UNKNOWN"
        ? t("Central monitoring did not answer.")
        : state === "WAITING"
          ? t("A8S still has to add this cluster. Nothing to do for you.")
          : state === "NO_ADDRESS"
            ? t("Enter your VM's address, or use Remote Write.")
            : [
            ago ?? t("Nothing in the last 6 hours"),
            status !== "failed" && status.mode === "thanos_sidecar"
              ? t("Check the address and that its port is open to central monitoring.")
              : t("Check that the cluster can reach the internet over HTTPS."),
          ].join(" · ");

  return (
    <span className="block" aria-live="polite">
      <span
        className={cn(
          state === "RECEIVING" && "text-emerald-700 dark:text-emerald-300",
          state === "NOT_RECEIVING" && "text-rose-700 dark:text-rose-300",
          (state === "WAITING" || state === "NO_ADDRESS") && "text-amber-800 dark:text-amber-300",
          state === "UNKNOWN" && "text-muted",
        )}
      >
        {t(LABELS[state])}
      </span>
      <span className="mt-0.5 block whitespace-normal text-xs font-normal leading-snug text-muted">{detail}</span>
      {onEdit && (state === "NOT_RECEIVING" || state === "NO_ADDRESS") ? (
        <button
          type="button"
          onClick={onEdit}
          className="mt-1 cursor-pointer text-xs font-medium text-primary underline-offset-2 hover:underline"
        >
          {t("Change monitoring")}
        </button>
      ) : null}
    </span>
  );
}
