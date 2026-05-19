"use client";

import { useEffect, useState } from "react";
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  LoaderCircle,
  Rocket,
} from "lucide-react";
import { toast } from "sonner";
import {
  EmptySection,
  WorkspaceSectionHeader,
  actionButtonStyle,
} from "@/components/projects/workspace/ProjectWorkspaceShared";
import { MicroserviceServiceEnvironmentModal } from "@/components/projects/LiveProjectDetail/MicroserviceServiceEnvironmentModal";
import {
  clearLiveMonolithProjectEnvironment,
  fetchLiveMonolithProjectEnvironment,
  fetchLiveMicroserviceServiceEnvironment,
  importLiveMonolithProjectEnvironment,
  importLiveMicroserviceServiceEnvironment,
  redeployLiveMonolithProject,
  redeployLiveMicroserviceProject,
  updateLiveMonolithProjectEnvironment,
  updateLiveMicroserviceServiceEnvironment,
  clearLiveMicroserviceServiceEnvironment,
} from "@/lib/live-project-client";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import type {
  LiveMicroserviceProjectRecord,
  LiveMicroserviceProjectServiceRecord,
  LiveMonolithProjectDetailRecord,
} from "@/types/live-project";

type EnvironmentDraftRow = {
  id: string;
  name: string;
  value: string;
  secret?: boolean;
};

type EnvironmentVariable = {
  name: string;
  value: string | null;
  secret?: boolean | null;
};

type SuggestedTemplate = {
  helper?: string;
  name: string;
  value: string;
};

function buildSuggestedTemplates(
  service: LiveMicroserviceProjectServiceRecord | null,
): SuggestedTemplate[] {
  if (!service) {
    return [];
  }

  const serviceType = service.serviceType?.trim().toLowerCase() || "internal";
  const framework = service.framework?.trim().toLowerCase() || "";

  if (serviceType === "frontend" || framework.includes("next")) {
    return [
      { name: "NEXT_PUBLIC_API_BASE_URL", value: "https://api.example.com" },
      { name: "NEXT_PUBLIC_AUTH_BASE_URL", value: "https://auth.example.com" },
    ];
  }

  if (serviceType === "gateway") {
    return [
      { name: "ROUTE_PREFIX", value: "/api" },
      { name: "UPSTREAM_BASE_URL", value: "http://backend:8080" },
    ];
  }

  return [
    { name: "SPRING_PROFILES_ACTIVE", value: "prod" },
    { name: "HEALTH_PATH", value: "/actuator/health" },
    { name: "SERVER_PORT", value: String(service.appPort || 8080) },
  ];
}

function buildDraftRows(envVars: EnvironmentVariable[]): EnvironmentDraftRow[] {
  return envVars.map((entry, index) => ({
    id: `${entry.name || "env"}-${index}-${Math.random().toString(36).slice(2, 8)}`,
    name: entry.name,
    value: entry.value || "",
    secret: Boolean(entry.secret),
  }));
}

function buildEnvVarsFromDraftRows(rows: EnvironmentDraftRow[]) {
  return rows
    .map((row) => ({
      name: row.name.trim(),
      value: row.value.trim(),
      secret: Boolean(row.secret),
    }))
    .filter((row) => row.name.length > 0);
}

function maskSecretValue(value: string) {
  const normalized = value.trim();
  if (!normalized) {
    return "••••••••••••";
  }

  return "•".repeat(Math.max(12, normalized.length));
}

