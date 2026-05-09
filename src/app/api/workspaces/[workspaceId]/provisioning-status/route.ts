import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import { getAuth, resolveFreshKeycloakBearerToken } from "@/lib/auth";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ workspaceId: string }> }
) {
  const { workspaceId } = await params;
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({
    headers: requestHeaders,
  });

  if (!session?.user?.id) {
    return NextResponse.json(
      { message: "Unauthorized" },
      { status: 401 }
    );
  }

  const keycloakAccessToken = await resolveFreshKeycloakBearerToken(
    requestHeaders,
    session.user.id
  );

  if (!keycloakAccessToken) {
    return NextResponse.json(
      { message: "Unauthorized: Missing Keycloak token" },
      { status: 401 }
    );
  }

  const backendUrl = `${getBackendApiBaseUrl()}/api/v1/workspaces/${workspaceId}/provisioning-status`;

  try {
    const backendResponse = await fetch(backendUrl, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${keycloakAccessToken}`,
      },
      cache: "no-store",
    });

    if (!backendResponse.ok) {
      const errorText = await backendResponse.text().catch(() => "Unknown error");
      return NextResponse.json(
        { message: `Backend error: ${errorText}` },
        { status: backendResponse.status }
      );
    }

    const payload = await backendResponse.json();
    return NextResponse.json(payload);
  } catch (error) {
    console.error("Failed to proxy provisioning status request:", error);
    return NextResponse.json(
      { message: "Failed to connect to backend" },
      { status: 502 }
    );
  }
}
