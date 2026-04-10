import type {
  AccountLifecycleStatus,
  ProfileAvatarResponse,
  ProfileLocaleState,
  ProfilePersonalState,
  ProfileProvider,
  ProfileSnapshot,
} from "@/types/profile";

type ClientProfileResult<TData> = {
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

function normalizeProfileClientMessage(message: string | null) {
  if (!message) {
    return message;
  }

  if (/A Keycloak access token is not available for this session\./i.test(message)) {
    return "Your profile session expired. Sign in again to continue editing your profile.";
  }

  return message;
}

async function createClientResult<TData>(
  response: Response,
  fallbackMessage: string,
): Promise<ClientProfileResult<TData>> {
  const payload = await parseClientPayload(response);

  return {
    ok: response.ok,
    data: response.ok ? payload as TData : null,
    status: response.status,
    message: response.ok
      ? null
      : normalizeProfileClientMessage(
        extractClientMessage(payload, fallbackMessage),
      ),
  };
}

export async function fetchCurrentProfile() {
  const response = await fetch("/api/profile/me", {
    method: "GET",
    cache: "no-store",
  });

  return createClientResult<ProfileSnapshot>(
    response,
    "Failed to load the current profile.",
  );
}

export async function updateCurrentProfile(
  personal: ProfilePersonalState,
  locale: ProfileLocaleState,
) {
  const response = await fetch("/api/profile/me", {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      personal,
      locale,
    }),
  });

  return createClientResult<ProfileSnapshot>(
    response,
    "Failed to save the current profile.",
  );
}

export async function uploadCurrentAvatar(file: File) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch("/api/profile/me/avatar", {
    method: "POST",
    body: formData,
  });

  return createClientResult<ProfileAvatarResponse>(
    response,
    "Failed to upload the avatar image.",
  );
}

export async function deleteCurrentAvatar() {
  const response = await fetch("/api/profile/me/avatar", {
    method: "DELETE",
  });

  if (response.status === 204) {
    return {
      ok: true,
      data: null,
      status: response.status,
      message: null,
    } satisfies ClientProfileResult<null>;
  }

  return createClientResult<null>(
    response,
    "Failed to delete the avatar image.",
  );
}

export async function beginCurrentProfileProviderLink(provider: ProfileProvider) {
  const response = await fetch(`/api/git-integrations/${provider}`, {
    method: "POST",
    cache: "no-store",
  });

  return createClientResult<{ url?: string | null }>(
    response,
    `Failed to connect ${provider === "gitlab" ? "GitLab" : "GitHub"}.`,
  );
}

export async function disconnectCurrentProfileProvider(provider: ProfileProvider) {
  const response = await fetch(`/api/git-integrations/${provider}`, {
    method: "DELETE",
    cache: "no-store",
  });

  return createClientResult<null>(
    response,
    `Failed to disconnect ${provider === "gitlab" ? "GitLab" : "GitHub"}.`,
  );
}

export async function deactivateCurrentProfileAccount() {
  const response = await fetch("/api/profile/deactivate-account", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    cache: "no-store",
  });

  return createClientResult<AccountLifecycleStatus & { success?: boolean }>(
    response,
    "Failed to deactivate the current account.",
  );
}

export async function reactivateCurrentProfileAccount() {
  const response = await fetch("/api/profile/reactivate-account", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    cache: "no-store",
  });

  return createClientResult<AccountLifecycleStatus & { success?: boolean }>(
    response,
    "Failed to recover the current account.",
  );
}

export const deleteCurrentProfileAccount = deactivateCurrentProfileAccount;
