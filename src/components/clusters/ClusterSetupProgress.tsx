"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, CheckCircle2, ChevronDown, Copy, ExternalLink, Loader2, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { cn } from "@/lib/utils";

type ArgoCdStatus = { status: string; message?: string };
type ArgoCdLogin = { url: string; username: string; password?: string | null };

type Phase = "waiting" | "connected" | "installing" | "failed" | "ready";

const STEPS = ["Connect agent", "Install tools", "Ready to deploy"];

/** How many of the steps are finished in each phase. */
const DONE: Record<Phase, number> = { waiting: 0, connected: 1, installing: 1, failed: 1, ready: 3 };

const LOG_LINE = /^\[(\d{4}-\d\d-\d\dT[^\]]+)\]\s*([\s\S]*)$/;

function phaseOf(status: string, connected: boolean): Phase {
  if (status === "ACTIVE") return "ready";
  if (status === "BOOTSTRAPPING") return "installing";
  if (status === "DEGRADED") return "failed";
  return connected ? "connected" : "waiting";
}

function CopyButton({ value, label, message }: { value: string; label: string; message: string }) {
  const { t } = useDashboardI18n();
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          toast.success(t(message));
        } catch {
          toast.error(t("Could not copy. Select the text and copy it yourself."));
        }
      }}
      className="a8s-btn-glass inline-flex h-8 shrink-0 items-center gap-1.5 px-3 text-xs"
    >
      {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
      {copied ? t("Copied") : t(label)}
    </button>
  );
}

