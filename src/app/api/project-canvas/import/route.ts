import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import {
  getAuth,
  resolveFreshKeycloakBearerToken,
  resolveFreshOAuthAccessToken,
} from "@/lib/auth";
import {
  detectMicroservicesFromGitTree,
  type GitTreeEntry,
} from "@/lib/github-microservice-detector";
import {
  enrichServicesWithLayerA,
  type ScannedServiceFiles,
} from "@/lib/microservice-config-scanner";
import { getGitProviderLabel } from "@/lib/git-provider-sync";
import { requireTrustedMutationRequest } from "@/lib/request-origin";
import type { CanvasImportResponse } from "@/types/project-canvas";

type ImportPayload = {
  provider?: "github" | "gitlab";
  repoUrl?: string;
  branch?: string;
  rootPath?: string;
  accessToken?: string;
  githubToken?: string;
};

type ImportErrorCode =
  | "AUTH_SESSION_REQUIRED"
  | "KEYCLOAK_TOKEN_REQUIRED"
  | "GITHUB_TOKEN_REQUIRED";

async function parsePayload(response: Response) {
  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    return response.json().catch(() => null);
  }

  return response.text().catch(() => null);
}

function extractErrorMessage(payload: unknown, fallback: string) {
  if (
    payload
    && typeof payload === "object"
    && "message" in payload
    && typeof payload.message === "string"
    && payload.message.trim().length > 0
  ) {
    return payload.message.trim();
  }

  if (
    payload
    && typeof payload === "object"
    && "error" in payload
    && typeof payload.error === "string"
    && payload.error.trim().length > 0
  ) {
    return payload.error.trim();
  }

  if (typeof payload === "string" && payload.trim().length > 0) {
    return payload.trim();
  }

  return fallback;
}

function inferRepositoryProvider(
  payload: ImportPayload | null,
): "github" | "gitlab" | null {
  const explicitProvider = payload?.provider?.trim().toLowerCase();
  if (explicitProvider === "github" || explicitProvider === "gitlab") {
    return explicitProvider;
  }

  const repoUrl = payload?.repoUrl?.trim().toLowerCase() || "";
  if (repoUrl.includes("gitlab.com")) {
    return "gitlab";
  }

  if (repoUrl.includes("github.com")) {
    return "github";
  }

  return null;
}

