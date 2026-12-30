"use client";

import { OWN_PORT_RANGE } from "@/lib/single-database";
import type { PublicPorts } from "@/hooks/usePublicPorts";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

/** What a public database with a port of its own means for the user, before it is created. */
export function DatabasePublicPortNote({
  engineLabel,
  ports,
}: {
  engineLabel: string;
  ports: PublicPorts | null | undefined;
}) {
  const { t } = useDashboardI18n();
  const range = ports ? `${ports.first}-${ports.last}` : OWN_PORT_RANGE;

  return (
    <div className="grid max-w-[62ch] gap-1 text-[13px] leading-relaxed text-(--dashboard-text)">
      {ports?.free === 0 ? (
        <span role="alert" className="font-semibold text-(--danger-fg)">
          {t("All public ports of this cluster are in use, so {0} cannot be reached from the internet here.", [engineLabel])}
        </span>
      ) : (
        <span>
          {t("{0} needs a port of its own.", [engineLabel])}{" "}
          {ports
            ? t("{0} of {1} public ports on this cluster are free.", [
                String(ports.free),
                String(ports.last - ports.first + 1),
              ])
            : null}
        </span>
      )}
      {ports?.ownCluster && ports.free > 0 ? (
        <span>
          {t("Open TCP ports {0} in the firewall of your cluster once, or nobody can connect from outside.", [range])}
        </span>
      ) : null}
      <span className="text-(--dashboard-muted)">
        {t("PostgreSQL, MongoDB and Redis need no port of their own, so they have no such limit.")}
      </span>
    </div>
  );
}
