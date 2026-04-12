"use client";

import { ArrowDown, GitBranchPlus, Plus, Trash2, X } from "lucide-react";
import type { ReactNode } from "react";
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
        <span className="text-[12px] leading-5 text-(--dashboard-muted)">{helper}</span>
      ) : null}
    </label>
  );
}

const inputClassName =
  "min-h-11 w-full rounded-[14px] border border-(--dashboard-border) bg-[color-mix(in_srgb,var(--dashboard-panel-soft)_86%,transparent)] px-3 text-[14px] text-(--dashboard-text) outline-none";

function resolveServiceConfig(service: ServiceCanvasNodeData) {
  const serviceType = service.serviceType.trim().toLowerCase();
  const framework = service.framework.trim().toLowerCase();

  if (serviceType === "frontend" || framework.includes("next")) {
    return {
      description: "Frontend services usually need public runtime URLs and ports exposed to clients.",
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
      description: "Gateways usually route traffic and need upstream targets or route prefixes.",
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
      description: "Authentication services often require issuer, realm, or client configuration.",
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
      description: "Database services usually need database names, users, and storage settings.",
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
    description: "Backend and internal services commonly need runtime profiles, health paths, and upstream hosts.",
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

type CanvasInspectorProps = {
  className?: string;
  nodes: CanvasFlowNode[];
  onClose?: () => void;
  onAddEnv: () => void;
  onAddEnvTemplate: (template: EnvTemplate) => void;
  onDeleteSelectedEdge: () => void;
  onEnvChange: (envId: string, field: "name" | "value", value: string) => void;
  onInspectorFieldChange: (
    field: keyof Pick<
      ServiceCanvasNodeData,
      "name" | "serviceType" | "framework" | "branch" | "repoCredentialsId" | "repoUrl" | "repoFullName"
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
  onAddEnvTemplate,
  onDeleteSelectedEdge,
  onEnvChange,
  onInspectorFieldChange,
  onPortChange,
  onRemoveEnv,
  outgoingEdges,
  selectedEdge,
  selectedNode,
}: CanvasInspectorProps) {
  if (!selectedNode && !selectedEdge) {
    return null;
  }

  const serviceConfig = selectedNode ? resolveServiceConfig(selectedNode.data) : null;
  const selectedEdgeSourceName =
    nodes.find((node) => node.id === selectedEdge?.source)?.data.name ||
    selectedEdge?.source ||
    "";
  const selectedEdgeTargetName =
    nodes.find((node) => node.id === selectedEdge?.target)?.data.name ||
    selectedEdge?.target ||
    "";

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
              onChange={(event) => onInspectorFieldChange("name", event.target.value)}
              className={inputClassName}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Service Type">
              <select
                value={selectedNode.data.serviceType}
                onChange={(event) => onInspectorFieldChange("serviceType", event.target.value)}
                className={inputClassName}
              >
                {["gateway", "frontend", "auth", "internal", "database"].map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Framework">
              <input
                value={selectedNode.data.framework}
                onChange={(event) => onInspectorFieldChange("framework", event.target.value)}
                className={inputClassName}
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={serviceConfig?.portLabel || "Service Port"}>
              <input
                value={String(selectedNode.data.appPort)}
                onChange={(event) => onPortChange(event.target.value)}
                inputMode="numeric"
                className={inputClassName}
              />
            </Field>

            <Field label="Branch Override">
              <input
                value={selectedNode.data.branch}
                onChange={(event) => onInspectorFieldChange("branch", event.target.value)}
                className={inputClassName}
              />
            </Field>
          </div>

          <Field label="Repository URL">
            <input
              value={selectedNode.data.repoUrl}
              onChange={(event) => onInspectorFieldChange("repoUrl", event.target.value)}
              className={inputClassName}
            />
          </Field>

          <Field label="Repository Full Name">
            <input
              value={selectedNode.data.repoFullName}
              onChange={(event) => onInspectorFieldChange("repoFullName", event.target.value)}
              className={inputClassName}
            />
          </Field>

          <Field label="Repo Credentials ID" helper="Optional Jenkins credentials reference.">
            <input
              value={selectedNode.data.repoCredentialsId}
              onChange={(event) => onInspectorFieldChange("repoCredentialsId", event.target.value)}
              className={inputClassName}
            />
          </Field>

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
            <div className="flex items-center justify-between gap-3">
              <span className="text-[12px] font-bold uppercase tracking-[0.14em] text-(--dashboard-muted)">
                Environment Variables
              </span>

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

            {selectedNode.data.env.map((entry: CanvasEnvVar) => (
              <div
                key={entry.id}
                className="grid gap-2 rounded-[14px] border border-(--dashboard-border) bg-(--dashboard-panel) p-3"
              >
                <input
                  value={entry.name}
                  onChange={(event) => onEnvChange(entry.id, "name", event.target.value)}
                  placeholder="DB_HOST"
                  className={inputClassName}
                />
                <input
                  value={entry.value}
                  onChange={(event) => onEnvChange(entry.id, "value", event.target.value)}
                  placeholder="postgres.default.svc.cluster.local"
                  className={inputClassName}
                />
                <button
                  type="button"
                  onClick={() => onRemoveEnv(entry.id)}
                  className="inline-flex min-h-9 items-center justify-center gap-2 rounded-xl border border-[color-mix(in_srgb,#ff8a7a_24%,var(--dashboard-border)_76%)] bg-[color-mix(in_srgb,#fff0ed_80%,var(--dashboard-panel)_20%)] px-3 text-[14px] font-bold text-[#b24a3a]"
                >
                  <Trash2 size={14} />
                  Remove
                </button>
              </div>
            ))}
          </div>

          <div className="grid gap-3 rounded-[18px] border border-(--dashboard-border) bg-[color-mix(in_srgb,var(--dashboard-panel-soft)_82%,transparent)] p-3">
            <span className="text-[12px] font-bold uppercase tracking-[0.14em] text-(--dashboard-muted)">
              Relationships
            </span>

            {outgoingEdges.length === 0 ? (
              <div className="rounded-[14px] border border-dashed border-(--dashboard-border) px-3 py-3 text-[13px] leading-5 text-(--dashboard-muted)">
                Draw a connection from this service to another node to create a relationship.
              </div>
            ) : null}

            {outgoingEdges.map((edge) => {
              const targetNode = nodes.find((node) => node.id === edge.target);

              return (
                <div
                  key={edge.id}
                  className="grid gap-2 rounded-[14px] border border-(--dashboard-border) bg-(--dashboard-panel) p-3"
                >
                  <div className="flex items-center gap-2 text-[13px] font-semibold text-(--dashboard-text)">
                    <span className="inline-flex min-h-7 items-center justify-center rounded-full bg-(--dashboard-accent-soft) px-3 text-(--dashboard-accent)">
                      {selectedNode.data.name}
                    </span>
                    <ArrowDown size={14} className="rotate-[-90deg] text-(--dashboard-muted)" />
                    <span className="inline-flex min-h-7 items-center justify-center rounded-full border border-(--dashboard-border) bg-[color-mix(in_srgb,var(--dashboard-panel-soft)_84%,transparent)] px-3 text-(--dashboard-muted-strong)">
                      {targetNode?.data.name || edge.target}
                    </span>
                  </div>

                  <div className="grid gap-1.5 rounded-[12px] border border-[color-mix(in_srgb,var(--dashboard-accent)_16%,var(--dashboard-border)_84%)] bg-[color-mix(in_srgb,var(--dashboard-accent-soft)_52%,var(--dashboard-panel)_48%)] px-3 py-2">
                    <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-(--dashboard-accent)">
                      Dependency
                    </span>
                    <span className="text-[13px] leading-5 text-(--dashboard-muted-strong)">
                      {selectedNode.data.name} should start after {targetNode?.data.name || edge.target} is available.
                    </span>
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
                  Start-order relationship
                </span>
              </div>
            </div>

            <div className="grid gap-2 py-6 rounded-[16px] border border-[color-mix(in_srgb,var(--dashboard-accent)_18%,var(--dashboard-border)_82%)] bg-[color-mix(in_srgb,var(--dashboard-accent-soft)_56%,var(--dashboard-panel)_44%)] p-3">
              <div className="flex flex-wrap items-center gap-2 text-[13px] font-semibold pb-5">
                <span className="inline-flex min-h-8 items-center justify-center rounded-full bg-(--dashboard-panel) px-3 text-(--dashboard-text)">
                  {selectedEdgeSourceName}
                </span>
                <ArrowDown size={14} className="rotate-[-90deg] text-(--dashboard-muted)" />
                <span className="inline-flex min-h-8 items-center justify-center rounded-full border border-(--dashboard-border) bg-[color-mix(in_srgb,var(--dashboard-panel-soft)_84%,transparent)] px-3 text-(--dashboard-muted-strong)">
                  {selectedEdgeTargetName}
                </span>
              </div>

              <div className="grid gap-1">
                <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-(--dashboard-accent)">
                  Depends On
                </span>
                <span className="text-[13px] leading-5 text-(--dashboard-muted-strong)">
                  {selectedEdgeSourceName} should wait for {selectedEdgeTargetName} before it starts or connects.
                </span>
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
