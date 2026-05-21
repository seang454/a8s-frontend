"use client";

import {
  ArrowDown,
  Check,
  GitBranchPlus,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CanvasInlineSelect } from "@/components/projects/microservice-canvas/CanvasInlineSelect";
import {
  getRelationshipDescription,
  getRelationshipLabel,
  getRelationshipOption,
  getRelationshipOptions,
  isKnownRelationshipKind,
  normalizeRelationshipKind,
  resolveRelationshipEnvNamesForService,
} from "@/lib/microservice-relationships";
import type {
  CanvasEnvVar,
  CanvasFlowEdge,
  CanvasFlowNode,
  ServiceCanvasNodeData,
} from "@/types/project-canvas";

type EnvTemplate = {
  helper: string;
  name: string;
  value: string;
};

function Field({
  children,
  helper,
  label,
}: {
  children: ReactNode;
  helper?: string;
  label: string;
}) {
  return (
    <label className="grid gap-2">
      <span className="text-[12px] font-bold uppercase tracking-[0.14em] text-(--dashboard-muted)">
        {label}
      </span>
      {children}
      {helper ? (
        <span className="text-[12px] leading-5 text-(--dashboard-muted)">
          {helper}
        </span>
      ) : null}
    </label>
  );
}

const inputClassName =
  "min-h-11 w-full rounded-[14px] border border-(--dashboard-border) bg-[color-mix(in_srgb,var(--dashboard-panel-soft)_86%,transparent)] px-3 text-[14px] text-(--dashboard-text) outline-none";

