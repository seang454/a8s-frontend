type RelationshipOption = {
  value: string;
  label: string;
  description: string;
  envName: string | null;
};

type ServiceRoleLike = {
  appPort?: number | null;
  env?: Array<{
    name?: string | null;
    value?: string | null;
  }> | null;
  framework?: string | null;
  name?: string | null;
  serviceType?: string | null;
};

const RELATIONSHIP_ALIAS_ENV_NAMES: Record<string, string[]> = {
  auth_provider: ["NEXT_PUBLIC_AUTH_BASE_URL"],
  config_source: ["CONFIG_SERVER_URL", "SPRING_CONFIG_IMPORT"],
  depends_on: [],
  grpc_upstream: ["GRPC_CLIENT_ADDRESS"],
  http_upstream: ["UPSTREAM_BASE_URL"],
  public_api: ["NEXT_PUBLIC_API_BASE_URL"],
  rsocket_upstream: ["RSOCKET_SERVER_URL"],
  service_registry: [
    "EUREKA_URL",
    "EUREKA_SERVER_URL",
    "EUREKA_CLIENT_SERVICEURL_DEFAULTZONE",
  ],
};

const RELATIONSHIP_OPTIONS: RelationshipOption[] = [
  {
    value: "depends_on",
    label: "Depends on",
    description: "Start this service after the target is available. No runtime URL variable is generated.",
    envName: null,
  },
  {
    value: "http_upstream",
    label: "HTTP upstream",
    description: "Generate a runtime base URL so this service can call the target over HTTP.",
    envName: "UPSTREAM_BASE_URL",
  },
  {
    value: "service_registry",
    label: "Service registry",
    description: "Generate the registry URL for service discovery and registration.",
    envName: "EUREKA_URL",
  },
  {
    value: "config_source",
    label: "Config source",
    description: "Generate the config server URL used to load remote configuration.",
    envName: "CONFIG_SERVER_URL",
  },
  {
    value: "public_api",
    label: "Frontend API",
    description: "Generate a public API URL for frontend runtimes such as Next.js.",
    envName: "NEXT_PUBLIC_API_BASE_URL",
  },
  {
    value: "auth_provider",
    label: "Frontend auth",
    description: "Generate a public auth URL for frontend sign-in and callback flows.",
    envName: "NEXT_PUBLIC_AUTH_BASE_URL",
  },
  {
    value: "grpc_upstream",
    label: "gRPC upstream",
    description: "Generate a static gRPC target address for inter-service gRPC calls.",
    envName: "GRPC_CLIENT_ADDRESS",
  },
  {
    value: "rsocket_upstream",
    label: "RSocket upstream",
    description: "Generate an RSocket server URI for reactive TCP/WebSocket calls.",
    envName: "RSOCKET_SERVER_URL",
  },
];

const LEGACY_KIND_ALIASES: Record<string, string> = {
  CONFIG_SERVER_URL: "config_source",
  EUREKA_URL: "service_registry",
  EUREKA_SERVER_URL: "service_registry",
  EUREKA_CLIENT_SERVICEURL_DEFAULTZONE: "service_registry",
  NEXT_PUBLIC_API_BASE_URL: "public_api",
  NEXT_PUBLIC_AUTH_BASE_URL: "auth_provider",
  SPRING_CONFIG_IMPORT: "config_source",
  UPSTREAM_BASE_URL: "http_upstream",
  depends_on: "depends_on",
};

