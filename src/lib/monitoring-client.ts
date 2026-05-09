"use client";

import type { MonitoringOverviewRecord } from "@/types/monitoring";

type ClientMonitoringResult<TData> = {
  ok: boolean;
  data: TData | null;
  message: string | null;
  status: number;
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

export async function fetchMonitoringOverview(): Promise<
  ClientMonitoringResult<MonitoringOverviewRecord>
> {
  const response = await fetch("/api/monitoring/overview", {
    method: "GET",
    cache: "no-store",
  });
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
