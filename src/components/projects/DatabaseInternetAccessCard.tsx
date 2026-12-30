"use client";

import { useState } from "react";
import { Check, Copy, Globe, Lock } from "lucide-react";
import { OWN_PORT_RANGE, getPublicConnection, needsOwnPort } from "@/lib/single-database";
import { normalizeDatabaseEngineId } from "@/lib/database-deployment-ui";
import { usePublicPorts } from "@/hooks/usePublicPorts";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import type { DatabaseDeploymentRecord } from "@/types/database-deployment";

/** Whether a single database can be reached from outside its cluster, and how. */
export function DatabaseInternetAccessCard({
  deployment,
}: {
  deployment: DatabaseDeploymentRecord | null;
}) {
  const { t } = useDashboardI18n();
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const connection = getPublicConnection(deployment);
  const ready = deployment?.publicReady === true;
  // Only seen from outside: the database runs, but nothing answers on its port.
  const portMayBeClosed =
    connection !== null &&
    deployment?.publicReady === false &&
    ["RUNNING", "DEPLOYED"].includes(deployment.status) &&
    needsOwnPort(normalizeDatabaseEngineId(deployment.engine));
  const ports = usePublicPorts(deployment?.targetClusterName, portMayBeClosed);

  const handleCopy = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(id);
      window.setTimeout(() => setCopiedField(null), 1600);
    } catch {
      // the value can still be selected by hand
    }
  };

  return (
    <article className={`a8s-glass-card grid content-start gap-5 rounded-2xl p-5 ${connection ? "" : "self-start"}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="m-0 text-sm font-semibold text-(--app-text)">{t("Internet access")}</h3>
        <span
          role="status"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium"
          style={{
            color: !connection
              ? "var(--app-text-muted)"
              : ready
                ? "var(--success-fg)"
                : "var(--warning-fg)",
          }}
        >
          {connection ? <Globe size={14} aria-hidden="true" /> : <Lock size={14} aria-hidden="true" />}
          {t(!connection ? "Private" : ready ? "Reachable" : "Not reachable yet")}
        </span>
      </div>

      <p className="m-0 text-[13.5px] leading-relaxed text-(--app-text-muted)">
        {t(
          !connection
            ? "Only apps in the same cluster can connect. Internet access can be switched on when a database is created."
            : ready
              ? "Everyone with the password can connect from anywhere. The connection is encrypted, and no certificate file is needed."
              : "The address and its certificate are being prepared. This usually takes a few minutes after the database starts.",
        )}
      </p>

      {connection && portMayBeClosed && ports !== undefined ? (
        <p className="m-0 rounded-xl border border-(--warning-fg)/40 px-3 py-2.5 text-[13.5px] leading-relaxed text-(--app-text)">
          {ports?.ownCluster === false
            ? t("Nothing answers on port {0}. This is a shared cluster, so contact A8S if this stays.", [
                String(connection.port),
              ])
            : t(
                "Nothing answers on port {0}. If this stays, open TCP ports {1} in the firewall of your cluster. One rule is enough for all databases.",
                [String(connection.port), OWN_PORT_RANGE],
              )}
        </p>
      ) : null}

      {connection ? (
        <dl className="m-0 grid gap-3">
          {connection.fields.map((field) => {
            const copied = copiedField === field.id;
            return (
              <div key={field.id} className="a8s-glass-subcard grid gap-1 rounded-xl px-3 py-2.5">
                <dt className="text-[13px] text-(--app-text-muted)">{t(field.label)}</dt>
                <dd className="m-0 flex items-center justify-between gap-2">
                  <span className="font-mono text-[13px] leading-relaxed text-(--app-text) [overflow-wrap:anywhere]">
                    {field.value}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopy(field.id, field.value)}
                    className="a8s-btn-glass h-8 w-8 shrink-0"
                    aria-label={copied ? t("Copied") : t("Copy {0}", [t(field.label)])}
                    title={copied ? t("Copied") : t("Copy {0}", [t(field.label)])}
                  >
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                  </button>
                </dd>
              </div>
            );
          })}
        </dl>
      ) : null}
    </article>
  );
}
