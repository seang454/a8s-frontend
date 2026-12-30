"use client";

import { useEffect, useState } from "react";

export type PublicPorts = {
  first: number;
  last: number;
  free: number;
  /** False on a shared cluster, whose firewall belongs to A8S. */
  ownCluster: boolean;
};

/** Undefined while it is asked, null when it is not known. */
export function usePublicPorts(targetCluster: string | null | undefined, enabled: boolean) {
  const [answer, setAnswer] = useState<{ cluster: string; ports: PublicPorts | null } | null>(null);
  const cluster = enabled ? (targetCluster ?? "") : "";

  useEffect(() => {
    if (!cluster) return;
    let cancelled = false;
    fetch(`/api/database-deployments/public-ports?targetCluster=${encodeURIComponent(cluster)}`, { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .catch(() => null)
      .then((ports: PublicPorts | null) => {
        if (!cancelled) {
          setAnswer({ cluster, ports: typeof ports?.free === "number" ? ports : null });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [cluster]);

  if (!cluster) return null;
  return answer?.cluster === cluster ? answer.ports : undefined;
}
