"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CircleCheck, CloudCog, Loader2, TriangleAlert, Wand2, X, Zap, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { ViewportPortal } from "@/components/ui/viewport-portal";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { cn } from "@/lib/utils";

type BridgeMode = "AUTO" | "ON" | "OFF";

type ArgoCdStatus = {
  status?: string;
  message?: string;
  route?: "DIRECT" | "BRIDGE" | null;
  bridgeMode?: BridgeMode | null;
};

const OPTIONS: { mode: BridgeMode; title: string; recommended?: boolean; description: string; icon: LucideIcon }[] = [
  {
    mode: "AUTO",
    title: "Automatic",
    recommended: true,
    description: "A8S tests the connection from your cluster and uses the bridge only if it is needed.",
    icon: Wand2,
  },
  {
    mode: "ON",
    title: "Always on",
    description: "Always go through the bridge. It needs only normal internet access, no open port.",
    icon: CloudCog,
  },
  {
    mode: "OFF",
    title: "Off",
    description: "Only connect directly. Your cluster must reach Argo CD and Harbor by itself.",
    icon: Zap,
  },
];

/** Connects a cluster to central Argo CD, and lets its owner choose how it gets there. */
export function ArgoCdDialog({
  cluster,
  onClose,
  onChanged,
}: {
  cluster: { id: string; name: string };
  onClose: () => void;
  /** The status changed, so lists that show it should load again. */
  onChanged: () => void;
}) {
  const { t } = useDashboardI18n();
  const id = useId();
  const [now, setNow] = useState<ArgoCdStatus | null>(null);
  const [mode, setMode] = useState<BridgeMode>("AUTO");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const api = `/api/clusters/${encodeURIComponent(cluster.id)}/argocd-agent`;
  const connecting = sending || now?.status === "CONNECTING";
  const changedRef = useRef(onChanged);
  useEffect(() => {
    changedRef.current = onChanged;
  });

  useEffect(() => {
    let current = true;
    fetch(`${api}/status`, { cache: "no-store" })
      .then(async (res) => {
        const data = (await res.json().catch(() => null)) as ArgoCdStatus | null;
        if (!current) return;
        if (!res.ok || !data?.status) {
          setLoadError(data?.message || "Failed to load the Argo CD connection.");
          return;
        }
        setNow(data);
        setMode(data.bridgeMode || "AUTO");
      })
      .catch(() => {
        if (current) setLoadError("Failed to load the Argo CD connection.");
      });
    return () => {
      current = false;
    };
  }, [api]);

  // Testing the way, installing the bridge and connecting take up to a few minutes.
  const waiting = now?.status === "CONNECTING";
  useEffect(() => {
    if (!waiting) return;
    let current = true;
    const timer = window.setInterval(async () => {
      try {
        const res = await fetch(`${api}/status`, { cache: "no-store" });
        const data = (await res.json()) as ArgoCdStatus;
        if (!current || !res.ok || !data.status || data.status === "CONNECTING") return;
        setNow(data);
        changedRef.current();
      } catch {
        // The next look may succeed
      }
    }, 4000);
    return () => {
      current = false;
      window.clearInterval(timer);
    };
  }, [api, waiting]);

  const connect = async () => {
    setSending(true);
    try {
      const res = await fetch(`${api}/connect?bridge=${mode}`, { method: "POST" });
      const data = (await res.json().catch(() => null)) as ArgoCdStatus | null;
      if (!res.ok) {
        toast.error(t(data?.message || "Failed to connect cluster to Central Argo CD."));
        return;
      }
      setNow({ status: "CONNECTING", bridgeMode: mode });
      changedRef.current();
    } catch {
      toast.error(t("Network error connecting to Central Argo CD."));
    } finally {
      setSending(false);
    }
  };

  const connected = now?.status === "CONNECTED";
  const failed = now?.status === "FAILED";

  return (
    <ViewportPortal>
      <div
        className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/20 p-4 dark:bg-black/55"
        onClick={onClose}
      >
        <form
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${id}-title`}
          className="a8s-glass-panel flex max-h-[88vh] w-full max-w-xl flex-col gap-5 rounded-2xl p-6"
          onClick={(e) => e.stopPropagation()}
          onSubmit={(e) => {
            e.preventDefault();
            void connect();
          }}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 id={`${id}-title`} className="m-0 text-base font-semibold text-content">
                {t("Argo CD connection")}
              </h2>
              <p className="m-0 mt-1 break-words text-[13px] text-muted">
                {t("A8S deploys your apps to {0} through it.", [cluster.name])}
              </p>
            </div>
            <button type="button" onClick={onClose} className="a8s-form-close-btn shrink-0" aria-label={t("Close")}>
              <X size={18} />
            </button>
          </div>

          <div className="-mx-1 grid min-h-0 gap-5 overflow-y-auto px-1 pb-1">
            {loadError ? (
              <p className="m-0 text-[13px] text-rose-700 dark:text-rose-300">{t(loadError)}</p>
            ) : !now ? (
              <div className="grid gap-3" aria-busy="true">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : (
              <>
                <p
                  role="status"
                  className={cn(
                    "m-0 flex items-start gap-2.5 rounded-xl border p-3 text-[13px] leading-relaxed",
                    connected
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200"
                      : failed
                        ? "border-rose-500/30 bg-rose-500/10 text-rose-800 dark:text-rose-200"
                        : "border-(--app-border) text-(--app-text-soft)",
                  )}
                >
                  {connecting ? (
                    <Loader2 size={16} className="mt-0.5 shrink-0 animate-spin" aria-hidden="true" />
                  ) : connected ? (
                    <CircleCheck size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                  ) : failed ? (
                    <TriangleAlert size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                  ) : null}
                  <span>
                    {connecting
                      ? t("Testing the connection and connecting. This can take a few minutes; you can close this window.")
                      : t(now.message || "Not connected yet.")}
                  </span>
                </p>

                <fieldset disabled={connecting} className="m-0 grid min-w-0 gap-3 border-0 p-0 disabled:opacity-60">
                  <legend className="mb-2 p-0 text-[13px] font-semibold text-content">{t("Bridge through Cloudflare")}</legend>
                  {OPTIONS.map((option) => {
                    const Icon = option.icon;
                    const selected = option.mode === mode;
                    return (
                      <label
                        key={option.mode}
                        className={cn(
                          "flex cursor-pointer items-start gap-3 rounded-xl border bg-(--form-input-bg) p-3.5 transition-colors focus-within:ring-2 focus-within:ring-primary/40",
                          selected ? "border-primary" : "border-(--form-input-border) hover:border-primary/40",
                        )}
                      >
                        <input
                          type="radio"
                          name={id}
                          checked={selected}
                          onChange={() => setMode(option.mode)}
                          className="sr-only"
                        />
                        <Icon
                          aria-hidden="true"
                          className={cn("mt-0.5 size-4 shrink-0", selected ? "text-primary" : "text-muted")}
                        />
                        <span className="min-w-0">
                          <span className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[13px] font-semibold text-content">{t(option.title)}</span>
                            {option.recommended ? (
                              <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                                {t("Recommended")}
                              </span>
                            ) : null}
                          </span>
                          <span className="mt-1 block text-xs leading-snug text-muted">{t(option.description)}</span>
                        </span>
                      </label>
                    );
                  })}
                </fieldset>

                {mode === "OFF" ? null : (
                  <p className="m-0 text-xs leading-relaxed text-muted">
                    {t("With the bridge, A8S adds one line to /etc/hosts on your machines, so they can download your app images. Off removes it.")}
                  </p>
                )}
              </>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5">
            <button type="button" onClick={onClose} className="a8s-form-cancel-btn">
              {t("Close")}
            </button>
            <button type="submit" disabled={connecting || !now} className="a8s-form-submit-btn">
              {connecting ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : null}
              {connecting ? t("Connecting...") : connected || failed ? t("Connect again") : t("Connect")}
            </button>
          </div>
        </form>
      </div>
    </ViewportPortal>
  );
}
