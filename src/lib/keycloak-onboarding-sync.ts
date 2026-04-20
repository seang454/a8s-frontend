type BackendKeycloakOnboardingResult = {
  response: Response;
  payload: unknown;
  message: string;
};

type BackendKeycloakOnboardingMethod = "GET" | "POST";

function buildKeycloakOnboardingProxyUrl(keycloakUserId: string) {
  const encodedKeycloakUserId = encodeURIComponent(keycloakUserId);
  const pathname = `/api/auth/keycloak/users/${encodedKeycloakUserId}/verify-email`;

  if (typeof window !== "undefined") {
    return pathname;
  }

  const appBaseUrl = process.env.BETTER_AUTH_URL?.trim() || "http://localhost:3000";

  return new URL(pathname, appBaseUrl).toString();
}

export function extractKeycloakOnboardingErrorMessage(
  payload: unknown,
  fallback: string,
) {
  if (
    payload
    && typeof payload === "object"
    && "details" in payload
    && typeof payload.details === "string"
    && payload.details.trim().length > 0
  ) {
    return payload.details.trim();
  }

  if (
    payload
    && typeof payload === "object"
    && "message" in payload
    && typeof payload.message === "string"
    && payload.message.trim().length > 0
  ) {
    return payload.message.trim();
  }

  if (typeof payload === "string" && payload.trim().length > 0) {
    return payload.trim();
  }

  return fallback;
}

async function parseKeycloakOnboardingPayload(response: Response) {
  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    return response.json().catch(() => null);
  }

  return response.text().catch(() => null);
}

export async function callBackendKeycloakOnboarding(
  keycloakUserId: string,
  method: BackendKeycloakOnboardingMethod,
): Promise<BackendKeycloakOnboardingResult> {
  const response = await fetch(buildKeycloakOnboardingProxyUrl(keycloakUserId), {
    method,
    headers: {
      Accept: "application/json",
    },
    cache: "no-store",
  });
  const payload = await parseKeycloakOnboardingPayload(response);

  return {
    response,
    payload,
    message: extractKeycloakOnboardingErrorMessage(
      payload,
      method === "POST"
        ? "Failed to trigger backend onboarding."
        : "Failed to load backend onboarding status.",
    ),
  };
}

export type { BackendKeycloakOnboardingMethod, BackendKeycloakOnboardingResult };
