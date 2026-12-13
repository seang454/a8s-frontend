import type {
  ActivityResponse,
  CodeTreeResponse,
  ComponentsListResponse,
  HotspotDetailResponse,
  IssuesSearchResponse,
  OverviewResponse,
  RuleDetailsResponse,
  SecurityHotspot,
  SourceLine,
} from "./types";

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    cache: "no-store",
    ...init,
  });
  const data = (await response.json().catch(() => ({}))) as T;
  return data;
}

function buildUrl(projectId: string, params: Record<string, string | number | undefined>) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== "") {
      qs.set(k, String(v));
    }
  });
  return `/api/projects/live/${encodeURIComponent(projectId)}/code-quality?${qs.toString()}`;
}

export function fetchCodeQualityComponents(
  projectId: string,
  prefix: string,
  fallbackName: string,
) {
  return fetchJson<ComponentsListResponse>(
    buildUrl(projectId, { action: "components", prefix, fallbackName }),
  );
}

export function fetchCodeQualityInfo(projectId: string, componentKey: string) {
  return fetchJson<Record<string, unknown>>(
    buildUrl(projectId, { action: "info", componentKey }),
  );
}

export function fetchCodeQualityOverview(projectId: string, componentKey: string) {
  return fetchJson<OverviewResponse>(
    buildUrl(projectId, { action: "overview", componentKey }),
  );
}

export function fetchCodeQualityIssues(
  projectId: string,
  componentKey: string,
  filters: Record<string, string>,
) {
  return fetchJson<IssuesSearchResponse>(
    buildUrl(projectId, { action: "issues", componentKey, ...filters }),
  );
}

export function fetchCodeQualitySource(
  projectId: string,
  fileKey: string,
  from?: number,
  to?: number,
) {
  return fetchJson<{ available?: boolean; sources?: SourceLine[]; message?: string }>(
    buildUrl(projectId, { action: "source", fileKey, from, to }),
  );
}

export function fetchCodeQualityRule(projectId: string, ruleKey: string) {
  return fetchJson<RuleDetailsResponse>(
    buildUrl(projectId, { action: "rules", ruleKey }),
  );
}

export function fetchIssueChangelog(projectId: string, issueKey: string) {
  return fetchJson<{ available?: boolean; changelog?: Array<Record<string, unknown>> }>(
    buildUrl(projectId, { action: "changelog", issueKey }),
  );
}

export function postCodeQualityMutation(
  projectId: string,
  payload: Record<string, unknown>,
) {
  return fetchJson<{ ok?: boolean; message?: string; issue?: Record<string, unknown> }>(
    `/api/projects/live/${encodeURIComponent(projectId)}/code-quality`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
  );
}

export function fetchCodeQualityHotspots(
  projectId: string,
  componentKey: string,
  filters: Record<string, string>,
) {
  return fetchJson<{
    available?: boolean;
    hotspots?: SecurityHotspot[];
    paging?: { pageIndex: number; pageSize: number; total: number };
    message?: string;
  }>(buildUrl(projectId, { action: "hotspots", componentKey, ...filters }));
}

export function fetchHotspotDetail(projectId: string, hotspotKey: string) {
  return fetchJson<HotspotDetailResponse>(
    buildUrl(projectId, { action: "hotspot-detail", hotspotKey }),
  );
}

export function fetchCodeQualityTree(
  projectId: string,
  componentKey: string,
  options?: {
    q?: string;
    strategy?: "children" | "leaves" | "all";
    metricKeys?: string;
    p?: number;
    ps?: number;
  },
) {
  return fetchJson<CodeTreeResponse>(
    buildUrl(projectId, {
      action: "code",
      componentKey,
      q: options?.q,
      strategy: options?.strategy ?? "children",
      metricKeys: options?.metricKeys,
      p: options?.p ?? 1,
      ps: options?.ps ?? 100,
    }),
  );
}

export function fetchCodeQualityMeasures(projectId: string, componentKey: string) {
  return fetchJson<{
    available?: boolean;
    measures?: Record<string, string>;
    period?: Record<string, string>;
    message?: string;
  }>(buildUrl(projectId, { action: "measures", componentKey }));
}

export function fetchCodeQualityActivity(
  projectId: string,
  componentKey: string,
  options?: { metrics?: string; from?: string; to?: string },
) {
  return fetchJson<ActivityResponse>(
    buildUrl(projectId, {
      action: "activity",
      componentKey,
      metrics: options?.metrics,
      from: options?.from,
      to: options?.to,
    }),
  );
}
