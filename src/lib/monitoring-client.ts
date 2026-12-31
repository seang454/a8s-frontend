"use client";

import type { MonitoringMetricPoint, MonitoringOverviewRecord } from "@/types/monitoring";

type ClientMonitoringResult<TData> = {
  ok: boolean;
  data: TData | null;
  message: string | null;
  status: number;
};

type FetchMonitoringOverviewOptions = {
  includeSeries?: boolean;
  includeProjects?: boolean;
  includeNamespaceDetails?: boolean;
  cluster?: string;
  /** Only this namespace; the backend still checks that the caller may see it. */
  namespace?: string | null;
};

async function parseClientPayload(response: Response) {
  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    return response.json().catch(() => null);
  }

  return response.text().catch(() => null);
}

function extractClientMessage(payload: unknown, fallback: string) {
  if (
    typeof payload === "string" &&
    /<html[\s>]|<!doctype html/i.test(payload)
  ) {
    return fallback;
  }

  if (
    payload &&
    typeof payload === "object" &&
    "message" in payload &&
    typeof payload.message === "string" &&
    payload.message.trim().length > 0
  ) {
    return payload.message.trim();
  }

  if (typeof payload === "string" && payload.trim().length > 0) {
    return payload.trim();
  }

  return fallback;
}

export async function fetchMonitoringOverview(
  options: FetchMonitoringOverviewOptions = {},
): Promise<
  ClientMonitoringResult<MonitoringOverviewRecord>
> {
  const searchParams = new URLSearchParams();
  if (typeof options.includeSeries === "boolean") {
    searchParams.set("includeSeries", String(options.includeSeries));
  }
  if (typeof options.includeProjects === "boolean") {
    searchParams.set("includeProjects", String(options.includeProjects));
  }
  if (typeof options.includeNamespaceDetails === "boolean") {
    searchParams.set("includeNamespaceDetails", String(options.includeNamespaceDetails));
  }
  if (options.cluster && options.cluster.trim().length > 0 && options.cluster !== "all") {
    searchParams.set("cluster", options.cluster.trim());
  }
  if (options.namespace?.trim()) {
    searchParams.set("namespace", options.namespace.trim());
  }

  const queryString = searchParams.toString();
  const response = await fetch(
    `/api/monitoring/overview${queryString ? `?${queryString}` : ""}`,
    {
    method: "GET",
    cache: "no-store",
    },
  );
  const payload = await parseClientPayload(response);

  if (!response.ok) {
    return {
      ok: false,
      data: null,
      message: extractClientMessage(payload, "Could not load monitoring metrics."),
      status: response.status,
    };
  }

  return {
    ok: true,
    data: payload as MonitoringOverviewRecord,
    message: null,
    status: response.status,
  };
}

export type ProjectHistoryRange = "1h" | "6h" | "24h";

export type ProjectHistory = {
  stepSeconds: number;
  cpuCores: MonitoringMetricPoint[];
  memoryBytes: MonitoringMetricPoint[];
  networkBytesPerSecond: MonitoringMetricPoint[];
};

export async function fetchProjectHistory(options: {
  workloads: string[];
  releases: string[];
  namespace?: string | null;
  range: ProjectHistoryRange;
}): Promise<{ data: ProjectHistory | null; message: string }> {
  const query = new URLSearchParams({
    workloads: options.workloads.join(","),
    releases: options.releases.join(","),
    namespace: options.namespace ?? "",
    range: options.range,
  });
  const fallback = "The metrics could not be loaded right now. Please try again in a minute.";
  try {
    const response = await fetch(`/api/monitoring/project-history?${query}`, { cache: "no-store" });
    const payload = await response.json().catch(() => null);
    return response.ok && payload
      ? { data: payload as ProjectHistory, message: "" }
      : { data: null, message: payload?.message || fallback };
  } catch {
    return { data: null, message: fallback };
  }
}

export function getGrafanaDashboardUrl(
  namespace: string | null | undefined,
  slug: string,
) {
  const base = (
    process.env.NEXT_PUBLIC_GRAFANA_BASE_URL ?? "https://grafana.example.com"
  ).replace(/\/+$/, "");
  let ns = (namespace ?? "workspace")
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, "-");
  if (ns.length > 30) ns = ns.slice(0, 30).replace(/-+$/, "");
  const uid = `ws-${ns || "workspace"}-overview`;
  const params = new URLSearchParams({
    "var-namespace": namespace ?? "",
    from: "now-6h",
    to: "now",
    kiosk: "1",
  });
  return `${base}/d/${uid}/${slug}?${params}`;
}
