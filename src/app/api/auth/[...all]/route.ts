import { toNextJsHandler } from "better-auth/next-js";
import { getAuth, getAuthDatabase } from "@/lib/auth";

function findSessionToken(cookieHeader: string | null | undefined): string | null {
  if (!cookieHeader) return null;
  const cookies = cookieHeader.split(";");
  for (const cookie of cookies) {
    const [rawName, ...rawValue] = cookie.split("=");
    const name = rawName?.trim();
    if (name && (name === "better-auth.session_token" || name.endsWith(".session_token"))) {
      return rawValue.join("=").trim() || null;
    }
  }
  return null;
}

async function withDirectRedirect(response: Response) {
  const redirectResponse = (location: string) => {
    const headers = new Headers(response.headers);

    headers.set("location", location);
    headers.delete("content-type");
    headers.delete("content-length");

    return new Response(null, {
      status: 302,
      headers,
    });
  };

  const location = response.headers.get("location");

  if (location && response.status >= 300 && response.status < 400) {
    return redirectResponse(location);
  }

  if (response.status === 200) {
    const clonedResponse = response.clone();
    const body = await clonedResponse.text().catch(() => "");
    const fallbackLocation = (
      body.match(/href=["']([^"']+)["']/i)?.[1] ||
      body.match(/url=([^"'>\s]+)/i)?.[1] ||
      ""
    ).replace(/&amp;/g, "&");

    if (fallbackLocation) {
      return redirectResponse(fallbackLocation);
    }
  }

  return response;
}

const authHandler = async (request: Request) => {
  const url = new URL(request.url);
  const isCallback = url.pathname.includes("callback");

  if (isCallback) {
    const cookieHeader = request.headers.get("cookie");
    const sessionToken = findSessionToken(cookieHeader);
    console.log(`[CONFLICT RESOLVER DIAGNOSTIC] Path: ${url.pathname}, CookieHeader: ${cookieHeader ? "present" : "missing"}, SessionToken: ${sessionToken || "none"}`);
    
    if (sessionToken) {
      try {
        const db = getAuthDatabase();
        const sessionRecord = db
          .prepare('SELECT "userId" FROM "session" WHERE "token" = ?')
          .get(sessionToken) as { userId: string } | undefined;

        console.log(`[CONFLICT RESOLVER DIAGNOSTIC] SessionRecord: ${sessionRecord ? `Found (userId: ${sessionRecord.userId})` : "Not Found"}`);

        if (sessionRecord?.userId) {
          // Delete any existing account mapping for these providers linked to a DIFFERENT user
          // to prevent "account_already_linked_to_different_user" conflicts when user IDs change.
          const gitHubResult = db.prepare(
            'DELETE FROM "account" WHERE "providerId" = ? AND "userId" != ?'
          ).run("github", sessionRecord.userId);

          const gitLabResult = db.prepare(
            'DELETE FROM "account" WHERE "providerId" = ? AND "userId" != ?'
          ).run("gitlab", sessionRecord.userId);

          console.log(`[CONFLICT RESOLVER DIAGNOSTIC] Deleted GitHub records: ${gitHubResult.changes}, Deleted GitLab records: ${gitLabResult.changes}`);
        }
      } catch (e) {
        console.error("[CONFLICT RESOLVER ERROR]:", e);
      }
    }
  }

  const response = await getAuth().handler(request);

  if (isCallback) {
    return withDirectRedirect(response);
  }

  return response;
};

export const { GET, POST } = toNextJsHandler(authHandler);
