import type {
  ExternalRegistryDraft,
  GitRepositoryDraft,
  HarborImageRecord,
  ImageScannerDeployDraft,
  ImageScannerEnvironmentVariable,
  ImageScannerResultRecord,
  ImageScannerSeverity,
  ImageScannerSourceKind,
  ImageScannerVulnerabilityRecord,
  ImageScannerWorkspaceState,
} from "@/types/image-scanner";

const IMAGE_SCANNER_STORAGE_KEY = "a8s:image-scanner-workspace:v1";

export const imageScannerScanLogs = [
  "Connecting to source registry...",
  "Pulling image manifest and configuration...",
  "Extracting filesystem layers...",
  "Loading Trivy vulnerability database...",
  "Scanning OS packages...",
  "Scanning application dependencies...",
  "Cross-referencing NVD and OSV feeds...",
  "Generating severity report...",
] as const;

export const harborRegistryImages: HarborImageRecord[] = [
  {
    id: "harbor-auth-service",
    name: "auth-service",
    tag: "v1.8.0",
    repository: "registry.istad.co/production",
    architecture: "amd64",
    distro: "alpine:3.18",
    sizeLabel: "100 MB",
    layerCount: 17,
    vulnerabilityCount: 17,
    environment: "production",
    updatedLabel: "Updated 2h ago",
    port: 8080,
    digest: "sha256:0a8f66ce911c",
    lastScannedAtIso: "2026-04-27T08:58:00.000Z",
  },
  {
    id: "harbor-payments-svc",
    name: "payments-svc",
    tag: "v2.0.1",
    repository: "registry.istad.co/production",
    architecture: "amd64",
    distro: "alpine:3.18",
    sizeLabel: "247 MB",
    layerCount: 42,
    vulnerabilityCount: 17,
    environment: "production",
    updatedLabel: "Updated 4h ago",
    port: 8080,
    digest: "sha256:3fa85f64f4d3",
    lastScannedAtIso: "2026-04-27T03:58:00.000Z",
  },
  {
    id: "harbor-frontend",
    name: "frontend",
    tag: "v3.2.0-node",
    repository: "registry.istad.co/production",
    architecture: "amd64",
    distro: "alpine:3.19",
    sizeLabel: "214 MB",
    layerCount: 38,
    vulnerabilityCount: 12,
    environment: "production",
    updatedLabel: "Updated 30m ago",
    port: 8080,
    digest: "sha256:148bf2340a3d",
    lastScannedAtIso: "2026-04-27T10:31:00.000Z",
  },
  {
    id: "harbor-catalog-api",
    name: "catalog-api",
    tag: "v1.12.4",
    repository: "registry.istad.co/staging",
    architecture: "amd64",
    distro: "debian:12-slim",
    sizeLabel: "168 MB",
    layerCount: 28,
    vulnerabilityCount: 7,
    environment: "staging",
    updatedLabel: "Updated 6h ago",
    port: 3000,
    digest: "sha256:77c50d4fc6ed",
    lastScannedAtIso: "2026-04-27T01:20:00.000Z",
  },
  {
    id: "harbor-worker",
    name: "background-worker",
    tag: "v4.3.1",
    repository: "registry.istad.co/production",
    architecture: "amd64",
    distro: "alpine:3.18",
    sizeLabel: "122 MB",
    layerCount: 19,
    vulnerabilityCount: 9,
    environment: "production",
    updatedLabel: "Updated 1d ago",
    port: 8081,
    digest: "sha256:4921a78db212",
    lastScannedAtIso: "2026-04-26T12:58:00.000Z",
  },
  {
    id: "harbor-billing",
    name: "billing-service",
    tag: "v2.4.1-alpine",
    repository: "registry.istad.co/staging",
    architecture: "amd64",
    distro: "alpine:3.18",
    sizeLabel: "144 MB",
    layerCount: 24,
    vulnerabilityCount: 5,
    environment: "staging",
    updatedLabel: "Updated 2h ago",
    port: 8080,
    digest: "sha256:0b2345bc4df9",
    lastScannedAtIso: "2026-04-27T07:50:00.000Z",
  },
  {
    id: "harbor-reporting",
    name: "reporting-ui",
    tag: "latest",
    repository: "registry.istad.co/staging",
    architecture: "arm64",
    distro: "node:20-alpine",
    sizeLabel: "180 MB",
    layerCount: 31,
    vulnerabilityCount: 3,
    environment: "staging",
    updatedLabel: "Updated 12h ago",
    port: 3000,
    digest: "sha256:9814cb1288a1",
    lastScannedAtIso: null,
  },
  {
    id: "harbor-monitor",
    name: "monitor-agent",
    tag: "v0.9.5",
    repository: "registry.istad.co/production",
    architecture: "amd64",
    distro: "alpine:3.18",
    sizeLabel: "84 MB",
    layerCount: 14,
    vulnerabilityCount: 2,
    environment: "production",
    updatedLabel: "Updated 8h ago",
    port: 9090,
    digest: "sha256:83ec91ff21a2",
    lastScannedAtIso: "2026-04-27T05:42:00.000Z",
  },
  {
    id: "harbor-gateway",
    name: "api-gateway",
    tag: "v1.15.2",
    repository: "registry.istad.co/production",
    architecture: "amd64",
    distro: "distroless",
    sizeLabel: "92 MB",
    layerCount: 11,
    vulnerabilityCount: 0,
    environment: "production",
    updatedLabel: "Updated 20m ago",
    port: 8080,
    digest: "sha256:43ab553fe146",
    lastScannedAtIso: "2026-04-27T10:47:00.000Z",
  },
];

