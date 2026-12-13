import type { CanvasImportedService } from "@/types/project-canvas";

export type GitTreeEntry = {
  path?: string;
  type?: string;
  sha?: string;
};

export type DetectFromTreeInput = {
  repoFullName: string;
  repoName: string;
  repoHtmlUrl: string;
  branch: string;
  rootPath?: string;
  tree: GitTreeEntry[];
};

export function normalizeDetectorRootPath(rootPath: string | null | undefined): string {
  if (!rootPath) return "";
  const cleaned = rootPath
    .trim()
    .replace(/\\/g, "/")
    .replace(/^\.\/+/, "")
    .replace(/^\/+|\/+$/g, "");
  return cleaned === "." ? "" : cleaned;
}

const MAX_SCAN_DEPTH = 6;

const IGNORED_PATH_SEGMENTS = new Set([
  ".git",
  ".github",
  ".gitlab",
  ".circleci",
  ".idea",
  ".vscode",
  ".gradle",
  "gradle",
  "node_modules",
  "target",
  "build",
  "dist",
  "out",
  ".next",
  ".nuxt",
  "__pycache__",
  ".venv",
  "venv",
  "vendor",
  "bin",
  "obj",
  "docs",
  "doc",
  "a-document",
  "a-helm",
  "a-docker-deployment",
  "docker-deployment",
  "helm",
  "charts",
  "k8s",
  "kubernetes",
  "terraform",
  "opentofu",
  "ansible",
  "config-repo",
  "scripts",
  "infra-kubespray",
  "kubespray",
  "test",
  "tests",
  "e2e",
  "fixtures",
  "examples",
  "samples",
  "common-libraries",
  "shared-libs",
  "shared-libraries",
]);

const LIBRARY_ONLY_DIR_PATTERNS = [
  /^common[-_]/i,
  /^shared[-_]/i,
  /[-_]common$/i,
  /[-_]shared$/i,
  /[-_]lib$/i,
  /[-_]libs$/i,
  /[-_]sdk$/i,
  /[-_]starter$/i,
  /[-_]api$/i,
  /[-_]domain(-core)?$/i,
  /[-_]application-service$/i,
  /[-_]application$/i,
  /[-_]dataaccess$/i,
  /[-_]persistence$/i,
  /[-_]message$/i,
  /[-_]messaging$/i,
  /[-_]infrastructure(-.+)?$/i,
  /[-_]adapter(-.+)?$/i,
  /[-_]model$/i,
  /[-_]dto$/i,
  /[-_]contracts?$/i,
];

const ENTRYPOINT_MODULE_SUFFIX = /[-_](main|boot|app|runner|launcher|bootstrap|container)$/i;

const JAVA_MANIFESTS = new Set(["pom.xml", "build.gradle", "build.gradle.kts"]);
const PYTHON_MANIFESTS = new Set(["pyproject.toml", "requirements.txt"]);

const MANIFEST_PRIORITY: Record<string, number> = {
  "pom.xml": 1,
  "build.gradle.kts": 2,
  "build.gradle": 3,
  "package.json": 4,
  "go.mod": 5,
  "Cargo.toml": 6,
  "pyproject.toml": 7,
  "requirements.txt": 8,
  Dockerfile: 9,
};

function isIgnoredPath(segments: string[]): boolean {
  return segments.some((segment) => IGNORED_PATH_SEGMENTS.has(segment.toLowerCase()));
}

function isInfraDockerDir(dirPath: string): boolean {
  const lower = dirPath.toLowerCase();
  return (
    lower.includes("docker")
    || lower.includes("infra")
    || lower.includes("kubespray")
    || lower.includes("deploy")
    || lower.includes("compose")
  );
}

function isLibraryDirName(dirName: string): boolean {
  return LIBRARY_ONLY_DIR_PATTERNS.some((pattern) => pattern.test(dirName));
}

function toSlug(raw: string): string {
  return (
    raw
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "") || "service"
  );
}

function deriveDisplayServiceName(
  dirPath: string,
  repoName: string,
): string {
  if (dirPath === ".") {
    return toSlug(repoName);
  }

  const parts = dirPath.split("/");
  const leaf = parts[parts.length - 1];

  // For hexagonal entrypoint modules like "a8s-billing-service/billing-main",
  // use the parent service directory name ("a8s-billing-service") when available.
  if (ENTRYPOINT_MODULE_SUFFIX.test(leaf)) {
    if (parts.length >= 2) {
      const parent = parts[parts.length - 2];
      // Avoid generic container folders like "core-services" or "services"
      if (
        !/^(services|core-services|operational-services|dev-tools|apps|microservices|backend|src)$/i.test(
          parent,
        )
      ) {
        return toSlug(parent);
      }
    }
    return toSlug(repoName);
  }

  return toSlug(leaf);
}