function EnvironmentSummaryCard({
  title,
  subtitle,
  envVars,
  loading,
  copiedField,
  onCopy,
  onManage,
}: {
  title: string;
  subtitle?: string;
  envVars: EnvironmentVariable[];
  loading: boolean;
  copiedField: string | null;
  onCopy: (value: string, field: string) => void | Promise<void>;
  onManage: () => void | Promise<void>;
}) {
  const [revealedSecretFields, setRevealedSecretFields] = useState<
    Record<string, boolean>
  >({});

  return (
    <article
      className="grid gap-3.5 p-4.5"
      style={{
        borderRadius: borderRadius.xl,
        border: "1px solid var(--dashboard-border)",
        background:
          "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 95%, white 5%) 0%, var(--dashboard-panel-soft) 100%)",
        boxShadow: "0 16px 32px var(--dashboard-shadow)",
        alignContent: "start",
      }}
    >
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="grid gap-1 min-w-0">
          <h3
            className="type-body-strong m-0"
            style={{ color: "var(--dashboard-text)", fontSize: 16 }}
          >
            {title}
          </h3>
          {subtitle ? (
            <span
              className="type-caption"
              style={{ color: "var(--dashboard-muted)" }}
            >
              {subtitle}
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-3 flex-wrap justify-end">
          <span
            style={{
              ...typography.caption,
              color: "var(--dashboard-muted)",
              whiteSpace: "nowrap",
            }}
          >
            {loading
              ? "Loading variables"
              : `${envVars.length} ${envVars.length === 1 ? "variable" : "variables"}`}
          </span>

          <button
            type="button"
            onClick={() => void onManage()}
            className="inline-flex min-h-9 items-center justify-center gap-2 border-0"
            style={{
              padding: "0 12px",
              borderRadius: borderRadius.lg,
              background:
                "linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%)",
              color: "#fff7ed",
              cursor: "pointer",
              ...typography.caption,
              fontWeight: 700,
            }}
          >
            Manage
          </button>
        </div>
      </div>

      {loading ? (
        <div
          className="flex min-h-24 items-center justify-center gap-2 rounded-4"
          style={{
            borderRadius: borderRadius.lg,
            border: "1px solid var(--dashboard-border)",
            background: "var(--dashboard-panel)",
            color: "var(--dashboard-muted)",
            ...typography.bodySm,
          }}
        >
          <LoaderCircle size={16} className="animate-spin" />
          Loading environment
        </div>
      ) : envVars.length ? (
        <div className="grid gap-2">
          {envVars.map((entry, index) => {
            const copyKey = `monolith-env:${entry.name}:${index}`;
            const rawValue = entry.value || "";
            const isSecret = Boolean(entry.secret);
            const secretRevealed = Boolean(revealedSecretFields[copyKey]);
            const displayValue =
              isSecret && !secretRevealed ? maskSecretValue(rawValue) : rawValue;
            return (
              <div
                key={`${entry.name}-${index}`}
                className="grid gap-1.5 rounded-4"
                style={{
                  padding: "12px 13px",
                  borderRadius: borderRadius.lg,
                  border: "1px solid var(--dashboard-border)",
                  background: "var(--dashboard-panel)",
                }}
              >
                <span
                  style={{
                    ...typography.caption,
                    color: "var(--dashboard-muted)",
                    overflowWrap: "anywhere",
                  }}
                >
                  {entry.name}
                </span>
                <div className="flex items-start justify-between gap-2">
                  <span
                    style={{
                      ...typography.bodySm,
                      color: "var(--dashboard-text)",
                      overflowWrap: "anywhere",
                      fontFamily:
                        'ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, "Liberation Mono", monospace',
                      fontSize: 13,
                      lineHeight: 1.6,
                    }}
                  >
                    {displayValue || "Empty value"}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {isSecret ? (
                      <button
                        type="button"
                        onClick={() =>
                          setRevealedSecretFields((current) => ({
                            ...current,
                            [copyKey]: !current[copyKey],
                          }))
                        }
                        className="inline-flex h-8 w-8 items-center justify-center border-0"
                        style={{
                          borderRadius: borderRadius.lg,
                          background: "transparent",
                          color: "var(--dashboard-muted)",
                          cursor: "pointer",
                          flexShrink: 0,
                        }}
                        aria-label={
                          secretRevealed
                            ? `Hide ${entry.name}`
                            : `Show ${entry.name}`
                        }
                        title={
                          secretRevealed
                            ? `Hide ${entry.name}`
                            : `Show ${entry.name}`
                        }
                      >
                        {secretRevealed ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    ) : null}
                    {displayValue ? (
                      <button
                        type="button"
                        onClick={() => void onCopy(rawValue, copyKey)}
                        className="inline-flex h-8 w-8 items-center justify-center border-0"
                        style={{
                          borderRadius: borderRadius.lg,
                          background: "transparent",
                          color:
                            copiedField === copyKey
                              ? "var(--dashboard-accent)"
                              : "var(--dashboard-muted)",
                          cursor: "pointer",
                          flexShrink: 0,
                        }}
                        aria-label={
                          copiedField === copyKey
                            ? "Copied"
                            : isSecret
                              ? `Copy secret ${entry.name}`
                              : `Copy ${entry.name}`
                        }
                        title={
                          copiedField === copyKey
                            ? "Copied"
                            : isSecret
                              ? `Copy secret ${entry.name}`
                              : `Copy ${entry.name}`
                        }
                      >
                        {copiedField === copyKey ? (
                          <Check size={16} />
                        ) : (
                          <Copy size={16} />
                        )}
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div
          style={{
            minHeight: 0,
          }}
        />
      )}
    </article>
  );
}

export function ProjectEnvironmentVariablesSection({
  monolithDetail,
  microserviceProject,
}: {
  monolithDetail: LiveMonolithProjectDetailRecord | null;
  microserviceProject: LiveMicroserviceProjectRecord | null;
}) {
  const monolithProject = monolithDetail?.project ?? null;
  const monolithProjectId = monolithProject?.id ?? null;
  const [selectedMicroserviceService, setSelectedMicroserviceService] =
    useState<LiveMicroserviceProjectServiceRecord | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorSession, setEditorSession] = useState(0);
  const [draftRows, setDraftRows] = useState<EnvironmentDraftRow[]>([]);
  const [envVars, setEnvVars] = useState<EnvironmentVariable[]>([]);
  const [loadingEnvironmentSummary, setLoadingEnvironmentSummary] =
    useState(false);
  const [loadingEnvironment, setLoadingEnvironment] = useState(false);
  const [savingEnvironment, setSavingEnvironment] = useState(false);
  const [savingAndRedeploying, setSavingAndRedeploying] = useState(false);
  const [clearingEnvironment, setClearingEnvironment] = useState(false);
  const [importingEnvironment, setImportingEnvironment] = useState(false);
  const [redeployingEnvironment, setRedeployingEnvironment] = useState(false);
  const activeMicroserviceServiceId = selectedMicroserviceService?.id ?? null;

  useEffect(() => {
    if (!monolithProjectId || microserviceProject) {
      return;
    }

    let cancelled = false;
    const projectId = monolithProjectId;

    async function loadEnvironmentSummary() {
      await Promise.resolve();

      if (cancelled) {
        return;
      }

      setLoadingEnvironmentSummary(true);
      const result = await fetchLiveMonolithProjectEnvironment(projectId);

      if (cancelled) {
        return;
      }

      if (!result.ok || !result.data) {
        toast.error(result.message || "Could not load the project environment.");
        setLoadingEnvironmentSummary(false);
        return;
      }

      setEnvVars(result.data.envVars);
      setLoadingEnvironmentSummary(false);
    }

    void loadEnvironmentSummary();

    return () => {
      cancelled = true;
    };
  }, [monolithProjectId, microserviceProject]);

  async function handleCopy(value: string, field: string) {
    if (!value.trim()) {
      return;
    }

    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => {
        setCopiedField((current) => (current === field ? null : current));
      }, 1800);
    } catch {
      toast.error("Could not copy that value.");
    }
  }

  async function triggerRedeploy(showToast = true) {
    if (!monolithProject) {
      return false;
    }

    setRedeployingEnvironment(true);

    try {
      const result = await redeployLiveMonolithProject(monolithProject.id);

      if (!result.ok) {
        if (showToast) {
          toast.error(result.message || "Could not start redeploy.");
        }
        return false;
      }

      if (showToast) {
        toast.success("Redeploy queued.");
      }
      return true;
    } catch {
      if (showToast) {
        toast.error("Could not start redeploy.");
      }
      return false;
    } finally {
      setRedeployingEnvironment(false);
    }
  }

  async function handleOpenMonolithEnvironment() {
    if (!monolithProject) {
      return;
    }

    setEditorSession((current) => current + 1);
    setEditorOpen(true);
    setDraftRows(buildDraftRows(envVars));
    setLoadingEnvironment(true);

    const result = await fetchLiveMonolithProjectEnvironment(monolithProject.id);

    if (!result.ok || !result.data) {
      toast.error(result.message || "Could not load the project environment.");
      setLoadingEnvironment(false);
      return;
    }

    setEnvVars(result.data.envVars);
    setDraftRows(buildDraftRows(result.data.envVars));
    setLoadingEnvironment(false);
  }

  async function handleOpenMicroserviceEnvironment(
    service: LiveMicroserviceProjectServiceRecord,
  ) {
    if (!microserviceProject) {
      return;
    }

    setEditorSession((current) => current + 1);
    setSelectedMicroserviceService(service);
    setEditorOpen(true);
    setDraftRows(buildDraftRows(service.env));
    setLoadingEnvironment(true);

    const result = await fetchLiveMicroserviceServiceEnvironment(
      microserviceProject.id,
      service.id,
    );

    if (!result.ok || !result.data) {
      toast.error(result.message || "Could not load the service environment.");
      setLoadingEnvironment(false);
      return;
    }

    setEnvVars(result.data.envVars);
    setDraftRows(buildDraftRows(result.data.envVars));
    setLoadingEnvironment(false);
  }

  function closeModal() {
    setEditorOpen(false);
    setSelectedMicroserviceService(null);
    setDraftRows([]);
    setLoadingEnvironment(false);
    setSavingEnvironment(false);
    setSavingAndRedeploying(false);
    setClearingEnvironment(false);
    setImportingEnvironment(false);
  }

  function handleAddRow() {
    setDraftRows((current) => [
      ...current,
      {
        id: `env-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name: "",
        value: "",
        secret: false,
      },
    ]);
  }

  function handleRemoveRow(rowId: string) {
    setDraftRows((current) => current.filter((row) => row.id !== rowId));
  }

  function handleChangeRow(
    rowId: string,
    field: "name" | "value",
    value: string,
  ) {
    setDraftRows((current) =>
      current.map((row) => (row.id === rowId ? { ...row, [field]: value } : row)),
    );
  }

  function handleChangeRowSecret(rowId: string, value: boolean) {
    setDraftRows((current) =>
      current.map((row) => (row.id === rowId ? { ...row, secret: value } : row)),
    );
  }

  function handleAddSuggestedTemplate(template: SuggestedTemplate) {
    setDraftRows((current) => {
      const existingIndex = current.findIndex((row) => row.name === template.name);
      if (existingIndex >= 0) {
        return current.map((row, index) =>
          index === existingIndex ? { ...row, value: template.value } : row,
        );
      }

      return [
        ...current,
        {
          id: `env-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name: template.name,
          value: template.value,
          secret: false,
        },
      ];
    });
  }

  async function handleSave(redeployAfterSave = false) {
    if (microserviceProject && selectedMicroserviceService) {
      setSavingEnvironment(true);
      setSavingAndRedeploying(redeployAfterSave);

      try {
        const result = await updateLiveMicroserviceServiceEnvironment(
          microserviceProject.id,
          selectedMicroserviceService.id,
          {
            envVars: buildEnvVarsFromDraftRows(draftRows),
          },
        );

        if (!result.ok || !result.data) {
          toast.error(result.message || "Could not save the service environment.");
          return;
        }

        setEnvVars(result.data.envVars);
        setDraftRows(buildDraftRows(result.data.envVars));
        setSelectedMicroserviceService((current) =>
          current
            ? {
                ...current,
                env: result.data!.envVars,
              }
            : current,
        );

        if (redeployAfterSave) {
          const redeployResult = await redeployLiveMicroserviceProject(microserviceProject.id);
          if (redeployResult.ok) {
            toast.success("Service environment saved and redeploy queued.");
          } else {
            toast.error("Service environment saved, but redeploy could not start.");
          }
          return;
        }

        toast.success("Service environment saved.");
        return;
      } finally {
        setSavingEnvironment(false);
        setSavingAndRedeploying(false);
      }
    }

    if (!monolithProject) {
      return;
    }

    setSavingEnvironment(true);
    setSavingAndRedeploying(redeployAfterSave);

    try {
      const result = await updateLiveMonolithProjectEnvironment(
        monolithProject.id,
        buildEnvVarsFromDraftRows(draftRows),
      );

      if (!result.ok || !result.data) {
        toast.error(result.message || "Could not save the project environment.");
        return;
      }

      setEnvVars(result.data.envVars);
      setDraftRows(buildDraftRows(result.data.envVars));

      if (redeployAfterSave) {
        const redeployed = await triggerRedeploy(false);
        if (redeployed) {
          toast.success("Environment saved and redeploy queued.");
        } else {
          toast.error("Environment saved, but redeploy could not start.");
        }
        return;
      }

      toast.success("Project environment saved.");
    } finally {
      setSavingEnvironment(false);
      setSavingAndRedeploying(false);
    }
  }

  async function handleClear() {
    if (microserviceProject && selectedMicroserviceService) {
      setClearingEnvironment(true);

      try {
        const result = await clearLiveMicroserviceServiceEnvironment(
          microserviceProject.id,
          selectedMicroserviceService.id,
        );

        if (!result.ok) {
          toast.error(result.message || "Could not clear the service environment.");
          return;
        }

        setEnvVars([]);
        setDraftRows([]);
        setSelectedMicroserviceService((current) =>
          current ? { ...current, env: [] } : current,
        );
        toast.success("Service environment cleared.");
        return;
      } finally {
        setClearingEnvironment(false);
      }
    }

    if (!monolithProject) {
      return;
    }

    setClearingEnvironment(true);

    try {
      const result = await clearLiveMonolithProjectEnvironment(monolithProject.id);

      if (!result.ok || !result.data) {
        toast.error(result.message || "Could not clear the project environment.");
        return;
      }

      setEnvVars(result.data.envVars);
      setDraftRows([]);
      toast.success("Project environment cleared.");
    } finally {
      setClearingEnvironment(false);
    }
  }

  async function handleImport(file: File) {
    if (microserviceProject && selectedMicroserviceService) {
      setImportingEnvironment(true);

      try {
        const result = await importLiveMicroserviceServiceEnvironment(
          microserviceProject.id,
          selectedMicroserviceService.id,
          file,
        );

        if (!result.ok || !result.data) {
          toast.error(
            result.message || "Could not import the service environment file.",
          );
          return;
        }

        setEnvVars(result.data.envVars);
        setDraftRows(buildDraftRows(result.data.envVars));
        setSelectedMicroserviceService((current) =>
          current
            ? {
                ...current,
                env: result.data!.envVars,
              }
            : current,
        );
        toast.success("Service environment imported.");
        return;
      } finally {
        setImportingEnvironment(false);
      }
    }

    if (!monolithProject) {
      return;
    }

    setImportingEnvironment(true);

    try {
      const result = await importLiveMonolithProjectEnvironment(
        monolithProject.id,
        file,
      );

      if (!result.ok || !result.data) {
        toast.error(
          result.message || "Could not import the project environment file.",
        );
        return;
      }

      setEnvVars(result.data.envVars);
      setDraftRows(buildDraftRows(result.data.envVars));
      toast.success("Project environment imported.");
    } finally {
      setImportingEnvironment(false);
    }
  }

  if (microserviceProject) {
    return (
      <div className="grid gap-4">
        <WorkspaceSectionHeader
          title="Environment Variables"
          description="Manage saved runtime configuration for each microservice independently."
        />

        <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(320px, 100%), 1fr))" }}>
          {microserviceProject.services.map((service) => {
            const displayService =
              selectedMicroserviceService?.id === service.id
                ? selectedMicroserviceService
                : service;

            return (
              <EnvironmentSummaryCard
                key={service.id}
                title={displayService.name}
                envVars={displayService.env}
                loading={loadingEnvironment && activeMicroserviceServiceId === service.id}
                copiedField={copiedField}
                onCopy={handleCopy}
                onManage={() => handleOpenMicroserviceEnvironment(displayService)}
              />
            );
          })}
        </div>

        <MicroserviceServiceEnvironmentModal
          key={`microservice-env-${editorSession}-${selectedMicroserviceService?.id ?? "service"}`}
          open={editorOpen}
          serviceName={selectedMicroserviceService?.name || "Service"}
          rows={draftRows}
          loading={loadingEnvironment}
          saving={savingEnvironment && !savingAndRedeploying}
          savingAndRedeploying={savingAndRedeploying}
          clearing={clearingEnvironment}
          importing={importingEnvironment}
          onCancel={closeModal}
          onAddRow={handleAddRow}
          onRemoveRow={handleRemoveRow}
          onChangeRow={handleChangeRow}
          onChangeRowSecret={handleChangeRowSecret}
          onImport={(file) => void handleImport(file)}
          suggestedTemplates={buildSuggestedTemplates(selectedMicroserviceService)}
          onAddSuggestedTemplate={handleAddSuggestedTemplate}
          onClear={() => void handleClear()}
          onSave={() => void handleSave(false)}
          onSaveAndRedeploy={() => void handleSave(true)}
        />
      </div>
    );
  }

  if (!monolithProject) {
    return (
      <EmptySection
        title="Environment variables unavailable"
        body="This workspace does not have an application runtime environment."
      />
    );
  }

  return (
    <div className="grid gap-4">
      <WorkspaceSectionHeader
        title="Environment Variables"
        description="Saved runtime configuration for this monolithic application."
        actions={
          <button
            type="button"
            onClick={() => void triggerRedeploy()}
            disabled={redeployingEnvironment}
            className="border-0"
            style={{
              ...actionButtonStyle("accent"),
              cursor: redeployingEnvironment ? "not-allowed" : "pointer",
            }}
          >
            {redeployingEnvironment ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <Rocket size={16} />
            )}
            Redeploy
          </button>
        }
      />

      <EnvironmentSummaryCard
        title={monolithProject.name}
        envVars={envVars}
        loading={loadingEnvironmentSummary}
        copiedField={copiedField}
        onCopy={handleCopy}
        onManage={handleOpenMonolithEnvironment}
      />

      <MicroserviceServiceEnvironmentModal
        key={`monolith-env-${editorSession}-${monolithProject.id}`}
        open={editorOpen}
        title="Project environment"
        description={`Update saved variables for ${monolithProject.name}.`}
        rows={draftRows}
        loading={loadingEnvironment}
        saving={savingEnvironment && !savingAndRedeploying}
        savingAndRedeploying={savingAndRedeploying}
        clearing={clearingEnvironment}
        importing={importingEnvironment}
        onCancel={closeModal}
        onAddRow={handleAddRow}
        onRemoveRow={handleRemoveRow}
        onChangeRow={handleChangeRow}
        onImport={(file) => void handleImport(file)}
        onClear={() => void handleClear()}
        onSave={() => void handleSave()}
        onSaveAndRedeploy={() => void handleSave(true)}
      />
    </div>
  );
}