function ToggleCheckbox({
  checked,
  disabled = false,
  onChange,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: (nextValue: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-all ${
        checked
          ? "border-(--dashboard-accent) bg-(--dashboard-accent) text-white shadow-[0_0_0_1px_color-mix(in_srgb,var(--dashboard-accent)_30%,transparent)]"
          : "border-(--dashboard-border) bg-(--dashboard-panel) text-transparent hover:border-[color-mix(in_srgb,var(--dashboard-accent)_36%,var(--dashboard-border)_64%)]"
      } ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
    >
      <Check size={12} strokeWidth={3.2} />
    </button>
  );
}

function resolveServiceConfig(service: ServiceCanvasNodeData) {
  const serviceType = service.serviceType.trim().toLowerCase();
  const framework = service.framework.trim().toLowerCase();

  if (serviceType === "frontend" || framework.includes("next")) {
    return {
      description:
        "Frontend services usually need public runtime URLs and ports exposed to clients.",
      nameLabel: "Frontend Name",
      portLabel: "Frontend Port",
      templates: [
        {
          helper: "Public API endpoint that the UI should call.",
          name: "NEXT_PUBLIC_API_BASE_URL",
          value: "https://api.example.com",
        },
        {
          helper: "Public auth endpoint for sign-in and callbacks.",
          name: "NEXT_PUBLIC_AUTH_BASE_URL",
          value: "https://auth.example.com",
        },
      ] satisfies EnvTemplate[],
    };
  }

  if (serviceType === "gateway") {
    return {
      description:
        "Gateways usually route traffic and need upstream targets or route prefixes.",
      nameLabel: "Gateway Name",
      portLabel: "Gateway Port",
      templates: [
        {
          helper: "Prefix exposed to external traffic.",
          name: "ROUTE_PREFIX",
          value: "/api",
        },
        {
          helper: "Default upstream target for routing.",
          name: "UPSTREAM_BASE_URL",
          value: "http://backend:8080",
        },
      ] satisfies EnvTemplate[],
    };
  }

  if (serviceType === "auth") {
    return {
      description:
        "Authentication services often require issuer, realm, or client configuration.",
      nameLabel: "Auth Service Name",
      portLabel: "Auth Port",
      templates: [
        {
          helper: "OIDC or Keycloak issuer URL.",
          name: "KEYCLOAK_ISSUER",
          value: "https://auth.example.com/realms/master",
        },
        {
          helper: "Client id used by downstream apps.",
          name: "KEYCLOAK_CLIENT_ID",
          value: "a8s-app",
        },
      ] satisfies EnvTemplate[],
    };
  }

  if (serviceType === "database") {
    return {
      description:
        "Database services usually need database names, users, and storage settings.",
      nameLabel: "Database Name",
      portLabel: "Database Port",
      templates: [
        {
          helper: "Initial database name.",
          name: "POSTGRES_DB",
          value: "app",
        },
        {
          helper: "Initial database user.",
          name: "POSTGRES_USER",
          value: "postgres",
        },
      ] satisfies EnvTemplate[],
    };
  }

  return {
    description:
      "Backend and internal services commonly need runtime profiles, health paths, and upstream hosts.",
    nameLabel: "Service Name",
    portLabel: "Service Port",
    templates: [
      {
        helper: "Runtime profile used by the service.",
        name: "SPRING_PROFILES_ACTIVE",
        value: "prod",
      },
      {
        helper: "Health endpoint used by probes or gateways.",
        name: "HEALTH_PATH",
        value: "/actuator/health",
      },
    ] satisfies EnvTemplate[],
  };
}

type ManagedRelationshipEnv = {
  kind: string;
  sourceFallbackValue: string;
  previewValue: string;
  targetName: string;
};

function buildRelationshipPreviewValue(
  envName: string,
  target: ServiceCanvasNodeData,
) {
  const host = target.name.trim() || "target-service";
  const port =
    typeof target.appPort === "number" && Number.isFinite(target.appPort)
      ? `:${target.appPort}`
      : "";
  const baseUrl = `http://${host}${port}/`;
  const normalizedEnvName = envName.trim().toUpperCase();

  if (
    normalizedEnvName === "EUREKA_URL"
    || normalizedEnvName === "EUREKA_SERVER_URL"
    || normalizedEnvName === "EUREKA_CLIENT_SERVICEURL_DEFAULTZONE"
  ) {
    return `${baseUrl.replace(/\/$/, "")}/eureka/`;
  }

  if (normalizedEnvName === "SPRING_CONFIG_IMPORT") {
    return `optional:configserver:${baseUrl}`;
  }

  return baseUrl;
}

function buildManagedRelationshipEnvMap(
  sourceNode: CanvasFlowNode | null,
  outgoingEdges: CanvasFlowEdge[],
  nodes: CanvasFlowNode[],
) {
  const managed = new Map<string, ManagedRelationshipEnv>();

  if (!sourceNode) {
    return managed;
  }

  for (const edge of outgoingEdges) {
    const targetNode = nodes.find((node) => node.id === edge.target);
    if (!targetNode) {
      continue;
    }

    const kind = edge.data?.kind?.trim() || "depends_on";
    const envNames = resolveRelationshipEnvNamesForService(
      kind,
      sourceNode.data,
      targetNode.data,
    );

    for (const envName of envNames) {
      const normalizedEnvName = envName.trim().toUpperCase();
      if (!normalizedEnvName) {
        continue;
      }

      managed.set(normalizedEnvName, {
        kind,
        sourceFallbackValue:
          sourceNode.data.env.find(
            (entry) => entry.name.trim().toUpperCase() === normalizedEnvName,
          )?.value || "",
        previewValue: buildRelationshipPreviewValue(
          normalizedEnvName,
          targetNode.data,
        ),
        targetName: targetNode.data.name,
      });
    }
  }

  return managed;
}

function GeneratedEnvNameList({
  envNames,
}: {
  envNames: string[];
}) {
  if (!envNames.length) {
    return null;
  }

  return (
    <div
      className="grid gap-2"
      style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}
    >
      {envNames.map((envName) => (
        <div
          key={envName}
          className="rounded-xl border px-3 py-2"
          style={{
            borderColor:
              "color-mix(in srgb, var(--dashboard-accent) 18%, var(--dashboard-border) 82%)",
            background: "var(--dashboard-panel)",
          }}
        >
          <span
            className="block text-[12px] font-semibold text-(--dashboard-text)"
            style={{ overflowWrap: "anywhere", wordBreak: "break-word" }}
          >
            {envName}
          </span>
        </div>
      ))}
    </div>
  );
}

