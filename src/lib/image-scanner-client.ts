"use client";

import type {
  ExternalRegistryDraft,
  GitRepositoryDraft,
  HarborImageRecord,
  ImageScannerResultRecord,
  ImageScannerSourceKind,
  ImageScannerVulnerabilityRecord,
} from "@/types/image-scanner";
import {
  buildExternalImageReference,
  buildGitImageReference,
  deriveGitRepositoryImageName,
  normalizeGitImageTag,
} from "@/lib/image-scanner";

type ClientImageScannerResult<TData> = {
  ok: boolean;
  data: TData | null;
  message: string | null;
  status: number;
};

export type ImageScannerScanApiResult = ImageScannerResultRecord & {
  status: string;
  progress: number;
  statusMessage: string | null;
  reusedResult: boolean;
};

export type ImageScannerScanRequest =
  | {
      sourceKind: "harbor";
      imageId: string;
      forceRescan?: boolean;
    }
  | {
      sourceKind: "external";
      imageRef: string;
      registryUrl: string;
      imageName: string;
      imageTag: string;
      privateRegistry: boolean;
      username?: string;
      password?: string;
      forceRescan?: boolean;
    }
  | {
      sourceKind: "git";
      repositoryUrl: string;
      branchOrTag?: string;
      dockerfilePath?: string;
      buildContext?: string;
      targetImageName?: string;
      imageTag?: string;
      privateRepository: boolean;
      username?: string;
      password?: string;
      forceRescan?: boolean;
    };

async function parsePayload(response: Response) {
  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    return response.json().catch(() => null);
  }

  return response.text().catch(() => null);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : null;
}

function readNumber(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value.trim());
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function readInteger(value: unknown) {
  const parsed = readNumber(value);
  return parsed == null ? null : Math.trunc(parsed);
}

function readBoolean(value: unknown) {
  return typeof value === "boolean" ? value : false;
}

function extractMessage(payload: unknown, fallback: string) {
  if (isRecord(payload)) {
    const message = readString(payload.message) || readString(payload.error);
    if (message) {
      return message;
    }
  }
  return typeof payload === "string" && payload.trim().length > 0
    ? payload.trim()
    : fallback;
}

function normalizeSeverity(value: unknown): ImageScannerVulnerabilityRecord["severity"] {
  const normalized = readString(value)?.toLowerCase();
  return normalized === "critical" ||
    normalized === "high" ||
    normalized === "medium" ||
    normalized === "low"
    ? normalized
    : "low";
}

function normalizeImage(payload: unknown): HarborImageRecord | null {
  if (!isRecord(payload)) {
    return null;
  }

  const id = readString(payload.id);
  const name = readString(payload.name);
  const tag = readString(payload.tag);
  const repository = readString(payload.repository);

  if (!id || !name || !tag || !repository) {
    return null;
  }

  const environment = readString(payload.environment)?.toLowerCase();

  return {
    id,
    name,
    tag,
    repository,
    architecture: readString(payload.architecture) || "amd64",
    distro: readString(payload.distro) || "linux",
    sizeLabel: readString(payload.sizeLabel) || "0 MB",
    layerCount: readInteger(payload.layerCount) ?? 0,
    vulnerabilityCount: readInteger(payload.vulnerabilityCount) ?? 0,
    environment: environment === "staging" ? "staging" : "production",
    updatedLabel: readString(payload.updatedLabel) || "Updated recently",
    port: readInteger(payload.port) ?? 3000,
    digest: readString(payload.digest) || "sha256:unknown",
    lastScannedAtIso: readString(payload.lastScannedAtIso),
  };
}

function normalizeFinding(payload: unknown): ImageScannerVulnerabilityRecord | null {
  if (!isRecord(payload)) {
    return null;
  }

  const id = readString(payload.id);
  const cveId = readString(payload.cveId);
  const packageName = readString(payload.packageName);

  if (!id || !cveId || !packageName) {
    return null;
  }

  return {
    id,
    cveId,
    packageName,
    packageVersion: readString(payload.packageVersion) || "unknown",
    severity: normalizeSeverity(payload.severity),
    fixedIn: readString(payload.fixedIn) || "No fix",
    cvssScore: readNumber(payload.cvssScore) ?? 0,
    fixable: readBoolean(payload.fixable),
  };
}

