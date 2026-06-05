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

    let bodyToForward: FormData | string;
    const headers: Record<string, string> = {
      Authorization: `Bearer ${keycloakAccessToken}`,
    };

    const contentType = req.headers.get("content-type") || "";
    if (contentType.includes("multipart/form-data")) {
      bodyToForward = await req.formData();
    } else {
      headers["Content-Type"] = "application/json";
      const jsonBody = await req.json();
      bodyToForward = JSON.stringify(jsonBody);
    }

    const response = await fetch(
      `${getBackendApiBaseUrl()}/api/v1/workspaces/quota-requests`,
      {
        method: "POST",
        headers,
        body: bodyToForward,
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

    const data = await response.json();
    return NextResponse.json(data, { status: 200 });
  } catch (error: unknown) {
    console.error("Error handling quota request submission:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
