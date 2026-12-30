import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getAuth, resolveFreshKeycloakBearerToken } from "@/lib/auth";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";

/** How many ports are left on a cluster for public databases that cannot share port 443. */
export async function GET(request: Request) {
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  const token = session?.user?.id ? await resolveFreshKeycloakBearerToken(requestHeaders, session.user.id) : null;
  if (!token) {
    return NextResponse.json({ message: "Sign in again to continue." }, { status: 401 });
  }

  const targetCluster = new URL(request.url).searchParams.get("targetCluster")?.trim();
  if (!targetCluster) {
    return NextResponse.json({ message: "Choose a cluster first." }, { status: 400 });
  }

  try {
    const response = await fetch(
      `${getBackendApiBaseUrl()}/api/v1/databases/public-ports?targetCluster=${encodeURIComponent(targetCluster)}`,
      { headers: { Accept: "application/json", Authorization: `Bearer ${token}` }, cache: "no-store" },
    );
    const payload = await response.json().catch(() => null);
    return NextResponse.json(payload ?? { message: "The ports are unknown." }, { status: response.status });
  } catch {
    return NextResponse.json({ message: "The database service cannot be reached." }, { status: 502 });
  }
}
