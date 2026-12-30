"use client";

import { usePublicPorts } from "@/hooks/usePublicPorts";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { normalizeDatabaseEngineId } from "@/lib/database-deployment-ui";
import { OWN_PORT_RANGE, needsOwnPort } from "@/lib/single-database";
import type { DatabaseDeploymentRecord } from "@/types/database-deployment";

/** Seen from outside: the database runs, but nothing answers on its own port, so a firewall may block it. */
export function PublicPortHint({ deployment }: { deployment: DatabaseDeploymentRecord | null }) {
  const { t } = useDashboardI18n();
  const port = deployment?.publicPort;
  const mayBeClosed =
    Boolean(port) &&
    deployment?.publicReady === false &&
    ["RUNNING", "DEPLOYED"].includes(deployment.status) &&
    needsOwnPort(normalizeDatabaseEngineId(deployment.engine));
  const ports = usePublicPorts(deployment?.targetClusterName, mayBeClosed);

  if (!mayBeClosed || ports === undefined) {
    return null;
  }
  return (
    <p className="m-0 rounded-xl border border-(--warning-fg)/40 px-3 py-2.5 text-[13.5px] leading-relaxed text-(--app-text)">
      {ports?.ownCluster === false
        ? t("Nothing answers on port {0}. This is a shared cluster, so contact A8S if this stays.", [String(port)])
        : t(
            "Nothing answers on port {0}. If this stays, open TCP ports {1} in the firewall of your cluster. One rule is enough for all databases.",
            [String(port), OWN_PORT_RANGE],
          )}
    </p>
  );
}