function safeTrim(value: string | null | undefined) {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeEnvToken(value: string | null | undefined) {
  return safeTrim(value)
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function extractPortFromValue(value: string | null | undefined) {
  const normalized = safeTrim(value);
  if (!normalized) {
    return null;
  }

  const match = normalized.match(/:(\d+)(?:\/|$)/);
  if (!match) {
    return null;
  }

  const port = Number.parseInt(match[1], 10);
  return Number.isFinite(port) && port > 0 ? port : null;
}

function looksLikeUrlEnvName(name: string) {
  return (
    name.endsWith("_URL")
    || name.endsWith("_BASE_URL")
    || name.endsWith("_URI")
  );
}

function buildTargetSpecificAliases(target: ServiceRoleLike | null | undefined) {
  const targetToken = normalizeEnvToken(target?.name);
  if (!targetToken) {
    return [];
  }

  const aliases = new Set<string>();
  aliases.add(`${targetToken}_URL`);
  if (targetToken.endsWith("_SERVICE")) {
    aliases.add(`${targetToken}_URL`);
  } else {
    aliases.add(`${targetToken}_SERVICE_URL`);
  }
  aliases.add(`${targetToken}_BASE_URL`);
  return [...aliases];
}

function buildRelationshipAliasNames(
  kind: string,
  target: ServiceRoleLike | null | undefined,
) {
  const aliases = new Set<string>(RELATIONSHIP_ALIAS_ENV_NAMES[kind] || []);
  if (kind === "http_upstream") {
    for (const alias of buildTargetSpecificAliases(target)) {
      aliases.add(alias);
    }
  }
  return [...aliases];
}

function isRegistryPlaceholder(
  envName: string,
  envValue: string,
) {
  return (
    envName.startsWith("EUREKA_")
    || envValue.toLowerCase().includes("eureka")
  );
}

function isConfigPlaceholder(
  envName: string,
  envValue: string,
) {
  const lowerValue = envValue.toLowerCase();
  return (
    envName === "CONFIG_SERVER_URL"
    || envName === "SPRING_CONFIG_IMPORT"
    || envName.includes("CONFIG_SERVER")
    || lowerValue.includes("configserver:")
    || lowerValue.includes("config-server")
  );
}

function isTargetSpecificUrlPlaceholder(
  envName: string,
  envValue: string,
  target: ServiceRoleLike | null | undefined,
) {
  const targetAliases = buildTargetSpecificAliases(target);
  if (targetAliases.includes(envName)) {
    return true;
  }

  if (envName === "UPSTREAM_BASE_URL") {
    return true;
  }

  if (!looksLikeUrlEnvName(envName)) {
    return false;
  }

  const targetPort =
    typeof target?.appPort === "number" && Number.isFinite(target.appPort)
      ? target.appPort
      : null;
  const valuePort = extractPortFromValue(envValue);
  if (targetPort != null && valuePort === targetPort) {
    return true;
  }

  const targetName = safeTrim(target?.name).toLowerCase();
  if (!targetName) {
    return false;
  }

  const lowerValue = envValue.toLowerCase();
  return (
    lowerValue.includes(targetName)
    || lowerValue.includes(targetName.replace(/-/g, "_"))
    || lowerValue.includes(targetName.replace(/-/g, ""))
  );
}

function isFrontendLike(service: ServiceRoleLike | null | undefined) {
  const serviceType = safeTrim(service?.serviceType).toLowerCase();
  const framework = safeTrim(service?.framework).toLowerCase();
  return serviceType === "frontend" || framework.includes("next");
}

function isAuthLike(service: ServiceRoleLike | null | undefined) {
  const serviceType = safeTrim(service?.serviceType).toLowerCase();
  const name = safeTrim(service?.name).toLowerCase();
  return serviceType === "auth" || name.includes("auth") || name.includes("keycloak");
}

function isConfigLike(service: ServiceRoleLike | null | undefined) {
  const name = safeTrim(service?.name).toLowerCase();
  return name.includes("config");
}

function isRegistryLike(service: ServiceRoleLike | null | undefined) {
  const serviceType = safeTrim(service?.serviceType).toLowerCase();
  const name = safeTrim(service?.name).toLowerCase();
  return serviceType === "registry" || name.includes("eureka") || name.includes("registry");
}

function getRelationshipOptions() {
  return RELATIONSHIP_OPTIONS;
}

function getRelationshipOption(value: string | null | undefined) {
  const normalized = normalizeRelationshipKind(value);
  return RELATIONSHIP_OPTIONS.find((option) => option.value === normalized) || null;
}

function normalizeRelationshipKind(value: string | null | undefined) {
  const trimmed = safeTrim(value);
  if (!trimmed) {
    return "depends_on";
  }
  return LEGACY_KIND_ALIASES[trimmed] || trimmed;
}

function isKnownRelationshipKind(value: string | null | undefined) {
  const normalized = normalizeRelationshipKind(value);
  return RELATIONSHIP_OPTIONS.some((option) => option.value === normalized);
}

function resolveRelationshipEnvName(value: string | null | undefined) {
  const trimmed = safeTrim(value);
  if (!trimmed) {
    return null;
  }

  const option = getRelationshipOption(trimmed);
  if (option) {
    return option.envName;
  }

  return trimmed;
}

function resolveRelationshipEnvNamesForService(
  value: string | null | undefined,
  source: ServiceRoleLike | null | undefined,
  target: ServiceRoleLike | null | undefined,
) {
  const normalized = normalizeRelationshipKind(value);
  if (normalized === "depends_on") {
    return [];
  }

  const exactMatches = new Set<string>();
  for (const entry of source?.env || []) {
    const envName = normalizeEnvToken(entry?.name);
    const envValue = safeTrim(entry?.value);
    if (!envName) {
      continue;
    }

    if (normalized === "service_registry" && isRegistryPlaceholder(envName, envValue)) {
      exactMatches.add(envName);
      continue;
    }

    if (normalized === "config_source" && isConfigPlaceholder(envName, envValue)) {
      exactMatches.add(envName);
      continue;
    }

    if (
      (normalized === "http_upstream" || normalized === "public_api" || normalized === "auth_provider")
      && isTargetSpecificUrlPlaceholder(envName, envValue, target)
    ) {
      exactMatches.add(envName);
    }
  }

  const ordered = new Set<string>();
  for (const envName of exactMatches) {
    ordered.add(envName);
  }
  for (const alias of buildRelationshipAliasNames(normalized, target)) {
    ordered.add(alias);
  }

  if (!ordered.size) {
    const fallback = resolveRelationshipEnvName(normalized);
    if (fallback) {
      ordered.add(fallback);
    }
  }

  return [...ordered];
}

function getRelationshipLabel(value: string | null | undefined) {
  const option = getRelationshipOption(value);
  if (option) {
    return option.label;
  }
  return safeTrim(value) || "Depends on";
}

function getRelationshipDescription(value: string | null | undefined) {
  const option = getRelationshipOption(value);
  if (option) {
    return option.description;
  }
  return "Generate a runtime URL variable using a custom relationship name.";
}

function suggestRelationshipKind(
  source: ServiceRoleLike | null | undefined,
  target: ServiceRoleLike | null | undefined,
) {
  if (isFrontendLike(source)) {
    return isAuthLike(target) ? "auth_provider" : "public_api";
  }
  if (isRegistryLike(target)) {
    return "service_registry";
  }
  if (isConfigLike(target)) {
    return "config_source";
  }
  return "http_upstream";
}

export {
  getRelationshipDescription,
  getRelationshipLabel,
  getRelationshipOption,
  getRelationshipOptions,
  isKnownRelationshipKind,
  normalizeRelationshipKind,
  resolveRelationshipEnvName,
  resolveRelationshipEnvNamesForService,
  suggestRelationshipKind,
};

export type { RelationshipOption };