const baseVulnerabilities: ImageScannerVulnerabilityRecord[] = [
  {
    id: "vuln-1",
    cveId: "CVE-2024-21626",
    packageName: "runc",
    packageVersion: "1.1.7",
    severity: "critical",
    fixedIn: "1.1.12",
    cvssScore: 9.8,
    fixable: true,
  },
  {
    id: "vuln-2",
    cveId: "CVE-2023-47038",
    packageName: "perl",
    packageVersion: "5.36.0-r0",
    severity: "critical",
    fixedIn: "5.36.1-r0",
    cvssScore: 9.1,
    fixable: true,
  },
  {
    id: "vuln-3",
    cveId: "CVE-2024-0727",
    packageName: "openssl",
    packageVersion: "3.1.3-r0",
    severity: "critical",
    fixedIn: "3.1.4-r0",
    cvssScore: 8.9,
    fixable: true,
  },
  {
    id: "vuln-4",
    cveId: "CVE-2023-6246",
    packageName: "glibc",
    packageVersion: "2.37-r3",
    severity: "critical",
    fixedIn: "No fix",
    cvssScore: 8.4,
    fixable: false,
  },
  {
    id: "vuln-5",
    cveId: "CVE-2024-28182",
    packageName: "nghttp2",
    packageVersion: "1.57.0-r0",
    severity: "high",
    fixedIn: "1.57.0-r1",
    cvssScore: 7.5,
    fixable: true,
  },
  {
    id: "vuln-6",
    cveId: "CVE-2024-2511",
    packageName: "libssl3",
    packageVersion: "3.1.3-r0",
    severity: "high",
    fixedIn: "3.1.5-r0",
    cvssScore: 7.1,
    fixable: true,
  },
  {
    id: "vuln-7",
    cveId: "CVE-2023-52425",
    packageName: "libexpat",
    packageVersion: "2.5.0-r1",
    severity: "high",
    fixedIn: "2.6.0-r1",
    cvssScore: 7,
    fixable: true,
  },
  {
    id: "vuln-8",
    cveId: "CVE-2024-24788",
    packageName: "golang-net",
    packageVersion: "0.17.0",
    severity: "high",
    fixedIn: "0.23.0",
    cvssScore: 6.8,
    fixable: true,
  },
  {
    id: "vuln-9",
    cveId: "CVE-2023-46487",
    packageName: "nghttp2",
    packageVersion: "1.57.0-r0",
    severity: "high",
    fixedIn: "1.57.0-r1",
    cvssScore: 6.5,
    fixable: true,
  },
  {
    id: "vuln-10",
    cveId: "CVE-2024-5171",
    packageName: "libaom",
    packageVersion: "3.6.1-r0",
    severity: "high",
    fixedIn: "No fix",
    cvssScore: 6.2,
    fixable: false,
  },
  {
    id: "vuln-11",
    cveId: "CVE-2024-1737",
    packageName: "bind-libs",
    packageVersion: "9.18.19-r0",
    severity: "medium",
    fixedIn: "No fix",
    cvssScore: 5.3,
    fixable: false,
  },
  {
    id: "vuln-12",
    cveId: "CVE-2024-3596",
    packageName: "freeradius",
    packageVersion: "3.0.26-r0",
    severity: "medium",
    fixedIn: "3.0.27-r0",
    cvssScore: 5.1,
    fixable: true,
  },
  {
    id: "vuln-13",
    cveId: "CVE-2024-2398",
    packageName: "curl",
    packageVersion: "8.5.0-r0",
    severity: "medium",
    fixedIn: "8.6.0-r0",
    cvssScore: 4.8,
    fixable: true,
  },
  {
    id: "vuln-14",
    cveId: "CVE-2023-51767",
    packageName: "openssh",
    packageVersion: "9.5p1-r8",
    severity: "medium",
    fixedIn: "9.6p1-r0",
    cvssScore: 4.6,
    fixable: true,
  },
  {
    id: "vuln-15",
    cveId: "CVE-2024-0553",
    packageName: "gnutls",
    packageVersion: "3.8.1-r0",
    severity: "medium",
    fixedIn: "3.8.3-r0",
    cvssScore: 4.4,
    fixable: true,
  },
  {
    id: "vuln-16",
    cveId: "CVE-2023-45853",
    packageName: "zlib",
    packageVersion: "1.2.13-r1",
    severity: "low",
    fixedIn: "No fix",
    cvssScore: 3.2,
    fixable: false,
  },
  {
    id: "vuln-17",
    cveId: "CVE-2023-2953",
    packageName: "openldap",
    packageVersion: "2.6.6-r0",
    severity: "low",
    fixedIn: "No fix",
    cvssScore: 2.9,
    fixable: false,
  },
];

