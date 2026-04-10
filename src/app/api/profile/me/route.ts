import { NextResponse } from "next/server";
import { resolveFreshOAuthAccessToken } from "@/lib/auth";
import {
  callBackendProfileGet,
  callBackendProfilePatch,
} from "@/lib/profile-api";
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

function createUnauthorizedResponse(message: string) {
  return NextResponse.json(
    {
      message,
    },
    { status: 401 },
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

async function requireKeycloakAccessToken(headers: Headers) {
  const keycloakTokenResult = await resolveFreshOAuthAccessToken(headers, "keycloak");

  if (!keycloakTokenResult.accessToken) {
    return null;
  }

  return keycloakTokenResult.accessToken;
}

export async function GET(request: Request) {
  const keycloakAccessToken = await requireKeycloakAccessToken(request.headers);

  if (!keycloakAccessToken) {
    return createUnauthorizedResponse("A Keycloak access token is not available for this session.");
  }

  const backendResult = await callBackendProfileGet(keycloakAccessToken);
  if (!backendResult.response.ok || !backendResult.payload) {
    return NextResponse.json(
      {
        message: backendResult.message,
      },
      { status: backendResult.response.status },
    );
  }

  return NextResponse.json(
    mapBackendProfileToSnapshot(backendResult.payload as BackendProfileResponse),
  );
}

export async function PATCH(request: Request) {
  const keycloakAccessToken = await requireKeycloakAccessToken(request.headers);

  if (!keycloakAccessToken) {
    return createUnauthorizedResponse("A Keycloak access token is not available for this session.");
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

  const backendResult = await callBackendProfilePatch(keycloakAccessToken, body);
  if (!backendResult.response.ok || !backendResult.payload) {
    return NextResponse.json(
      {
        message: backendResult.message,
      },
      { status: backendResult.response.status },
    );
  }

  return NextResponse.json(
    mapBackendProfileToSnapshot(backendResult.payload as BackendProfileResponse),
  );
}