function parseGithubOwnerRepo(repoUrl: string): { owner: string; repo: string } | null {
  const cleaned = repoUrl.trim().replace(/\.git$/i, "").replace(/\/+$/, "");
  const match = cleaned.match(/github\.com[/:]([^/]+)\/([^/?#]+)/i);
  if (!match) {
    return null;
  }
  return { owner: match[1], repo: match[2] };
}

async function resolveGithubTokenFromBackend(
  keycloakBearerToken: string,
): Promise<string> {
  try {
    const response = await fetch(
      `${getBackendApiBaseUrl()}/api/v1/git-integrations/github/token`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${keycloakBearerToken}`,
        },
        cache: "no-store",
      },
    );
    if (!response.ok) {
      return "";
    }
    const data = (await response.json().catch(() => null)) as
      | { accessToken?: string }
      | null;
    return data?.accessToken?.trim() || "";
  } catch {
    return "";
  }
}

async function resolveOptionalGithubToken(
  headers: Headers,
  userId: string,
  keycloakBearerToken: string,
  manualGithubToken: string,
): Promise<string> {
  if (manualGithubToken) {
    return manualGithubToken;
  }

  const backendToken = await resolveGithubTokenFromBackend(keycloakBearerToken);
  if (backendToken) {
    return backendToken;
  }

  try {
    const oauthResult = await resolveFreshOAuthAccessToken(
      headers,
      "github",
      userId,
    );
    return oauthResult.accessToken?.trim() || "";
  } catch {
    return "";
  }
}

function buildGithubHeaders(token: string): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "a8s-platform-scanner",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function detectGithubMicroservices(
  repoUrl: string,
  requestedBranch: string | undefined,
  githubToken: string,
  rootPath?: string,
): Promise<CanvasImportResponse> {
  const parsed = parseGithubOwnerRepo(repoUrl);
  if (!parsed) {
    throw new Error("Invalid GitHub repository URL.");
  }

  const headers = buildGithubHeaders(githubToken);
  const fullName = `${parsed.owner}/${parsed.repo}`;

  const repoRes = await fetch(`https://api.github.com/repos/${fullName}`, {
    method: "GET",
    headers,
    cache: "no-store",
  });
  const repoPayload = (await parsePayload(repoRes)) as {
    full_name?: string;
    html_url?: string;
    default_branch?: string;
    private?: boolean;
    message?: string;
  } | null;

  if (!repoRes.ok) {
    if (repoRes.status === 404 && !githubToken) {
      throw new Error(
        "Repository not found or is private. Reconnect GitHub App in your repositories list (and ensure git-integration-service is running) to scan private repositories.",
      );
    }
    throw new Error(
      extractErrorMessage(
        repoPayload,
        `GitHub API returned ${repoRes.status} while reading ${fullName}.`,
      ),
    );
  }

  const resolvedFullName = repoPayload?.full_name || fullName;
  const resolvedHtmlUrl = repoPayload?.html_url || `https://github.com/${resolvedFullName}`;
  const resolvedBranch =
    requestedBranch?.trim() || repoPayload?.default_branch || "main";
  const visibility: "public" | "private" = repoPayload?.private ? "private" : "public";

  const treeRes = await fetch(
    `https://api.github.com/repos/${resolvedFullName}/git/trees/${encodeURIComponent(resolvedBranch)}?recursive=1`,
    {
      method: "GET",
      headers,
      cache: "no-store",
    },
  );
  const treePayload = (await parsePayload(treeRes)) as {
    tree?: GitTreeEntry[];
    truncated?: boolean;
    message?: string;
  } | null;

  if (!treeRes.ok || !Array.isArray(treePayload?.tree)) {
    throw new Error(
      extractErrorMessage(
        treePayload,
        `Could not read repository file tree for ${resolvedFullName}@${resolvedBranch}.`,
      ),
    );
  }

  if (treePayload.truncated) {
    console.warn(
      `[a8s-scanner] GitHub recursive tree was truncated for ${resolvedFullName}@${resolvedBranch}; some deeply nested files may be omitted.`,
    );
  }

  const rawServices = detectMicroservicesFromGitTree({
    repoFullName: resolvedFullName,
    repoName: parsed.repo,
    repoHtmlUrl: resolvedHtmlUrl,
    branch: resolvedBranch,
    rootPath,
    tree: treePayload.tree,
  });

  const services = await enrichGithubServicesWithLayerA(
    resolvedFullName,
    resolvedBranch,
    headers,
    treePayload.tree,
    rawServices,
  );

  return {
    repository: {
      provider: "github",
      fullName: resolvedFullName,
      htmlUrl: resolvedHtmlUrl,
      defaultBranch: resolvedBranch,
      visibility,
    },
    services,
  };
}

const PRIORITY_CONFIG_PATTERNS = [
  /(?:^|\/)(?:application|bootstrap)(?:-[a-z0-9]+)?\.(?:ya?ml|properties)$/i,
  /(?:^|\/)pom\.xml$/i,
  /(?:^|\/)build\.gradle(?:\.kts)?$/i,
  /(?:^|\/)Dockerfile(?:\.[a-z0-9._-]+)?$/i,
  /(?:^|\/)\.env(?:\.example|\.local|\.production)?$/i,
  /(?:^|\/)package\.json$/i,
];

const COMPOSE_FILE_PATTERN = /^(?:docker-)?compose(?:\.[a-z0-9._-]+)?\.ya?ml$/i;

function isIgnoredScanPath(filePath: string) {
  return /(?:^|\/)(?:node_modules|target|build|dist|\.git|src\/test)\//i.test(filePath);
}

async function fetchGithubBlobText(
  fullName: string,
  sha: string | undefined,
  filePath: string,
  branch: string,
  headers: HeadersInit,
): Promise<string | null> {
  try {
    if (sha) {
      const blobRes = await fetch(
        `https://api.github.com/repos/${fullName}/git/blobs/${encodeURIComponent(sha)}`,
        { method: "GET", headers, cache: "no-store" },
      );
      if (blobRes.ok) {
        const blobJson = (await blobRes.json().catch(() => null)) as {
          content?: string;
          encoding?: string;
        } | null;
        if (blobJson?.content && blobJson.encoding === "base64") {
          return Buffer.from(blobJson.content.replace(/\n/g, ""), "base64").toString("utf8");
        }
      }
    }

    const rawRes = await fetch(
      `https://api.github.com/repos/${fullName}/contents/${filePath
        .split("/")
        .map((seg) => encodeURIComponent(seg))
        .join("/")}?ref=${encodeURIComponent(branch)}`,
      { method: "GET", headers, cache: "no-store" },
    );
    if (!rawRes.ok) return null;
    const rawJson = (await rawRes.json().catch(() => null)) as {
      content?: string;
      encoding?: string;
    } | null;
    if (rawJson?.content && rawJson.encoding === "base64") {
      return Buffer.from(rawJson.content.replace(/\n/g, ""), "base64").toString("utf8");
    }
    return null;
  } catch {
    return null;
  }
}

async function enrichGithubServicesWithLayerA(
  fullName: string,
  branch: string,
  headers: HeadersInit,
  tree: GitTreeEntry[],
  services: CanvasImportResponse["services"],
): Promise<CanvasImportResponse["services"]> {
  if (!services.length) return services;

  const blobs = tree.filter(
    (entry) => entry.type === "blob" && entry.path && !isIgnoredScanPath(entry.path),
  );

  const composeEntry = blobs.find((entry) => COMPOSE_FILE_PATTERN.test(entry.path || "")) || null;
  const targetsToFetch = new Map<string, GitTreeEntry>();

  if (composeEntry?.path) {
    targetsToFetch.set(composeEntry.path, composeEntry);
  }

  for (const svc of services) {
    const prefix = svc.path && svc.path !== "." ? `${svc.path.replace(/\/+$/, "")}/` : "";
    let countForService = 0;
    for (const entry of blobs) {
      const p = entry.path || "";
      if (prefix && !p.startsWith(prefix)) continue;
      if (
        PRIORITY_CONFIG_PATTERNS.some((pattern) => pattern.test(p))
        || (/(?:Feign|Gateway|Route|Client)/i.test(p) && /\.(?:java|kt)$/i.test(p))
      ) {
        if (!targetsToFetch.has(p)) {
          targetsToFetch.set(p, entry);
          countForService += 1;
        }
      }
      if (countForService >= 6 || targetsToFetch.size >= 36) break;
    }
    if (targetsToFetch.size >= 36) break;
  }

  if (!targetsToFetch.size) return services;

  const fetchedContents = new Map<string, string>();
  const entries = Array.from(targetsToFetch.entries());
  await Promise.allSettled(
    entries.map(async ([filePath, entry]) => {
      const text = await fetchGithubBlobText(fullName, entry.sha, filePath, branch, headers);
      if (text !== null) {
        fetchedContents.set(filePath, text);
      }
    }),
  );

  const filesByServiceId = new Map<string, ScannedServiceFiles>();
  for (const svc of services) {
    const prefix = svc.path && svc.path !== "." ? `${svc.path.replace(/\/+$/, "")}/` : "";
    const bucket: ScannedServiceFiles = {
      configFiles: [],
      buildFiles: [],
      sourceFiles: [],
      envFiles: [],
      dockerfileContent: null,
    };

    for (const [filePath, content] of fetchedContents.entries()) {
      if (prefix && !filePath.startsWith(prefix)) continue;
      if (/(?:^|\/)(?:application|bootstrap)(?:-[a-z0-9]+)?\.(?:ya?ml|properties)$/i.test(filePath)) {
        bucket.configFiles.push({ path: filePath, content });
      } else if (/(?:^|\/)(?:pom\.xml|build\.gradle(?:\.kts)?)$/i.test(filePath)) {
        bucket.buildFiles.push({ path: filePath, content });
      } else if (/(?:^|\/)Dockerfile(?:\.[a-z0-9._-]+)?$/i.test(filePath)) {
        bucket.dockerfileContent = content;
      } else if (/(?:^|\/)\.env(?:\.example|\.local|\.production)?$/i.test(filePath)) {
        bucket.envFiles.push({ path: filePath, content });
      } else if (/\.(?:java|kt)$/i.test(filePath)) {
        bucket.sourceFiles.push({ path: filePath, content });
      }
    }

    filesByServiceId.set(svc.id, bucket);
  }

  const composeContent = composeEntry?.path ? fetchedContents.get(composeEntry.path) || null : null;
  return enrichServicesWithLayerA(services, filesByServiceId, composeContent);
}

export async function POST(request: Request) {
  const trustedRequestError = requireTrustedMutationRequest(request);
  if (trustedRequestError) {
    return trustedRequestError;
  }

  const payload = (await request.json().catch(() => null)) as ImportPayload | null;
  if (!payload?.repoUrl?.trim()) {
    return NextResponse.json(
      {
        message: "A repository URL is required before scanning.",
      },
      { status: 400 },
    );
  }

  const provider = inferRepositoryProvider(payload);
  if (!provider) {
    return NextResponse.json(
      {
        message: "We could not determine the repository provider for this scan request.",
      },
      { status: 400 },
    );
  }

  if (provider !== "github") {
    return NextResponse.json(
      {
        message: `${getGitProviderLabel(provider)} repository scanning is not supported yet. Repository detection currently supports GitHub repositories only.`,
      },
      { status: 400 },
    );
  }

  const session = await getAuth().api.getSession({
    headers: request.headers,
  });

  if (!session?.user?.id) {
    return NextResponse.json(
      {
        code: "AUTH_SESSION_REQUIRED" satisfies ImportErrorCode,
        message: "You need an active authenticated session before scanning a repository.",
      },
      { status: 401 },
    );
  }

  const keycloakBearerToken = await resolveFreshKeycloakBearerToken(
    request.headers,
    session.user.id,
  );
  if (!keycloakBearerToken) {
    return NextResponse.json(
      {
        code: "KEYCLOAK_TOKEN_REQUIRED" satisfies ImportErrorCode,
        message: "A Keycloak access token is required before scanning a repository.",
      },
      { status: 401 },
    );
  }

  const manualGithubToken = payload.accessToken?.trim() || payload.githubToken?.trim() || "";
  const githubToken = await resolveOptionalGithubToken(
    request.headers,
    session.user.id,
    keycloakBearerToken,
    manualGithubToken,
  );

  // 1. Try backend detector if available
  try {
    const backendResponse = await fetch(
      `${getBackendApiBaseUrl()}/api/v1/projects/microservices/detect`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${keycloakBearerToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          branch: payload.branch,
          githubToken,
          repoUrl: payload.repoUrl,
          rootPath: payload.rootPath,
        }),
        cache: "no-store",
      },
    );

    if (backendResponse.ok) {
      const backendPayload = await parsePayload(backendResponse);
      return NextResponse.json(backendPayload as CanvasImportResponse, {
        status: backendResponse.status,
      });
    }

    if (
      backendResponse.status !== 404
      && backendResponse.status !== 405
      && backendResponse.status !== 500
      && backendResponse.status !== 501
      && backendResponse.status !== 502
      && backendResponse.status !== 503
    ) {
      const backendPayload = await parsePayload(backendResponse);
      return NextResponse.json(
        {
          message: extractErrorMessage(
            backendPayload,
            "The backend could not scan this repository.",
          ),
        },
        { status: backendResponse.status },
      );
    }
  } catch {
    // Fall back to built-in GitHub tree scanner below
  }

  // 2. Built-in Smart GitHub Tree Microservice Detector
  try {
    const detected = await detectGithubMicroservices(
      payload.repoUrl,
      payload.branch,
      githubToken,
      payload.rootPath,
    );
    return NextResponse.json(detected, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      {
        message:
          error instanceof Error
            ? error.message
            : "Could not scan this GitHub repository.",
      },
      { status: 502 },
    );
  }
}
