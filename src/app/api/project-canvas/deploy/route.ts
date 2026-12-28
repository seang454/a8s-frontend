import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import { getAuth, resolveFreshKeycloakBearerToken } from "@/lib/auth";
import { requireTrustedMutationRequest } from "@/lib/request-origin";
import type { CanvasDeployPayload } from "@/types/project-canvas";

type BackendProfilePayload = {
  userId?: string | null;
};

type BackendLiveProjectListItem = {
  architectureType?: string | null;
  id?: string | null;
  kind?: string | null;
  name?: string | null;
  projectName?: string | null;
  repoUrl?: string | null;
  status?: string | null;
};

function normalizeBackendDeployResponse(payload: unknown) {
  if (!payload || typeof payload !== "object") {
    return payload;
  }

  if ("projectId" in payload && typeof payload.projectId === "string") {
    return payload;
  }

  if ("id" in payload && typeof payload.id === "string") {
    const record = payload as Record<string, unknown>;
    return {
      ...record,
      projectId: record.id,
      queueUrl:
        typeof record.queueUrl === "string" && record.queueUrl.trim().length > 0
          ? record.queueUrl.trim()
          : null,
      webhook:
        record.webhook && typeof record.webhook === "object"
          ? record.webhook
          : null,
    };
  }

  return payload;
}

async function parsePayload(response: Response) {
  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    return response.json().catch(() => null);
  }

  return response.text().catch(() => null);
}

function extractErrorMessage(payload: unknown, fallback: string) {
  if (
    payload &&
    typeof payload === "object" &&
    "details" in payload
  ) {
    const details = payload.details;

    if (details && typeof details === "object" && !Array.isArray(details)) {
      const detailEntries = Object.entries(details)
        .filter(([, value]) => typeof value === "string" && value.trim().length > 0)
        .map(([key, value]) => `${key}: ${String(value).trim()}`);

      if (detailEntries.length > 0) {
        return detailEntries.join(" ");
      }
    }

    if (Array.isArray(details)) {
      const detailMessages = details
        .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
        .map((value) => value.trim());

      if (detailMessages.length > 0) {
        return detailMessages.join(" ");
      }
    }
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

  if (
    payload &&
    typeof payload === "object" &&
    "error" in payload &&
    typeof payload.error === "string" &&
    payload.error.trim().length > 0
  ) {
    return payload.error.trim();
  }

  if (typeof payload === "string" && payload.trim().length > 0) {
    return payload.trim();
  }

  return fallback;
}

function normalizeProjectNameKey(value: string | null | undefined) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

function normalizeRepositoryKey(value: string | null | undefined) {
  return normalizeProjectNameKey(value).replace(/\/+$/, "").replace(/\.git$/, "");
}

async function findDuplicateMicroserviceProject(
  keycloakAccessToken: string,
  backendUserId: string,
  projectName: string,
  currentProjectId?: string | null,
) {
  const normalizedProjectName = normalizeProjectNameKey(projectName);
  if (!normalizedProjectName) {
    return null;
  }

  try {
    const response = await fetch(
      `${getBackendApiBaseUrl()}/api/v1/projects/live?userId=${encodeURIComponent(backendUserId)}`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${keycloakAccessToken}`,
        },
        cache: "no-store",
      },
    );

    const payload = await parsePayload(response);
    if (!response.ok || !Array.isArray(payload)) {
      return null;
    }

    return payload.find((item): item is BackendLiveProjectListItem => {
      if (!item || typeof item !== "object") {
        return false;
      }

      const kind = normalizeProjectNameKey(item.kind);
      const architectureType = normalizeProjectNameKey(item.architectureType);
      if (kind !== "microservices" && architectureType !== "microservices") {
        return false;
      }

      const id = typeof item.id === "string" ? item.id.trim() : "";
      if (currentProjectId && id === currentProjectId.trim()) {
        return false;
      }

      const existingName = normalizeProjectNameKey(
        typeof item.name === "string" && item.name.trim().length > 0
          ? item.name
          : item.projectName,
      );

      return existingName === normalizedProjectName;
    });
  } catch {
    return null;
  }
}

async function resolveBackendUserId(keycloakAccessToken: string) {
  try {
    const response = await fetch(
      `${getBackendApiBaseUrl()}/api/v1/profile/me`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${keycloakAccessToken}`,
        },
        cache: "no-store",
      },
    );

    const payload = (await parsePayload(
      response,
    )) as BackendProfilePayload | null;
    const userId =
      payload?.userId && typeof payload.userId === "string"
        ? payload.userId.trim()
        : "";

    return response.ok && userId ? userId : null;
  } catch {
    return null;
  }
}

