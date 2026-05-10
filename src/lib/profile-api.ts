import { getBackendApiBaseUrl } from "@/lib/backend-api-env";

type BackendCallResult<TPayload> = {
  response: Response;
  payload: TPayload | null;
  message: string;
};

function buildBackendProfileUrl(suffix = "") {
  return `${getBackendApiBaseUrl()}/api/v1/profile/me${suffix}`;
}

async function parseProfilePayload(response: Response) {
  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    return response.json().catch(() => null);
  }

  return response.text().catch(() => null);
}

function extractProfileErrorMessage(payload: unknown, fallback: string) {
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

async function createBackendCallResult<TPayload>(
  response: Response,
  fallbackMessage: string,
): Promise<BackendCallResult<TPayload>> {
  const payload = await parseProfilePayload(response) as TPayload | null;

  return {
    response,
    payload,
    message: extractProfileErrorMessage(payload, fallbackMessage),
  };
}

export async function callBackendProfileGet(
  keycloakAccessToken: string,
) {
  const response = await fetch(buildBackendProfileUrl(), {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${keycloakAccessToken}`,
    },
    cache: "no-store",
  });

  return createBackendCallResult(response, "Failed to load the current profile.");
}

export async function callBackendProfilePatch<TPayload>(
  keycloakAccessToken: string,
  body: TPayload,
) {
  const response = await fetch(buildBackendProfileUrl(), {
    method: "PATCH",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${keycloakAccessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });

  return createBackendCallResult(response, "Failed to save the current profile.");
}

export async function callBackendProfileAvatarUpload(
  keycloakAccessToken: string,
  file: File,
) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(buildBackendProfileUrl("/avatar"), {
    method: "POST",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${keycloakAccessToken}`,
    },
    body: formData,
    cache: "no-store",
  });

  return createBackendCallResult(response, "Failed to upload the avatar image.");
}

export async function callBackendProfileAvatarDelete(
  keycloakAccessToken: string,
) {
  const response = await fetch(buildBackendProfileUrl("/avatar"), {
    method: "DELETE",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${keycloakAccessToken}`,
    },
    cache: "no-store",
  });

  return createBackendCallResult(response, "Failed to delete the avatar image.");
}

export async function callBackendProfileAvatarGet(
  keycloakAccessToken: string,
) {
  return fetch(buildBackendProfileUrl("/avatar"), {
    method: "GET",
    headers: {
      Authorization: `Bearer ${keycloakAccessToken}`,
    },
    cache: "no-store",
  });
}

export async function callBackendProfileDelete(
  keycloakAccessToken: string,
) {
  return callBackendProfileDeactivate(keycloakAccessToken);
}

export async function callBackendProfileAccountStatus(
  keycloakAccessToken: string,
  options?: {
    signal?: AbortSignal;
  },
) {
  const response = await fetch(buildBackendProfileUrl("/account-status"), {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${keycloakAccessToken}`,
    },
    cache: "no-store",
    signal: options?.signal,
  });

  return createBackendCallResult(
    response,
    "Failed to load the current account status.",
  );
}

export async function callBackendProfileDeactivate(
  keycloakAccessToken: string,
) {
  const response = await fetch(buildBackendProfileUrl("/deactivate"), {
    method: "POST",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${keycloakAccessToken}`,
    },
    cache: "no-store",
  });

  return createBackendCallResult(
    response,
    "Failed to deactivate the current account.",
  );
}

export async function callBackendProfileReactivate(
  keycloakAccessToken: string,
) {
  const response = await fetch(buildBackendProfileUrl("/reactivate"), {
    method: "POST",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${keycloakAccessToken}`,
    },
    cache: "no-store",
  });

  return createBackendCallResult(
    response,
    "Failed to recover the current account.",
  );
}

export async function callBackendLegacyProfileDelete(
  keycloakAccessToken: string,
) {
  const response = await fetch(buildBackendProfileUrl("/delete"), {
    method: "POST",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${keycloakAccessToken}`,
    },
    cache: "no-store",
  });

  return createBackendCallResult(response, "Failed to deactivate the current account.");
}
