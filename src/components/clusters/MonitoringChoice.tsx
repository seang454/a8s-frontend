"use client";

import { useEffect, useId, useState } from "react";
import { Check, Copy, Send, ServerCog, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { cn } from "@/lib/utils";

export type MonitoringMode = "remote_write" | "thanos_sidecar";
export type MonitoringValue = { mode: MonitoringMode; host: string; port: string };

export const DEFAULT_MONITORING: MonitoringValue = { mode: "remote_write", host: "", port: "30901" };

const OPTIONS: { mode: MonitoringMode; title: string; tag: string; good?: boolean; description: string; icon: LucideIcon }[] = [
  {
    mode: "remote_write",
    title: "Remote Write",
    tag: "Recommended",
    good: true,
    description: "Your cluster sends its metrics to A8S. No setup needed.",
    icon: Send,
  },
  {
    mode: "thanos_sidecar",
    title: "gRPC (Thanos)",
    tag: "Advanced",
    description: "A8S connects to your cluster. Needs a fixed public IP and an open port.",
    icon: ServerCog,
  },
];

const PRIVATE_IP = /^(0|10|127|169\.254|192\.168|172\.(1[6-9]|2\d|3[01])|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])|2(2[4-9]|[3-5]\d))\./;

/** The same rules as the cluster service, so mistakes show before anything is sent. */
export function monitoringError({ mode, host, port }: MonitoringValue): string | null {
  if (mode !== "thanos_sidecar") return null;
  const address = host.trim().toLowerCase();
  if (!address) return "Enter the VM's public IP or hostname.";
  if (/^[\d.]+$/.test(address)) {
    const parts = address.split(".");
    if (parts.length !== 4 || parts.some((part) => !/^\d{1,3}$/.test(part) || Number(part) > 255)) {
      return "That is not a valid IP address.";
    }
    if (PRIVATE_IP.test(address)) return "That is a private address. Central monitoring needs the VM's public IP.";
  } else if (
    /\.(local|internal|svc|localhost)$/.test(address) ||
    !/^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$/.test(address)
  ) {
    return "Enter a public IP or hostname only, such as 203.0.113.10, without https:// or a path.";
  }
  if (!/^\d{1,5}$/.test(port.trim()) || Number(port) < 1 || Number(port) > 65535) {
    return "The port must be a number from 1 to 65535.";
  }
  return null;
}

/** What to send: gRPC needs an address, Remote Write does not. */
export function monitoringPayload({ mode, host, port }: MonitoringValue) {
  return mode === "thanos_sidecar" ? { mode, host: host.trim(), port: Number(port) } : { mode };
}

function CentralIp({ port }: { port: string }) {
  const { t } = useDashboardI18n();
  const [ip, setIp] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let current = true;
    fetch("/api/clusters/monitoring-setup", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (current) setIp(typeof data?.centralIp === "string" ? data.centralIp : "");
      })
      .catch(() => {
        if (current) setIp("");
      });
    return () => {
      current = false;
    };
  }, []);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  if (!ip) {
    return (
      <>
        {t("In its firewall, allow TCP {0} only from A8S central monitoring.", [port || "30901"])}{" "}
        {ip === "" ? (
          <>
            <a
              href="/contact"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-primary underline-offset-2 hover:underline"
            >
              {t("Ask A8S support for the IP")}
            </a>
            . {t("Never open it to everyone.")}
          </>
        ) : null}
      </>
    );
  }
  return (
    <>
      {t("In its firewall, allow TCP {0} only from this IP. Never open it to everyone.", [port || "30901"])}{" "}
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(ip);
            setCopied(true);
          } catch {
            toast.error(t("Could not copy. Select the text and copy it yourself."));
          }
        }}
        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-(--app-border) px-2 py-0.5 align-middle font-mono text-content outline-none hover:border-primary focus-visible:ring-2 focus-visible:ring-primary/50"
        aria-label={t("Copy {0}", [ip])}
      >
        {ip}
        {copied ? <Check size={12} aria-hidden="true" /> : <Copy size={12} aria-hidden="true" />}
      </button>
    </>
  );
}

export function MonitoringChoice({
  value,
  onChange,
  showErrors,
}: {
  value: MonitoringValue;
  onChange: (value: MonitoringValue) => void;
  /** Turn on after the first try, so an empty field is not an error while it is being filled in. */
  showErrors: boolean;
}) {
  const { t } = useDashboardI18n();
  const id = useId();
  const error = monitoringError(value);
  const shown = error && (showErrors || value.host.trim()) ? error : null;
  const portIsWrong = shown?.startsWith("The port");

  return (
    <div className="grid gap-4">
      <div role="radiogroup" aria-label={t("Monitoring")} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {OPTIONS.map((option) => {
          const Icon = option.icon;
          const selected = option.mode === value.mode;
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
                onChange={() => onChange({ ...value, mode: option.mode })}
                className="sr-only"
              />
              <Icon aria-hidden="true" className={cn("mt-0.5 size-4 shrink-0", selected ? "text-primary" : "text-muted")} />
              <span className="min-w-0">
                <span className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[13px] font-semibold text-content">{option.title}</span>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                      option.good
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                        : "bg-(--app-surface-strong) text-(--app-text-soft)",
                    )}
                  >
                    {t(option.tag)}
                  </span>
                </span>
                <span className="mt-1 block text-xs leading-snug text-muted">{t(option.description)}</span>
              </span>
            </label>
          );
        })}
      </div>

      {value.mode === "thanos_sidecar" ? (
        <div className="grid gap-4">
          <ol className="m-0 grid list-decimal gap-2 pl-5 text-[13px] leading-relaxed text-(--app-text-soft) marker:font-semibold marker:text-content">
            <li>{t("Choose one VM of this cluster with a public IP that does not change.")}</li>
            <li>
              <CentralIp port={value.port} />
            </li>
            <li>{t("Enter that VM here.")}</li>
          </ol>
          <div className="grid grid-cols-[minmax(0,1fr)_6.5rem] items-end gap-3">
            <label className="min-w-0">
              <span className="mb-1.5 block text-[13px] font-semibold text-content">{t("VM public IP or hostname")}</span>
              <input
                type="text"
                inputMode="url"
                autoComplete="off"
                spellCheck={false}
                value={value.host}
                onChange={(e) => onChange({ ...value, host: e.target.value })}
                placeholder="203.0.113.10"
                aria-invalid={Boolean(shown && !portIsWrong)}
                aria-describedby={shown ? `${id}-error` : undefined}
                className="a8s-form-input"
              />
            </label>
            <label>
              <span className="mb-1.5 block text-[13px] font-semibold text-content">{t("Port")}</span>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={value.port}
                onChange={(e) => onChange({ ...value, port: e.target.value })}
                aria-invalid={Boolean(portIsWrong)}
                aria-describedby={shown ? `${id}-error` : undefined}
                className="a8s-form-input tabular-nums"
              />
            </label>
          </div>
          {shown ? (
            <p id={`${id}-error`} role="alert" className="-mt-2 mb-0 text-xs text-rose-700 dark:text-rose-300">
              {t(shown)}
            </p>
          ) : null}
          <p className="m-0 text-[13px] text-muted">
            {t("Cannot open a port?")}{" "}
            <button
              type="button"
              onClick={() => onChange({ ...value, mode: "remote_write" })}
              className="cursor-pointer font-medium text-primary underline-offset-2 hover:underline"
            >
              {t("Use Remote Write instead")}
            </button>
          </p>
        </div>
      ) : null}
    </div>
  );
}