const defaultExternalRegistryDraft: ExternalRegistryDraft = {
  registryUrl: "",
  imageName: "",
  imageTag: "latest",
  privateRegistry: false,
  username: "",
  password: "",
};

const defaultGitRepositoryDraft: GitRepositoryDraft = {
  repositoryUrl: "",
  branchOrTag: "main",
  dockerfilePath: "Dockerfile",
  buildContext: ".",
  targetImageName: "",
  imageTag: "",
  privateRepository: false,
  username: "",
  password: "",
};

export function createImageScannerEnvVar(): ImageScannerEnvironmentVariable {
  return {
    id: globalThis.crypto?.randomUUID?.() ?? `env-${Date.now()}`,
    key: "",
    value: "",
  };
}

export function createDefaultDeployDraft(): ImageScannerDeployDraft {
  return {
    deploymentName: "frontend",
    namespace: "default",
    replicas: 3,
    containerPort: 8080,
    envVars: [],
  };
}

export function createDefaultImageScannerState(): ImageScannerWorkspaceState {
  return {
    stage: "source",
    activeSource: "harbor",
    selectedHarborImageId: harborRegistryImages[0]?.id ?? null,
    externalDraft: { ...defaultExternalRegistryDraft },
    gitDraft: { ...defaultGitRepositoryDraft },
    scanProgress: 0,
    completedLogCount: 0,
    result: null,
    deployDraft: createDefaultDeployDraft(),
    deployedAtIso: null,
  };
}

