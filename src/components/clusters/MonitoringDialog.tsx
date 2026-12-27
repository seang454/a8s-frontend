"use client";

import { useEffect, useState } from "react";
import { Loader2, TriangleAlert, X } from "lucide-react";
import { toast } from "sonner";
import {
  DEFAULT_MONITORING,
  MonitoringChoice,
  monitoringError,
  monitoringPayload,
  type MonitoringValue,
} from "@/components/clusters/MonitoringChoice";
import { openPortWarning } from "@/components/clusters/LiveMetricsStatus";
import { Skeleton } from "@/components/ui/skeleton";
import { ViewportPortal } from "@/components/ui/viewport-portal";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

/** Changes how an imported cluster sends its metrics, without importing it again. */
export function MonitoringDialog({
  cluster,
  onClose,
  onChanged,
}: {
  cluster: { id: string; name: string };
  onClose: () => void;
  onChanged: () => void;
}) {
  const { t } = useDashboardI18n();
  const [saved, setSaved] = useState<MonitoringValue | null>(null);
  const [value, setValue] = useState<MonitoringValue>(DEFAULT_MONITORING);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const [openPort, setOpenPort] = useState<{ address: string; allowedIp?: string | null } | null>(null);
  const [saving, setSaving] = useState(false);
  const api = `/api/clusters/${encodeURIComponent(cluster.id)}`;

  useEffect(() => {
    let current = true;
    fetch(`${api}/metrics-status`, { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (!current) return;
        if (!res.ok || !data?.mode) {
          setLoadError(data?.message || "Failed to load the monitoring setup");
          return;
        }
        const [host = "", port = "30901"] = String(data.address ?? "").split(":");
        const now: MonitoringValue = {
          mode: data.mode === "remote_write" ? "remote_write" : "thanos_sidecar",
          host,
          port,
        };
        setSaved(now);
        if (data.openToOthers) setOpenPort({ address: data.address, allowedIp: data.allowedIp });
        setValue(now);
      })
      .catch(() => {
        if (current) setLoadError("Failed to load the monitoring setup");
      });
    return () => {
      current = false;
    };
  }, [api]);

  const switches = Boolean(saved && saved.mode !== value.mode);
  const unchanged =
    Boolean(saved) && JSON.stringify(monitoringPayload(saved!)) === JSON.stringify(monitoringPayload(value));

  const save = async () => {
    setTried(true);
    if (monitoringError(value)) return;
    setSaving(true);
    try {
      const res = await fetch(`${api}/monitoring`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(monitoringPayload(value)),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(t(data?.message || "Failed to change monitoring"));
        return;
      }
      toast.success(t(data?.applying ? "Monitoring saved. A8S is applying it on the cluster now." : "Monitoring saved."));
      onChanged();
    } catch {
      toast.error(t("Network error while changing monitoring."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ViewportPortal>
      <div
        className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/20 p-4 dark:bg-black/55"
        onClick={() => {
          if (!saving) onClose();
        }}
      >
        <form
          role="dialog"
          aria-modal="true"
          aria-labelledby="monitoring-title"
          className="a8s-glass-panel flex max-h-[88vh] w-full max-w-xl flex-col gap-5 rounded-2xl p-6"
          onClick={(e) => e.stopPropagation()}
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 id="monitoring-title" className="m-0 text-base font-semibold text-content">
                {t("Monitoring")}
              </h2>
              <p className="m-0 mt-1 break-words text-[13px] text-muted">
                {t("How A8S gets the metrics of {0}", [cluster.name])}
              </p>
            </div>
            <button type="button" onClick={onClose} disabled={saving} className="a8s-form-close-btn shrink-0" aria-label={t("Close")}>
              <X size={18} />
            </button>
          </div>

          <div className="-mx-1 min-h-0 overflow-y-auto px-1 pb-1">
            {loadError ? (
              <p className="m-0 text-[13px] text-rose-700 dark:text-rose-300">{t(loadError)}</p>
            ) : !saved ? (
              <div className="grid gap-3 sm:grid-cols-2" aria-busy="true">
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-20 w-full" />
              </div>
            ) : (
              <>
                {openPort && value.mode === "thanos_sidecar" ? (
                  <p
                    role="alert"
                    className="m-0 mb-4 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-[13px] leading-relaxed text-rose-800 dark:text-rose-200"
                  >
                    <TriangleAlert size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                    <span>
                      {openPortWarning(t, openPort.address, openPort.allowedIp)}{" "}
                      {t("Until then, strangers can read this cluster's metrics.")}
                    </span>
                  </p>
                ) : null}
                <MonitoringChoice value={value} onChange={setValue} showErrors={tried} />
                {switches ? (
                  <p className="m-0 mt-4 text-[13px] leading-relaxed text-(--app-text-soft)">
                    {t("A8S runs the setup again to apply this. Your apps and databases keep running.")}
                  </p>
                ) : null}
              </>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5">
            <button type="button" onClick={onClose} disabled={saving} className="a8s-form-cancel-btn">
              {t("Cancel")}
            </button>
            <button type="submit" disabled={saving || !saved || (unchanged && !tried)} className="a8s-form-submit-btn">
              {saving ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : null}
              {saving ? t("Saving...") : switches ? t("Save and apply") : t("Save")}
            </button>
          </div>
        </form>
      </div>
    </ViewportPortal>
  );
}
