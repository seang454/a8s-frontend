import { NextResponse } from "next/server";
import { backendAuthorizationHeaders, requireBackendApiSession } from "@/lib/api-security";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";

export async function GET(request: Request) {
  const session = await requireBackendApiSession(request);
  if (!session.ok) return session.response;

  const backendUrl = new URL(`${getBackendApiBaseUrl()}/api/v1/monitoring/project-history`);
  const asked = new URL(request.url).searchParams;
  for (const key of ["namespace", "workloads", "releases", "range"]) {
    const value = asked.get(key)?.trim();
    if (value) backendUrl.searchParams.set(key, value);
  }

  try {
    const response = await fetch(backendUrl, {
      headers: backendAuthorizationHeaders(session.data, { Accept: "application/json" }),
      cache: "no-store",
    });
    const payload = await response.json().catch(() => null);
    if (response.ok && payload) return NextResponse.json(payload);
    return NextResponse.json(
      { message: typeof payload?.message === "string" ? payload.message : null },
      { status: response.ok ? 503 : response.status },
    );
  } catch (error) {
    console.error("Project history proxy failed", error);
    return NextResponse.json({ message: null }, { status: 503 });
  }
}
