import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import { getAuth, resolveFreshKeycloakBearerToken } from "@/lib/auth";
import { detectMicroservicesFromGitTree } from "@/lib/github-microservice-detector";
import { requireTrustedMutationRequest } from "@/lib/request-origin";
import { readZipFileTree } from "@/lib/zip-tree-reader";
import type { CanvasImportResponse } from "@/types/project-canvas";

type ImportErrorCode =
  | "AUTH_SESSION_REQUIRED"
  | "KEYCLOAK_TOKEN_REQUIRED";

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

export async function POST(request: Request) {
  const trustedRequestError = requireTrustedMutationRequest(request);
  if (trustedRequestError) {
    return trustedRequestError;
  }

  const session = await getAuth().api.getSession({
    headers: request.headers,
  });

  if (!session?.user?.id) {
    return NextResponse.json(
      {
        code: "AUTH_SESSION_REQUIRED" satisfies ImportErrorCode,
        message: "You need an active authenticated session before scanning local source files.",
      },
      { status: 401 },
    );
  }

  const keycloakBearerToken = await resolveFreshKeycloakBearerToken(
    request.headers,
    session.user.id,
  );
  if (!keycloakBearerToken) {
    return NextResponse.json(
      {
        code: "KEYCLOAK_TOKEN_REQUIRED" satisfies ImportErrorCode,
        message: "A Keycloak access token is required before scanning local source files.",
      },
      { status: 401 },
    );
  }

  const formData = await request.formData().catch(() => null);
  const archive = formData?.get("archive");
  const rawSourceName = formData?.get("sourceName");

  if (!(archive instanceof File)) {
    return NextResponse.json(
      {
        message: "Please upload a .zip archive before scanning.",
      },
      { status: 400 },
    );
  }

  const sourceName =
    (typeof rawSourceName === "string" && rawSourceName.trim())
    || archive.name.replace(/\.zip$/i, "")
    || "local-source";

  // 1. Try backend upload detector if available
  try {
    const forwardForm = new FormData();
    forwardForm.set("sourceName", sourceName);
    forwardForm.set("archive", archive, archive.name);

    const backendResponse = await fetch(
      `${getBackendApiBaseUrl()}/api/v1/projects/microservices/detect/upload`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${keycloakBearerToken}`,
        },
        body: forwardForm,
        cache: "no-store",
      },
    );

    if (backendResponse.ok) {
      const backendPayload = await parsePayload(backendResponse);
      return NextResponse.json(backendPayload as CanvasImportResponse, {
        status: backendResponse.status,
      });
    }

    if (
      backendResponse.status !== 404
      && backendResponse.status !== 405
      && backendResponse.status !== 501
      && backendResponse.status !== 502
      && backendResponse.status !== 503
    ) {
      const backendPayload = await parsePayload(backendResponse);
      return NextResponse.json(
        {
          message: extractErrorMessage(
            backendPayload,
            "The backend could not scan this local source upload.",
          ),
        },
        { status: backendResponse.status },
      );
    }
  } catch {
    // Fall back to built-in ZIP tree scanner below
  }

  // 2. Built-in ZIP Central Directory Reader + Smart Microservice Detector
  try {
    const arrayBuffer = await archive.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const tree = readZipFileTree(buffer);

    const rawRootPath = formData?.get("rootPath");
    const rootPath = typeof rawRootPath === "string" ? rawRootPath : undefined;
    const repoFullName = `local/${sourceName}`;
    const detectedServices = detectMicroservicesFromGitTree({
      repoFullName,
      repoName: sourceName,
      repoHtmlUrl: `local://${sourceName}`,
      branch: "local",
      rootPath,
      tree,
    }).map((service) => ({
      ...service,
      repoProvider: "local",
    }));

    const responsePayload: CanvasImportResponse = {
      repository: {
        provider: "local",
        fullName: repoFullName,
        htmlUrl: `local://${sourceName}`,
        defaultBranch: "local",
        visibility: "private",
      },
      services: detectedServices,
    };

    return NextResponse.json(responsePayload, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      {
        message:
          error instanceof Error
            ? error.message
            : "Could not inspect the uploaded ZIP archive.",
      },
      { status: 400 },
    );
  }
}
