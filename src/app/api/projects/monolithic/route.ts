import { NextResponse } from "next/server";
import { backendAuthorizationHeaders, requireBackendApiSession } from "@/lib/api-security";
import { getBackendApiBaseUrl } from "@/lib/backend-api-env";
import { readEnvFile } from "@/lib/env-file";
import { MAX_ZIP_BYTES, ZIP_TOO_LARGE_MESSAGE } from "@/lib/monolith-zip-limits";

type CreateMonolithicProjectPayload = {
  architectureType?: string;
  autoDeployEnabled?: boolean;
  autoDeployTrigger?: string;
  branch?: string;
  env?: MonolithicEnvVarPayload[];
  envFileContent?: string;
  envVars?: MonolithicEnvVarPayload[];
  environmentVariables?: MonolithicEnvVarPayload[];
  projectName?: string;
  releaseTagPattern?: string;
  repoFullName?: string;
  repoUrl?: string;
  rootDirectory?: string;
  enableSonarQubeScan?: boolean;
  enableTrivyScan?: boolean;
  uploadDefectDojo?: boolean;
  sourceType?: string;
  targetClusterId?: string;
  zipUrl?: string;
};

type MonolithicEnvVarPayload = {
  name?: unknown;
  secret?: unknown;
  value?: unknown;
};

type ParsedMonolithicRequest = {
  payload: CreateMonolithicProjectPayload | null;
  zipFile: File | null;
  zipFileName: string | null;
};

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
    && "detail" in payload
    && typeof payload.detail === "string"
    && payload.detail.trim().length > 0
  ) {
    return payload.detail.trim();
  }

  if (
    payload
    && typeof payload === "object"
    && "title" in payload
    && typeof payload.title === "string"
    && payload.title.trim().length > 0
  ) {
    return payload.title.trim();
  }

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

function normalizeOptionalText(value: unknown) {
  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : undefined;
}

function normalizeEnvVars(value: unknown) {
  if (!Array.isArray(value)) {
    return undefined;
  }

  const envVars = value.flatMap((entry) => {
    if (!entry || typeof entry !== "object" || !("name" in entry)) {
      return [];
    }

    const rawName = entry.name;
    if (typeof rawName !== "string" || rawName.trim().length === 0) {
      return [];
    }

    const rawValue = "value" in entry ? entry.value : "";
    return [{
      name: rawName.trim(),
      secret: entry.secret === true,
      value: rawValue == null ? "" : String(rawValue),
    }];
  });

  return envVars.length > 0 ? envVars : undefined;
}

/** The uploaded .env file and the settings typed in the form. A typed one wins. */
function mergeEnvVars(envFileContent: string | undefined, typed: unknown) {
  const typedVars = normalizeEnvVars(typed) ?? [];
  const typedNames = new Set(typedVars.map((envVar) => envVar.name));
  const fileVars = readEnvFile(envFileContent ?? "").filter(
    (envVar) => !typedNames.has(envVar.name),
  );
  const envVars = [...fileVars, ...typedVars];

  return envVars.length > 0 ? envVars : undefined;
}

function parseJsonArray(value: FormDataEntryValue | null) {
  if (typeof value !== "string" || value.trim().length === 0) {
    return undefined;
  }

  try {
    return JSON.parse(value);
  } catch {
    return undefined;
  }
}

async function parseRequest(request: Request): Promise<ParsedMonolithicRequest> {
  const contentType = request.headers.get("content-type") || "";
  if (!contentType.includes("multipart/form-data")) {
    return {
      payload: (await request.json().catch(() => null)) as CreateMonolithicProjectPayload | null,
      zipFile: null,
      zipFileName: null,
    };
  }

  const formData = await request.formData().catch(() => null);
  if (!formData) {
    return { payload: null, zipFile: null, zipFileName: null };
  }

  const zipFileEntry = formData.get("zipFile");
  const zipFile = zipFileEntry instanceof File ? zipFileEntry : null;

  return {
    payload: {
      architectureType: normalizeOptionalText(formData.get("architectureType")),
      autoDeployEnabled: formData.get("autoDeployEnabled") === "true",
      autoDeployTrigger: normalizeOptionalText(formData.get("autoDeployTrigger")),
      branch: normalizeOptionalText(formData.get("branch")),
      envFileContent: normalizeOptionalText(formData.get("envFileContent")),
      envVars: parseJsonArray(formData.get("envVars")),
      projectName: normalizeOptionalText(formData.get("projectName")),
      releaseTagPattern: normalizeOptionalText(formData.get("releaseTagPattern")),
      rootDirectory: normalizeOptionalText(formData.get("rootDirectory")),
      targetClusterId: normalizeOptionalText(formData.get("targetClusterId")),
      enableSonarQubeScan: formData.get("enableSonarQubeScan") !== "false",
      enableTrivyScan: formData.get("enableTrivyScan") !== "false",
      uploadDefectDojo: formData.get("uploadDefectDojo") !== "false",
      repoFullName: normalizeOptionalText(formData.get("repoFullName")),
      repoUrl: normalizeOptionalText(formData.get("repoUrl")),
      sourceType: normalizeOptionalText(formData.get("sourceType")),
      zipUrl: normalizeOptionalText(formData.get("zipUrl")),
    },
    zipFile,
    zipFileName: normalizeOptionalText(formData.get("zipFileName")) || zipFile?.name || null,
  };
}

