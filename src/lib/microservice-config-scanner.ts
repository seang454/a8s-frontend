import type {
  CanvasExtraPort,
  CanvasFlowEdge,
  CanvasFlowNode,
  CanvasImportedService,
  CanvasLocalhostFinding,
  CanvasRelationship,
} from "@/types/project-canvas";

export type ScannedServiceFiles = {
  configFiles: Array<{ path: string; content: string }>;
  buildFiles: Array<{ path: string; content: string }>;
  sourceFiles: Array<{ path: string; content: string }>;
  envFiles: Array<{ path: string; content: string }>;
  dockerfileContent?: string | null;
};

export type UnresolvedLocalhostWarning = {
  serviceId: string;
  serviceName: string;
  key: string;
  url: string;
  sourceFile: string;
  kind: "service" | "infra";
};

function normalizeToken(value: string) {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function unwrapSpringPlaceholder(raw: string): string {
  const trimmed = raw.trim().replace(/^['"]|['"]$/g, "");
  const match = trimmed.match(/^\$\{[^:}]+:([^}]+)\}$/);
  return match ? match[1].trim() : trimmed;
}

function parsePositivePort(raw: string | undefined | null): number | null {
  if (!raw) return null;
  const resolved = unwrapSpringPlaceholder(raw);
  const num = Number.parseInt(resolved, 10);
  if (!Number.isFinite(num) || num <= 0 || num > 65535) return null;
  return num;
}

/**
 * Lightweight dotted-key extractor for Spring application.yml / bootstrap.yml
 * and application.properties without needing a full YAML runtime parser.
 */
export function extractYamlOrPropsMap(content: string, filePath: string): Map<string, string> {
  const map = new Map<string, string>();
  const isProperties = filePath.toLowerCase().endsWith(".properties");
  const lines = content.split(/\r?\n/);

  if (isProperties) {
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#") || line.startsWith("!")) continue;
      const eqIdx = line.indexOf("=");
      const colonIdx = line.indexOf(":");
      const sepIdx = eqIdx >= 0 ? eqIdx : colonIdx;
      if (sepIdx <= 0) continue;
      const key = line.slice(0, sepIdx).trim();
      const val = line.slice(sepIdx + 1).trim();
      if (key && val) {
        map.set(key, val);
      }
    }
    return map;
  }

  const stack: Array<{ indent: number; key: string }> = [];
  for (const rawLine of lines) {
    const withoutComment = rawLine.replace(/\s+#.*$/, "");
    if (!withoutComment.trim() || withoutComment.trim().startsWith("#") || withoutComment.trim() === "---") {
      continue;
    }
    const indent = withoutComment.match(/^(\s*)/)?.[1].length ?? 0;
    const trimmed = withoutComment.trim();
    if (trimmed.startsWith("- ")) {
      const itemText = trimmed.slice(2).trim();
      const itemMatch = itemText.match(/^([A-Za-z0-9_.-]+)\s*:\s*(.*)$/);
      if (itemMatch) {
        const parentPrefix = stack.map((item) => item.key).join(".");
        const fullKey = parentPrefix ? `${parentPrefix}.${itemMatch[1]}` : itemMatch[1];
        if (itemMatch[2]) {
          map.set(fullKey, itemMatch[2].trim());
        }
      }
      continue;
    }

    const kvMatch = trimmed.match(/^([A-Za-z0-9_.-]+)\s*:\s*(.*)$/);
    if (!kvMatch) continue;
    const [, key, value] = kvMatch;

    while (stack.length > 0 && stack[stack.length - 1].indent >= indent) {
      stack.pop();
    }

    if (value && value !== "|" && value !== ">") {
      const fullKey = [...stack.map((item) => item.key), key].join(".");
      map.set(fullKey, value.trim());
    } else {
      stack.push({ indent, key });
    }
  }

  return map;
}

export function extractServicePortInfo(files: ScannedServiceFiles): {
  appPort: number | null;
  extraPorts: CanvasExtraPort[];
  healthPath: string | null;
} {
  let appPort: number | null = null;
  let grpcPort: number | null = null;
  let rsocketPort: number | null = null;
  let contextPath: string | null = null;

  for (const file of files.configFiles) {
    const kv = extractYamlOrPropsMap(file.content, file.path);
    if (appPort === null) {
      const rawServerPort = kv.get("server.port");
      if (rawServerPort !== undefined) {
        const resolved = unwrapSpringPlaceholder(rawServerPort);
        // server.port: 0 means ephemeral in Eureka; Kubernetes pods use 8080.
        appPort = resolved === "0" ? 8080 : parsePositivePort(rawServerPort);
      }
    }
    if (grpcPort === null) {
      grpcPort = parsePositivePort(kv.get("grpc.server.port"));
    }
    if (rsocketPort === null) {
      rsocketPort = parsePositivePort(kv.get("spring.rsocket.server.port"));
    }
    if (!contextPath) {
      const rawCtx = kv.get("server.servlet.context-path") || kv.get("spring.webflux.base-path");
      if (rawCtx) {
        const cleaned = unwrapSpringPlaceholder(rawCtx);
        if (cleaned.startsWith("/") && cleaned !== "/") {
          contextPath = cleaned.replace(/\/+$/, "");
        }
      }
    }
  }

  if (appPort === null && files.dockerfileContent) {
    const exposeMatch = files.dockerfileContent.match(/^\s*EXPOSE\s+(\d+)/im);
    if (exposeMatch) {
      appPort = parsePositivePort(exposeMatch[1]);
    }
  }

  if (appPort === null) {
    for (const envFile of files.envFiles) {
      const portMatch = envFile.content.match(/^\s*PORT\s*=\s*['"]?(\d+)/m);
      if (portMatch) {
        appPort = parsePositivePort(portMatch[1]);
        break;
      }
    }
  }

  const extraPorts: CanvasExtraPort[] = [];
  if (grpcPort && grpcPort !== appPort) {
    extraPorts.push({ name: "grpc", port: grpcPort, protocol: "TCP" });
  }
  if (rsocketPort && rsocketPort !== appPort) {
    extraPorts.push({ name: "rsocket", port: rsocketPort, protocol: "TCP" });
  }

  const healthPath = contextPath ? `${contextPath}/actuator/health` : null;
  return { appPort, extraPorts, healthPath };
}

function isDiscoveryRole(service: Pick<CanvasImportedService, "name" | "serviceType" | "appPort">) {
  const n = service.name.toLowerCase();
  return service.serviceType === "registry" || n.includes("eureka") || n.includes("discovery") || service.appPort === 8761;
}

function isConfigRole(service: Pick<CanvasImportedService, "name" | "serviceType" | "appPort">) {
  const n = service.name.toLowerCase();
  return n.includes("config") || service.appPort === 8888;
}

function isGatewayRole(service: Pick<CanvasImportedService, "name" | "serviceType">) {
  const n = service.name.toLowerCase();
  return service.serviceType === "gateway" || n.includes("gateway");
}

function addRelationshipUnique(
  list: CanvasRelationship[],
  dependsOn: Set<string>,
  kind: string,
  targetName: string,
  sourceName: string,
) {
  if (!targetName || targetName === sourceName) return;
  dependsOn.add(targetName);
  if (!list.some((item) => item.name === kind && item.value === targetName)) {
    list.push({
      id: `${kind}:${targetName}`,
      name: kind,
      value: targetName,
    });
  }
}

function inferInfraEnvKey(url: string, rawKey: string): { envKey: string; isServiceLike: boolean } {
  const lowerUrl = url.toLowerCase();
  const lowerKey = rawKey.toLowerCase();

  if (lowerUrl.includes("jdbc:postgresql") || lowerUrl.includes(":5432") || lowerKey.includes("datasource")) {
    return { envKey: "SPRING_DATASOURCE_URL", isServiceLike: false };
  }
  if (lowerUrl.includes("jdbc:mysql") || lowerUrl.includes(":3306")) {
    return { envKey: "SPRING_DATASOURCE_URL", isServiceLike: false };
  }
  if (lowerUrl.includes("mongodb://") || lowerUrl.includes(":27017") || lowerKey.includes("mongodb")) {
    return { envKey: "SPRING_DATA_MONGODB_URI", isServiceLike: false };
  }
  if (lowerUrl.includes("redis://") || lowerUrl.includes(":6379") || lowerKey.includes("redis")) {
    return { envKey: "SPRING_DATA_REDIS_HOST", isServiceLike: false };
  }
  if (lowerUrl.includes(":9092") || lowerKey.includes("kafka")) {
    return { envKey: "SPRING_KAFKA_BOOTSTRAP_SERVERS", isServiceLike: false };
  }
  if (lowerUrl.includes(":5672") || lowerKey.includes("rabbitmq")) {
    return { envKey: "SPRING_RABBITMQ_HOST", isServiceLike: false };
  }
  if (lowerKey.includes("eureka") || lowerUrl.includes("/eureka")) {
    return { envKey: "EUREKA_CLIENT_SERVICEURL_DEFAULTZONE", isServiceLike: true };
  }
  if (lowerKey.includes("config") || lowerUrl.includes("configserver:")) {
    return { envKey: "SPRING_CONFIG_IMPORT", isServiceLike: true };
  }
  if (lowerKey.includes("issuer-uri") || lowerKey.includes("jwk-set-uri")) {
    return { envKey: "SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_ISSUER_URI", isServiceLike: false };
  }

  return {
    envKey: rawKey.toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "UPSTREAM_BASE_URL",
    isServiceLike: true,
  };
}

function findServiceByHostOrPort(
  url: string,
  portToService: Map<number, string>,
  nameToService: Map<string, string>,
): string | null {
  const lbMatch = url.match(/lb:\/\/([A-Za-z0-9._-]+)/i);
  if (lbMatch) {
    const target = nameToService.get(normalizeToken(lbMatch[1]));
    if (target) return target;
  }

  const hostPortMatch = url.match(/^(?:[a-z+]+:\/\/)?([A-Za-z0-9._-]+)(?::(\d+))?/i);
  if (hostPortMatch) {
    const host = normalizeToken(hostPortMatch[1]);
    const port = hostPortMatch[2] ? Number.parseInt(hostPortMatch[2], 10) : null;
    if (host && host !== "localhost" && host !== "127-0-0-1" && host !== "0-0-0-0") {
      const byHost = nameToService.get(host);
      if (byHost) return byHost;
    }
    if (port && portToService.has(port)) {
      return portToService.get(port) || null;
    }
  }

  return null;
}

/**
 * Layer A enrichment: extracts real listening ports, extra ports, healthPath,
 * service-to-service relationships, suggestedEnvKeys, and localhostFindings.
 */
export function enrichServicesWithLayerA(
  services: CanvasImportedService[],
  filesByServiceId: Map<string, ScannedServiceFiles>,
  composeContent?: string | null,
): CanvasImportedService[] {
  // Pass 1: Extract real ports for every service first so Port -> Service matching is accurate.
  const updated = services.map((service) => {
    const files = filesByServiceId.get(service.id);
    if (!files) return service;

    const portInfo = extractServicePortInfo(files);
    return {
      ...service,
      appPort: portInfo.appPort ?? service.appPort,
      extraPorts: portInfo.extraPorts.length ? portInfo.extraPorts : service.extraPorts,
      healthPath: portInfo.healthPath ?? service.healthPath ?? null,
    };
  });

  // Build unambiguous Port -> Service and Name -> Service lookup maps.
  const portCounts = new Map<number, number>();
  const portToService = new Map<number, string>();
  const nameToService = new Map<string, string>();
  const grpcPortToService = new Map<number, string>();

  for (const svc of updated) {
    nameToService.set(normalizeToken(svc.name), svc.name);
    if (svc.serviceModule) {
      nameToService.set(normalizeToken(svc.serviceModule), svc.name);
    }
    portCounts.set(svc.appPort, (portCounts.get(svc.appPort) ?? 0) + 1);
    for (const extra of svc.extraPorts || []) {
      if (extra.name === "grpc") {
        grpcPortToService.set(extra.port, svc.name);
      }
    }
  }

  for (const svc of updated) {
    if (portCounts.get(svc.appPort) === 1) {
      portToService.set(svc.appPort, svc.name);
    }
  }

  const defaultDiscovery = updated.find((s) => isDiscoveryRole(s))?.name || null;
  const defaultConfig = updated.find((s) => isConfigRole(s))?.name || null;

  // Pass 2: Scan config/build/source/env/compose files for relationships & localhost findings.
  return updated.map((svc) => {
    const files = filesByServiceId.get(svc.id);
    if (!files) return svc;

    const relationships: CanvasRelationship[] = [...(svc.relationships || [])];
    const dependsOn = new Set<string>(svc.dependsOn || []);
    const suggestedKeys = new Set<string>(svc.suggestedEnvKeys || []);
    const localhostFindings: CanvasLocalhostFinding[] = [];

    const combinedBuild = files.buildFiles.map((f) => f.content).join("\n");
    const hasEurekaStarter = /spring-cloud-starter-netflix-eureka-client/i.test(combinedBuild);
    const hasConfigStarter = /spring-cloud-starter-config/i.test(combinedBuild);

    if (hasEurekaStarter && defaultDiscovery && !isDiscoveryRole(svc)) {
      addRelationshipUnique(relationships, dependsOn, "service_registry", defaultDiscovery, svc.name);
    }
    if (hasConfigStarter && defaultConfig && !isConfigRole(svc)) {
      addRelationshipUnique(relationships, dependsOn, "config_source", defaultConfig, svc.name);
    }

    for (const cfg of files.configFiles) {
      const kv = extractYamlOrPropsMap(cfg.content, cfg.path);
      for (const [key, rawVal] of kv.entries()) {
        const lowerKey = key.toLowerCase();
        const val = unwrapSpringPlaceholder(rawVal);

        if (lowerKey.includes("eureka.client.service-url") || lowerKey.includes("eureka.client.serviceurl")) {
          const target = findServiceByHostOrPort(val, portToService, nameToService) || defaultDiscovery;
          if (target) {
            addRelationshipUnique(relationships, dependsOn, "service_registry", target, svc.name);
          }
        }

        if (lowerKey === "spring.config.import" || lowerKey === "spring.cloud.config.uri") {
          const cleaned = val.replace(/^optional:/i, "").replace(/^configserver:/i, "");
          const target = findServiceByHostOrPort(cleaned, portToService, nameToService) || defaultConfig;
          if (target) {
            addRelationshipUnique(relationships, dependsOn, "config_source", target, svc.name);
          }
        }

        if (lowerKey.includes("gateway") && lowerKey.endsWith(".uri")) {
          const target = findServiceByHostOrPort(val, portToService, nameToService);
          if (target) {
            addRelationshipUnique(relationships, dependsOn, "http_upstream", target, svc.name);
          }
        }

        if (lowerKey.startsWith("grpc.client.") && lowerKey.endsWith(".address")) {
          const portMatch = val.match(/:(\d+)/);
          const grpcTarget =
            (portMatch ? grpcPortToService.get(Number.parseInt(portMatch[1], 10)) : null)
            || findServiceByHostOrPort(val.replace(/^static:\/\//i, "http://"), portToService, nameToService);
          if (grpcTarget) {
            addRelationshipUnique(relationships, dependsOn, "grpc_upstream", grpcTarget, svc.name);
          }
        }

        if (/(localhost|127\.0\.0\.1)/i.test(val)) {
          const matchedTarget = findServiceByHostOrPort(val, portToService, nameToService);
          const { envKey, isServiceLike } = inferInfraEnvKey(val, key);
          suggestedKeys.add(envKey);
          localhostFindings.push({
            key: envKey,
            url: val,
            sourceFile: cfg.path,
            kind: matchedTarget || isServiceLike ? "service" : "infra",
          });
        }
      }
    }

    // Scan Java/Kotlin sources for @FeignClient, RouteLocatorBuilder, WebClient, @Value
    for (const src of files.sourceFiles) {
      const feignMatches = src.content.matchAll(/@FeignClient\s*\([^)]*(?:name|value)\s*=\s*["']([^"']+)["']/g);
      for (const match of feignMatches) {
        const target = nameToService.get(normalizeToken(match[1]));
        if (target) {
          addRelationshipUnique(relationships, dependsOn, "http_upstream", target, svc.name);
        }
      }

      const lbMatches = src.content.matchAll(/lb:\/\/([A-Za-z0-9._-]+)/gi);
      for (const match of lbMatches) {
        const target = nameToService.get(normalizeToken(match[1]));
        if (target) {
          addRelationshipUnique(relationships, dependsOn, "http_upstream", target, svc.name);
        }
      }

      const valueMatches = src.content.matchAll(/@Value\s*\(\s*["']\$\{([^:}]+)[^"']*\}["']\s*\)/g);
      for (const match of valueMatches) {
        const envKey = match[1].toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_+|_+$/g, "");
        if (envKey && envKey.length <= 64) {
          suggestedKeys.add(envKey);
        }
      }
    }

    // Scan .env files for NEXT_PUBLIC_API / AUTH_URL & infra hints
    for (const envFile of files.envFiles) {
      for (const line of envFile.content.split(/\r?\n/)) {
        const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.+)$/);
        if (!m) continue;
        const [, envName, envVal] = m;
        suggestedKeys.add(envName);
        if (/(localhost|127\.0\.0\.1)/i.test(envVal)) {
          const target = findServiceByHostOrPort(envVal, portToService, nameToService);
          if (target) {
            const kind = envName.includes("AUTH")
              ? "auth_provider"
              : envName.startsWith("NEXT_PUBLIC_")
                ? "public_api"
                : "http_upstream";
            addRelationshipUnique(relationships, dependsOn, kind, target, svc.name);
          }
        }
      }
    }

    // Optional docker-compose depends_on hint
    if (composeContent) {
      const svcBlockRegex = new RegExp(`^\\s{2}${svc.name}\\s*:\\s*$([\\s\\S]*?)(?=^\\s{2}[A-Za-z0-9_-]+\\s*:|\\Z)`, "m");
      const block = composeContent.match(svcBlockRegex)?.[1] || "";
      const depSection = block.match(/depends_on\s*:\s*\n((?:\s+-\s+.+\n?)+)/);
      if (depSection) {
        for (const depLine of depSection[1].split(/\r?\n/)) {
          const depName = depLine.replace(/^\s*-\s*/, "").trim();
          const target = nameToService.get(normalizeToken(depName));
          if (target) {
            const kind = isDiscoveryRole({ name: target, serviceType: "", appPort: 0 })
              ? "service_registry"
              : isConfigRole({ name: target, serviceType: "", appPort: 0 })
                ? "config_source"
                : "depends_on";
            addRelationshipUnique(relationships, dependsOn, kind, target, svc.name);
          }
        }
      }
    }

    return {
      ...svc,
      relationships,
      dependsOn: Array.from(dependsOn),
      suggestedEnvKeys: Array.from(suggestedKeys),
      localhostFindings,
    };
  });
}

/**
 * Layer B fallback: for any service on the canvas with no explicit edges of a given role,
 * infer standard Spring Cloud edges when discovery / config / gateway nodes exist.
 */
export function buildLayerBFallbackRelationships(
  nodes: CanvasFlowNode[],
  existingEdges: CanvasFlowEdge[],
): Array<{ sourceId: string; targetId: string; kind: string }> {
  const discoveryNode = nodes.find((n) => isDiscoveryRole(n.data));
  const configNode = nodes.find((n) => isConfigRole(n.data));
  const gatewayNode = nodes.find((n) => isGatewayRole(n.data));

  const suggestions: Array<{ sourceId: string; targetId: string; kind: string }> = [];
  const hasEdge = (sourceId: string, targetId: string, kind?: string) =>
    existingEdges.some(
      (e) => e.source === sourceId && e.target === targetId && (!kind || e.data?.kind === kind),
    ) || suggestions.some((s) => s.sourceId === sourceId && s.targetId === targetId && (!kind || s.kind === kind));

  for (const node of nodes) {
    const isSpringOrJava =
      node.data.framework.toLowerCase().includes("spring")
      || node.data.framework.toLowerCase().includes("java")
      || node.data.serviceType === "backend"
      || node.data.serviceType === "gateway";

    if (!isSpringOrJava) continue;

    if (discoveryNode && node.id !== discoveryNode.id && !isDiscoveryRole(node.data)) {
      const hasAnyRegistryEdge = existingEdges.some(
        (e) => e.source === node.id && e.data?.kind === "service_registry",
      );
      if (!hasAnyRegistryEdge && !hasEdge(node.id, discoveryNode.id, "service_registry")) {
        suggestions.push({ sourceId: node.id, targetId: discoveryNode.id, kind: "service_registry" });
      }
    }

    if (configNode && node.id !== configNode.id && !isConfigRole(node.data) && !isDiscoveryRole(node.data)) {
      const hasAnyConfigEdge = existingEdges.some(
        (e) => e.source === node.id && e.data?.kind === "config_source",
      );
      if (!hasAnyConfigEdge && !hasEdge(node.id, configNode.id, "config_source")) {
        suggestions.push({ sourceId: node.id, targetId: configNode.id, kind: "config_source" });
      }
    }

    if (
      gatewayNode
      && node.id !== gatewayNode.id
      && !isDiscoveryRole(node.data)
      && !isConfigRole(node.data)
      && !isGatewayRole(node.data)
    ) {
      if (!hasEdge(gatewayNode.id, node.id)) {
        suggestions.push({ sourceId: gatewayNode.id, targetId: node.id, kind: "http_upstream" });
      }
    }
  }

  return suggestions;
}

/**
 * Pre-Deploy Guardrail: checks scanned localhostFindings against active canvas edges
 * and user-configured Environment Variables so nothing fails silently in Kubernetes.
 */
export function collectUnresolvedLocalhostWarnings(
  nodes: CanvasFlowNode[],
  edges: CanvasFlowEdge[],
): UnresolvedLocalhostWarning[] {
  const warnings: UnresolvedLocalhostWarning[] = [];

  for (const node of nodes) {
    const findings = node.data.localhostFindings || [];
    if (!findings.length) continue;

    const envKeys = new Set(
      (node.data.env || [])
        .filter((e) => e.name.trim().length > 0 && e.value.trim().length > 0)
        .map((e) => e.name.trim().toUpperCase()),
    );

    const outgoingKinds = new Set(
      edges.filter((e) => e.source === node.id).map((e) => e.data?.kind || "depends_on"),
    );

    for (const finding of findings) {
      const upperKey = finding.key.toUpperCase();
      if (envKeys.has(upperKey)) continue;

      if (upperKey.includes("EUREKA") && outgoingKinds.has("service_registry")) continue;
      if ((upperKey.includes("CONFIG") || upperKey === "SPRING_CONFIG_IMPORT") && outgoingKinds.has("config_source")) {
        continue;
      }
      if (finding.kind === "service" && (outgoingKinds.has("http_upstream") || outgoingKinds.has("grpc_upstream"))) {
        continue;
      }

      warnings.push({
        serviceId: node.id,
        serviceName: node.data.name,
        key: finding.key,
        url: finding.url,
        sourceFile: finding.sourceFile,
        kind: finding.kind,
      });
    }
  }

  return warnings;
}
