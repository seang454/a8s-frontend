"use client";

import {
  ArrowDown,
  Check,
  GitBranchPlus,
  Maximize2,
  Minimize2,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { renderServiceTypeIcon } from "@/components/projects/canvas/service-card-helpers";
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
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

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
  const { t: translate } = useDashboardI18n();
  return (
    <label className="grid gap-1.5">
      <span className="text-[11px] font-semibold text-muted">
        {translate(label)}
      </span>
      {children}
      {helper ? (
        <span className="text-xs leading-5 text-muted">
          {translate(helper)}
        </span>
      ) : null}
    </label>
  );
}

const inputClassName =
  "a8s-form-input h-9.5 w-full rounded-full px-3 text-sm";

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
          ? "border-primary bg-primary text-white "
          : "border-slate-400/50 bg-[var(--app-surface-strong)] text-transparent hover:border-primary/60 dark:border-slate-500/60"
      } ${disabled ? "cursor-not-allowed opacity-45" : "cursor-pointer"}`}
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
    <div className="flex flex-wrap gap-1.5">
      {envNames.map((envName) => (
        <span
          key={envName}
          className="inline-flex items-center rounded-full border border-[var(--app-border)] bg-[var(--app-surface)] px-2.5 py-1 font-mono text-[11px] font-semibold text-content"
          style={{ overflowWrap: "anywhere", wordBreak: "break-word" }}
        >
          {envName}
        </span>
      ))}
    </div>
  );
}

type CanvasInspectorProps = {
  className?: string;
  isExpanded?: boolean;
  nodes: CanvasFlowNode[];
  onClose?: () => void;
  onToggleExpand?: () => void;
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
  isExpanded = false,
  nodes,
  onClose,
  onToggleExpand,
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
  const { t: translate } = useDashboardI18n();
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
      className={`a8s-glass-card flex h-full min-h-0 flex-col overflow-hidden ${
        isExpanded ? "rounded-[24px]" : "rounded-[20px]"
      } ${className || ""}`}
      style={
        isExpanded
          ? { backgroundColor: "color-mix(in srgb, var(--app-surface) 94%, transparent)" }
          : undefined
      }
    >
      {/* Fixed Header */}
      <div
        className={`flex shrink-0 items-center justify-between gap-3 border-b border-[var(--app-border)] ${
          isExpanded ? "px-6 py-4" : "px-4 py-3.5"
        }`}
      >
        <div className="flex min-w-0 items-center gap-3">
          {isExpanded && selectedNode ? (
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
              {renderServiceTypeIcon(selectedNode.data.serviceType, 18)}
            </span>
          ) : null}
          <div className="grid min-w-0 gap-0.5">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-primary">
                {translate("Inspector")}
              </span>
              {selectedNode ? (
                <span className="a8s-glass-elevated inline-flex h-5 items-center rounded-full px-2 text-[11px] font-semibold text-muted">
                  :{selectedNode.data.appPort}
                </span>
              ) : null}
            </div>
            <span
              className={`truncate font-semibold text-content ${
                isExpanded ? "text-sm tracking-[-0.02em]" : "text-[15px]"
              }`}
            >
              {selectedNode
                ? selectedNode.data.name
                : selectedEdge
                  ? translate("Selected Relationship")
                  : translate("Inspector")}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {onToggleExpand ? (
            <button
              type="button"
              onClick={onToggleExpand}
              title={isExpanded ? translate("Minimize inspector") : translate("Expand inspector")}
              aria-label={isExpanded ? translate("Minimize inspector") : translate("Expand inspector")}
              className="a8s-btn-glass h-8 w-8 shrink-0"
            >
              {isExpanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            </button>
          ) : null}

          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              aria-label={translate("Close inspector")}
              className="a8s-btn-glass h-8 w-8 shrink-0"
            >
              <X size={14} />
            </button>
          ) : null}
        </div>
      </div>

      {/* Scrollable Body */}
      <div
        className={`min-h-0 flex-1 overflow-y-auto [scrollbar-width:thin] ${
          isExpanded ? "px-6 py-5" : "p-4"
        }`}
      >
      {selectedNode ? (
        <div
          className={
            isExpanded
              ? "grid items-start gap-5 md:grid-cols-2"
              : "flex flex-col gap-3.5"
          }
        >
          <div className="flex flex-col gap-3.5">
          <div className="a8s-glass-subcard rounded-xl px-3.5 py-2.5">
            <p className="m-0 text-xs leading-relaxed text-muted">
              {serviceConfig?.description}
            </p>
          </div>

          <Field label={serviceConfig?.nameLabel || translate("Service Name")}>
            <input
              value={selectedNode.data.name}
              onChange={(event) =>
                onInspectorFieldChange("name", event.target.value)
              }
              className={inputClassName}
            />
          </Field>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={translate("Service Type")}>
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

            <Field label={serviceConfig?.portLabel || translate("Service Port")}>
              <input
                value={String(selectedNode.data.appPort)}
                onChange={(event) => onPortChange(event.target.value)}
                inputMode="numeric"
                className={inputClassName}
              />
            </Field>
          </div>

          <div className="a8s-glass-subcard grid gap-2.5 rounded-xl p-3.5">
            <span className="text-[11px] font-semibold text-muted">
              {translate("Public Access")}
            </span>

            <label className="flex items-start justify-between gap-3 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-2.5 cursor-pointer">
              <div className="grid gap-0.5">
                <span className="text-[13px] font-semibold text-content">
                  {translate("Expose this service publicly")}
                </span>
                <span className="text-xs leading-relaxed text-muted">
                  {translate("Creates a public endpoint instead of keeping the service internal-only.")}
                </span>
              </div>
              <ToggleCheckbox
                checked={selectedNode.data.exposePublic}
                onChange={(nextValue) =>
                  onExposureChange("exposePublic", nextValue)
                }
              />
            </label>

            <label className="flex items-start justify-between gap-3 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-3 py-2.5 cursor-pointer">
              <div className="grid gap-0.5">
                <span className="text-[13px] font-semibold text-content">
                  {translate("Use as primary project URL")}
                </span>
                <span className="text-xs leading-relaxed text-muted">
                  {translate("This becomes the default deploy URL shown for the whole project.")}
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

          </div>

          <div className="flex flex-col gap-3.5">
          {serviceConfig || (selectedNode.data.suggestedEnvKeys && selectedNode.data.suggestedEnvKeys.length > 0) ? (
            <div className="a8s-glass-subcard grid gap-2.5 rounded-xl p-3.5">
              <span className="text-[11px] font-semibold text-muted">
                {translate("Suggested Inputs")}
              </span>

              <div className="flex flex-wrap gap-1.5">
                {(() => {
                  const baseTemplates = serviceConfig?.templates || [];
                  const existingNames = new Set(baseTemplates.map((t) => t.name.toUpperCase()));
                  const detectedTemplates = (selectedNode.data.suggestedEnvKeys || [])
                    .filter((key) => !existingNames.has(key.toUpperCase()))
                    .map((key) => ({
                      name: key,
                      value: "",
                      helper: "Detected from repository config or source.",
                      secret: /(?:SECRET|PASSWORD|TOKEN|KEY)/i.test(key),
                    }));
                  return [...baseTemplates, ...detectedTemplates].map((template) => (
                    <button
                      key={template.name}
                      type="button"
                      onClick={() => onAddEnvTemplate(template)}
                      className="a8s-btn-glass h-7.5 px-2.5 text-[11px] font-semibold"
                    >
                      {template.name}
                    </button>
                  ));
                })()}
              </div>
            </div>
          ) : null}

          <div className="a8s-glass-subcard grid gap-2.5 rounded-xl p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-muted">
                Environment Variables
              </span>
              <span className="a8s-glass-elevated inline-flex h-5 items-center rounded-full px-2 text-[11px] font-semibold text-muted">
                {selectedNode.data.env.length}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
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
                className="a8s-btn-glass h-8 px-3 text-xs font-semibold"
              >
                <Upload size={12} className="text-primary" />
                {translate("Import .env")}
              </button>

              <button
                type="button"
                onClick={onAddEnv}
                className="a8s-btn-glass h-8 px-3 text-xs font-semibold"
              >
                <Plus size={12} className="text-primary" />
                {translate("Add")}
              </button>
            </div>

            {selectedNode.data.env.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--app-border)] px-3 py-2.5 text-xs text-muted">
                {translate("No environment variables yet.")}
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
                  className="grid gap-2 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-2.5"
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
                    <div className="grid gap-1.5 rounded-xl border border-primary/20 bg-primary/5 px-2.5 py-2">
                      <span className="text-[11px] font-semibold text-primary">
                        {translate("Managed by Relationship")}
                      </span>
                      <span className="text-xs leading-relaxed text-muted">
                        {translate("Deploy uses the")}{" "}
                        {getRelationshipLabel(managedRelationship.kind).toLowerCase()}{" "}
                        {translate("target for")}{" "}{managedRelationship.targetName}.
                      </span>
                      <div className="grid gap-1.5">
                        <div className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-2.5 py-1.5">
                          <span className="text-[11px] font-semibold text-muted">
                            {translate("Effective Runtime Value")}
                          </span>
                          <span
                            className="mt-0.5 block text-xs font-semibold text-content"
                            style={{ overflowWrap: "anywhere", wordBreak: "break-word" }}
                          >
                            {managedRelationship.previewValue}
                          </span>
                        </div>
                        <div className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-2.5 py-1.5">
                          <span className="text-[11px] font-semibold text-muted">
                            {translate("Scanned Source Fallback")}
                          </span>
                          <span
                            className="mt-0.5 block text-xs text-muted"
                            style={{ overflowWrap: "anywhere", wordBreak: "break-word" }}
                          >
                            {managedRelationship.sourceFallbackValue || translate("Empty")}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : null}
                  <label className="flex items-center justify-between gap-2 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface-strong)] px-2.5 py-1.5 cursor-pointer">
                    <span className="text-xs font-medium text-content">
                      {translate("Store as secret")}
                    </span>
                    <ToggleCheckbox
                      checked={Boolean(entry.secret)}
                      onChange={(nextValue) => onEnvSecretChange(entry.id, nextValue)}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => onRemoveEnv(entry.id)}
                    className="inline-flex h-8 items-center justify-center gap-1.5 rounded-full border border-rose-500/25 bg-rose-500/10 px-3 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-500/15 dark:text-rose-300 cursor-pointer"
                  >
                    <Trash2 size={12} />
                    {translate("Remove")}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="a8s-glass-subcard grid gap-2.5 rounded-xl p-3.5">
            <span className="text-[11px] font-semibold text-muted">
              {translate("Relationships")}
            </span>

            {outgoingEdges.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--app-border)] px-3 py-2.5 text-xs leading-relaxed text-muted">
                {translate("Draw a connection from this service to another node to create a relationship.")}
              </div>
            ) : null}

            {outgoingEdges.map((edge) => {
              const targetNode = nodes.find((node) => node.id === edge.target);

              return (
                <div
                  key={edge.id}
                  className="grid gap-2 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-2.5"
                >
                  <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-content">
                    <span
                      className="inline-flex h-6 max-w-full items-center justify-center rounded-full bg-primary/10 px-2.5 text-primary"
                      style={{ overflowWrap: "anywhere", wordBreak: "break-word" }}
                    >
                      {selectedNode.data.name}
                    </span>
                    <ArrowDown size={12} className="-rotate-90 text-muted" />
                    <span
                      className="a8s-glass-elevated inline-flex h-6 max-w-full items-center justify-center rounded-full px-2.5 text-content"
                      style={{ overflowWrap: "anywhere", wordBreak: "break-word" }}
                    >
                      {targetNode?.data.name || edge.target}
                    </span>
                  </div>

                  <div className="grid gap-1 rounded-xl border border-primary/20 bg-primary/5 px-2.5 py-2">
                    <span className="text-[11px] font-semibold text-primary">
                      {translate("Generated Settings")}
                    </span>
                    <span className="text-xs font-semibold text-content">
                      {translate(getRelationshipLabel(edge.data?.kind))}
                    </span>
                    <span className="text-xs leading-relaxed text-muted">
                      {translate(getRelationshipDescription(edge.data?.kind))}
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
          </div>
        </div>
      ) : selectedEdge ? (
        <div className="grid gap-3">
          <div className="a8s-glass-subcard grid gap-3 rounded-xl p-3.5">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <GitBranchPlus size={15} />
              </span>
              <div className="grid gap-0.5">
                <span className="text-[11px] font-semibold text-muted">
                  {translate("Service Dependency")}
                </span>
                <span className="text-[13px] font-semibold text-content">
                  {translate("Service-to-service relationship")}
                </span>
              </div>
            </div>

            <div className="grid gap-2.5 rounded-xl border border-primary/20 bg-primary/5 p-3">
              <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
                <span className="inline-flex h-6 items-center justify-center rounded-full bg-[var(--app-surface)] px-2.5 text-content">
                  {selectedEdgeSourceName}
                </span>
                <ArrowDown size={12} className="-rotate-90 text-muted" />
                <span className="a8s-glass-elevated inline-flex h-6 items-center justify-center rounded-full px-2.5 text-content">
                  {selectedEdgeTargetName}
                </span>
              </div>

              <div className="grid gap-2">
                <Field
                  label={translate("Relationship Type")}
                  helper={translate("Choose what this service needs from the target. The platform generates the final runtime URL automatically.")}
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
                  <div className="grid gap-1 rounded-xl border border-primary/20 bg-[var(--app-surface)] px-2.5 py-2">
                    <span className="text-[11px] font-semibold text-primary">
                      {translate("Generated Setting")}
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
                          <span className="text-xs font-semibold text-content">
                            {getRelationshipOption(
                              selectedEdge.data?.kind || "depends_on",
                            )?.envName || translate("No env var generated")}
                          </span>
                        );
                      }

                      return (
                        <GeneratedEnvNameList envNames={generatedEnvNames} />
                      );
                    })()}
                    <span className="text-xs leading-relaxed text-muted">
                      {translate(getRelationshipDescription(selectedEdgeKind))}
                    </span>
                  </div>
                ) : (
                  <Field
                    label={translate("Custom Env Var Name")}
                    helper={translate("Use this only when the built-in relationship types do not fit. The target service and in-cluster URL are still generated automatically.")}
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
            className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full border border-rose-500/25 bg-rose-500/10 px-3.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-500/15 dark:text-rose-300 cursor-pointer"
          >
            <Trash2 size={13} />
            {translate("Remove relationship")}
          </button>
        </div>
      ) : null}
      </div>

      {/* Expanded Modal Footer */}
      {isExpanded && onToggleExpand ? (
        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-[var(--app-border)] px-6 py-3.5">
          <span className="text-xs text-muted">
            {translate("Changes are saved automatically to your canvas workspace.")}
          </span>
          <button
            type="button"
            onClick={onToggleExpand}
            className="a8s-btn-primary h-9 px-4 text-xs font-semibold"
          >
            {translate("Done")}
          </button>
        </div>
      ) : null}
    </aside>
  );
}
