import { NextResponse } from "next/server";
import {
  getAuth,
  resolveFreshKeycloakBearerToken,
  resolveLinkedGitProvidersForSession,
} from "@/lib/auth";
import {
  callBackendProfileGet,
  callBackendProfileDelete,
  callBackendProfilePatch,
} from "@/lib/profile-api";
import { requireTrustedMutationRequest } from "@/lib/request-origin";
import type { ProfileSnapshot } from "@/types/profile";

type BackendProfileResponse = {
  userId?: string | null;
  hasAvatar?: boolean | null;
  avatarVersion?: string | null;
  createdAt?: string | null;
  linkedProviders?: unknown;
  personal?: {
    firstName?: string | null;
    lastName?: string | null;
    displayName?: string | null;
    email?: string | null;
    jobTitle?: string | null;
    department?: string | null;
    bio?: string | null;
  } | null;
  locale?: {
    city?: string | null;
    country?: string | null;
    timezone?: string | null;
    language?: string | null;
    dateFormat?: string | null;
  } | null;
};

type SessionUserShape = {
  id?: string | null;
  name?: string | null;
  email?: string | null;
  image?: string | null;
};

const profileSessionRequiredMessage = "Sign in again to open your profile.";
const profileEditSessionExpiredMessage = "Your profile session expired. Sign in again to continue editing your profile.";
const profileBackendUnavailableMessage =
  "Could not reach the backend profile service. Check BACKEND_API_BASE_URL/BACKEND_API_URL and backend status.";

function createUnauthorizedResponse(message: string) {
  return NextResponse.json(
    {
      message,
    },
    { status: 401 },
  );
}

function createBackendUnavailableResponse() {
  return NextResponse.json(
    {
      message: profileBackendUnavailableMessage,
    },
    { status: 502 },
  );
}

function createImageUrl(avatarVersion: string | null | undefined, hasAvatar: boolean | null | undefined) {
  if (!hasAvatar) {
    return null;
  }

  const url = new URL("/api/profile/me/avatar", "http://a8s.local");
  if (avatarVersion) {
    url.searchParams.set("v", avatarVersion);
  }
  return `${url.pathname}${url.search}`;
}

function mapBackendProfileToSnapshot(
  payload: BackendProfileResponse,
): ProfileSnapshot {
  const linkedProviders = Array.isArray(payload.linkedProviders)
    ? payload.linkedProviders
      .filter((provider): provider is "github" | "gitlab" => provider === "github" || provider === "gitlab")
    : [];

  return {
    userId: payload.userId?.trim() || "",
    image: createImageUrl(payload.avatarVersion, payload.hasAvatar),
    avatarVersion: payload.avatarVersion?.trim() || null,
    createdAt: payload.createdAt?.trim() || null,
    requiresReauth: false,
    linkedProviders,
    personal: {
      firstName: payload.personal?.firstName?.trim() || "",
      lastName: payload.personal?.lastName?.trim() || "",
      displayName: payload.personal?.displayName?.trim() || "",
      email: payload.personal?.email?.trim() || "",
      jobTitle: payload.personal?.jobTitle?.trim() || "",
      department: payload.personal?.department?.trim() || "",
      bio: payload.personal?.bio?.trim() || "",
    },
    locale: {
      city: payload.locale?.city?.trim() || "",
      country: payload.locale?.country?.trim() || "",
      timezone: payload.locale?.timezone?.trim() || "Asia/Phnom Penh",
      language: payload.locale?.language?.trim() === "Khmer" ? "Khmer" : "English",
      dateFormat: payload.locale?.dateFormat?.trim() || "DD/MM/YYYY",
    },
  };
}

function mergeLinkedProviders(
  snapshot: ProfileSnapshot,
  extraLinkedProviders: Array<"github" | "gitlab">,
) {
  return {
    ...snapshot,
    linkedProviders: [...new Set([
      ...snapshot.linkedProviders,
      ...extraLinkedProviders,
    ])].sort() as Array<"github" | "gitlab">,
  } satisfies ProfileSnapshot;
}

function mapSessionUserToSnapshot(
  user: SessionUserShape,
  linkedProviders: Array<"github" | "gitlab">,
  requiresReauth = true,
): ProfileSnapshot {
  const displayName = user.name?.trim()
    || user.email?.split("@")[0]?.trim()
    || "";

  return {
    userId: user.id?.trim() || "",
    image: user.image?.trim() || null,
    avatarVersion: null,
    createdAt: null,
    requiresReauth,
    linkedProviders,
    personal: {
      firstName: "",
      lastName: "",
      displayName,
      email: user.email?.trim() || "",
      jobTitle: "",
      department: "",
      bio: "",
    },
    locale: {
      city: "",
      country: "",
      timezone: "Asia/Phnom Penh",
      language: "English",
      dateFormat: "DD/MM/YYYY",
    },
  };
}

function applySessionAvatarFallback(
  snapshot: ProfileSnapshot,
  user: SessionUserShape | null | undefined,
) {
  const sessionImage = user?.image?.trim() || null;

  if (snapshot.image || !sessionImage) {
    return snapshot;
  }

  return {
    ...snapshot,
    image: sessionImage,
  } satisfies ProfileSnapshot;
}

