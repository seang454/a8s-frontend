"use client";

import { useEffect, useState } from "react";
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  LoaderCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  EmptySection,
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
import type {
  LiveMicroserviceProjectRecord,
  LiveMicroserviceProjectServiceRecord,
  LiveMonolithProjectDetailRecord,
} from "@/types/live-project";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";
import { translateNow } from "@/lib/i18n/dashboardCopy";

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
  envVars,
  loading,
  copiedField,
  onCopy,
  onManage,
}: {
  title: string;
  envVars: EnvironmentVariable[];
  loading: boolean;
  copiedField: string | null;
  onCopy: (value: string, field: string) => void | Promise<void>;
  onManage: () => void | Promise<void>;
}) {
  const { t } = useDashboardI18n();
  const [revealedSecretFields, setRevealedSecretFields] = useState<
    Record<string, boolean>
  >({});

  return (
    <section className="a8s-glass-card overflow-hidden rounded-2xl">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--app-border) px-5 py-3.5">
        <h3 className="m-0 flex min-w-0 items-baseline gap-2 text-[15px] font-semibold text-content">
          <span className="truncate">{title}</span>
          {loading ? null : (
            <span className="shrink-0 text-[13px] font-medium tabular-nums text-muted">
              {envVars.length}
            </span>
          )}
        </h3>
        <button
          type="button"
          onClick={() => void onManage()}
          className="a8s-btn-glass h-9 px-4 text-[13px]"
        >
          {t("Manage")}
        </button>
      </div>

      {loading ? (
        <div role="status" aria-label={t("Loading environment")} className="grid grid-cols-1 gap-5 p-5">
          {[0, 1, 2].map((row) => (
            <div key={row} className="grid grid-cols-[1fr_2fr] gap-6">
              <Skeleton className="h-3.5" />
              <Skeleton className="h-3.5" />
            </div>
          ))}
        </div>
      ) : envVars.length ? (
        <ul className="m-0 list-none p-0">
          {envVars.map((entry, index) => {
            const copyKey = `monolith-env:${entry.name}:${index}`;
            const rawValue = entry.value || "";
            const isSecret = Boolean(entry.secret);
            const secretRevealed = Boolean(revealedSecretFields[copyKey]);
            const displayValue =
              isSecret && !secretRevealed ? maskSecretValue(rawValue) : rawValue;
            const copied = copiedField === copyKey;
            const copyLabel = copied
              ? t("Copied")
              : isSecret
                ? t("Copy secret {0}", [entry.name])
                : t("Copy {0}", [entry.name]);
            const revealLabel = secretRevealed
              ? t("Hide {0}", [entry.name])
              : t("Show {0}", [entry.name]);
            return (
              <li
                key={`${entry.name}-${index}`}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-1 border-b border-(--app-border) py-2 pl-5 pr-3 last:border-b-0 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto]"
              >
                <span className="font-mono text-xs font-medium text-content [overflow-wrap:anywhere]">
                  {entry.name}
                </span>
                <span className="col-start-1 font-mono text-xs leading-relaxed text-soft [overflow-wrap:anywhere] md:col-start-auto">
                  {displayValue || t("Empty value")}
                </span>
                <span className="row-span-2 flex items-center justify-end md:row-span-1">
                  {isSecret ? (
                    <button
                      type="button"
                      onClick={() =>
                        setRevealedSecretFields((current) => ({
                          ...current,
                          [copyKey]: !current[copyKey],
                        }))
                      }
                      className={rowIconButton}
                      aria-label={revealLabel}
                      title={revealLabel}
                    >
                      {secretRevealed ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  ) : null}
                  {displayValue ? (
                    <button
                      type="button"
                      onClick={() => void onCopy(rawValue, copyKey)}
                      className={rowIconButton}
                      aria-label={copyLabel}
                      title={copyLabel}
                    >
                      {copied ? <Check size={15} /> : <Copy size={15} />}
                    </button>
                  ) : null}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState
          compact
          title={t("No variables yet")}
          description={t("Add them one by one, or import a .env file.")}
        />
      )}
    </section>
  );
}

const rowIconButton =
  "inline-flex size-9 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-muted transition-colors hover:bg-(--app-surface-strong) hover:text-content";

export function ProjectEnvironmentVariablesSection({
  monolithDetail,
  microserviceProject,
}: {
  monolithDetail: LiveMonolithProjectDetailRecord | null;
  microserviceProject: LiveMicroserviceProjectRecord | null;
}) {
  const { t } = useDashboardI18n();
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
        toast.error(result.message || translateNow("Could not load the project environment."));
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
      toast.error(translateNow("Could not copy that value."));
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
          toast.error(result.message || translateNow("Could not start redeploy."));
        }
        return false;
      }

      if (showToast) {
        toast.success(translateNow("Redeploy queued."));
      }
      return true;
    } catch {
      if (showToast) {
        toast.error(translateNow("Could not start redeploy."));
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
      toast.error(result.message || translateNow("Could not load the project environment."));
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
      toast.error(result.message || translateNow("Could not load the service environment."));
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
          toast.error(result.message || translateNow("Could not save the service environment."));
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
            toast.success(translateNow("Service environment saved and redeploy queued."));
          } else {
            toast.error(translateNow("Service environment saved, but redeploy could not start."));
          }
          return;
        }

        toast.success(translateNow("Service environment saved."));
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
        toast.error(result.message || translateNow("Could not save the project environment."));
        return;
      }

      setEnvVars(result.data.envVars);
      setDraftRows(buildDraftRows(result.data.envVars));

      if (redeployAfterSave) {
        const redeployed = await triggerRedeploy(false);
        if (redeployed) {
          toast.success(translateNow("Environment saved and redeploy queued."));
        } else {
          toast.error(translateNow("Environment saved, but redeploy could not start."));
        }
        return;
      }

      toast.success(translateNow("Project environment saved."));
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
          toast.error(result.message || translateNow("Could not clear the service environment."));
          return;
        }

        setEnvVars([]);
        setDraftRows([]);
        setSelectedMicroserviceService((current) =>
          current ? { ...current, env: [] } : current,
        );
        toast.success(translateNow("Service environment cleared."));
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
        toast.error(result.message || translateNow("Could not clear the project environment."));
        return;
      }

      setEnvVars(result.data.envVars);
      setDraftRows([]);
      toast.success(translateNow("Project environment cleared."));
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
            result.message || translateNow("Could not import the service environment file."),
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
        toast.success(translateNow("Service environment imported."));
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
          result.message || translateNow("Could not import the project environment file."),
        );
        return;
      }

      setEnvVars(result.data.envVars);
      setDraftRows(buildDraftRows(result.data.envVars));
      toast.success(translateNow("Project environment imported."));
    } finally {
      setImportingEnvironment(false);
    }
  }

  if (microserviceProject) {
    return (
      <div className="grid grid-cols-1 gap-6">
        <PageHeader
          title="Environment Variables"
          description={t("Manage saved runtime configuration for each microservice independently.")}
        />

        <div className="grid grid-cols-1 gap-4">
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
        title={t("Environment variables unavailable")}
        body="This workspace does not have an application runtime environment."
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6">
      <PageHeader
        title="Environment Variables"
        description={t("Saved runtime configuration for this monolithic application.")}
        actions={
          <button
            type="button"
            onClick={() => void triggerRedeploy()}
            disabled={redeployingEnvironment}
            className="a8s-btn-primary h-9 px-4 text-[13px]"
          >
            {redeployingEnvironment ? (
              <LoaderCircle size={14} className="animate-spin" />
            ) : null}
            {t("Redeploy")}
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
        title={t("Project environment")}
        description={t("Update saved variables for {0}.", [monolithProject.name])}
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
