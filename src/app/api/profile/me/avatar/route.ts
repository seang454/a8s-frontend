import { NextResponse } from "next/server";
import { resolveFreshOAuthAccessToken } from "@/lib/auth";
import {
  callBackendProfileAvatarDelete,
  callBackendProfileAvatarGet,
  callBackendProfileAvatarUpload,
} from "@/lib/profile-api";

type BackendAvatarResponse = {
  hasAvatar?: boolean | null;
  avatarVersion?: string | null;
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

async function requireKeycloakAccessToken(headers: Headers) {
  const keycloakTokenResult = await resolveFreshOAuthAccessToken(headers, "keycloak");

  if (!keycloakTokenResult.accessToken) {
    return null;
  }

  return keycloakTokenResult.accessToken;
}

export async function GET(request: Request) {
  try {
    const keycloakAccessToken = await requireKeycloakAccessToken(request.headers);

    if (!keycloakAccessToken) {
      return createUnauthorizedResponse("A Keycloak access token is not available for this session.");
    }

    const backendResponse = await callBackendProfileAvatarGet(keycloakAccessToken);
    const buffer = await backendResponse.arrayBuffer();
    const nextResponse = new NextResponse(buffer, {
      status: backendResponse.status,
    });

    const contentType = backendResponse.headers.get("content-type");
    const cacheControl = backendResponse.headers.get("cache-control");
    const contentLength = backendResponse.headers.get("content-length");

    if (contentType) {
      nextResponse.headers.set("content-type", contentType);
    }
    if (cacheControl) {
      nextResponse.headers.set("cache-control", cacheControl);
    }
    if (contentLength) {
      nextResponse.headers.set("content-length", contentLength);
    }

    return nextResponse;
  } catch {
    return NextResponse.json(
      {
        message: "Failed to load the avatar image.",
      },
      { status: 502 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const keycloakAccessToken = await requireKeycloakAccessToken(request.headers);

    if (!keycloakAccessToken) {
      return createUnauthorizedResponse("A Keycloak access token is not available for this session.");
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        {
          message: "Choose an image file to upload.",
        },
        { status: 400 },
      );
    }

    const backendResult = await callBackendProfileAvatarUpload(keycloakAccessToken, file);
    if (!backendResult.response.ok || !backendResult.payload) {
      return NextResponse.json(
        {
          message: backendResult.message,
        },
        { status: backendResult.response.status },
      );
    }

    const payload = backendResult.payload as BackendAvatarResponse;

    return NextResponse.json({
      hasAvatar: Boolean(payload.hasAvatar),
      avatarVersion: payload.avatarVersion?.trim() || null,
      image: createImageUrl(payload.avatarVersion, payload.hasAvatar),
    });
  } catch {
    return NextResponse.json(
      {
        message: "Failed to upload the avatar image.",
      },
      { status: 502 },
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const keycloakAccessToken = await requireKeycloakAccessToken(request.headers);

    if (!keycloakAccessToken) {
      return createUnauthorizedResponse("A Keycloak access token is not available for this session.");
    }

    const backendResult = await callBackendProfileAvatarDelete(keycloakAccessToken);
    if (!backendResult.response.ok) {
      return NextResponse.json(
        {
          message: backendResult.message,
        },
        { status: backendResult.response.status },
      );
    }

    return new NextResponse(null, { status: 204 });
  } catch {
    return NextResponse.json(
      {
        message: "Failed to delete the avatar image.",
      },
      { status: 502 },
    );
  }
}