export function readImageScannerState(): ImageScannerWorkspaceState {
  if (typeof window === "undefined") {
    return createDefaultImageScannerState();
  }

  try {
    const raw = window.localStorage.getItem(IMAGE_SCANNER_STORAGE_KEY);
    if (!raw) {
      return createDefaultImageScannerState();
    }

    const parsed = JSON.parse(raw) as Partial<ImageScannerWorkspaceState>;
    const hydratedState: ImageScannerWorkspaceState = {
      ...createDefaultImageScannerState(),
      ...parsed,
      externalDraft: {
        ...defaultExternalRegistryDraft,
        ...parsed.externalDraft,
      },
      gitDraft: {
        ...defaultGitRepositoryDraft,
        ...parsed.gitDraft,
        branchOrTag: defaultGitRepositoryDraft.branchOrTag,
        dockerfilePath: defaultGitRepositoryDraft.dockerfilePath,
        buildContext: defaultGitRepositoryDraft.buildContext,
        targetImageName: defaultGitRepositoryDraft.targetImageName,
        imageTag: defaultGitRepositoryDraft.imageTag,
      },
      deployDraft: {
        ...createDefaultDeployDraft(),
        ...parsed.deployDraft,
        envVars: Array.isArray(parsed.deployDraft?.envVars)
          ? parsed.deployDraft?.envVars
          : [],
      },
    };

    if (hydratedState.stage === "scanning") {
      if (hydratedState.result) {
        hydratedState.stage = "results";
        hydratedState.scanProgress = 100;
        hydratedState.completedLogCount = imageScannerScanLogs.length;
      } else {
        hydratedState.stage = "source";
        hydratedState.scanProgress = 0;
        hydratedState.completedLogCount = 0;
      }
    }

    if (
      (hydratedState.stage === "results" || hydratedState.stage === "deploy")
      && !hydratedState.result
    ) {
      hydratedState.stage = "source";
      hydratedState.scanProgress = 0;
      hydratedState.completedLogCount = 0;
    }

    return hydratedState;
  } catch {
    return createDefaultImageScannerState();
  }
}

export function writeImageScannerState(state: ImageScannerWorkspaceState) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(
    IMAGE_SCANNER_STORAGE_KEY,
    JSON.stringify(state),
  );
}

export function getHarborImageById(imageId: string | null) {
  if (!imageId) {
    return null;
  }

  return harborRegistryImages.find((image) => image.id === imageId) ?? null;
}

export function inferContainerPort(imageName: string) {
  const normalized = imageName.toLowerCase();

  if (normalized.includes("redis")) {
    return 6379;
  }

  if (normalized.includes("postgres")) {
    return 5432;
  }

  if (normalized.includes("mysql")) {
    return 3306;
  }

  if (normalized.includes("mongo")) {
    return 27017;
  }

  if (normalized.includes("gateway")) {
    return 8080;
  }

  return 8080;
}

function sanitizeDeploymentName(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "frontend";
}

function getSourceEnvironmentLabel(result: ImageScannerResultRecord) {
  return result.environmentLabel.toLowerCase() === "production"
    ? "production"
    : "default";
}

export function deriveDeployDraftFromResult(
  result: ImageScannerResultRecord,
  currentEnvVars: ImageScannerEnvironmentVariable[] = [],
): ImageScannerDeployDraft {
  return {
    deploymentName: sanitizeDeploymentName(result.imageName),
    namespace: getSourceEnvironmentLabel(result),
    replicas: result.environmentLabel.toLowerCase() === "production" ? 3 : 1,
    containerPort: result.containerPort,
    envVars: currentEnvVars,
  };
}

export function summarizeSeverityCount(
  vulnerabilities: ImageScannerVulnerabilityRecord[],
  severity: ImageScannerSeverity,
) {
  return vulnerabilities.filter((entry) => entry.severity === severity).length;
}

export function buildExternalImageReference(draft: ExternalRegistryDraft) {
  const registry = draft.registryUrl.trim().replace(/\/+$/, "");
  const image = draft.imageName.trim().replace(/^\/+/, "");
  const tag = draft.imageTag.trim() || "latest";

  if (!registry || !image) {
    return "";
  }

  return `${registry}/${image}:${tag}`;
}

