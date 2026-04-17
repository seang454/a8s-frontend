import { NextResponse } from "next/server";
import { isSameAppOrigin } from "@/lib/app-url";

function parseHeaderUrl(value: string | null) {
  if (!value) {
    return null;
  }

  try {
    return new URL(value);
  } catch {
    return null;
  }
}

function createCrossOriginResponse() {
  return NextResponse.json(
    {
      message: "Cross-origin requests are not allowed for this endpoint.",
    },
    { status: 403 },
  );
}

export function requireTrustedMutationRequest(request: Request) {
  const secFetchSite = request.headers.get("sec-fetch-site")?.trim().toLowerCase();

  if (
    secFetchSite
    && secFetchSite !== "same-origin"
    && secFetchSite !== "none"
  ) {
    return createCrossOriginResponse();
  }

  const originUrl = parseHeaderUrl(request.headers.get("origin"));
  if (originUrl && !isSameAppOrigin(request, originUrl)) {
    return createCrossOriginResponse();
  }

  if (!originUrl) {
    const refererUrl = parseHeaderUrl(request.headers.get("referer"));

    if (refererUrl && !isSameAppOrigin(request, refererUrl)) {
      return createCrossOriginResponse();
    }
  }

  return null;
}
