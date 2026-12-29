import type {
  SecurityDependenciesResponse,
  SecurityFinding,
  SecurityFindingsResponse,
  SecurityOverviewResponse,
  SecurityPostureResponse,
  SecurityRiskAcceptancesResponse,
  SecurityScansResponse,
} from "./types";

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    cache: "no-store",
  });
  const data = (await response.json().catch(() => ({}))) as T & { message?: string };
  if (!response.ok) {
    throw new Error(data?.message || `Security Report request failed (${response.status}).`);
  }
  return data;
}

function buildQuery(
  projectId: string,
  view: string,
  params: Record<string, string | number | boolean | undefined | null>,
): string {
  const qs = new URLSearchParams({ view });
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && String(v).trim() !== "") {
      qs.set(k, String(v));
    }
  }
  return `/api/projects/live/${encodeURIComponent(projectId)}/security-report?${qs.toString()}`;
}

export function fetchSecurityOverview(
  projectId: string,
  productName: string,
  fallbackProjectName: string,
) {
  return requestJson<SecurityOverviewResponse>(
    buildQuery(projectId, "overview", { productName, fallbackProjectName }),
  );
}

export function fetchSecurityPosture(
  projectId: string,
  productName: string,
  fallbackProjectName: string,
  /** One of the user's own clusters; without it the state of the workspace is shown. */
  clusterId: string,
) {
  return requestJson<SecurityPostureResponse>(
    buildQuery(projectId, "posture", { productName, fallbackProjectName, clusterId }),
  );
}

export function requestClusterSecurityAddon(
  projectId: string,
  payload: {
    productName: string;
    clusterId?: string;
    clusterName?: string;
    clusterType?: string;
  },
) {
  return requestJson<Record<string, unknown>>(
    `/api/projects/live/${encodeURIComponent(projectId)}/security-report`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "request-addon",
        productName: payload.productName,
        clusterId: payload.clusterId ?? "",
        clusterName: payload.clusterName ?? "",
        clusterType: payload.clusterType ?? "IMPORTED",
      }),
    },
  );
}

export function fetchSecurityFindings(
  projectId: string,
  params: {
    productName: string;
    fallbackProjectName: string;
    severity?: string;
    status?: string;
    service?: string;
    version?: string;
    slaBreached?: boolean;
    hasFix?: boolean;
    query?: string;
    page?: number;
    pageSize?: number;
  },
) {
  return requestJson<SecurityFindingsResponse>(
    buildQuery(projectId, "findings", params),
  );
}

export function fetchSecurityFindingDetail(
  projectId: string,
  findingId: number,
  productName: string,
  fallbackProjectName: string,
) {
  return requestJson<SecurityFinding>(
    buildQuery(projectId, "finding", { findingId, productName, fallbackProjectName }),
  );
}

export function fetchSecurityDependencies(
  projectId: string,
  productName: string,
  fallbackProjectName: string,
) {
  return requestJson<SecurityDependenciesResponse>(
    buildQuery(projectId, "dependencies", { productName, fallbackProjectName }),
  );
}

export function fetchSecurityScans(
  projectId: string,
  productName: string,
  fallbackProjectName: string,
) {
  return requestJson<SecurityScansResponse>(
    buildQuery(projectId, "scans", { productName, fallbackProjectName }),
  );
}

export function fetchSecurityRiskAcceptances(
  projectId: string,
  productName: string,
  fallbackProjectName: string,
) {
  return requestJson<SecurityRiskAcceptancesResponse>(
    buildQuery(projectId, "risk-acceptances", { productName, fallbackProjectName }),
  );
}

export function mutateTriageFinding(
  projectId: string,
  payload: {
    findingId: number;
    productName: string;
    fallbackProjectName: string;
    triageAction: "verify" | "mitigate" | "false_positive" | "reopen";
    comment?: string;
  },
) {
  return requestJson<SecurityFinding>(
    `/api/projects/live/${encodeURIComponent(projectId)}/security-report`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "triage",
        findingId: payload.findingId,
        productName: payload.productName,
        fallbackProjectName: payload.fallbackProjectName,
        triageAction: payload.triageAction,
        comment: payload.comment ?? "",
      }),
    },
  );
}

export function mutateAcceptRisk(
  projectId: string,
  payload: {
    findingId: number;
    productName: string;
    fallbackProjectName: string;
    justification: string;
    expirationDays: number;
  },
) {
  return requestJson<SecurityFinding>(
    `/api/projects/live/${encodeURIComponent(projectId)}/security-report`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "risk-accept",
        ...payload,
      }),
    },
  );
}

export function mutateAddFindingNote(
  projectId: string,
  payload: {
    findingId: number;
    productName: string;
    fallbackProjectName: string;
    text: string;
  },
) {
  return requestJson<SecurityFinding>(
    `/api/projects/live/${encodeURIComponent(projectId)}/security-report`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "note",
        ...payload,
      }),
    },
  );
}

/**
 * Generates a CycloneDX 1.5 JSON SBOM file directly from live dependency inventory.
 */
export function buildCycloneDxSbom(
  projectName: string,
  dependencies: SecurityDependenciesResponse["dependencies"],
) {
  return {
    bomFormat: "CycloneDX",
    specVersion: "1.5",
    version: 1,
    metadata: {
      timestamp: new Date().toISOString(),
      component: {
        type: "application",
        name: projectName || "workspace",
      },
      tools: [
        {
          vendor: "A8S Platform",
          name: "A8S Security Report Engine",
        },
      ],
    },
    components: dependencies.map((dep) => ({
      type: "library",
      name: dep.componentName,
      version: dep.componentVersion,
      properties: [
        { name: "a8s:activeVulnerabilities", value: String(dep.total) },
        ...(dep.fixVersion ? [{ name: "a8s:recommendedFixVersion", value: dep.fixVersion }] : []),
      ],
    })),
  };
}