function normalizeServicePayloads(payload: CanvasDeployPayload) {
  return payload.services.map((service) => {
    const serviceType = service.serviceType.trim() || "internal";
    const normalizedServiceType = serviceType.toLowerCase();
    const normalizedFramework = service.framework.trim().toLowerCase();
    const defaultPublic =
      normalizedServiceType === "gateway" ||
      normalizedServiceType === "frontend" ||
      normalizedFramework === "nextjs";
    const exposePublic = defaultPublic || Boolean(service.exposePublic);

    return {
      name: service.name.trim(),
      repoProvider: service.repoProvider?.trim() || "github",
      repoUrl: service.repoUrl.trim(),
      repoFullName: service.repoFullName.trim(),
      serviceModule: service.serviceModule?.trim() || undefined,
      path: service.path?.trim() || undefined,
      manifest: service.manifest?.trim() || undefined,
      branch: service.branch.trim() || payload.branch.trim() || "main",
      appPort: service.appPort,
      serviceType,
      framework: service.framework.trim(),
      exposePublic,
      primaryPublic: exposePublic && Boolean(service.primaryPublic),
      repoCredentialsId: service.repoCredentialsId?.trim() || undefined,
      canvasPositionX:
        typeof service.canvasPositionX === "number" && Number.isFinite(service.canvasPositionX)
          ? service.canvasPositionX
          : undefined,
      canvasPositionY:
        typeof service.canvasPositionY === "number" && Number.isFinite(service.canvasPositionY)
          ? service.canvasPositionY
          : undefined,
      env: service.env
        .filter((entry) => entry.name.trim().length > 0)
        .map((entry) => ({
          name: entry.name.trim(),
          value: entry.value,
          secret: Boolean(entry.secret),
        })),
      relationships: service.relationships
        .filter(
          (entry) =>
            entry.name.trim().length > 0 && entry.value.trim().length > 0,
        )
        .map((entry) => ({
          name: entry.name.trim(),
          value: entry.value.trim(),
        })),
      dependsOn: service.dependsOn
        .map((entry) => entry.trim())
        .filter((entry) => entry.length > 0),
    };
  });
}

function normalizeCreatePayload(
  payload: CanvasDeployPayload,
  backendUserId: string,
) {
  const targetClusterId = payload.targetClusterId?.trim() || undefined;
  return {
    userId: backendUserId,
    projectName: payload.projectName.trim(),
    branch: payload.branch.trim() || "main",
    ...(targetClusterId ? { targetClusterId } : {}),
    enableCodeQualityScan: Boolean(payload.enableCodeQualityScan),
    enableSecurityReport: payload.enableSecurityReport ?? true,
    services: normalizeServicePayloads(payload),
  };
}

function normalizeUpdatePayload(payload: CanvasDeployPayload) {
  const targetClusterId = payload.targetClusterId?.trim() || undefined;
  return {
    branch: payload.branch.trim() || "main",
    ...(targetClusterId ? { targetClusterId } : {}),
    enableCodeQualityScan: Boolean(payload.enableCodeQualityScan),
    enableSecurityReport: payload.enableSecurityReport ?? true,
    services: normalizeServicePayloads(payload),
  };
}

async function resolveKeycloakUserId(sessionUserId: string) {
  try {
    const auth = getAuth();
    const authContext = await auth.$context;
    const accounts =
      await authContext.internalAdapter.findAccounts(sessionUserId);
    const keycloakAccount = accounts.find(
      (account) =>
        account.providerId === "keycloak" &&
        typeof account.accountId === "string" &&
        account.accountId.trim().length > 0,
    );

    return keycloakAccount?.accountId?.trim() || null;
  } catch {
    return null;
  }
}

