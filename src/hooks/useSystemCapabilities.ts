"use client";

import { useCallback, useEffect, useState } from "react";

export type SystemCapabilityKey =
  | "billing"
  | "codeQuality"
  | "securityScanner"
  | "aiCopilot"
  | "monitoring"
  | "backups"
  | "notifications"
  | "deployments"
  | "dbaas"
  | "gitIntegration"
  | "clusterProvisioning"
  | "customDomains";

export interface SystemCapabilityRecord {
  key: SystemCapabilityKey | string;
  label: string;
  description: string;
  serviceId: string;
  enabled: boolean;
  healthy: boolean;
  available: boolean;
  instanceCount: number;
  reason?: string | null;
  updatedAt?: string | null;
}

export type SystemCapabilitiesMap = Record<string, SystemCapabilityRecord>;

const POLL_INTERVAL_MS = 30_000;

let sharedCache: SystemCapabilitiesMap | null = null;
let sharedLastFetched = 0;

export function useSystemCapabilities(options?: { poll?: boolean }) {
  const [capabilities, setCapabilities] = useState<SystemCapabilitiesMap>(
    () => sharedCache || {},
  );
  const [loading, setLoading] = useState(!sharedCache);

  const refresh = useCallback(async (force = false) => {
    if (!force && sharedCache && Date.now() - sharedLastFetched < 10_000) {
      setCapabilities(sharedCache);
      setLoading(false);
      return;
    }
    try {
      const res = await fetch("/api/system/capabilities", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { capabilities?: SystemCapabilitiesMap };
      if (data.capabilities && typeof data.capabilities === "object") {
        sharedCache = data.capabilities;
        sharedLastFetched = Date.now();
        setCapabilities(data.capabilities);
      }
    } catch {
      // keep previous capabilities (fail-open so UI never locks on transient network hiccup)
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh(false);
    if (options?.poll === false) return;
    const id = window.setInterval(() => {
      void refresh(true);
    }, POLL_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [refresh, options?.poll]);

  const isAvailable = useCallback(
    (key: SystemCapabilityKey): boolean => {
      const cap = capabilities[key];
      if (!cap) return true; // default allow until gateway reports status
      return Boolean(cap.enabled && cap.healthy);
    },
    [capabilities],
  );

  const getUnavailableReason = useCallback(
    (key: SystemCapabilityKey): string | null => {
      const cap = capabilities[key];
      if (!cap || (cap.enabled && cap.healthy)) return null;
      return cap.reason || `${cap.label} is currently unavailable.`;
    },
    [capabilities],
  );

  const toggleFeature = useCallback(
    async (featureKey: string, enabled: boolean, reason?: string) => {
      const res = await fetch("/api/system/capabilities", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ featureKey, enabled, reason }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        capability?: SystemCapabilityRecord;
        message?: string;
      };
      if (res.ok && data.ok && data.capability) {
        const next = { ...(sharedCache || capabilities), [featureKey]: data.capability };
        sharedCache = next;
        sharedLastFetched = Date.now();
        setCapabilities(next);
        return { ok: true as const, capability: data.capability };
      }
      return {
        ok: false as const,
        message: data.message || "Could not update feature toggle.",
      };
    },
    [capabilities],
  );

  return {
    capabilities,
    loading,
    refresh: () => refresh(true),
    isAvailable,
    getUnavailableReason,
    toggleFeature,
  };
}