type CanvasInspectorProps = {
  className?: string;
  nodes: CanvasFlowNode[];
  onClose?: () => void;
  onAddEnv: () => void;
  onImportEnvFile: (file: File) => void;
  onAddEnvTemplate: (template: EnvTemplate) => void;
  onExposureChange: (
    field: "exposePublic" | "primaryPublic",
    value: boolean,
  ) => void;
  onDeleteSelectedEdge: () => void;
  onSelectedEdgeKindChange: (value: string) => void;
  onEnvChange: (envId: string, field: "name" | "value", value: string) => void;
  onEnvSecretChange: (envId: string, value: boolean) => void;
  onInspectorFieldChange: (
    field: keyof Pick<
      ServiceCanvasNodeData,
      | "name"
      | "serviceType"
      | "framework"
      | "branch"
      | "repoCredentialsId"
      | "repoUrl"
      | "repoFullName"
    >,
    value: string,
  ) => void;
  onPortChange: (value: string) => void;
  onRemoveEnv: (envId: string) => void;
  outgoingEdges: CanvasFlowEdge[];
  selectedEdge: CanvasFlowEdge | null;
  selectedNode: CanvasFlowNode | null;
};

export function CanvasInspector({
  className,
  nodes,
  onClose,
  onAddEnv,
  onImportEnvFile,
  onAddEnvTemplate,
  onExposureChange,
  onDeleteSelectedEdge,
  onSelectedEdgeKindChange,
  onEnvChange,
  onEnvSecretChange,
  onInspectorFieldChange,
  onPortChange,
  onRemoveEnv,
  outgoingEdges,
  selectedEdge,
  selectedNode,
}: CanvasInspectorProps) {
  const serviceConfig = selectedNode
    ? resolveServiceConfig(selectedNode.data)
    : null;
  const selectedEdgeId = selectedEdge?.id ?? null;
  const selectedEdgeKind = selectedEdge?.data?.kind || "depends_on";
  const selectedEdgeSourceName =
    nodes.find((node) => node.id === selectedEdge?.source)?.data.name ||
    selectedEdge?.source ||
    "";
  const selectedEdgeTargetName =
    nodes.find((node) => node.id === selectedEdge?.target)?.data.name ||
    selectedEdge?.target ||
    "";
  const [edgeRelationshipMode, setEdgeRelationshipMode] = useState<
    "preset" | "custom"
  >("preset");
  const [customRelationshipName, setCustomRelationshipName] = useState("");
  const [serviceTypePickerOpen, setServiceTypePickerOpen] = useState(false);
  const [relationshipTypePickerOpen, setRelationshipTypePickerOpen] =
    useState(false);
  const envImportInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      if (!selectedEdgeId) {
        setEdgeRelationshipMode("preset");
        setCustomRelationshipName("");
        return;
      }

      if (isKnownRelationshipKind(selectedEdgeKind)) {
        setEdgeRelationshipMode("preset");
        setCustomRelationshipName("");
        return;
      }

      setEdgeRelationshipMode("custom");
      setCustomRelationshipName(selectedEdgeKind);
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [selectedEdgeId, selectedEdgeKind]);

  const managedRelationshipEnvMap = buildManagedRelationshipEnvMap(
    selectedNode,
    outgoingEdges,
    nodes,
  );

  if (!selectedNode && !selectedEdge) {
    return null;
  }

  return (
    <aside
      className={`flex flex-col h-fit gap-3 rounded-3xl border border-(--dashboard-border) bg-[linear-gradient(180deg,color-mix(in_srgb,var(--dashboard-panel)_97%,white_3%)_0%,var(--dashboard-panel-soft)_100%)] p-4 shadow-[0_18px_32px_var(--dashboard-shadow)] ${className || ""}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="grid gap-0.5">
          <span className="text-[12px] font-bold uppercase tracking-[0.18em] text-(--dashboard-accent)">
            Inspector
          </span>
          <span className="text-[20px] font-extrabold text-(--dashboard-text)">
            {selectedNode
              ? selectedNode.data.name
              : selectedEdge
                ? "Selected Relationship"
                : "Inspector"}
          </span>
        </div>

        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[14px] border border-(--dashboard-border) bg-(--dashboard-panel) text-(--dashboard-muted-strong)"
          >
            <X size={16} />
          </button>
        ) : null}
      </div>

      {selectedNode ? (
        <>
          <div className="rounded-[18px] border border-[color-mix(in_srgb,var(--dashboard-accent)_18%,var(--dashboard-border)_82%)] bg-(--dashboard-accent-soft) p-3">
            <p className="text-[14px] leading-6 text-(--dashboard-muted-strong)">
              {serviceConfig?.description}
            </p>
          </div>

          <Field label={serviceConfig?.nameLabel || "Service Name"}>
            <input
              value={selectedNode.data.name}
              onChange={(event) =>
                onInspectorFieldChange("name", event.target.value)
              }
              className={inputClassName}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Service Type">
              <CanvasInlineSelect
                value={selectedNode.data.serviceType}
                open={serviceTypePickerOpen}
                setOpen={setServiceTypePickerOpen}
                onChange={(nextValue) =>
                  onInspectorFieldChange("serviceType", nextValue)
                }
                options={[
                  {
                    value: "gateway",
                    label: "Gateway",
                    description:
                      "Routes external traffic to internal services.",
                  },
                  {
                    value: "frontend",
                    label: "Frontend",
                    description:
                      "Browser-facing UI such as Next.js or React apps.",
                  },
                  {
                    value: "auth",
                    label: "Auth",
                    description: "Authentication or identity service.",
                  },
                  {
                    value: "internal",
                    label: "Internal",
                    description: "Private backend service inside the cluster.",
                  },
                  {
                    value: "database",
                    label: "Database",
                    description: "Stateful data service such as Postgres.",
                  },
                ]}
              />
            </Field>

            <Field label={serviceConfig?.portLabel || "Service Port"}>
              <input
                value={String(selectedNode.data.appPort)}
                onChange={(event) => onPortChange(event.target.value)}
                inputMode="numeric"
                className={inputClassName}
              />
            </Field>
          </div>

          <div className="grid gap-3 rounded-[18px] border border-(--dashboard-border) bg-[color-mix(in_srgb,var(--dashboard-panel-soft)_82%,transparent)] p-3">
            <span className="text-[12px] font-bold uppercase tracking-[0.14em] text-(--dashboard-muted)">
              Public Access
            </span>

            <label className="flex items-start justify-between gap-3 rounded-[14px] border border-(--dashboard-border) bg-(--dashboard-panel) px-3 py-3">
              <div className="grid gap-1">
                <span className="text-[14px] font-semibold text-(--dashboard-text)">
                  Expose this service publicly
                </span>
                <span className="text-[12px] leading-5 text-(--dashboard-muted)">
                  Creates a public endpoint instead of keeping the service
                  internal-only.
                </span>
              </div>
              <ToggleCheckbox
                checked={selectedNode.data.exposePublic}
                onChange={(nextValue) =>
                  onExposureChange("exposePublic", nextValue)
                }
              />
            </label>

            <label className="flex items-start justify-between gap-3 rounded-[14px] border border-(--dashboard-border) bg-(--dashboard-panel) px-3 py-3">
              <div className="grid gap-1">
                <span className="text-[14px] font-semibold text-(--dashboard-text)">
                  Use as primary project URL
                </span>
                <span className="text-[12px] leading-5 text-(--dashboard-muted)">
                  This becomes the default deploy URL shown for the whole
                  project.
                </span>
              </div>
              <ToggleCheckbox
                checked={selectedNode.data.primaryPublic}
                disabled={!selectedNode.data.exposePublic}
                onChange={(nextValue) =>
                  onExposureChange("primaryPublic", nextValue)
                }
              />
            </label>
          </div>

          {serviceConfig ? (
            <div className="grid gap-3 rounded-[18px] border border-(--dashboard-border) bg-[color-mix(in_srgb,var(--dashboard-panel-soft)_82%,transparent)] p-3">
              <span className="text-[12px] font-bold uppercase tracking-[0.14em] text-(--dashboard-muted)">
                Suggested Inputs
              </span>

              <div className="flex flex-wrap gap-2">
                {serviceConfig.templates.map((template) => (
                  <button
                    key={template.name}
                    type="button"
                    onClick={() => onAddEnvTemplate(template)}
                    className="inline-flex min-h-9 items-center justify-center rounded-full border border-(--dashboard-border) bg-(--dashboard-panel) px-3 text-[13px] font-semibold text-(--dashboard-text)"
                  >
                    {template.name}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="grid gap-3 rounded-[18px] border border-(--dashboard-border) bg-[color-mix(in_srgb,var(--dashboard-panel-soft)_82%,transparent)] p-3">
            <span className="text-[12px] font-bold uppercase tracking-[0.14em] text-(--dashboard-muted)">
              Environment Variables
            </span>

            <div className="flex items-center gap-2">
              <input
                ref={envImportInputRef}
                type="file"
                accept=".env,text/plain"
                hidden
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) {
                    onImportEnvFile(file);
                  }
                  event.currentTarget.value = "";
                }}
              />

              <button
                type="button"
                onClick={() => envImportInputRef.current?.click()}
                className="inline-flex min-h-9 items-center justify-center gap-2 rounded-xl border border-(--dashboard-border) bg-(--dashboard-panel) px-3 text-[14px] font-bold text-(--dashboard-text)"
              >
                <Upload size={14} />
                Import .env
              </button>

              <button
                type="button"
                onClick={onAddEnv}
                className="inline-flex min-h-9 items-center justify-center gap-2 rounded-xl border border-(--dashboard-border) bg-(--dashboard-panel) px-3 text-[14px] font-bold text-(--dashboard-text)"
              >
                <Plus size={14} />
                Add
              </button>
            </div>

            {selectedNode.data.env.length === 0 ? (
              <div className="rounded-[14px] border border-dashed border-(--dashboard-border) px-3 py-3 text-[13px] leading-5 text-(--dashboard-muted)">
                No environment variables yet.
              </div>
            ) : null}

            {selectedNode.data.env.map((entry: CanvasEnvVar, index) => {
              const managedRelationship = managedRelationshipEnvMap.get(
                entry.name.trim().toUpperCase(),
              );
              const displayedValue = managedRelationship
                ? managedRelationship.previewValue
                : entry.value;

              return (
                <div
                  key={entry.id ?? index}
                  className="grid gap-2 rounded-[14px] border border-(--dashboard-border) bg-(--dashboard-panel) p-3"
                >
                  <input
                    value={entry.name}
                    onChange={(event) =>
                      onEnvChange(entry.id, "name", event.target.value)
                    }
                    placeholder="DB_HOST"
                    className={inputClassName}
                  />
                  <input
                    value={displayedValue}
                    onChange={(event) =>
                      onEnvChange(entry.id, "value", event.target.value)
                    }
                    placeholder="postgres.default.svc.cluster.local"
                    className={inputClassName}
                    disabled={Boolean(managedRelationship)}
                  />
                  {managedRelationship ? (
                    <div className="grid gap-2 rounded-xl border border-[color-mix(in_srgb,var(--dashboard-accent)_16%,var(--dashboard-border)_84%)] bg-[color-mix(in_srgb,var(--dashboard-accent-soft)_52%,var(--dashboard-panel)_48%)] px-3 py-3">
                      <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-(--dashboard-accent)">
                        Managed by Relationship
                      </span>
                      <span className="text-[13px] leading-5 text-(--dashboard-text)">
                        Deploy uses the{" "}
                        {getRelationshipLabel(managedRelationship.kind).toLowerCase()}{" "}
                        target for {managedRelationship.targetName}, so you do not
                        need to replace the local fallback manually.
                      </span>
                      <div
                        className="grid gap-2"
                        style={{
                          gridTemplateColumns:
                            "repeat(auto-fit, minmax(180px, 1fr))",
                        }}
                      >
                        <div className="rounded-xl border border-(--dashboard-border) bg-(--dashboard-panel) px-3 py-2">
                          <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-(--dashboard-muted)">
                            Effective Runtime Value
                          </span>
                          <span
                            className="mt-1 block text-[12px] font-semibold text-(--dashboard-text)"
                            style={{ overflowWrap: "anywhere", wordBreak: "break-word" }}
                          >
                            {managedRelationship.previewValue}
                          </span>
                        </div>
                        <div className="rounded-xl border border-(--dashboard-border) bg-(--dashboard-panel) px-3 py-2">
                          <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-(--dashboard-muted)">
                            Scanned Source Fallback
                          </span>
                          <span
                            className="mt-1 block text-[12px] text-(--dashboard-muted-strong)"
                            style={{ overflowWrap: "anywhere", wordBreak: "break-word" }}
                          >
                            {managedRelationship.sourceFallbackValue || "Empty"}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : null}
                  <label className="flex items-center justify-between gap-3 rounded-xl border border-(--dashboard-border) bg-[color-mix(in_srgb,var(--dashboard-panel-soft)_78%,transparent)] px-3 py-2">
                    <span className="text-[13px] font-semibold text-(--dashboard-text)">
                      Store as secret
                    </span>
                    <ToggleCheckbox
                      checked={Boolean(entry.secret)}
                      onChange={(nextValue) => onEnvSecretChange(entry.id, nextValue)}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => onRemoveEnv(entry.id)}
                    className="inline-flex min-h-9 items-center justify-center gap-2 rounded-xl border border-[color-mix(in_srgb,#ff8a7a_24%,var(--dashboard-border)_76%)] bg-[color-mix(in_srgb,#fff0ed_80%,var(--dashboard-panel)_20%)] px-3 text-[14px] font-bold text-[#b24a3a]"
                  >
                    <Trash2 size={14} />
                    Remove
                  </button>
                </div>
              );
            })}
          </div>

          <div className="grid gap-3 rounded-[18px] border border-(--dashboard-border) bg-[color-mix(in_srgb,var(--dashboard-panel-soft)_82%,transparent)] p-3">
            <span className="text-[12px] font-bold uppercase tracking-[0.14em] text-(--dashboard-muted)">
              Relationships
            </span>

            {outgoingEdges.length === 0 ? (
              <div className="rounded-[14px] border border-dashed border-(--dashboard-border) px-3 py-3 text-[13px] leading-5 text-(--dashboard-muted)">
                Draw a connection from this service to another node to create a
                relationship.
              </div>
            ) : null}

            {outgoingEdges.map((edge) => {
              const targetNode = nodes.find((node) => node.id === edge.target);

              return (
                <div
                  key={edge.id}
                  className="grid gap-2 rounded-[14px] border border-(--dashboard-border) bg-(--dashboard-panel) p-3"
                >
                  <div className="flex flex-wrap items-center gap-2 text-[13px] font-semibold text-(--dashboard-text)">
                    <span
                      className="inline-flex min-h-7 max-w-full items-center justify-center rounded-full bg-(--dashboard-accent-soft) px-3 text-(--dashboard-accent)"
                      style={{ overflowWrap: "anywhere", wordBreak: "break-word" }}
                    >
                      {selectedNode.data.name}
                    </span>
                    <ArrowDown
                      size={14}
                      className="-rotate-90 text-(--dashboard-muted)"
                    />
                    <span
                      className="inline-flex min-h-7 max-w-full items-center justify-center rounded-full border border-(--dashboard-border) bg-[color-mix(in_srgb,var(--dashboard-panel-soft)_84%,transparent)] px-3 text-(--dashboard-muted-strong)"
                      style={{ overflowWrap: "anywhere", wordBreak: "break-word" }}
                    >
                      {targetNode?.data.name || edge.target}
                    </span>
                  </div>

                  <div className="grid gap-1.5 rounded-xl border border-[color-mix(in_srgb,var(--dashboard-accent)_16%,var(--dashboard-border)_84%)] bg-[color-mix(in_srgb,var(--dashboard-accent-soft)_52%,var(--dashboard-panel)_48%)] px-3 py-2">
                    <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-(--dashboard-accent)">
                      Generated Settings
                    </span>
                    <span className="text-[13px] font-semibold text-(--dashboard-text)">
                      {getRelationshipLabel(edge.data?.kind)}
                    </span>
                    <span className="text-[13px] leading-5 text-(--dashboard-muted-strong)">
                      {getRelationshipDescription(edge.data?.kind)}
                    </span>
                    {targetNode ? (
                      <div className="pt-1">
                        <GeneratedEnvNameList
                          envNames={resolveRelationshipEnvNamesForService(
                          edge.data?.kind,
                          selectedNode.data,
                          targetNode.data,
                        )}
                        />
                      </div>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : selectedEdge ? (
        <div className="grid gap-3">
          <div className="grid gap-3 rounded-2xl border border-(--dashboard-border) bg-[color-mix(in_srgb,var(--dashboard-panel-soft)_82%,transparent)] p-4">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-(--dashboard-accent-soft) text-(--dashboard-accent)">
                <GitBranchPlus size={18} />
              </span>
              <div className="grid gap-0.5">
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-(--dashboard-muted)">
                  Service Dependency
                </span>
                <span className="text-[14px] font-semibold text-(--dashboard-text)">
                  Service-to-service relationship
                </span>
              </div>
            </div>

            <div className="grid gap-2 py-6 rounded-2xl border border-[color-mix(in_srgb,var(--dashboard-accent)_18%,var(--dashboard-border)_82%)] bg-[color-mix(in_srgb,var(--dashboard-accent-soft)_56%,var(--dashboard-panel)_44%)] p-3">
              <div className="flex flex-wrap items-center gap-2 text-[13px] font-semibold pb-5">
                <span className="inline-flex min-h-8 items-center justify-center rounded-full bg-(--dashboard-panel) px-3 text-(--dashboard-text)">
                  {selectedEdgeSourceName}
                </span>
                <ArrowDown
                  size={14}
                  className="-rotate-90 text-(--dashboard-muted)"
                />
                <span className="inline-flex min-h-8 items-center justify-center rounded-full border border-(--dashboard-border) bg-[color-mix(in_srgb,var(--dashboard-panel-soft)_84%,transparent)] px-3 text-(--dashboard-muted-strong)">
                  {selectedEdgeTargetName}
                </span>
              </div>

              <div className="grid gap-1">
                <Field
                  label="Relationship Type"
                  helper="Choose what this service needs from the target. The platform generates the final runtime URL automatically."
                >
                  <CanvasInlineSelect
                    value={
                      edgeRelationshipMode === "custom"
                        ? "custom"
                        : normalizeRelationshipKind(selectedEdgeKind)
                    }
                    open={relationshipTypePickerOpen}
                    setOpen={setRelationshipTypePickerOpen}
                    onChange={(nextValue) => {
                      if (nextValue === "custom") {
                        setEdgeRelationshipMode("custom");
                        return;
                      }

                      setEdgeRelationshipMode("preset");
                      onSelectedEdgeKindChange(nextValue);
                    }}
                    options={[
                      ...getRelationshipOptions().map((option) => ({
                        value: option.value,
                        label: option.label,
                        description: option.description,
                      })),
                      {
                        value: "custom",
                        label: "Custom env var",
                        description:
                          "Use your own environment variable name as an escape hatch.",
                      },
                    ]}
                  />
                </Field>

                {edgeRelationshipMode === "preset" ? (
                  <div className="grid gap-1.5 rounded-xl border border-[color-mix(in_srgb,var(--dashboard-accent)_16%,var(--dashboard-border)_84%)] bg-[color-mix(in_srgb,var(--dashboard-accent-soft)_52%,var(--dashboard-panel)_48%)] px-3 py-2">
                    <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-(--dashboard-accent)">
                      Generated Setting
                    </span>
                    {(() => {
                      const sourceData =
                        nodes.find((node) => node.id === selectedEdge?.source)?.data ||
                        null;
                      const targetData =
                        nodes.find((node) => node.id === selectedEdge?.target)?.data ||
                        null;
                      const generatedEnvNames = resolveRelationshipEnvNamesForService(
                        selectedEdge.data?.kind || "depends_on",
                        sourceData,
                        targetData,
                      );

                      if (!generatedEnvNames.length) {
                        return (
                          <span className="text-[13px] font-semibold text-(--dashboard-text)">
                            {getRelationshipOption(
                              selectedEdge.data?.kind || "depends_on",
                            )?.envName || "No env var generated"}
                          </span>
                        );
                      }

                      return (
                        <GeneratedEnvNameList envNames={generatedEnvNames} />
                      );
                    })()}
                    <span className="text-[13px] leading-5 text-(--dashboard-muted-strong)">
                      {getRelationshipDescription(selectedEdgeKind)}
                    </span>
                  </div>
                ) : (
                  <Field
                    label="Custom Env Var Name"
                    helper="Use this only when the built-in relationship types do not fit. The target service and in-cluster URL are still generated automatically."
                  >
                    <input
                      value={customRelationshipName}
                      onChange={(event) => {
                        const nextValue = event.target.value;
                        setCustomRelationshipName(nextValue);
                        onSelectedEdgeKindChange(nextValue);
                      }}
                      placeholder="CUSTOM_SERVICE_URL"
                      className={inputClassName}
                    />
                  </Field>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onDeleteSelectedEdge}
            className="inline-flex min-h-10 w-full items-center justify-center self-center gap-2 rounded-xl border border-[color-mix(in_srgb,#ff8a7a_24%,var(--dashboard-border)_76%)] bg-[color-mix(in_srgb,#fff0ed_80%,var(--dashboard-panel)_20%)] px-3.5 text-[13px] font-bold text-[#b24a3a]"
          >
            <Trash2 size={14} />
            Remove relationship
          </button>
        </div>
      ) : null}
    </aside>
  );
}