async function triggerBackendOnboarding(keycloakUserId: string) {
  try {
    const response = await fetch(
      `${getBackendApiBaseUrl()}/api/v1/auth/keycloak/users/${encodeURIComponent(keycloakUserId)}/verify-email`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
        },
        cache: "no-store",
      },
    );

    return response.ok;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  const trustedRequestError = requireTrustedMutationRequest(request);
  if (trustedRequestError) {
    return trustedRequestError;
  }

  const payload = (await request
    .json()
    .catch(() => null)) as CanvasDeployPayload | null;

  if (!payload) {
    return NextResponse.json(
      {
        message: "A deployment payload is required.",
      },
      { status: 400 },
    );
  }

  if (
    payload.services.some(
      (service) =>
        (service.repoProvider || "").trim().toLowerCase() === "upload" &&
        service.repoUrl.trim().startsWith("local://"),
    )
  ) {
    return NextResponse.json(
      {
        message:
          "This uploaded source was scanned locally, but uploaded-source deployment is not available in the current environment yet. Enable durable object storage for uploaded source archives, then scan again and redeploy.",
      },
      { status: 400 },
    );
  }

  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({
    headers: requestHeaders,
  });

  if (!session?.user?.id) {
    return NextResponse.json(
      {
        message: "You need an active authenticated session before deploying.",
      },
      { status: 401 },
    );
  }

  const keycloakBearerToken = await resolveFreshKeycloakBearerToken(
    requestHeaders,
    session.user.id,
  );
  if (!keycloakBearerToken) {
    return NextResponse.json(
      {
        message: "A Keycloak access token is required before deploying.",
      },
      { status: 401 },
    );
  }

  const backendUserId = await resolveBackendUserId(keycloakBearerToken);
  if (!backendUserId) {
    return NextResponse.json(
      {
        message:
          "Could not resolve the backend user profile for this session. Refresh your session and try deploying again.",
      },
      { status: 401 },
    );
  }

  const normalizedCreatePayload = normalizeCreatePayload(payload, backendUserId);
  const normalizedUpdatePayload = normalizeUpdatePayload(payload);
  let effectiveProjectId = payload.projectId?.trim() || null;
  const requestedProjectName = payload.projectName?.trim() || "";

  try {
    if (!effectiveProjectId) {
      const duplicateProject = await findDuplicateMicroserviceProject(
        keycloakBearerToken,
        backendUserId,
        requestedProjectName,
      );

      if (duplicateProject) {
        const existingStatus = (duplicateProject.status ?? "").trim().toUpperCase();
        const existingId = typeof duplicateProject.id === "string" ? duplicateProject.id.trim() : "";
        // Trying again is only for the same app. Another one with this name would replace it.
        const existingRepository = normalizeRepositoryKey(duplicateProject.repoUrl);
        const isSameApp =
          !existingRepository ||
          payload.services.some(
            (service) => normalizeRepositoryKey(service.repoUrl) === existingRepository,
          );
        const canRetryExisting =
          isSameApp &&
          existingId.length > 0 &&
          (existingStatus === "" ||
            existingStatus === "INITIALIZING" ||
            existingStatus === "FAILED" ||
            existingStatus === "PENDING" ||
            existingStatus === "ERROR");

        if (canRetryExisting) {
          effectiveProjectId = existingId;
        } else {
          return NextResponse.json(
            {
              message:
                "This microservice project name already exists. Open the existing project or choose a different name.",
            },
            { status: 409 },
          );
        }
      }
    }

    const sendDeployRequest = () =>
      fetch(
        effectiveProjectId
          ? `${getBackendApiBaseUrl()}/api/v1/projects/microservices/${encodeURIComponent(effectiveProjectId)}/canvas`
          : `${getBackendApiBaseUrl()}/api/v1/projects/microservices`,
        {
          method: effectiveProjectId ? "PUT" : "POST",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${keycloakBearerToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(
            effectiveProjectId ? normalizedUpdatePayload : normalizedCreatePayload,
          ),
          cache: "no-store",
        },
      );

    let backendResponse = await sendDeployRequest();
    let backendPayload = await parsePayload(backendResponse);

    const backendMessage = extractErrorMessage(
      backendPayload,
      "The backend rejected the microservice deployment request.",
    );

    if (
      backendResponse.status === 409 &&
      /workspace not found|complete onboarding first/i.test(backendMessage)
    ) {
      const keycloakUserId = await resolveKeycloakUserId(session.user.id);
      if (keycloakUserId) {
        const onboardTriggered = await triggerBackendOnboarding(keycloakUserId);
        if (onboardTriggered) {
          backendResponse = await sendDeployRequest();
          backendPayload = await parsePayload(backendResponse);
        }
      }
    }

    if (!backendResponse.ok) {
      const finalMessage = extractErrorMessage(
        backendPayload,
        "The backend rejected the microservice deployment request.",
      );
      const responseStatus = backendResponse.status;

      return NextResponse.json(
        {
          message:
            backendResponse.status === 409 &&
            /workspace not found|complete onboarding first/i.test(finalMessage)
              ? "Your backend workspace is not ready yet. Finish onboarding from the dashboard once, then try the deployment again."
              : finalMessage,
        },
        {
          status: responseStatus,
        },
      );
    }

    return NextResponse.json(normalizeBackendDeployResponse(backendPayload), {
      status: backendResponse.status,
    });
  } catch {
    return NextResponse.json(
      {
        message: "Could not reach the backend deployment endpoint.",
      },
      {
        status: 502,
      },
    );
  }
}
