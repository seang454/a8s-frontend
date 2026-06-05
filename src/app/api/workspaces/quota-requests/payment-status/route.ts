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
    const { searchParams } = new URL(req.url);
    const md5 = searchParams.get("md5");
    
    if (!md5) {
      return NextResponse.json({ error: "Missing md5 parameter" }, { status: 400 });
    }

    const response = await fetch(
      `${getBackendApiBaseUrl()}/api/v1/workspaces/quota-requests/payment-status?md5=${md5}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${keycloakAccessToken}`,
        },
      },
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Backend error checking payment status:", errorText);
      return NextResponse.json(
        { error: "Failed to check status" },
        { status: response.status },
      );
    }

    const data = await response.json();
    return NextResponse.json(data, { status: 200 });
  } catch (error: unknown) {
    console.error("Error checking payment status:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
