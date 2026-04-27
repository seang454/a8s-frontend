type RelationshipOption = {
  value: string;
  label: string;
  description: string;
  envName: string | null;
};

type ServiceRoleLike = {
  framework?: string | null;
  name?: string | null;
  serviceType?: string | null;
};

const RELATIONSHIP_OPTIONS: RelationshipOption[] = [
  {
    value: "depends_on",
    label: "Startup dependency",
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
];

const LEGACY_KIND_ALIASES: Record<string, string> = {
  CONFIG_SERVER_URL: "config_source",
  EUREKA_URL: "service_registry",
  NEXT_PUBLIC_API_BASE_URL: "public_api",
  NEXT_PUBLIC_AUTH_BASE_URL: "auth_provider",
  UPSTREAM_BASE_URL: "http_upstream",
  depends_on: "depends_on",
};

function safeTrim(value: string | null | undefined) {
  return typeof value === "string" ? value.trim() : "";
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

function getRelationshipLabel(value: string | null | undefined) {
  const option = getRelationshipOption(value);
  if (option) {
    return option.label;
  }
  return safeTrim(value) || "Startup dependency";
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
  suggestRelationshipKind,
};

export type { RelationshipOption };
