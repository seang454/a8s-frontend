"use client";

import { useEffect, useState, type ReactNode } from "react";
import { AlertTriangle, Loader2, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ViewportPortal } from "@/components/ui/viewport-portal";
import { Skeleton } from "@/components/ui/skeleton";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

type ToolItem = { key: string; name: string; reason?: string | null };

/** What the cluster service found on the cluster; nothing has been deleted yet. */
type RemovalPlan = {
  canRemove: boolean;
  reachable: boolean;
  message?: string | null;
  stillRunning: { kind: string; name: string; namespace: string }[];
  toRemove: ToolItem[];
  needsConfirmation: ToolItem[];
  toKeep: ToolItem[];
  warnings: string[];
};

const SHOWN = 6;

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-1.5">
      <h4 className="m-0 text-xs font-semibold text-content">{title}</h4>
      {children}
    </section>
  );
}

export function RemoveClusterDialog({
  cluster,
  bought,
  onClose,
  onRemoved,
}: {
  cluster: { id: string; name: string; status?: string };
  /** A8S rents its servers, so removing it deletes the servers too. */
  bought: boolean;
  onClose: () => void;
  onRemoved: () => void;
}) {
  const { t } = useDashboardI18n();
  const [plan, setPlan] = useState<RemovalPlan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<string[]>([]);
  const [removing, setRemoving] = useState(false);

  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    fetch(`/api/clusters/${encodeURIComponent(cluster.id)}/removal-plan`, { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (!current) return;
        if (res.ok && data) setPlan(data as RemovalPlan);
        else setError(data?.message || "Failed to check the cluster");
      })
      .catch(() => {
        if (current) setError("Network error while checking the cluster.");
      });
    return () => {
      current = false;
    };
  }, [cluster.id, attempt]);

  const checkAgain = () => {
    setPlan(null);
    setError(null);
    setAttempt((n) => n + 1);
  };

  const running = plan?.stillRunning ?? [];
  const blocked = running.length > 0;
  // The tools cannot be removed, but the entry in A8S still can.
  const entryOnly = Boolean(plan && !plan.canRemove && !blocked);

  const deletesLonghorn =
    confirmed.includes("longhorn") || Boolean(plan?.toRemove.some((item) => item.key === "longhorn"));

  const remove = async () => {
    setRemoving(true);
    try {
      const query = new URLSearchParams();
      if (entryOnly || bought) query.set("entryOnly", "true");
      else if (confirmed.length) query.set("confirm", confirmed.join(","));
      const res = await fetch(`/api/clusters/${encodeURIComponent(cluster.id)}?${query}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        toast.error(t(data?.message || "Failed to delete cluster."));
        checkAgain();
        return;
      }
      if (bought) {
        const servers = await fetch(`/api/provisioner/clusters/customer/${encodeURIComponent(cluster.id)}`, {
          method: "DELETE",
        }).catch(() => null);
        if (!servers?.ok) {
          toast.error(t("The cluster was removed from A8S, but its servers could not be deleted. Contact support."));
        }
      }
      toast.success(
        entryOnly || bought || !plan?.reachable
          ? t('Cluster "{0}" removed.', [cluster.name])
          : t('Removing "{0}". It leaves the list once everything is gone.', [cluster.name]),
      );
      onRemoved();
    } catch {
      toast.error(t("Network error while deleting cluster."));
    } finally {
      setRemoving(false);
    }
  };

  return (
    <ViewportPortal>
      <div
        className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/20 p-4 dark:bg-black/55"
        onClick={() => {
          if (!removing) onClose();
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-cluster-title"
          className="a8s-glass-panel flex max-h-[85vh] w-full max-w-lg flex-col gap-5 rounded-2xl p-6"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start gap-3.5">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-rose-500/10 text-rose-700 dark:text-rose-300">
              <AlertTriangle size={22} aria-hidden="true" />
            </div>
            <div className="grid min-w-0 gap-1">
              <h3 id="delete-cluster-title" className="m-0 text-sm font-semibold text-content">
                {t("Remove Cluster")}
              </h3>
              <p className="m-0 text-xs leading-relaxed text-muted">
                {t("Nothing is deleted until you confirm.")}{" "}
                <span className="font-semibold text-content">{cluster.name}</span>
              </p>
            </div>
          </div>

          <div className="grid min-h-0 gap-4 overflow-y-auto text-xs leading-relaxed text-muted" aria-live="polite">
            {error ? (
              <p className="m-0 text-rose-700 dark:text-rose-300">{t(error)}</p>
            ) : !plan ? (
              <div className="grid gap-2" aria-busy="true">
                <span>{t("Checking what is on this cluster...")}</span>
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            ) : blocked ? (
              <Group title={t("Delete these first")}>
                <p className="m-0">{t(plan.message)}</p>
                <ul className="m-0 grid list-none gap-1 p-0">
                  {running.slice(0, SHOWN).map((item) => (
                    <li key={`${item.kind}/${item.namespace}/${item.name}`} className="min-w-0 break-words">
                      <span className="font-medium text-content">{item.name}</span> · {t(item.kind)} · {item.namespace}
                    </li>
                  ))}
                </ul>
                {running.length > SHOWN ? <p className="m-0">{t("and {0} more", [running.length - SHOWN])}</p> : null}
              </Group>
            ) : bought ? (
              <p className="m-0">{t("The servers of this cluster will be deleted, with everything on them. This cannot be undone.")}</p>
            ) : entryOnly ? (
              <Group title={t("Only the A8S entry can be removed")}>
                <p className="m-0">{t(plan.message)}</p>
                <p className="m-0">
                  {t("You can still remove it from A8S. Its tools, apps and data stay on the cluster, and A8S will not be able to clean them up later.")}
                </p>
              </Group>
            ) : !plan.reachable ? (
              <p className="m-0">{t("A8S never installed anything on this cluster, so only its entry is removed.")}</p>
            ) : (
              <>
                {cluster.status === "CLEANUP_FAILED" ? (
                  <p className="m-0 text-amber-800 dark:text-amber-300">
                    {t("The last cleanup did not finish. Open Logs & Process to see what was left, then try again.")}
                  </p>
                ) : null}
                <Group title={t("Will be deleted")}>
                  <p className="m-0">{plan.toRemove.map((item) => t(item.name)).join(", ")}</p>
                </Group>
                {plan.needsConfirmation.length ? (
                  <Group title={t("Delete these too?")}>
                    <p className="m-0">
                      {t("A8S cannot tell who installed them. Tick only what you no longer need. Anything you leave unticked stays.")}
                    </p>
                    {plan.needsConfirmation.map((item) => (
                      <label key={item.key} className="flex cursor-pointer items-center gap-2 font-medium text-content">
                        <input
                          type="checkbox"
                          className="size-4 accent-rose-600"
                          disabled={removing}
                          checked={confirmed.includes(item.key)}
                          onChange={(e) =>
                            setConfirmed((keys) =>
                              e.target.checked ? [...keys, item.key] : keys.filter((key) => key !== item.key),
                            )
                          }
                        />
                        {t(item.name)}
                      </label>
                    ))}
                  </Group>
                ) : null}
                {deletesLonghorn ? (
                  <p className="m-0 break-words">
                    {t("Longhorn's data folder, /var/lib/longhorn, stays on your servers. Delete it yourself if you no longer need it.")}
                  </p>
                ) : null}
                {plan.toKeep.length ? (
                  <Group title={t("Will stay")}>
                    <ul className="m-0 grid list-none gap-1 p-0">
                      {plan.toKeep.map((item) => (
                        <li key={item.key} className="break-words">
                          <span className="font-medium text-content">{t(item.name)}</span> · {t(item.reason)}
                        </li>
                      ))}
                    </ul>
                  </Group>
                ) : null}
                {plan.warnings.map((warning) => (
                  <p key={warning} className="m-0 break-words text-amber-800 dark:text-amber-300">
                    {t(warning)}
                  </p>
                ))}
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
            {error || blocked || entryOnly ? (
              <button
                type="button"
                disabled={removing}
                onClick={checkAgain}
                className="a8s-btn-glass mr-auto inline-flex h-10 items-center gap-2 px-4 text-xs disabled:opacity-50"
              >
                <RefreshCw size={14} aria-hidden="true" />
                {t("Check again")}
              </button>
            ) : null}
            <button
              type="button"
              disabled={removing}
              onClick={onClose}
              className="a8s-form-cancel-btn h-10 text-xs disabled:opacity-50"
            >
              {t(blocked || error ? "Close" : "Cancel")}
            </button>
            {blocked || error ? null : (
              <button
                type="button"
                disabled={removing || !plan}
                onClick={() => void remove()}
                className="flex h-10 cursor-pointer items-center gap-2 rounded-full bg-rose-600 px-4 text-xs font-semibold text-white transition hover:bg-rose-800 disabled:cursor-default disabled:opacity-60"
              >
                {removing ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} aria-hidden="true" />}
                {removing ? t("Removing...") : t(entryOnly && !bought ? "Remove from A8S only" : "Remove Cluster")}
              </button>
            )}
          </div>
        </div>
      </div>
    </ViewportPortal>
  );
}
