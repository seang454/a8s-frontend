import { NextResponse } from "next/server";
import { backendAuthorizationHeaders, requireBackendApiSession } from "@/lib/api-security";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";

/** Alert channels of the signed-in account; the backend reads the account from the login. */
async function proxyRequest(
  request: Request,
  context: { params: Promise<{ path?: string[] }> },
) {
  const session = await requireBackendApiSession(request);
  if (!session.ok) return session.response;

  const path = ((await context.params).path ?? []).map((part) => `/${encodeURIComponent(part)}`).join("");
  const hasBody = request.method === "POST" || request.method === "PUT";

  try {
    const response = await fetch(`${getBackendApiBaseUrl()}/api/v1/notifications/channels${path}`, {
      method: request.method,
      headers: backendAuthorizationHeaders(session.data, {
        Accept: "application/json",
        ...(hasBody ? { "Content-Type": "application/json" } : {}),
      }),
      body: hasBody ? await request.text() : undefined,
      cache: "no-store",
    });
    if (response.status === 204) return new NextResponse(null, { status: 204 });

    const payload = await response.json().catch(() => null);
    if (response.ok) return NextResponse.json(payload);
    return NextResponse.json(
      { message: typeof payload?.message === "string" ? payload.message : null },
      { status: response.status },
    );
  } catch (error) {
    console.error("Alert channels proxy failed", error);
    return NextResponse.json({ message: null }, { status: 502 });
  }
}

export {
  proxyRequest as GET,
  proxyRequest as POST,
  proxyRequest as PUT,
  proxyRequest as DELETE,
};
