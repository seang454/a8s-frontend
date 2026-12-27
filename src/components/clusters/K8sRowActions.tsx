"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ViewportPortal } from "@/components/ui/viewport-portal";
import { FormGridBackdrop } from "@/components/ui/form-grid-backdrop";
import {
  Loader2,
  MoreVertical,
  Pause,
  Pencil,
  Play,
  RefreshCcw,
  Rocket,
  Scaling,
  ShieldAlert,
  Terminal,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

export type K8sActionItem = Record<string, unknown> & {
  name?: string;
  namespace?: string;
  status?: string;
  suspend?: boolean;
  unschedulable?: boolean;
};

type ActionKey =
  | "logs"
  | "exec"
  | "scale"
  | "restart"
  | "trigger"
  | "suspend"
  | "cordon"
  | "edit"
  | "delete";

export const ACTIONS_BY_KIND: Record<string, ActionKey[]> = {
  pods: ["logs", "exec", "edit", "delete"],
  deployments: ["scale", "edit", "restart", "delete"],
  replicasets: ["logs", "scale", "edit", "delete"],
  replicationcontrollers: ["logs", "scale", "edit", "delete"],
  statefulsets: ["logs", "scale", "edit", "restart", "delete"],
  daemonsets: ["logs", "edit", "restart", "delete"],
  jobs: ["logs", "edit", "delete"],
  cronjobs: ["trigger", "suspend", "edit", "delete"],
  nodes: ["cordon", "edit"],
  events: [],
};

const DEFAULT_ACTIONS: ActionKey[] = ["edit", "delete"];

const CLUSTER_SCOPED = new Set([
  "clusterrolebindings",
  "clusterroles",
  "crds",
  "ingressclasses",
  "namespaces",
  "nodes",
  "persistentvolumes",
  "storageclasses",
]);

const PROTECTED_NAMESPACES = new Set([
  "kube-system",
  "kube-public",
  "kube-node-lease",
  "a8s-system",
  "argocd",
  "longhorn-system",
  "cert-manager",
  "cnpg-system",
]);

const KIND_LABEL: Record<string, string> = {
  pods: "Pod",
  deployments: "Deployment",
  replicasets: "ReplicaSet",
  replicationcontrollers: "ReplicationController",
  statefulsets: "StatefulSet",
  daemonsets: "DaemonSet",
  jobs: "Job",
  cronjobs: "CronJob",
  nodes: "Node",
};

type OpResult = { success: boolean; message: string; body: string };

async function k8sCall(
  clusterId: string,
  method: "GET" | "PUT" | "POST" | "DELETE",
  path: string,
  body?: unknown
): Promise<OpResult> {
  try {
    const res = await fetch(`/api/clusters/${encodeURIComponent(clusterId)}/k8s/${path}`, {
      method,
      headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
      cache: "no-store",
    });
    const text = await res.text();
    try {
      const parsed = JSON.parse(text) as { success?: boolean; message?: string; body?: string };
      return {
        success: res.ok && parsed.success !== false,
        message: parsed.message || (res.ok ? "Done" : `HTTP ${res.status}`),
        body: parsed.body || "",
      };
    } catch {
      return { success: res.ok, message: res.ok ? "Done" : `HTTP ${res.status}`, body: text };
    }
  } catch (err) {
    return { success: false, message: err instanceof Error ? err.message : "Request failed", body: "" };
  }
}

function qs(kind: string, item: K8sActionItem) {
  const params = new URLSearchParams({ kind, name: String(item.name || "") });
  if (!CLUSTER_SCOPED.has(kind) && item.namespace) params.set("namespace", String(item.namespace));
  return params.toString();
}

function ModalShell({
  title,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  const { t: translate } = useDashboardI18n();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <ViewportPortal>
      <div
        className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/20 dark:bg-black/55 p-4"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          className={`relative overflow-hidden w-full ${wide ? "max-w-4xl" : "max-w-md"} rounded-2xl a8s-glass-panel p-6`}
        >
          <FormGridBackdrop />
          <div className="relative z-10">
            <div className="mb-3 flex items-center justify-between">
              <h4 className="text-sm font-semibold text-content">{translate(title)}</h4>
              <button type="button" onClick={onClose} className="rounded-full p-1 text-muted hover:text-content">
                <X className="h-4 w-4" />
              </button>
            </div>
            {children}
          </div>
        </div>
      </div>
    </ViewportPortal>
  );
}

function stripForEditor(obj: Record<string, unknown>) {
  const clone = JSON.parse(JSON.stringify(obj)) as Record<string, unknown>;
  const metadata = clone.metadata as Record<string, unknown> | undefined;
  if (metadata) delete metadata.managedFields;
  return clone;
}

function EditResourceModal({
  clusterId,
  kind,
  item,
  onClose,
  onDone,
}: {
  clusterId: string;
  kind: string;
  item: K8sActionItem;
  onClose: () => void;
  onDone: (message: string, ok: boolean) => void;
}) {
  const { t: translate } = useDashboardI18n();
  const [tab, setTab] = useState<"yaml" | "json">("yaml");
  const [yamlText, setYamlText] = useState("");
  const [jsonText, setJsonText] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const res = await k8sCall(clusterId, "GET", `resource?${qs(kind, item)}`);
      if (cancelled) return;
      if (!res.success) {
        setError(res.message);
        setLoading(false);
        return;
      }
      try {
        const obj = stripForEditor(JSON.parse(res.body) as Record<string, unknown>);
        setJsonText(JSON.stringify(obj, null, 2));
        setYamlText(JSON.stringify(obj, null, 2));
      } catch {
        setError("Could not parse the resource returned by the cluster.");
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [clusterId, kind, item]);

  const switchTab = (next: "yaml" | "json") => {
    if (next === tab) return;
    try {
      if (next === "json") {
        setJsonText(JSON.stringify(JSON.parse(yamlText), null, 2));
      } else {
        setYamlText(JSON.stringify(JSON.parse(jsonText), null, 2));
      }
      setError(null);
      setTab(next);
    } catch (err) {
      setError(`Cannot switch tab: ${err instanceof Error ? err.message : "invalid content"}`);
    }
  };

  const handleUpdate = async () => {
    setError(null);
    let payload: unknown;
    try {
      payload = tab === "yaml" ? JSON.parse(yamlText) : JSON.parse(jsonText);
    } catch (err) {
      setError(`Invalid ${tab.toUpperCase()}: ${err instanceof Error ? err.message : "parse error"}`);
      return;
    }
    setSaving(true);
    const res = await k8sCall(clusterId, "PUT", `resource?${qs(kind, item)}`, payload);
    setSaving(false);
    if (!res.success) {
      setError(res.message);
      return;
    }
    onDone(`Updated ${KIND_LABEL[kind] || kind} ${item.name}`, true);
    onClose();
  };

  const text = tab === "yaml" ? yamlText : jsonText;
  const setText = tab === "yaml" ? setYamlText : setJsonText;

  return (
    <ModalShell title={translate("Edit a resource — {0}", [item.name])} onClose={onClose} wide>
      <div className="mb-2 inline-flex rounded-full border border-line p-0.5 text-xs font-semibold">
        {(["yaml", "json"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => switchTab(t)}
            className={`rounded-full px-3 py-1 ${tab === t ? "bg-primary/15 text-primary" : "text-soft"}`}
          >
            {t.toUpperCase()}
          </button>
        ))}
      </div>
      {loading ? (
        <div className="flex h-72 items-center justify-center text-xs text-muted">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />{" "}{translate("Loading resource...")}
        </div>
      ) : (
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          spellCheck={false}
          className="h-[52vh] w-full resize-none rounded-2xl border border-line bg-slate-950 p-3 font-mono text-[11px] leading-5 text-slate-100 outline-none focus:border-primary"
        />
      )}
      <p className="mt-2 rounded-xl bg-[var(--glass-tray-bg)] px-3 py-2 text-[11px] text-muted">
        {translate("This action is equivalent to:")}{" "}<code className="font-mono">kubectl apply -f &lt;spec.yaml&gt;</code>
      </p>
      {error && <p className="mt-2 text-xs font-medium text-rose-700 dark:text-rose-300">{translate(error)}</p>}
      <div className="mt-3 flex justify-end gap-2">
        <button type="button" onClick={onClose} className="rounded-full border border-line px-4 py-1.5 text-xs font-semibold text-soft">
          {translate("Cancel")}
        </button>
        <button
          type="button"
          disabled={loading || saving}
          onClick={() => void handleUpdate()}
          className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
        >
          {saving && <Loader2 className="h-3 w-3 animate-spin" />}
          {translate("Update")}
        </button>
      </div>
    </ModalShell>
  );
}