function Steps({ phase }: { phase: Phase }) {
  const { t } = useDashboardI18n();
  const done = DONE[phase];
  return (
    <ol className="m-0 grid list-none grid-cols-3 gap-2 p-0">
      {STEPS.map((step, index) => {
        const finished = index < done;
        const current = index === done;
        return (
          <li key={step} aria-current={current ? "step" : undefined} className="min-w-0">
            <span
              aria-hidden="true"
              className={cn(
                "block h-1 rounded-full transition-colors duration-300",
                finished ? "bg-emerald-500" : "bg-(--app-surface-strong)",
                current && (phase === "failed" ? "bg-rose-500" : "bg-primary motion-safe:animate-pulse"),
              )}
            />
            <span
              className={cn(
                "mt-2 block text-xs leading-snug",
                finished || current ? "font-medium text-content" : "text-muted",
              )}
            >
              {t(step)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function CommandBlock({ command }: { command: string }) {
  const { t } = useDashboardI18n();
  return (
    <section>
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 className="m-0 text-[13px] font-semibold text-content">{t("Run this on your cluster")}</h3>
        <CopyButton value={command} label="Copy Command" message="Copied kubectl command!" />
      </div>
      <pre className="m-0 select-all whitespace-pre-wrap break-all rounded-xl bg-[#0d1117] p-4 font-mono text-xs leading-relaxed text-slate-100">
        {command}
      </pre>
    </section>
  );
}

function toneOf(text: string) {
  if (/\b(FAILED|ERROR)\b|error/.test(text)) return "text-rose-300";
  if (/\bWARN/.test(text)) return "text-amber-300";
  if (text.includes("SUCCESS")) return "text-emerald-300";
  if (/^\[\d\/\d\]/.test(text)) return "font-medium text-white";
  return "text-slate-300";
}

function LogBlock({ lines, tall }: { lines: string[]; tall: boolean }) {
  const { t } = useDashboardI18n();
  const boxRef = useRef<HTMLDivElement>(null);
  const followRef = useRef(true);

  // Follow the newest line, unless the reader scrolled up to look at something.
  useEffect(() => {
    const box = boxRef.current;
    if (box && followRef.current) box.scrollTop = box.scrollHeight;
  }, [lines]);

  return (
    <section>
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 className="m-0 text-[13px] font-semibold text-content">{t("Setup log")}</h3>
        <CopyButton value={lines.join("\n")} label="Copy log" message="Copied the setup log." />
      </div>
      <div
        ref={boxRef}
        role="log"
        aria-label={t("Setup log")}
        tabIndex={0}
        onScroll={(e) => {
          const box = e.currentTarget;
          followRef.current = box.scrollHeight - box.scrollTop - box.clientHeight < 24;
        }}
        className={cn(
          "overflow-y-auto rounded-xl bg-[#0d1117] p-4 font-mono text-xs leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
          tall ? "h-72" : "max-h-56",
        )}
      >
        {lines.map((line, index) => {
          const match = LOG_LINE.exec(line);
          const text = match ? match[2] : line;
          return (
            <div key={index} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
              <span className="tabular-nums text-slate-500">
                {match ? new Date(match[1]).toLocaleTimeString([], { hour12: false }) : ""}
              </span>
              <span className={cn("break-words", toneOf(text))}>{text}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function NextAction({ title, description, children }: { title: string; description: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4 first:pt-0 last:pb-0">
      <div className="min-w-0 flex-1 basis-60">
        <div className="text-[13px] font-semibold text-content">{title}</div>
        <div className="mt-0.5 text-xs leading-relaxed text-muted">{description}</div>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

const ACTION = "h-9 inline-flex items-center gap-2 px-4 text-[13px] disabled:cursor-default disabled:opacity-60";

function NextActions({
  clusterId,
  clusterName,
  longhornHost,
  onChanged,
}: {
  clusterId: string;
  clusterName: string;
  /** Null when the cluster does not use Longhorn, "" when it has no domain. */
  longhornHost: string | null;
  onChanged?: () => void;
}) {
  const { t } = useDashboardI18n();
  const [argoCd, setArgoCd] = useState<ArgoCdStatus | null>(null);
  const [login, setLogin] = useState<ArgoCdLogin | null>(null);
  const [busy, setBusy] = useState<"connect" | "argocd" | "longhorn" | null>(null);
  const api = `/api/clusters/${encodeURIComponent(clusterId)}`;
  const connected = argoCd?.status === "CONNECTED";
  const connecting = argoCd?.status === "CONNECTING" || busy === "connect";

  const changedRef = useRef(onChanged);
  useEffect(() => {
    changedRef.current = onChanged;
  });

  // The bootstrap connects Argo CD by itself right after the cluster becomes ready, so keep looking.
  useEffect(() => {
    if (connected) return;
    let cancelled = false;
    const check = async () => {
      try {
        const res = await fetch(`${api}/argocd-agent/status`, { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as ArgoCdStatus;
        if (cancelled) return;
        setArgoCd(data);
        if (data.status === "CONNECTED") changedRef.current?.();
      } catch {
        // The next check may succeed
      }
    };
    void check();
    const timer = window.setInterval(() => void check(), 5000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [api, connected]);

  const post = async <T,>(what: NonNullable<typeof busy>, path: string, failure: string, onOk: (data: T) => void) => {
    setBusy(what);
    try {
      const res = await fetch(`${api}/${path}`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (res.ok) onOk(data as T);
      else toast.error(t(data.message || failure));
    } catch {
      toast.error(t(failure));
    } finally {
      setBusy(null);
    }
  };

  const spinner = <Loader2 size={14} className="animate-spin" aria-hidden="true" />;

  return (
    <section>
      <h3 className="m-0 mb-4 text-[13px] font-semibold text-content">{t("What you can do next")}</h3>
      <div className="divide-y divide-(--app-border)">
        <NextAction
          title={t("Central Argo CD")}
          description={
            argoCd?.status === "FAILED" && argoCd.message
              ? t(argoCd.message)
              : t("A8S deploys your apps to this cluster through it.")
          }
        >
          {connected ? (
            <span className="inline-flex h-9 items-center gap-2 text-[13px] font-medium text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 size={16} aria-hidden="true" />
              {t("Connected")}
            </span>
          ) : (
            <button
              type="button"
              disabled={connecting}
              onClick={() =>
                void post<ArgoCdStatus>("connect", "argocd-agent/connect", "Failed to connect to Central Argo CD.", (data) => {
                  setArgoCd(data);
                  toast.success(data.message || t("argocd-agent deployed and connecting to Central Argo CD!"));
                  onChanged?.();
                })
              }
              className={cn("a8s-btn-primary", ACTION)}
            >
              {connecting ? spinner : null}
              {connecting ? t("Connecting...") : t("Connect")}
            </button>
          )}
        </NextAction>

        <NextAction
          title={t("Argo CD on this cluster")}
          description={
            login ? (
              <span className="grid gap-1">
                <a href={login.url} target="_blank" rel="noopener noreferrer" className="break-all font-mono text-primary hover:underline">
                  {login.url}
                </a>
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span>
                    {t("Username:")} <span className="font-mono text-content">{login.username || "admin"}</span>
                  </span>
                  <span>
                    {t("Password:")}{" "}
                    <span className="break-all font-mono text-content">
                      {login.password || t("(argocd-initial-admin-secret not found)")}
                    </span>
                  </span>
                </span>
              </span>
            ) : (
              t("See what is deployed here. A8S gives you the login.")
            )
          }
        >
          {login?.password ? (
            <CopyButton value={login.password} label="Copy Password" message="Argo CD admin password copied!" />
          ) : (
            <button
              type="button"
              disabled={busy === "argocd"}
              onClick={() =>
                void post<ArgoCdLogin>("argocd", "argocd-port-forward", "Failed to start Argo CD port-forward.", (data) => {
                  if (!data.url) {
                    toast.error(t("Failed to start Argo CD port-forward."));
                    return;
                  }
                  setLogin(data);
                  window.open(data.url, "_blank", "noopener,noreferrer");
                })
              }
              className={cn("a8s-btn-glass", ACTION)}
            >
              {busy === "argocd" ? spinner : <ExternalLink size={14} aria-hidden="true" />}
              {t("Open Argo CD UI")}
            </button>
          )}
        </NextAction>

        {longhornHost !== null ? (
          <NextAction
            title={t("Longhorn storage")}
            description={
              longhornHost ? (
                <a href={`http://${longhornHost}`} target="_blank" rel="noopener noreferrer" className="break-all font-mono text-primary hover:underline">
                  {longhornHost}
                </a>
              ) : (
                t("See the volumes and disks of {0}.", [clusterName])
              )
            }
          >
            <button
              type="button"
              disabled={busy === "longhorn"}
              onClick={() =>
                void post<{ url?: string }>("longhorn", "longhorn-port-forward", "Failed to start Longhorn port-forward.", (data) => {
                  if (data.url) window.open(data.url, "_blank", "noopener,noreferrer");
                  else toast.error(t("Failed to start Longhorn port-forward."));
                })
              }
              className={cn("a8s-btn-glass", ACTION)}
            >
              {busy === "longhorn" ? spinner : <ExternalLink size={14} aria-hidden="true" />}
              {t("Open Longhorn UI")}
            </button>
          </NextAction>
        ) : null}
      </div>
    </section>
  );
}

/** Everything after the install command is generated: where the setup is, and the one thing that matters now. */
export function ClusterSetupProgress({
  clusterId,
  clusterName,
  status,
  connected,
  command,
  logs,
  longhornHost,
  onChanged,
}: {
  clusterId: string;
  clusterName: string;
  status: string;
  connected: boolean;
  command: string;
  logs: string[];
  longhornHost: string | null;
  onChanged?: () => void;
}) {
  const { t } = useDashboardI18n();
  const phase = phaseOf(status, connected);

  const [title, description] = {
    waiting: [
      t("Waiting for {0} to connect", [clusterName]),
      t("Run the command below in a terminal that can reach your cluster with kubectl."),
    ],
    connected: [
      t("{0} is connected", [clusterName]),
      t("Start the setup when you are ready. A8S installs the tools your apps and databases need."),
    ],
    installing: [t("Setting up {0}", [clusterName]), t("This takes a few minutes. You can close this window; the setup continues.")],
    failed: [t("The setup did not finish"), t("Read the last lines of the log, then try again. Finished steps are kept.")],
    ready: [t("{0} is ready", [clusterName]), t("A8S has installed its tools on this cluster.")],
  }[phase];

  return (
    <div className="grid gap-6">
      <div className="grid gap-5">
        <div className="flex items-start gap-3" role="status">
          {phase === "ready" ? (
            <CheckCircle2 size={22} className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          ) : phase === "failed" ? (
            <TriangleAlert size={22} className="mt-0.5 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
          ) : phase === "connected" ? (
            <Check size={22} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
          ) : (
            <Loader2 size={22} className="mt-0.5 shrink-0 text-primary motion-safe:animate-spin" aria-hidden="true" />
          )}
          <div className="min-w-0">
            <p className="m-0 break-words text-base font-semibold leading-snug text-content">{title}</p>
            <p className="m-0 mt-1 text-[13px] leading-relaxed text-muted">{description}</p>
          </div>
        </div>
        <Steps phase={phase} />
      </div>

      {phase === "ready" ? (
        <NextActions clusterId={clusterId} clusterName={clusterName} longhornHost={longhornHost} onChanged={onChanged} />
      ) : null}

      {phase === "waiting" ? <CommandBlock command={command} /> : null}
      {phase === "installing" || phase === "failed" ? <LogBlock lines={logs} tall /> : null}

      {phase !== "waiting" ? (
        <details className="group border-t border-(--app-border) pt-4">
          <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg text-[13px] font-medium text-(--app-text-soft) outline-none hover:text-content focus-visible:ring-2 focus-visible:ring-primary/50 [&::-webkit-details-marker]:hidden">
            <ChevronDown size={15} aria-hidden="true" className="-rotate-90 transition-transform duration-200 group-open:rotate-0" />
            {phase === "ready" ? t("Setup log and install command") : t("Install command")}
          </summary>
          <div className="mt-4 grid gap-5">
            {phase === "ready" ? <LogBlock lines={logs} tall={false} /> : null}
            <CommandBlock command={command} />
          </div>
        </details>
      ) : null}
    </div>
  );
}