async function requireKeycloakBearerToken(headers: Headers) {
  return resolveFreshKeycloakBearerToken(headers);
}

async function handleProfileDelete(request: Request) {
  const keycloakAccessToken = await requireKeycloakBearerToken(request.headers);

  if (!keycloakAccessToken) {
    return createUnauthorizedResponse(profileEditSessionExpiredMessage);
  }

  const auth = getAuth();
  const session = await auth.api.getSession({
    headers: request.headers,
  });

  if (!session?.user?.id) {
    return createUnauthorizedResponse("An authenticated session is required to deactivate this account.");
  }

  let backendResult;
  try {
    backendResult = await callBackendProfileDelete(keycloakAccessToken);
  } catch {
    return createBackendUnavailableResponse();
  }

  if (!backendResult.response.ok) {
    return NextResponse.json(
      {
        message: backendResult.message,
      },
      { status: backendResult.response.status },
    );
  }

  const authContext = await auth.$context;
  await authContext.internalAdapter.deleteSessions(session.user.id);

  const response = NextResponse.json({
    success: true,
    ...(backendResult.payload && typeof backendResult.payload === "object"
      ? backendResult.payload
      : {}),
  });

  for (const cookieName of [
    "better-auth.session_token",
    "better-auth.session_data",
    "better-auth.account_data",
    "better-auth.dont_remember",
    "__Secure-better-auth.session_token",
    "__Secure-better-auth.session_data",
    "__Secure-better-auth.account_data",
    "__Secure-better-auth.dont_remember",
    "__better-auth-cookie-store",
  ]) {
    response.cookies.set(cookieName, "", {
      expires: new Date(0),
      httpOnly: true,
      path: "/",
      sameSite: "lax",
    });
  }

  return response;
}

export async function GET(request: Request) {
  const auth = getAuth();
  const session = await auth.api.getSession({
    headers: request.headers,
  });
  const betterAuthLinkedProviders = await resolveLinkedGitProvidersForSession(
    request.headers,
  ).catch(() => []);
  const keycloakAccessToken = await requireKeycloakBearerToken(request.headers);

  if (!keycloakAccessToken) {
    if (!session?.user) {
      return createUnauthorizedResponse(profileSessionRequiredMessage);
    }

    return NextResponse.json(
      mapSessionUserToSnapshot(
        session.user as SessionUserShape,
        betterAuthLinkedProviders,
      ),
    );
  }

  let backendResult;
  try {
    backendResult = await callBackendProfileGet(keycloakAccessToken);
  } catch {
    if (session?.user) {
      return NextResponse.json(
        mapSessionUserToSnapshot(
          session.user as SessionUserShape,
          betterAuthLinkedProviders,
        ),
      );
    }

    return createBackendUnavailableResponse();
  }

  if (!backendResult.response.ok || !backendResult.payload) {
    if (backendResult.response.status === 404 && session?.user) {
      return NextResponse.json(
        mapSessionUserToSnapshot(
          session.user as SessionUserShape,
          betterAuthLinkedProviders,
        ),
      );
    }
    return NextResponse.json(
      {
        message: backendResult.message,
      },
      { status: backendResult.response.status },
    );
  }

  return NextResponse.json(
    applySessionAvatarFallback(
      mergeLinkedProviders(
        mapBackendProfileToSnapshot(backendResult.payload as BackendProfileResponse),
        betterAuthLinkedProviders,
      ),
      session?.user as SessionUserShape | undefined,
    ),
  );
}

export async function PATCH(request: Request) {
  const trustedRequestError = requireTrustedMutationRequest(request);
  if (trustedRequestError) {
    return trustedRequestError;
  }

  const auth = getAuth();
  const session = await auth.api.getSession({
    headers: request.headers,
  });

  const keycloakAccessToken = await requireKeycloakBearerToken(request.headers);

  if (!keycloakAccessToken) {
    return createUnauthorizedResponse(profileEditSessionExpiredMessage);
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json(
      {
        message: "A valid profile payload is required.",
      },
      { status: 400 },
    );
  }

  let backendResult;
  try {
    backendResult = await callBackendProfilePatch(keycloakAccessToken, body);
  } catch {
    return createBackendUnavailableResponse();
  }

  if (!backendResult.response.ok || !backendResult.payload) {
    return NextResponse.json(
      {
        message: backendResult.message,
      },
      { status: backendResult.response.status },
    );
  }

  const betterAuthLinkedProviders = await resolveLinkedGitProvidersForSession(
    request.headers,
  ).catch(() => []);

  return NextResponse.json(
    applySessionAvatarFallback(
      mergeLinkedProviders(
        mapBackendProfileToSnapshot(backendResult.payload as BackendProfileResponse),
        betterAuthLinkedProviders,
      ),
      session?.user as SessionUserShape | undefined,
    ),
  );
}

export async function DELETE(request: Request) {
  const trustedRequestError = requireTrustedMutationRequest(request);
  if (trustedRequestError) {
    return trustedRequestError;
  }

  return handleProfileDelete(request);
}

export async function POST(request: Request) {
  const trustedRequestError = requireTrustedMutationRequest(request);
  if (trustedRequestError) {
    return trustedRequestError;
  }

  return handleProfileDelete(request);
}
