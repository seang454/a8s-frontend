import { toNextJsHandler } from "better-auth/next-js";
import { getAuth, getAuthDatabase } from "@/lib/auth";

function escapeHtmlAttribute(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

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

  if (response.status >= 300 && response.status < 400) {
    const location = response.headers.get("location");
    if (location) {
      const newHeaders = new Headers(response.headers);
      const safeLocationAttribute = escapeHtmlAttribute(location);
      const safeLocationScript = JSON.stringify(location);

      newHeaders.delete("location");
      newHeaders.delete("content-length");
      newHeaders.set("Content-Type", "text/html; charset=utf-8");

      const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Connecting Repository...</title>
  <meta http-equiv="refresh" content="0;url=${safeLocationAttribute}">
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
  <style>
    body {
      margin: 0;
      padding: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background-color: #0b0f19;
      font-family: 'Inter', sans-serif;
      color: #f1f5f9;
      overflow: hidden;
    }
    .loading-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 24px;
      padding: 40px 60px;
      background: rgba(30, 41, 59, 0.4);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 24px;
      backdrop-filter: blur(20px);
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.4);
      text-align: center;
      animation: fadeIn 0.4s ease-out forwards;
    }
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(10px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .spinner {
      width: 48px;
      height: 48px;
      border: 4px solid rgba(255, 255, 255, 0.1);
      border-left-color: #3b82f6;
      border-radius: 50%;
      animation: spin 1s linear infinite;
    }
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
    .title {
      font-size: 20px;
      font-weight: 600;
      letter-spacing: -0.02em;
      margin: 0;
      background: linear-gradient(135deg, #ffffff 0%, #94a3b8 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .subtitle {
      font-size: 14px;
      color: #94a3b8;
      margin: 0;
      max-width: 280px;
      line-height: 1.5;
    }
    .manual-link {
      margin-top: 8px;
      font-size: 13px;
      color: #3b82f6;
      text-decoration: none;
      transition: color 0.2s;
    }
    .manual-link:hover {
      color: #60a5fa;
      text-decoration: underline;
    }
  </style>
</head>
<body>
  <div class="loading-container">
    <div class="spinner"></div>
    <h1 class="title">Authenticating Repository Access</h1>
    <p class="subtitle">Please wait while we complete the secure handshake with your Git provider...</p>
    <a href="${safeLocationAttribute}" class="manual-link">Click here if not redirected automatically</a>
  </div>
  <script>
    setTimeout(() => {
      window.location.replace(${safeLocationScript});
    }, 100);
  </script>
</body>
</html>`;

      return new Response(htmlContent, { status: 200, headers: newHeaders });
    }
  }

  return response;
};

export const { GET, POST } = toNextJsHandler(authHandler);
