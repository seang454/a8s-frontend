"use client";

import type { MonitoringOverviewRecord } from "@/types/monitoring";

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
