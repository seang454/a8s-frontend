import { NextRequest, NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import { resolveBackendUserSession } from "@/lib/live-project-route";

export async function POST(req: NextRequest) {
  try {
    const backendUserSession = await resolveBackendUserSession(req.headers);
    if (!backendUserSession.ok) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { keycloakAccessToken } = backendUserSession.data;
    const body = await req.json();

    const response = await fetch(
      `${getBackendApiBaseUrl()}/api/v1/workspaces/quota-requests`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${keycloakAccessToken}`,
        },
        body: JSON.stringify(body),
      },
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Backend error submitting quota request:", errorText);
      return NextResponse.json(
        { error: "Failed to submit request" },
        { status: response.status },
      );
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error: unknown) {
    console.error("Error handling quota request submission:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