export async function POST(request: Request) {
  const sessionResult = await requireBackendApiSession(request);
  if (!sessionResult.ok) {
    return sessionResult.response;
  }

  const { payload, zipFile, zipFileName } = await parseRequest(request);
  const backendApiBaseUrl = getBackendApiBaseUrl();
  const sourceType = normalizeOptionalText(payload?.sourceType)?.toUpperCase().replace("-", "_");
  const isZipSource = sourceType === "ZIP" || sourceType === "ZIP_URL" || sourceType === "ZIP_FILE";
  const isZipFileSource = sourceType === "ZIP_FILE";

  if (!payload) {
    return NextResponse.json(
      {
        message: "A deployment payload is required before deploying a monolithic project.",
      },
      { status: 400 },
    );
  }

  if (!isZipSource && !payload?.repoUrl?.trim()) {
    return NextResponse.json(
      {
        message: "A repository URL is required before deploying a monolithic project.",
      },
      { status: 400 },
    );
  }

  if (isZipSource && !isZipFileSource && !payload?.zipUrl?.trim()) {
    return NextResponse.json(
      {
        message: "A ZIP URL is required before deploying a ZIP source.",
      },
      { status: 400 },
    );
  }
  if (zipFile && zipFile.size > MAX_ZIP_BYTES) {
    return NextResponse.json({ message: ZIP_TOO_LARGE_MESSAGE }, { status: 413 });
  }
  if (isZipFileSource && !zipFile) {
    return NextResponse.json(
      {
        message: "A ZIP file is required before deploying a ZIP source.",
      },
      { status: 400 },
    );
  }
  const deploymentPayload = payload;

  const backendBody = {
    userId: sessionResult.data.backendUserId,
    projectName: normalizeOptionalText(deploymentPayload.projectName),
    repoUrl: isZipSource ? undefined : deploymentPayload.repoUrl?.trim(),
    repoFullName: normalizeOptionalText(deploymentPayload.repoFullName),
    branch: isZipSource ? undefined : normalizeOptionalText(deploymentPayload.branch),
    rootDirectory: normalizeOptionalText(deploymentPayload.rootDirectory),
    enableSonarQubeScan: typeof deploymentPayload.enableSonarQubeScan === "boolean"
      ? deploymentPayload.enableSonarQubeScan
      : true,
    enableTrivyScan: typeof deploymentPayload.enableTrivyScan === "boolean"
      ? deploymentPayload.enableTrivyScan
      : true,
    uploadDefectDojo: typeof deploymentPayload.uploadDefectDojo === "boolean"
      ? deploymentPayload.uploadDefectDojo
      : true,
    sourceType: isZipSource ? (isZipFileSource ? "ZIP_FILE" : "ZIP_URL") : undefined,
    zipUrl: isZipSource && !isZipFileSource ? deploymentPayload.zipUrl?.trim() : undefined,
    architectureType: normalizeOptionalText(deploymentPayload.architectureType) || "monolithic",
    targetClusterId: normalizeOptionalText(deploymentPayload.targetClusterId),
    autoDeployEnabled: typeof deploymentPayload.autoDeployEnabled === "boolean"
      ? deploymentPayload.autoDeployEnabled
      : undefined,
    autoDeployTrigger: normalizeOptionalText(deploymentPayload.autoDeployTrigger),
    releaseTagPattern: normalizeOptionalText(deploymentPayload.releaseTagPattern),
    envVars: mergeEnvVars(
      normalizeOptionalText(deploymentPayload.envFileContent),
      deploymentPayload.envVars ?? deploymentPayload.environmentVariables ?? deploymentPayload.env,
    ),
  };

  try {
    let backendResponse: Response;
    if (isZipFileSource && zipFile) {
      const backendFormData = new FormData();
      // Two parts only: the server refuses forms with many parts
      backendFormData.set("request", new Blob([JSON.stringify(backendBody)], { type: "application/json" }));
      backendFormData.set("zipFile", zipFile, zipFileName || zipFile.name);

      backendResponse = await fetch(`${backendApiBaseUrl}/api/v1/projects/monolithic/deploy-zip`, {
        method: "POST",
        headers: backendAuthorizationHeaders(sessionResult.data, {
          Accept: "application/json",
        }),
        body: backendFormData,
        cache: "no-store",
      });
    } else {
      backendResponse = await fetch(`${backendApiBaseUrl}/api/v1/projects/monolithic/deploy`, {
        method: "POST",
        headers: backendAuthorizationHeaders(sessionResult.data, {
          Accept: "application/json",
          "Content-Type": "application/json",
        }),
        body: JSON.stringify(backendBody),
        cache: "no-store",
      });
    }
    const backendPayload = await parsePayload(backendResponse);

    if (!backendResponse.ok) {
      return NextResponse.json(
        {
          message: extractErrorMessage(
            backendPayload,
            "The backend rejected the monolithic deployment request.",
          ),
        },
        { status: backendResponse.status },
      );
    }

    return NextResponse.json(backendPayload, {
      status: backendResponse.status,
    });
  } catch (error) {
    console.error("[projects/monolithic] failed to reach backend deployment endpoint", {
      backendApiBaseUrl,
      error,
    });
    return NextResponse.json(
      {
        message: `Could not reach backend deployment endpoint at ${backendApiBaseUrl}. Check BACKEND_API_BASE_URL/BACKEND_API_URL/API_URL runtime env.`,
      },
      { status: 503 },
    );
  }
}
