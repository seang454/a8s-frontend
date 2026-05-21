import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import {
  extractBackendErrorMessage,
  parseBackendPayload,
  resolveBackendUserSession,
} from "@/lib/live-project-route";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ scanId: string }> },
) {
  try {
    const { scanId } = await params;
    const requestHeaders = await headers();
    const backendUserSession = await resolveBackendUserSession(requestHeaders);

    if (!backendUserSession.ok) {
      return backendUserSession.response;
    }

    const backendResponse = await fetch(
      `${getBackendApiBaseUrl()}/api/v1/image-scanner/scans/${encodeURIComponent(scanId)}/report`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${backendUserSession.data.keycloakAccessToken}`,
        },
        cache: "no-store",
      },
    );

    if (!backendResponse.ok) {
      const backendPayload = await parseBackendPayload(backendResponse);
      return NextResponse.json(
        {
          message: extractBackendErrorMessage(
            backendPayload,
            "Could not download this scan report.",
          ),
        },
        { status: backendResponse.status },
      );
    }

    const reportJson = await backendResponse.text();
    return new NextResponse(reportJson, {
      status: backendResponse.status,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition":
          backendResponse.headers.get("content-disposition")
          || `attachment; filename="trivy-report-${scanId}.json"`,
      },
    });
  } catch (error) {
    console.error("[image-scanner/scans/:scanId/report] route failure", error);
    return NextResponse.json(
      { message: "Could not download this scan report right now." },
      { status: 502 },
    );
  }
}