export function deriveGitRepositoryImageName(repositoryUrl: string) {
  let value = repositoryUrl.trim().replace(/[?#].*$/, "");
  while (value.endsWith("/")) {
    value = value.slice(0, -1);
  }

  const slashIndex = value.lastIndexOf("/");
  const rawName = slashIndex >= 0 ? value.slice(slashIndex + 1) : value;
  return rawName
    .replace(/\.git$/i, "")
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function normalizeGitImageTag(value: string) {
  const normalized = (value.trim() || "main")
    .replace(/[^A-Za-z0-9_.-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return normalized || "main";
}

export function buildGitImageReference(draft: GitRepositoryDraft) {
  const imageName = deriveGitRepositoryImageName(draft.repositoryUrl);
  const tag = normalizeGitImageTag("main");

  if (!imageName) {
    return "";
  }

  return `${imageName}:${tag}`;
}

export function createResultFromSource(state: ImageScannerWorkspaceState) {
  const nowIso = new Date().toISOString();

  if (state.activeSource === "harbor") {
    const selected = getHarborImageById(state.selectedHarborImageId) ?? harborRegistryImages[0];
    return createResultRecord({
      sourceKind: "harbor",
      imageName: selected.name,
      imageTag: selected.tag,
      fullReference: `${selected.repository}/${selected.name}:${selected.tag}`,
      registryLabel: selected.repository,
      digest: selected.digest,
      architecture: selected.architecture,
      distro: selected.distro,
      sizeLabel: selected.sizeLabel,
      layerCount: selected.layerCount,
      environmentLabel:
        selected.environment === "production" ? "production" : "staging",
      scannedAtIso: nowIso,
      containerPort: selected.port,
      durationSeconds: 2.4,
    });
  }

  if (state.activeSource === "external") {
    const fullReference = buildExternalImageReference(state.externalDraft);
    const imageName = state.externalDraft.imageName.trim() || "external-image";
    const imageTag = state.externalDraft.imageTag.trim() || "latest";
    return createResultRecord({
      sourceKind: "external",
      imageName: imageName.split("/").pop() || imageName,
      imageTag,
      fullReference,
      registryLabel:
        state.externalDraft.registryUrl.trim() || "external registry",
      digest: "sha256:48f05d4b112a",
      architecture: "amd64",
      distro: "alpine:3.19",
      sizeLabel: "152 MB",
      layerCount: 23,
      environmentLabel: "external",
      scannedAtIso: nowIso,
      containerPort: inferContainerPort(imageName),
      durationSeconds: 2.1,
    });
  }

  const fullReference = buildGitImageReference(state.gitDraft);
  const imageName =
    state.gitDraft.targetImageName.trim() ||
    deriveGitRepositoryImageName(state.gitDraft.repositoryUrl) ||
    "repo-build";
  const imageTag = normalizeGitImageTag(
    state.gitDraft.imageTag.trim() || state.gitDraft.branchOrTag.trim() || "main",
  );
  return createResultRecord({
    sourceKind: "git",
    imageName,
    imageTag,
    fullReference,
    registryLabel: state.gitDraft.repositoryUrl.trim() || "git repository",
    digest: "sha256:19d5a8c2c14f",
    architecture: "amd64",
    distro: "node:20-alpine",
    sizeLabel: "214 MB",
    layerCount: 38,
    environmentLabel: "build output",
    scannedAtIso: nowIso,
    containerPort: inferContainerPort(imageName),
    durationSeconds: 3.8,
  });
}

function createResultRecord({
  sourceKind,
  imageName,
  imageTag,
  fullReference,
  registryLabel,
  digest,
  architecture,
  distro,
  sizeLabel,
  layerCount,
  environmentLabel,
  scannedAtIso,
  containerPort,
  durationSeconds,
}: {
  sourceKind: ImageScannerSourceKind;
  imageName: string;
  imageTag: string;
  fullReference: string;
  registryLabel: string;
  digest: string;
  architecture: string;
  distro: string;
  sizeLabel: string;
  layerCount: number;
  environmentLabel: string;
  scannedAtIso: string;
  containerPort: number;
  durationSeconds: number;
}): ImageScannerResultRecord {
  return {
    id: `${sourceKind}-${imageName}-${imageTag}`,
    sourceKind,
    imageName,
    imageTag,
    fullReference,
    registryLabel,
    digest,
    architecture,
    distro,
    sizeLabel,
    layerCount,
    environmentLabel,
    scannerName: "Trivy",
    scannerVersion: "v0.48.2",
    durationSeconds,
    scannedAtIso,
    vulnerabilities: baseVulnerabilities,
    containerPort,
  };
}

export function getFixCoveragePercent(result: ImageScannerResultRecord) {
  const total = result.vulnerabilities.length;

  if (total === 0) {
    return 0;
  }

  const fixable = result.vulnerabilities.filter((entry) => entry.fixable).length;
  return Math.round((fixable / total) * 100);
}