function ScaleModal({
  clusterId,
  kind,
  item,
  onClose,
  onDone,
}: {
  clusterId: string;
  kind: string;
  item: K8sActionItem;
  onClose: () => void;
  onDone: (message: string, ok: boolean) => void;
}) {
  const { t: translate } = useDashboardI18n();
  const [replicas, setReplicas] = useState<number | "">("");
  const [current, setCurrent] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const res = await k8sCall(clusterId, "GET", `resource?${qs(kind, item)}`);
      if (cancelled || !res.success) return;
      try {
        const desired = (JSON.parse(res.body) as { spec?: { replicas?: number } }).spec?.replicas ?? 1;
        setCurrent(desired);
        setReplicas(desired);
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [clusterId, kind, item]);

  const submit = async () => {
    if (replicas === "" || replicas < 0) {
      setError("Enter a number of replicas (0 or more).");
      return;
    }
    setBusy(true);
    const res = await k8sCall(clusterId, "POST", "resource/scale", {
      kind,
      namespace: item.namespace,
      name: item.name,
      replicas,
    });
    setBusy(false);
    if (!res.success) {
      setError(res.message);
      return;
    }
    onDone(res.message, true);
    onClose();
  };

  return (
    <ModalShell title={`Scale ${KIND_LABEL[kind] || kind} — ${item.name}`} onClose={onClose}>
      <p className="mb-3 text-xs text-muted">
        {translate("Current desired replicas:")}{" "}<span className="font-mono text-content">{current ?? "…"}</span>
      </p>
      <input
        type="number"
        min={0}
        max={1000}
        value={replicas}
        onChange={(e) => setReplicas(e.target.value === "" ? "" : Number(e.target.value))}
        className="a8s-glass-input w-full rounded-full px-3 py-2 text-sm text-content"
        autoFocus
      />
      {error && <p className="mt-2 text-xs font-medium text-rose-700 dark:text-rose-300">{translate(error)}</p>}
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" onClick={onClose} className="rounded-full border border-line px-4 py-1.5 text-xs font-semibold text-soft">
          {translate("Cancel")}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => void submit()}
          className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
        >
          {busy && <Loader2 className="h-3 w-3 animate-spin" />}
          Scale
        </button>
      </div>
    </ModalShell>
  );
}

