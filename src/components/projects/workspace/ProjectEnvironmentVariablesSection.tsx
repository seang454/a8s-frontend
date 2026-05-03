"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { EmptySection, WorkspaceSectionHeader } from "@/components/projects/workspace/ProjectWorkspaceShared";
import { EnvironmentVariablesCard } from "@/components/projects/LiveProjectDetail/EnvironmentVariablesCard";
import { MicroserviceServiceEnvironmentModal } from "@/components/projects/LiveProjectDetail/MicroserviceServiceEnvironmentModal";
import {
  clearLiveMicroserviceServiceEnvironment,
  fetchLiveMicroserviceServiceEnvironment,
  importLiveMicroserviceServiceEnvironment,
  updateLiveMicroserviceServiceEnvironment,
} from "@/lib/live-project-client";
import type { LiveMicroserviceProjectRecord } from "@/types/live-project";

type EnvironmentDraftRow = {
  id: string;
  name: string;
  value: string;
};

function buildDraftRows(
  envVars: Array<{ name: string; value: string | null }>,
): EnvironmentDraftRow[] {
  return envVars.map((entry, index) => ({
    id: `${entry.name || "env"}-${index}-${Math.random().toString(36).slice(2, 8)}`,
    name: entry.name,
    value: entry.value || "",
  }));
}

export function ProjectEnvironmentVariablesSection({
  microserviceProject,
}: {
  microserviceProject: LiveMicroserviceProjectRecord | null;
}) {
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [activeServiceId, setActiveServiceId] = useState<string | null>(null);
  const [draftRows, setDraftRows] = useState<EnvironmentDraftRow[]>([]);
  const [loadingEnvironment, setLoadingEnvironment] = useState(false);
  const [savingEnvironment, setSavingEnvironment] = useState(false);
  const [clearingEnvironment, setClearingEnvironment] = useState(false);
  const [importingEnvironment, setImportingEnvironment] = useState(false);
  const [serviceEnvOverrides, setServiceEnvOverrides] = useState<
    Record<string, Array<{ name: string; value: string | null }>>
  >({});

  const services = useMemo(() => {
    if (!microserviceProject) {
      return [];
    }

    return microserviceProject.services.map((service) => ({
      ...service,
      env: serviceEnvOverrides[service.id] ?? service.env,
    }));
  }, [microserviceProject, serviceEnvOverrides]);

  const activeService =
    services.find((service) => service.id === activeServiceId) || null;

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

  async function handleOpenEnvironment(serviceId: string) {
    if (!microserviceProject) {
      return;
    }

    const service = services.find((item) => item.id === serviceId) || null;
    if (!service) {
      return;
    }

    setActiveServiceId(serviceId);
    setDraftRows(buildDraftRows(service.env));
    setLoadingEnvironment(true);

    const result = await fetchLiveMicroserviceServiceEnvironment(
      microserviceProject.id,
      serviceId,
    );

    if (!result.ok || !result.data) {
      toast.error(result.message || "Could not load the service environment.");
      setLoadingEnvironment(false);
      return;
    }

    setServiceEnvOverrides((current) => ({
      ...current,
      [serviceId]: result.data!.envVars,
    }));
    setDraftRows(buildDraftRows(result.data.envVars));
    setLoadingEnvironment(false);
  }

  function closeModal() {
    setActiveServiceId(null);
    setDraftRows([]);
    setLoadingEnvironment(false);
    setSavingEnvironment(false);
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

  async function handleSave() {
    if (!microserviceProject || !activeService) {
      return;
    }

    setSavingEnvironment(true);

    const envVars = draftRows
      .map((row) => ({
        name: row.name.trim(),
        value: row.value.trim(),
      }))
      .filter((row) => row.name.length > 0);

    const result = await updateLiveMicroserviceServiceEnvironment(
      microserviceProject.id,
      activeService.id,
      envVars,
    );

    if (!result.ok || !result.data) {
      toast.error(result.message || "Could not save the service environment.");
      setSavingEnvironment(false);
      return;
    }

    setServiceEnvOverrides((current) => ({
      ...current,
      [activeService.id]: result.data!.envVars,
    }));
    setDraftRows(buildDraftRows(result.data.envVars));
    setSavingEnvironment(false);
    toast.success("Service environment saved.");
  }

  async function handleClear() {
    if (!microserviceProject || !activeService) {
      return;
    }

    setClearingEnvironment(true);

    const result = await clearLiveMicroserviceServiceEnvironment(
      microserviceProject.id,
      activeService.id,
    );

    if (!result.ok) {
      toast.error(result.message || "Could not clear the service environment.");
      setClearingEnvironment(false);
      return;
    }

    setServiceEnvOverrides((current) => ({
      ...current,
      [activeService.id]: [],
    }));
    setDraftRows([]);
    setClearingEnvironment(false);
    toast.success("Service environment cleared.");
  }

  async function handleImport(file: File) {
    if (!microserviceProject || !activeService) {
      return;
    }

    setImportingEnvironment(true);

    const result = await importLiveMicroserviceServiceEnvironment(
      microserviceProject.id,
      activeService.id,
      file,
    );

    if (!result.ok || !result.data) {
      toast.error(
        result.message || "Could not import the service environment file.",
      );
      setImportingEnvironment(false);
      return;
    }

    setServiceEnvOverrides((current) => ({
      ...current,
      [activeService.id]: result.data!.envVars,
    }));
    setDraftRows(buildDraftRows(result.data.envVars));
    setImportingEnvironment(false);
    toast.success("Service environment imported.");
  }

  if (!microserviceProject) {
    return (
      <EmptySection
        title="No environment variables available"
        body="Environment variables are available for microservice workspaces."
      />
    );
  }

  return (
    <div className="grid gap-4">
      <WorkspaceSectionHeader
        title="Environment Variables"
        description="Review and manage saved variables for each microservice."
      />

      <EnvironmentVariablesCard
        services={services}
        copiedField={copiedField}
        onCopy={handleCopy}
        onManage={handleOpenEnvironment}
      />

      <MicroserviceServiceEnvironmentModal
        open={Boolean(activeService)}
        serviceName={activeService?.name || "Microservice service"}
        rows={draftRows}
        loading={loadingEnvironment}
        saving={savingEnvironment}
        clearing={clearingEnvironment}
        importing={importingEnvironment}
        onCancel={closeModal}
        onAddRow={handleAddRow}
        onRemoveRow={handleRemoveRow}
        onChangeRow={handleChangeRow}
        onImport={(file) => void handleImport(file)}
        onClear={() => void handleClear()}
        onSave={() => void handleSave()}
      />
    </div>
  );
}
