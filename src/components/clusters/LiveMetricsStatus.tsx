"use client";

import { useEffect, useState } from "react";
import { TriangleAlert } from "lucide-react";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import type { DashboardTranslate } from "@/lib/i18n/dashboardCopy";
import { cn } from "@/lib/utils";

type MetricsStatus = {
  state:
    | "RECEIVING"
    | "NOT_RECEIVING"
    | "NO_ADDRESS"
    | "CHECKING"
    | "UNREACHABLE"
    | "NO_CLUSTER_ID"
    | "WAITING_APPROVAL"
    | "REFUSED"
    | "WAITING"
    | "WRONG_CLUSTER"
    | "UNKNOWN";
  mode: "remote_write" | "thanos_sidecar" | string;
  lastSeenSecondsAgo: number | null;
  address?: string | null;
  openToOthers?: boolean;
  allowedIp?: string | null;
};

const REFRESH_MS = 30_000;

const LABELS: Record<MetricsStatus["state"], string> = {
  RECEIVING: "Receiving",
  NOT_RECEIVING: "Not receiving",
  NO_ADDRESS: "Address missing",
  CHECKING: "Checking the address",
  UNREACHABLE: "Cannot be reached",
  NO_CLUSTER_ID: "Setup not finished",
  WAITING_APPROVAL: "Waiting for approval",
  REFUSED: "Refused",
  WAITING: "Connecting",
  WRONG_CLUSTER: "Wrong cluster",
  UNKNOWN: "Can't tell",
};

/** A8S got in through a port that only central monitoring should be able to use. */
export function openPortWarning(t: DashboardTranslate, address?: string | null, allowedIp?: string | null) {
  const port = address?.split(":").pop() || "30901";
  return allowedIp
    ? t("Port {0} looks open to everyone. In the VM's firewall, allow only {1}.", [port, allowedIp])
    : t("Port {0} looks open to everyone. In the VM's firewall, allow only A8S central monitoring.", [port]);
}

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
          ? t("Approved. Metrics usually arrive within a few minutes.")
          : state === "CHECKING"
          ? t("A8S is checking that your cluster answers there. This takes a few minutes.")
          : state === "UNREACHABLE"
          ? t("Nothing answers there. Check the IP, and that the port is open to central monitoring.")
          : state === "NO_CLUSTER_ID"
          ? t("It answers, but not as this cluster yet. Run the setup again.")
          : state === "WAITING_APPROVAL"
          ? t("An A8S admin has to approve this address first.")
          : state === "REFUSED"
          ? t("A8S did not approve this address. Enter another one, or use Remote Write.")
          : state === "WRONG_CLUSTER"
          ? t("Another cluster answers at this address. Check the IP and port.")
          : state === "NO_ADDRESS"
            ? t("Enter your VM's address, or use Remote Write.")
            : [
            ago ?? t("Nothing in the last 6 hours"),
            status !== "failed" && status.mode === "thanos_sidecar"
              ? t("Check the address and that its port is open to central monitoring.")
              : t("Check that the cluster can reach the internet over HTTPS."),
          ].join(" · ");

  const open = status !== "failed" && status.openToOthers ? status : null;

  return (
    <span className="block" aria-live="polite">
      <span
        className={cn(
          state === "RECEIVING" && "text-emerald-700 dark:text-emerald-300",
          (state === "NOT_RECEIVING" || state === "UNREACHABLE" || state === "REFUSED" || state === "WRONG_CLUSTER") && "text-rose-700 dark:text-rose-300",
          (state === "WAITING" ||
            state === "CHECKING" ||
            state === "NO_CLUSTER_ID" ||
            state === "WAITING_APPROVAL" || state === "NO_ADDRESS") && "text-amber-800 dark:text-amber-300",
          state === "UNKNOWN" && "text-muted",
        )}
      >
        {t(LABELS[state])}
      </span>
      <span className="mt-0.5 block whitespace-normal text-xs font-normal leading-snug text-muted">{detail}</span>
      {open ? (
        <span className="mt-1.5 flex items-start gap-1.5 whitespace-normal text-xs font-medium leading-snug text-rose-700 dark:text-rose-300">
          <TriangleAlert size={14} className="mt-px shrink-0" aria-hidden="true" />
          <span>{openPortWarning(t, open.address, open.allowedIp)}</span>
        </span>
      ) : null}
      {onEdit && (open || state === "NOT_RECEIVING" || state === "NO_ADDRESS" || state === "UNREACHABLE" || state === "REFUSED" || state === "WRONG_CLUSTER") ? (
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
