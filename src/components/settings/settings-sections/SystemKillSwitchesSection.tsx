"use client";

import { useState } from "react";
import { Activity, Power, RefreshCw, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useSystemCapabilities } from "@/hooks/useSystemCapabilities";

export function SystemKillSwitchesSection() {
  const { capabilities, loading, refresh, toggleFeature } = useSystemCapabilities();
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const items = Object.values(capabilities);

  const handleToggle = async (key: string, currentEnabled: boolean, label: string) => {
    setBusyKey(key);
    const nextEnabled = !currentEnabled;
    const res = await toggleFeature(
      key,
      nextEnabled,
      nextEnabled ? "" : `${label} is temporarily disabled by administrator.`,
    );
    setBusyKey(null);
    if (res.ok) {
      toast.success(`${label} ${nextEnabled ? "enabled" : "disabled"}.`);
    } else {
      toast.error(res.message || "Could not update feature toggle.");
    }
  };

  return (
    <div className="a8s-glass-card rounded-2xl border border-[var(--app-border)] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--app-border)] pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
            <ShieldCheck size={18} />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-content">
              Platform Services &amp; Feature Kill Switches
            </h2>
            <p className="text-xs text-muted">
              Live service health from discovery combined with instant ON/OFF feature toggles (no restart required).
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void refresh()}
          disabled={loading}
          className="a8s-btn-glass h-8.5 px-3 text-xs font-semibold"
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} /> Refresh Status
        </button>
      </div>

      {items.length === 0 ? (
        <p className="py-6 text-center text-xs text-muted">
          {loading
            ? "Loading live service capabilities..."
            : "Capabilities API is unavailable. Restart gateway-server to enable live service toggles."}
        </p>
      ) : (
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {items.map((cap) => {
            const isBusy = busyKey === cap.key;
            return (
              <div
                key={cap.key}
                className="flex items-start justify-between gap-3 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-3.5"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-content">{cap.label}</span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        cap.healthy
                          ? "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
                          : "bg-rose-500/12 text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      <Activity size={10} />
                      {cap.healthy ? `UP (${cap.instanceCount})` : "OFFLINE"}
                    </span>
                    {!cap.enabled ? (
                      <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-400">
                        KILL SWITCH OFF
                      </span>
                    ) : null}
                  </div>
                  <p className="text-[11px] leading-snug text-muted">{cap.description}</p>
                  <p className="font-mono text-[10px] text-muted">
                    service: {cap.serviceId}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleToggle(cap.key, cap.enabled, cap.label)}
                  className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition disabled:opacity-50 ${
                    cap.enabled
                      ? "border-emerald-500/30 bg-emerald-500/12 text-emerald-600 hover:bg-emerald-500/20 dark:text-emerald-400"
                      : "border-rose-500/30 bg-rose-500/12 text-rose-600 hover:bg-rose-500/20 dark:text-rose-400"
                  }`}
                >
                  <Power size={12} />
                  {isBusy ? "..." : cap.enabled ? "ON" : "OFF"}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