function inferServiceDetails(
  serviceName: string,
  manifest: string,
  dirFiles: Set<string>,
): {
  serviceType: string;
  framework: string;
  appPort: number;
  exposePublic: boolean;
} {
  const lowerName = serviceName.toLowerCase();
  const isGateway =
    lowerName.includes("gateway")
    || lowerName.includes("edge")
    || lowerName.includes("proxy")
    || lowerName.includes("bff");
  const isConfig =
    lowerName.includes("configserver") || lowerName.includes("config-service");
  const isDiscovery =
    lowerName.includes("eureka")
    || lowerName.includes("discovery")
    || lowerName.includes("registry");
  const isIam =
    lowerName === "iam"
    || lowerName.includes("iam-service")
    || lowerName.includes("auth-service");
  const isFrontend =
    lowerName.includes("web")
    || lowerName.includes("frontend")
    || lowerName.includes("client")
    || lowerName.includes("-ui")
    || lowerName.endsWith("ui")
    || lowerName.includes("admin-web");

  if (manifest === "pom.xml") {
    return {
      serviceType: isGateway
        ? "gateway"
        : isConfig || isDiscovery || isIam
          ? "infrastructure"
          : "backend",
      framework: "Spring Boot (Maven)",
      appPort: isConfig ? 8888 : isDiscovery ? 8761 : isIam ? 9090 : 8080,
      exposePublic: isGateway,
    };
  }

  if (manifest === "build.gradle" || manifest === "build.gradle.kts") {
    return {
      serviceType: isGateway
        ? "gateway"
        : isConfig || isDiscovery || isIam
          ? "infrastructure"
          : "backend",
      framework:
        manifest === "build.gradle.kts"
          ? "Spring Boot (Gradle KTS)"
          : "Spring Boot (Gradle)",
      appPort: isConfig ? 8888 : isDiscovery ? 8761 : isIam ? 9090 : 8080,
      exposePublic: isGateway,
    };
  }

  if (manifest === "package.json") {
    const hasNext = Array.from(dirFiles).some((f) => /^next\.config\./i.test(f));
    const hasVite = Array.from(dirFiles).some((f) => /^vite\.config\./i.test(f));
    const hasNuxt = Array.from(dirFiles).some((f) => /^nuxt\.config\./i.test(f));
    const hasAngular = dirFiles.has("angular.json");
    const hasNest = dirFiles.has("nest-cli.json");

    if (hasNext) {
      return {
        serviceType: "frontend",
        framework: "Next.js",
        appPort: 3000,
        exposePublic: true,
      };
    }
    if (hasNuxt) {
      return {
        serviceType: "frontend",
        framework: "Nuxt",
        appPort: 3000,
        exposePublic: true,
      };
    }
    if (hasVite) {
      return {
        serviceType: "frontend",
        framework: "React / Vite",
        appPort: 3000,
        exposePublic: true,
      };
    }
    if (hasAngular) {
      return {
        serviceType: "frontend",
        framework: "Angular",
        appPort: 4200,
        exposePublic: true,
      };
    }
    if (hasNest) {
      return {
        serviceType: isGateway ? "gateway" : "backend",
        framework: "NestJS",
        appPort: 3000,
        exposePublic: isGateway,
      };
    }

    return {
      serviceType: isFrontend ? "frontend" : isGateway ? "gateway" : "backend",
      framework: isFrontend ? "Node.js / Frontend" : "Node.js",
      appPort: 3000,
      exposePublic: isFrontend || isGateway,
    };
  }

  if (manifest === "go.mod") {
    return {
      serviceType: isGateway ? "gateway" : "backend",
      framework: "Go",
      appPort: 8080,
      exposePublic: isGateway,
    };
  }

  if (manifest === "Cargo.toml") {
    return {
      serviceType: isGateway ? "gateway" : "backend",
      framework: "Rust",
      appPort: 8080,
      exposePublic: isGateway,
    };
  }

  if (manifest.endsWith(".csproj")) {
    return {
      serviceType: isGateway ? "gateway" : "backend",
      framework: ".NET",
      appPort: 8080,
      exposePublic: isGateway,
    };
  }

  if (PYTHON_MANIFESTS.has(manifest)) {
    const hasManagePy = dirFiles.has("manage.py");
    return {
      serviceType: isGateway ? "gateway" : "backend",
      framework: hasManagePy ? "Python (Django)" : "Python",
      appPort: 8000,
      exposePublic: isGateway,
    };
  }

  return {
    serviceType: isFrontend ? "frontend" : isGateway ? "gateway" : "backend",
    framework: "Docker",
    appPort: 8080,
    exposePublic: isFrontend || isGateway,
  };
}

