"use client";

import { useEffect, useState } from "react";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { cn } from "@/lib/utils";

type MetricsStatus = {
  state: "RECEIVING" | "NOT_RECEIVING" | "UNKNOWN";
  mode: "remote_write" | "thanos_sidecar" | string;
  lastSeenSecondsAgo: number | null;
};

const REFRESH_MS = 30_000;

/** Whether central monitoring really receives this cluster's metrics, not just whether a port is open. */
export function LiveMetricsStatus({ clusterId }: { clusterId: string }) {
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
        : [
            ago ?? t("Nothing in the last 6 hours"),
            status !== "failed" && status.mode === "thanos_sidecar"
              ? t("Check that port 30901 is open and listed in central monitoring.")
              : t("Check that the cluster can reach the internet over HTTPS."),
          ].join(" · ");

  return (
    <span className="block" aria-live="polite">
      <span
        className={cn(
          state === "RECEIVING" && "text-emerald-700 dark:text-emerald-300",
          state === "NOT_RECEIVING" && "text-rose-700 dark:text-rose-300",
          state === "UNKNOWN" && "text-muted",
        )}
      >
        {state === "RECEIVING" ? t("Receiving") : state === "NOT_RECEIVING" ? t("Not receiving") : t("Can't tell")}
      </span>
      <span className="mt-0.5 block whitespace-normal text-xs font-normal leading-snug text-muted">{detail}</span>
    </span>
  );
}