function ConfirmModal({
  title,
  description,
  confirmLabel,
  danger,
  requireTypedName,
  onConfirm,
  onClose,
}: {
  title: string;
  description: string;
  confirmLabel: string;
  danger?: boolean;
  requireTypedName?: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}) {
  const { t: translate } = useDashboardI18n();
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const blocked = Boolean(requireTypedName) && typed !== requireTypedName;

  return (
    <ModalShell title={title} onClose={onClose}>
      <p className="text-xs text-soft">{translate(description)}</p>
      {requireTypedName && (
        <div className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/5 p-3">
          <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
            <ShieldAlert className="h-3.5 w-3.5" />{" "}{translate("Protected resource. Type")}{" "}
            <code className="font-mono">{requireTypedName}</code>{" "}{translate("to confirm.")}
          </p>
          <input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            className="a8s-glass-input w-full rounded-full px-3 py-1.5 font-mono text-xs text-content"
            autoFocus
          />
        </div>
      )}
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" onClick={onClose} className="rounded-full border border-line px-4 py-1.5 text-xs font-semibold text-soft">
          {translate("Cancel")}
        </button>
        <button
          type="button"
          disabled={busy || blocked}
          onClick={async () => {
            setBusy(true);
            await onConfirm();
            setBusy(false);
          }}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-50 ${
            danger ? "bg-rose-600" : "bg-primary"
          }`}
        >
          {busy && <Loader2 className="h-3 w-3 animate-spin" />}
          {translate(confirmLabel)}
        </button>
      </div>
    </ModalShell>
  );
}

export function K8sRowActions({
  clusterId,
  kind,
  item,
  onLogs,
  onExec,
  onDone,
}: {
  clusterId: string;
  kind: string;
  item: K8sActionItem;
  onLogs?: (kind: string, item: K8sActionItem) => void;
  onExec?: (item: K8sActionItem) => void;
  onDone: (message: string, ok: boolean) => void;
}) {
  const { t: translate } = useDashboardI18n();
  const actions = ACTIONS_BY_KIND[kind] ?? DEFAULT_ACTIONS;
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const [dialog, setDialog] = useState<null | "edit" | "scale" | "delete" | "restart">(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const isProtected = useMemo(
    () => CLUSTER_SCOPED.has(kind) || PROTECTED_NAMESPACES.has(String(item.namespace || "")),
    [kind, item.namespace]
  );

  const closeMenu = useCallback(() => setOpen(false), []);

  useLayoutEffect(() => {
    if (!open || !buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const menuHeight = actions.length * 36 + 12;
    const top = rect.bottom + menuHeight > window.innerHeight ? Math.max(8, rect.top - menuHeight) : rect.bottom + 4;
    setPos({ top, left: Math.max(8, rect.right - 176) });
  }, [open, actions.length]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (menuRef.current?.contains(target) || buttonRef.current?.contains(target)) return;
      closeMenu();
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("scroll", closeMenu, true);
    window.addEventListener("resize", closeMenu);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("scroll", closeMenu, true);
      window.removeEventListener("resize", closeMenu);
    };
  }, [open, closeMenu]);

  if (actions.length === 0) return null;

  const simplePost = async (path: string, extra: Record<string, unknown> = {}) => {
    const res = await k8sCall(clusterId, "POST", path, {
      kind,
      namespace: item.namespace,
      name: item.name,
      ...extra,
    });
    onDone(res.message, res.success);
  };

  const run = (key: ActionKey) => {
    closeMenu();
    switch (key) {
      case "logs":
        onLogs?.(kind, item);
        break;
      case "exec":
        onExec?.(item);
        break;
      case "edit":
        setDialog("edit");
        break;
      case "scale":
        setDialog("scale");
        break;
      case "delete":
        setDialog("delete");
        break;
      case "restart":
        setDialog("restart");
        break;
      case "trigger":
        void simplePost("resource/trigger");
        break;
      case "suspend":
        void simplePost("resource/suspend", { flag: !item.suspend });
        break;
      case "cordon":
        void simplePost("resource/cordon", { flag: !item.unschedulable });
        break;
    }
  };

  const meta: Record<ActionKey, { label: string; icon: React.ReactNode; danger?: boolean }> = {
    logs: { label: "Logs", icon: <Terminal className="h-3.5 w-3.5" /> },
    exec: { label: "Exec", icon: <Zap className="h-3.5 w-3.5" /> },
    scale: { label: "Scale", icon: <Scaling className="h-3.5 w-3.5" /> },
    restart: { label: "Restart", icon: <RefreshCcw className="h-3.5 w-3.5" /> },
    trigger: { label: "Trigger now", icon: <Rocket className="h-3.5 w-3.5" /> },
    suspend: item.suspend
      ? { label: "Resume", icon: <Play className="h-3.5 w-3.5" /> }
      : { label: "Suspend", icon: <Pause className="h-3.5 w-3.5" /> },
    cordon: item.unschedulable
      ? { label: "Uncordon", icon: <Play className="h-3.5 w-3.5" /> }
      : { label: "Cordon", icon: <Pause className="h-3.5 w-3.5" /> },
    edit: { label: "Edit", icon: <Pencil className="h-3.5 w-3.5" /> },
    delete: { label: "Delete", icon: <Trash2 className="h-3.5 w-3.5" />, danger: true },
  };

  const label = KIND_LABEL[kind] || kind;

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="rounded-full p-1.5 text-muted hover:bg-[var(--glass-tray-bg)] hover:text-content"
        aria-label={translate("Actions for {0}", [item.name])}
      >
        <MoreVertical className="h-4 w-4" />
      </button>

      {open &&
        pos &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              position: "fixed",
              top: pos.top,
              left: pos.left,
              width: 184,
              borderRadius: 16,
              background: "var(--frost-panel-bg)",
              backdropFilter: "var(--frost-panel-blur)",
              WebkitBackdropFilter: "var(--frost-panel-blur)",
              border: "1px solid var(--form-input-border)",
              boxShadow: "var(--glass-panel-shadow)",
            }}
            className="z-[1200] p-1.5 animate-in fade-in zoom-in-95 duration-200"
          >
            {actions.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => run(key)}
                className={`flex w-full items-center gap-2.5 px-3 py-2 text-left text-xs font-medium hover:bg-[var(--glass-tray-bg)] ${
                  meta[key].danger ? "text-rose-700 dark:text-rose-300" : "text-content"
                }`}
              >
                {meta[key].icon}
                {translate(meta[key].label)}
              </button>
            ))}
          </div>,
          document.body
        )}

      {dialog === "edit" && (
        <EditResourceModal clusterId={clusterId} kind={kind} item={item} onClose={() => setDialog(null)} onDone={onDone} />
      )}
      {dialog === "scale" && (
        <ScaleModal clusterId={clusterId} kind={kind} item={item} onClose={() => setDialog(null)} onDone={onDone} />
      )}
      {dialog === "restart" && (
        <ConfirmModal
          title={`Restart ${label}`}
          description={translate("Rolling-restart {0} \"{1}\"? Pods are replaced gradually (same as kubectl rollout restart).", [label, item.name])}
          confirmLabel="Restart"
          requireTypedName={isProtected ? String(item.name) : undefined}
          onClose={() => setDialog(null)}
          onConfirm={async () => {
            const res = await k8sCall(clusterId, "POST", "resource/restart", {
              kind,
              namespace: item.namespace,
              name: item.name,
            });
            onDone(res.message, res.success);
            setDialog(null);
          }}
        />
      )}
      {dialog === "delete" && (
        <ConfirmModal
          title={translate("Delete {0}", [label])}
          description={translate("Permanently delete {0} \"{1}\"{2}? This cannot be undone.", [label, item.name, item.namespace ? ` in namespace "${item.namespace}"` : ""])}
          confirmLabel={translate("Delete")}
          danger
          requireTypedName={isProtected ? String(item.name) : undefined}
          onClose={() => setDialog(null)}
          onConfirm={async () => {
            const res = await k8sCall(clusterId, "DELETE", `resource?${qs(kind, item)}`);
            onDone(res.message, res.success);
            setDialog(null);
          }}
        />
      )}
    </>
  );
}
