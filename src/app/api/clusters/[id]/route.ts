import { NextResponse } from "next/server";
import { backendAuthorizationHeaders, requireBackendApiSession } from "@/lib/api-security";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const sessionResult = await requireBackendApiSession(request);
  if (!sessionResult.ok) {
    return sessionResult.response;
  }

  const { id } = await context.params;
  const backendUrl = `${getBackendApiBaseUrl()}/api/v1/clusters/${encodeURIComponent(id)}`;

  try {
    const backendResponse = await fetch(backendUrl, {
      method: "GET",
      headers: backendAuthorizationHeaders(sessionResult.data, {
        Accept: "application/json",
      }),
      cache: "no-store",
    });

    const payload = await backendResponse.json().catch(() => null);

    if (!backendResponse.ok) {
      return NextResponse.json(
        { message: payload?.message || "Failed to load cluster" },
        { status: backendResponse.status }
      );
    }

    return NextResponse.json(payload, { status: 200 });
  } catch (error) {
    console.error("Failed to fetch cluster:", error);
    return NextResponse.json({ message: "Cluster backend service unreachable" }, { status: 502 });
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const sessionResult = await requireBackendApiSession(request);
  if (!sessionResult.ok) {
    return sessionResult.response;
  }

  const { id } = await context.params;
  const incoming = new URL(request.url).searchParams;
  const query = new URLSearchParams();
  for (const key of ["confirm", "entryOnly"]) {
    const value = incoming.get(key);
    if (value) query.set(key, value);
  }
  const backendUrl = `${getBackendApiBaseUrl()}/api/v1/clusters/${encodeURIComponent(id)}?${query}`;

  try {
    const backendResponse = await fetch(backendUrl, {
      method: "DELETE",
      headers: backendAuthorizationHeaders(sessionResult.data, {
        Accept: "application/json",
      }),
      cache: "no-store",
    });

    if (backendResponse.status === 204 || backendResponse.ok) {
      return new NextResponse(null, { status: 204 });
    }

    const payload = await backendResponse.json().catch(() => null);
    return NextResponse.json(
      { message: payload?.message || "Failed to delete cluster" },
      { status: backendResponse.status }
    );
  } catch (error) {
    console.error("Failed to delete cluster:", error);
    return NextResponse.json({ message: "Cluster backend service unreachable" }, { status: 502 });
  }
}