function normalizeScanResult(payload: unknown): ImageScannerScanApiResult | null {
  if (!isRecord(payload)) {
    return null;
  }

  const id = readString(payload.id);
  const sourceKind = readString(payload.sourceKind)?.toLowerCase() as ImageScannerSourceKind | null;
  const imageName = readString(payload.imageName);
  const imageTag = readString(payload.imageTag);
  const fullReference = readString(payload.fullReference);

  if (
    !id ||
    !sourceKind ||
    !["harbor", "external", "git"].includes(sourceKind) ||
    !imageName ||
    !imageTag ||
    !fullReference
  ) {
    return null;
  }

  const vulnerabilities = Array.isArray(payload.vulnerabilities)
    ? payload.vulnerabilities
        .map(normalizeFinding)
        .filter((entry): entry is ImageScannerVulnerabilityRecord => entry !== null)
    : [];

  return {
    id,
    sourceKind,
    imageName,
    imageTag,
    fullReference,
    registryLabel: readString(payload.registryLabel) || "registry",
    digest: readString(payload.digest) || "sha256:unknown",
    architecture: readString(payload.architecture) || "amd64",
    distro: readString(payload.distro) || "linux",
    sizeLabel: readString(payload.sizeLabel) || "0 MB",
    layerCount: readInteger(payload.layerCount) ?? 0,
    environmentLabel: readString(payload.environmentLabel) || sourceKind,
    scannerName: readString(payload.scannerName) || "Trivy",
    scannerVersion: readString(payload.scannerVersion) || "unknown",
    durationSeconds: readNumber(payload.durationSeconds) ?? 0,
    scannedAtIso: readString(payload.scannedAtIso) || new Date().toISOString(),
    vulnerabilities,
    containerPort: readInteger(payload.containerPort) ?? 3000,
    status: readString(payload.status) || "COMPLETED",
    progress: readInteger(payload.progress) ?? 100,
    statusMessage: readString(payload.statusMessage),
    reusedResult: readBoolean(payload.reusedResult),
  };
}

export async function loadImageScannerImages(): Promise<
  ClientImageScannerResult<HarborImageRecord[]>
> {
  const response = await fetch("/api/image-scanner/images", {
    method: "GET",
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  const payload = await parsePayload(response);

  return {
    ok: response.ok,
    data: response.ok && Array.isArray(payload)
      ? payload.map(normalizeImage).filter((image): image is HarborImageRecord => image !== null)
      : null,
    message: response.ok
      ? null
      : extractMessage(payload, "Could not load deployed images."),
    status: response.status,
  };
}

export async function loadImageScannerScanHistory(): Promise<
  ClientImageScannerResult<ImageScannerScanApiResult[]>
> {
  const response = await fetch("/api/image-scanner/scans", {
    method: "GET",
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  const payload = await parsePayload(response);

  return {
    ok: response.ok,
    data: response.ok && Array.isArray(payload)
      ? payload
          .map(normalizeScanResult)
          .filter((scan): scan is ImageScannerScanApiResult => scan !== null)
      : null,
    message: response.ok
      ? null
      : extractMessage(payload, "Could not load image scan history."),
    status: response.status,
  };
}

export async function createImageScannerScan(
  request: ImageScannerScanRequest,
): Promise<ClientImageScannerResult<ImageScannerScanApiResult>> {
  const response = await fetch("/api/image-scanner/scans", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(request),
    cache: "no-store",
  });
  const payload = await parsePayload(response);

  return {
    ok: response.ok,
    data: response.ok ? normalizeScanResult(payload) : null,
    message: response.ok
      ? null
      : extractMessage(payload, "Could not start this image scan."),
    status: response.status,
  };
}

export async function getImageScannerScan(
  scanId: string,
): Promise<ClientImageScannerResult<ImageScannerScanApiResult>> {
  const response = await fetch(`/api/image-scanner/scans/${encodeURIComponent(scanId)}`, {
    method: "GET",
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  const payload = await parsePayload(response);

  return {
    ok: response.ok,
    data: response.ok ? normalizeScanResult(payload) : null,
    message: response.ok
      ? null
      : extractMessage(payload, "Could not load this image scan."),
    status: response.status,
  };
}

export function buildScanRequestFromSource({
  activeSource,
  selectedHarborImageId,
  externalDraft,
  gitDraft,
  forceRescan = false,
}: {
  activeSource: ImageScannerSourceKind;
  selectedHarborImageId: string | null;
  externalDraft: ExternalRegistryDraft;
  gitDraft: GitRepositoryDraft;
  forceRescan?: boolean;
}): ImageScannerScanRequest | null {
  if (activeSource === "harbor") {
    return selectedHarborImageId
      ? {
          sourceKind: "harbor",
          imageId: selectedHarborImageId,
          forceRescan,
        }
      : null;
  }

  if (activeSource === "external") {
    return {
      sourceKind: "external",
      imageRef: buildExternalImageReference(externalDraft),
      registryUrl: externalDraft.registryUrl.trim(),
      imageName: externalDraft.imageName.trim(),
      imageTag: externalDraft.imageTag.trim(),
      privateRegistry: externalDraft.privateRegistry,
      username: externalDraft.username.trim() || undefined,
      password: externalDraft.password || undefined,
      forceRescan,
    };
  }

  const repositoryUrl = gitDraft.repositoryUrl.trim();
  const branchOrTag = "main";

  return {
    sourceKind: "git",
    repositoryUrl,
    branchOrTag,
    dockerfilePath: "Dockerfile",
    buildContext: ".",
    targetImageName: deriveGitRepositoryImageName(repositoryUrl),
    imageTag: normalizeGitImageTag(branchOrTag),
    privateRepository: gitDraft.privateRepository,
    username: gitDraft.username.trim() || undefined,
    password: gitDraft.password || undefined,
    forceRescan,
  };
}

export function buildFallbackGitImageReference(gitDraft: GitRepositoryDraft) {
  return buildGitImageReference(gitDraft);
}