export function detectMicroservicesFromGitTree(
  input: DetectFromTreeInput,
): CanvasImportedService[] {
  const { repoFullName, repoName, repoHtmlUrl, branch, rootPath, tree } = input;
  const normalizedRoot = normalizeDetectorRootPath(rootPath);
  const rootPrefix = normalizedRoot ? `${normalizedRoot}/` : "";
  const rootDepth = normalizedRoot ? normalizedRoot.split("/").length : 0;

  const manifestsByDir = new Map<string, Set<string>>();
  const directFilesByDir = new Map<string, Set<string>>();
  const dockerfilesByDir = new Map<string, string>();
  const allBlobPaths: string[] = [];

  for (const entry of tree) {
    if (entry.type !== "blob" || !entry.path) {
      continue;
    }

    if (rootPrefix && !entry.path.startsWith(rootPrefix)) {
      continue;
    }

    const parts = entry.path.split("/");
    const fileName = parts[parts.length - 1];
    const dirParts = parts.slice(0, -1);
    const relativeDirParts = dirParts.slice(rootDepth);

    if (isIgnoredPath(relativeDirParts)) {
      continue;
    }

    allBlobPaths.push(entry.path);

    if (relativeDirParts.length > MAX_SCAN_DEPTH) {
      continue;
    }

    const dirPath = dirParts.length === 0 ? "." : dirParts.join("/");

    if (!directFilesByDir.has(dirPath)) {
      directFilesByDir.set(dirPath, new Set());
    }
    directFilesByDir.get(dirPath)!.add(fileName);

    if (fileName === "Dockerfile") {
      dockerfilesByDir.set(dirPath, entry.path);
    }

    const isCsproj = fileName.endsWith(".csproj");
    if (fileName in MANIFEST_PRIORITY || isCsproj) {
      if (!manifestsByDir.has(dirPath)) {
        manifestsByDir.set(dirPath, new Set());
      }
      manifestsByDir.get(dirPath)!.add(fileName);
    }
  }

  // Pre-index runnable entrypoints per module directory from allBlobPaths
  const javaRunnableDirs = new Set<string>();
  const rustRunnableDirs = new Set<string>();
  const goCmdEntrypoints = new Map<string, string[]>(); // goModDir -> ["cmd/api", "cmd/worker"]
  const pythonRunnableDirs = new Set<string>();
  const nodeAppDirs = new Set<string>();

  const manifestDirs = Array.from(manifestsByDir.keys());

  // Sort longest paths first so nested modules claim their own files before parent dirs
  const sortedManifestDirs = [...manifestDirs].sort(
    (a, b) => (b === "." ? 0 : b.length) - (a === "." ? 0 : a.length),
  );

  function findOwningManifestDir(blobPath: string): string | null {
    for (const dir of sortedManifestDirs) {
      if (dir === ".") {
        return ".";
      }
      if (blobPath.startsWith(`${dir}/`)) {
        return dir;
      }
    }
    return null;
  }

  for (const blobPath of allBlobPaths) {
    const ownerDir = findOwningManifestDir(blobPath);
    if (!ownerDir) {
      continue;
    }
    const relPath = ownerDir === "." ? blobPath : blobPath.slice(ownerDir.length + 1);
    const lowerRel = relPath.toLowerCase();

    // Java / Kotlin / Groovy Spring Boot runnable indicators
    if (
      /^src\/main\/(java|kotlin|groovy)\/.*(application|main|app|server)\.(java|kt|groovy)$/i.test(
        relPath,
      )
      || /^src\/main\/resources\/(application|bootstrap)(-[a-z0-9_-]+)?\.(ya?ml|properties)$/i.test(
        relPath,
      )
    ) {
      javaRunnableDirs.add(ownerDir);
    }

    // Rust binary entrypoint
    if (lowerRel === "src/main.rs") {
      rustRunnableDirs.add(ownerDir);
    }

    // Go cmd/<svc>/main.go
    const goCmdMatch = relPath.match(/^cmd\/([^/]+)\/main\.go$/i);
    if (goCmdMatch) {
      const list = goCmdEntrypoints.get(ownerDir) ?? [];
      list.push(`cmd/${goCmdMatch[1]}`);
      goCmdEntrypoints.set(ownerDir, list);
    }

    // Python runnable entrypoints
    if (
      /^(main|app|server|manage|wsgi|asgi)\.py$/i.test(relPath)
      || /^(src|app)\/(main|app|server|wsgi|asgi)\.py$/i.test(relPath)
    ) {
      pythonRunnableDirs.add(ownerDir);
    }

    // Node.js runnable framework / server indicators
    if (
      /^(next|vite|nuxt)\.config\.(js|mjs|cjs|ts)$/i.test(relPath)
      || relPath === "angular.json"
      || relPath === "nest-cli.json"
      || /^(src\/)?(server|main|app)\.(ts|js|mjs|cjs)$/i.test(relPath)
    ) {
      nodeAppDirs.add(ownerDir);
    }
  }

  const hasChildManifests = manifestDirs.some((dir) => dir !== ".");
  const javaManifestDirs = manifestDirs.filter((dir) => {
    const manifests = manifestsByDir.get(dir);
    return manifests && Array.from(manifests).some((m) => JAVA_MANIFESTS.has(m));
  });
  const hasAnyJavaRunnable = javaManifestDirs.some((dir) => javaRunnableDirs.has(dir));

  type DetectedCandidate = {
    dirPath: string;
    displayName: string;
    manifest: string;
    dockerfilePath?: string;
    dirFiles: Set<string>;
  };

  const candidates: DetectedCandidate[] = [];

  for (const dirPath of manifestDirs) {
    // Skip root parent/aggregator manifest when child modules exist
    if (hasChildManifests && dirPath === ".") {
      continue;
    }

    const manifests = manifestsByDir.get(dirPath)!;
    const sortedManifests = Array.from(manifests).sort(
      (a, b) => (MANIFEST_PRIORITY[a] ?? 50) - (MANIFEST_PRIORITY[b] ?? 50),
    );
    const primaryManifest = sortedManifests[0];
    const dirFiles = directFilesByDir.get(dirPath) ?? new Set<string>();
    const leafName = dirPath === "." ? repoName : dirPath.split("/").pop() || repoName;

    // Resolve Dockerfile from this dir or directly from parent service dir for *-main modules
    let dockerfilePath = dockerfilesByDir.get(dirPath);
    if (!dockerfilePath && ENTRYPOINT_MODULE_SUFFIX.test(leafName) && dirPath.includes("/")) {
      const parentDir = dirPath.slice(0, dirPath.lastIndexOf("/"));
      dockerfilePath = dockerfilesByDir.get(parentDir);
    }

    // 1. Java / Kotlin (Maven or Gradle)
    if (JAVA_MANIFESTS.has(primaryManifest)) {
      if (javaManifestDirs.length > 1 && hasAnyJavaRunnable) {
        // Multi-module Java repo: only keep runnable modules (skip libraries & hexagonal sub-modules)
        if (!javaRunnableDirs.has(dirPath)) {
          continue;
        }
        // Double-check library-named directories unless they explicitly have an *Application class
        if (isLibraryDirName(leafName) && !ENTRYPOINT_MODULE_SUFFIX.test(leafName)) {
          continue;
        }
      } else if (javaManifestDirs.length > 1 && isLibraryDirName(leafName)) {
        // Fallback safety net when no runnable indicator matched anywhere
        continue;
      }

      candidates.push({
        dirPath,
        displayName: deriveDisplayServiceName(dirPath, repoName),
        manifest: primaryManifest,
        dockerfilePath,
        dirFiles,
      });
      continue;
    }

    // 2. Go (handle multi-binary cmd/<service>/main.go repos)
    if (primaryManifest === "go.mod") {
      const cmdDirs = goCmdEntrypoints.get(dirPath);
      if (cmdDirs && cmdDirs.length > 1) {
        for (const cmdSubdir of cmdDirs.sort()) {
          const fullCmdPath = dirPath === "." ? cmdSubdir : `${dirPath}/${cmdSubdir}`;
          const cmdName = cmdSubdir.split("/").pop() || repoName;
          candidates.push({
            dirPath: fullCmdPath,
            displayName: toSlug(cmdName),
            manifest: "go.mod",
            dockerfilePath: dockerfilesByDir.get(fullCmdPath) || dockerfilePath,
            dirFiles,
          });
        }
        continue;
      }

      candidates.push({
        dirPath,
        displayName: deriveDisplayServiceName(dirPath, repoName),
        manifest: "go.mod",
        dockerfilePath,
        dirFiles,
      });
      continue;
    }

    // 3. Node.js / TypeScript
    if (primaryManifest === "package.json") {
      const inSharedPackageContainer = /(^|\/)(packages|libs|shared|types)\//i.test(dirPath);
      if (inSharedPackageContainer && !nodeAppDirs.has(dirPath) && !dockerfilePath) {
        continue;
      }
      if (isLibraryDirName(leafName) && !nodeAppDirs.has(dirPath) && !dockerfilePath) {
        continue;
      }

      candidates.push({
        dirPath,
        displayName: deriveDisplayServiceName(dirPath, repoName),
        manifest: "package.json",
        dockerfilePath,
        dirFiles,
      });
      continue;
    }

    // 4. Rust
    if (primaryManifest === "Cargo.toml") {
      if (manifestDirs.length > 1 && !rustRunnableDirs.has(dirPath) && !dockerfilePath) {
        continue;
      }
      candidates.push({
        dirPath,
        displayName: deriveDisplayServiceName(dirPath, repoName),
        manifest: "Cargo.toml",
        dockerfilePath,
        dirFiles,
      });
      continue;
    }

    // 5. Python
    if (PYTHON_MANIFESTS.has(primaryManifest)) {
      if (manifestDirs.length > 1 && !pythonRunnableDirs.has(dirPath) && !dockerfilePath && isLibraryDirName(leafName)) {
        continue;
      }
      candidates.push({
        dirPath,
        displayName: deriveDisplayServiceName(dirPath, repoName),
        manifest: primaryManifest,
        dockerfilePath,
        dirFiles,
      });
      continue;
    }

    // 6. .NET
    if (primaryManifest.endsWith(".csproj")) {
      if (isLibraryDirName(leafName) && !dockerfilePath) {
        continue;
      }
      candidates.push({
        dirPath,
        displayName: deriveDisplayServiceName(dirPath, repoName),
        manifest: primaryManifest,
        dockerfilePath,
        dirFiles,
      });
      continue;
    }

    // 7. Standalone Dockerfile (skip infra/deployment folders and parent dirs of already-detected services)
    if (primaryManifest === "Dockerfile") {
      if (isInfraDockerDir(dirPath)) {
        continue;
      }
      const isParentOfChildManifest = manifestDirs.some(
        (other) => other !== dirPath && other.startsWith(`${dirPath}/`),
      );
      if (isParentOfChildManifest) {
        continue;
      }

      candidates.push({
        dirPath,
        displayName: deriveDisplayServiceName(dirPath, repoName),
        manifest: "Dockerfile",
        dockerfilePath: dockerfilePath || (dirPath === "." ? "Dockerfile" : `${dirPath}/Dockerfile`),
        dirFiles,
      });
    }
  }

  // Deduplicate display names if two services share the same leaf name
  const nameCounts = new Map<string, number>();
  for (const candidate of candidates) {
    nameCounts.set(candidate.displayName, (nameCounts.get(candidate.displayName) ?? 0) + 1);
  }

  const services: CanvasImportedService[] = candidates
    .sort((a, b) => a.displayName.localeCompare(b.displayName))
    .map((candidate) => {
      const hasCollision = (nameCounts.get(candidate.displayName) ?? 0) > 1;
      const resolvedName =
        hasCollision && candidate.dirPath !== "."
          ? toSlug(candidate.dirPath.replace(/\//g, "-"))
          : candidate.displayName;

      const details = inferServiceDetails(
        resolvedName,
        candidate.manifest,
        candidate.dirFiles,
      );

      return {
        id: `${repoFullName}:${candidate.dirPath}:${resolvedName}`,
        name: resolvedName,
        serviceModule: candidate.dirPath === "." ? "" : candidate.dirPath,
        hasDockerfile: Boolean(candidate.dockerfilePath),
        dockerfilePath: candidate.dockerfilePath,
        path: candidate.dirPath,
        manifest: candidate.manifest,
        repoProvider: "github",
        repoUrl: repoHtmlUrl,
        repoFullName,
        branch,
        serviceType: details.serviceType,
        framework: details.framework,
        appPort: details.appPort,
        exposePublic: details.exposePublic,
        primaryPublic: false,
        repoCredentialsId: "",
        env: [],
        runtimeConfigFile: null,
        relationships: [],
        dependsOn: [],
      };
    });

  // Designate a single primary public service (prefer gateway, then frontend, then single service)
  const primaryCandidate =
    services.find((s) => s.serviceType === "gateway")
    || services.find((s) => s.exposePublic)
    || (services.length === 1 ? services[0] : null);

  if (primaryCandidate) {
    primaryCandidate.exposePublic = true;
    primaryCandidate.primaryPublic = true;
  }

  return services;
}
