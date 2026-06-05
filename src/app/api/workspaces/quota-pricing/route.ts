import { NextRequest, NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import { resolveBackendUserSession } from "@/lib/live-project-route";

export async function GET(req: NextRequest) {
  try {
    const backendUserSession = await resolveBackendUserSession(req.headers);
    if (!backendUserSession.ok) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { keycloakAccessToken } = backendUserSession.data;

    const response = await fetch(
      `${getBackendApiBaseUrl()}/api/v1/workspaces/quota-pricing`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${keycloakAccessToken}`,
        },
      },
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Backend error fetching quota pricing:", errorText);
      return NextResponse.json(
        { error: "Failed to fetch pricing" },
        { status: response.status },
      );
    }

    const data = await response.json();
    return NextResponse.json(data, { status: 200 });
  } catch (error: unknown) {
    console.error("Error handling quota pricing request:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
