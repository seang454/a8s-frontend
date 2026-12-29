import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import {
  extractBackendErrorMessage,
  parseBackendPayload,
  resolveBackendUserSession,
} from "@/lib/live-project-route";

export const PROJECT_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Asks the backend in the name of the signed-in user and hands its answer on. */
export async function forwardBackendGet(path: string, failure: string) {
  try {
    const session = await resolveBackendUserSession(await headers());
    if (!session.ok) {
      return session.response;
    }
    const response = await fetch(`${getBackendApiBaseUrl()}${path}`, {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${session.data.keycloakAccessToken}`,
      },
      cache: "no-store",
    });
    const payload = await parseBackendPayload(response);
    return NextResponse.json(
      response.ok ? payload : { message: extractBackendErrorMessage(payload, failure) },
      { status: response.status },
    );
  } catch {
    return NextResponse.json({ message: failure }, { status: 503 });
  }
}
