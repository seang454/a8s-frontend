"use client";

import { useEffect, useState } from "react";
import {
  Check,
  Copy,
  LoaderCircle,
  Plus,
  Rocket,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  EmptySection,
  WorkspaceSectionHeader,
  actionButtonStyle,
} from "@/components/projects/workspace/ProjectWorkspaceShared";
import {
  clearLiveMonolithProjectEnvironment,
  fetchLiveMonolithProjectEnvironment,
  importLiveMonolithProjectEnvironment,
  redeployLiveMonolithProject,
  updateLiveMonolithProjectEnvironment,
} from "@/lib/live-project-client";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import type { LiveMonolithProjectDetailRecord } from "@/types/live-project";

type EnvironmentDraftRow = {
  id: string;
  name: string;
  value: string;
};

type EnvironmentVariable = {
  name: string;
  value: string | null;
};

function buildDraftRows(envVars: EnvironmentVariable[]): EnvironmentDraftRow[] {
  return envVars.map((entry, index) => ({
    id: `${entry.name || "env"}-${index}-${Math.random().toString(36).slice(2, 8)}`,
    name: entry.name,
    value: entry.value || "",
  }));
}

function buildEnvVarsFromDraftRows(rows: EnvironmentDraftRow[]) {
  return rows
    .map((row) => ({
      name: row.name.trim(),
      value: row.value.trim(),
    }))
    .filter((row) => row.name.length > 0);
}

function MonolithEnvironmentCard({
  projectName,
  envVars,
  loading,
  copiedField,
  onCopy,
  onManage,
}: {
  projectName: string;
  envVars: EnvironmentVariable[];
  loading: boolean;
  copiedField: string | null;
  onCopy: (value: string, field: string) => void | Promise<void>;
  onManage: () => void | Promise<void>;
}) {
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
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="grid gap-1">
          <h3
            className="type-body-strong m-0"
            style={{ color: "var(--dashboard-text)", fontSize: 16 }}
          >
            Project Environment
          </h3>
          <span
            className="type-caption"
            style={{ color: "var(--dashboard-muted)" }}
          >
            {projectName}
          </span>
        </div>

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

      <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
        {loading
          ? "Loading variables"
          : `${envVars.length} ${envVars.length === 1 ? "variable" : "variables"}`}
      </span>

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
            const displayValue = entry.value || "";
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
                  {displayValue ? (
                    <button
                      type="button"
                      onClick={() => void onCopy(displayValue, copyKey)}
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
                        copiedField === copyKey ? "Copied" : `Copy ${entry.name}`
                      }
                      title={
                        copiedField === copyKey ? "Copied" : `Copy ${entry.name}`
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
            );
          })}
        </div>
      ) : (
        <p
          style={{
            ...typography.bodySm,
            margin: 0,
            color: "var(--dashboard-muted)",
          }}
        >
          No saved variables yet.
        </p>
      )}
    </article>
  );
}

function MonolithEnvironmentEditorModal({
  open,
  projectName,
  rows,
  loading,
  saving,
  savingAndRedeploying,
  clearing,
  importing,
  onCancel,
  onAddRow,
  onRemoveRow,
  onChangeRow,
  onImport,
  onClear,
  onSave,
  onSaveAndRedeploy,
}: {
  open: boolean;
  projectName: string;
  rows: EnvironmentDraftRow[];
  loading: boolean;
  saving: boolean;
  savingAndRedeploying: boolean;
  clearing: boolean;
  importing: boolean;
  onCancel: () => void;
  onAddRow: () => void;
  onRemoveRow: (id: string) => void;
  onChangeRow: (id: string, field: "name" | "value", value: string) => void;
  onImport: (file: File) => void;
  onClear: () => void;
  onSave: () => void;
  onSaveAndRedeploy: () => void;
}) {
  if (!open) {
    return null;
  }

  const busy = loading || saving || savingAndRedeploying || clearing || importing;

  return (
    <div
      className="fixed inset-0 z-60 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="monolith-environment-title"
      onClick={() => {
        if (!busy) {
          onCancel();
        }
      }}
      style={{
        background: "color-mix(in srgb, #0f0a05 72%, transparent)",
        backdropFilter: "blur(8px)",
      }}
    >
      <div
        className="grid gap-4 w-full"
        onClick={(event) => event.stopPropagation()}
        style={{
          width: "min(100%, 860px)",
          maxHeight: "min(100%, 760px)",
          padding: "22px",
          borderRadius: borderRadius.xl,
          border:
            "1px solid color-mix(in srgb, var(--dashboard-accent) 18%, var(--dashboard-border) 82%)",
          background:
            "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 97%, white 3%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 100%, transparent) 100%)",
          boxShadow:
            "0 24px 64px color-mix(in srgb, var(--dashboard-shadow) 58%, transparent)",
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="grid gap-1.5 min-w-0">
            <h2
              id="monolith-environment-title"
              style={{
                ...typography.bodyStrong,
                margin: 0,
                color: "var(--dashboard-text)",
                fontSize: 18,
              }}
            >
              Project environment
            </h2>
            <p
              style={{
                ...typography.bodySm,
                margin: 0,
                color: "var(--dashboard-muted)",
              }}
            >
              Update saved variables for{" "}
              <strong style={{ color: "var(--dashboard-text)" }}>
                {projectName}
              </strong>
              .
            </p>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="inline-flex items-center justify-center border-0"
            style={{
              width: 36,
              height: 36,
              borderRadius: borderRadius.lg,
              background: "var(--dashboard-panel)",
              color: "var(--dashboard-muted)",
              cursor: busy ? "not-allowed" : "pointer",
            }}
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <label
              className="inline-flex min-h-10 items-center justify-center gap-2"
              style={{
                padding: "0 14px",
                borderRadius: borderRadius.lg,
                border: "1px solid var(--dashboard-border)",
                background: "var(--dashboard-panel)",
                color: "var(--dashboard-text)",
                cursor: importing ? "wait" : "pointer",
                ...typography.bodySm,
                fontWeight: 600,
              }}
            >
              {importing ? (
                <LoaderCircle size={15} className="animate-spin" />
              ) : (
                <Upload size={15} />
              )}
              Import .env
              <input
                type="file"
                accept=".env,text/plain"
                hidden
                disabled={busy}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) {
                    onImport(file);
                  }
                  event.currentTarget.value = "";
                }}
              />
            </label>

            <button
              type="button"
              onClick={onAddRow}
              disabled={busy}
              className="inline-flex min-h-10 items-center justify-center gap-2 border-0"
              style={{
                padding: "0 14px",
                borderRadius: borderRadius.lg,
                background:
                  "linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%)",
                color: "#fff7ed",
                cursor: busy ? "not-allowed" : "pointer",
                ...typography.bodySm,
                fontWeight: 700,
              }}
            >
              <Plus size={15} />
              Add variable
            </button>
          </div>

          <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
            {rows.length} {rows.length === 1 ? "variable" : "variables"}
          </span>
        </div>

        <div
          className="grid gap-3 overflow-y-auto pr-1"
          style={{
            minHeight: 240,
            maxHeight: 380,
            alignContent: "start",
          }}
        >
          {loading ? (
            <div
              className="flex items-center justify-center gap-2 rounded-4"
              style={{
                minHeight: 180,
                borderRadius: borderRadius.lg,
                border: "1px solid var(--dashboard-border)",
                background:
                  "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent) 100%)",
                color: "var(--dashboard-muted)",
                ...typography.bodySm,
              }}
            >
              <LoaderCircle size={16} className="animate-spin" />
              Loading environment
            </div>
          ) : rows.length ? (
            rows.map((row) => (
              <div
                key={row.id}
                className="grid gap-3 rounded-4"
                style={{
                  padding: "14px",
                  borderRadius: borderRadius.lg,
                  border: "1px solid var(--dashboard-border)",
                  background:
                    "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent) 100%)",
                }}
              >
                <div
                  className="grid gap-3"
                  style={{
                    gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1.25fr) auto",
                    alignItems: "end",
                  }}
                >
                  <label className="grid gap-1.5 min-w-0">
                    <span
                      style={{
                        ...typography.caption,
                        color: "var(--dashboard-muted)",
                      }}
                    >
                      Key
                    </span>
                    <input
                      value={row.name}
                      disabled={busy}
                      onChange={(event) =>
                        onChangeRow(row.id, "name", event.target.value)
                      }
                      placeholder="API_URL"
                      style={{
                        minHeight: 46,
                        width: "100%",
                        padding: "0 14px",
                        borderRadius: borderRadius.lg,
                        border: "1px solid var(--dashboard-border)",
                        background: "var(--dashboard-panel)",
                        color: "var(--dashboard-text)",
                        ...typography.bodySm,
                      }}
                    />
                  </label>

                  <label className="grid gap-1.5 min-w-0">
                    <span
                      style={{
                        ...typography.caption,
                        color: "var(--dashboard-muted)",
                      }}
                    >
                      Value
                    </span>
                    <input
                      value={row.value}
                      disabled={busy}
                      onChange={(event) =>
                        onChangeRow(row.id, "value", event.target.value)
                      }
                      placeholder="https://api.example.com"
                      style={{
                        minHeight: 46,
                        width: "100%",
                        padding: "0 14px",
                        borderRadius: borderRadius.lg,
                        border: "1px solid var(--dashboard-border)",
                        background: "var(--dashboard-panel)",
                        color: "var(--dashboard-text)",
                        ...typography.bodySm,
                      }}
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => onRemoveRow(row.id)}
                    disabled={busy}
                    className="inline-flex h-11 w-11 items-center justify-center border-0"
                    style={{
                      borderRadius: borderRadius.lg,
                      background: "var(--dashboard-panel)",
                      color: "var(--dashboard-muted)",
                      cursor: busy ? "not-allowed" : "pointer",
                    }}
                    aria-label={`Remove ${row.name || "variable"}`}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div
              className="grid gap-1 rounded-4"
              style={{
                minHeight: 180,
                alignContent: "center",
                justifyItems: "center",
                textAlign: "center",
                padding: "24px",
                borderRadius: borderRadius.lg,
                border: "1px dashed var(--dashboard-border)",
                background:
                  "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 90%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 80%, transparent) 100%)",
              }}
            >
              <span style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}>
                No saved variables yet
              </span>
              <span style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}>
                Add one manually or import a <code>.env</code> file.
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 flex-wrap">
          <button
            type="button"
            onClick={onClear}
            disabled={busy || rows.length === 0}
            className="inline-flex min-h-11 items-center justify-center gap-2"
            style={{
              padding: "0 16px",
              borderRadius: borderRadius.lg,
              border: "1px solid var(--dashboard-border)",
              background: "var(--dashboard-panel)",
              color: "var(--dashboard-text)",
              cursor: busy || rows.length === 0 ? "not-allowed" : "pointer",
              ...typography.bodySm,
              fontWeight: 600,
            }}
          >
            {clearing ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <Trash2 size={16} />
            )}
            Clear all
          </button>

          <div className="flex items-center justify-end gap-3 flex-wrap">
            <button
              type="button"
              onClick={onCancel}
              disabled={busy}
              className="inline-flex min-h-11 items-center justify-center gap-2"
              style={{
                padding: "0 16px",
                borderRadius: borderRadius.lg,
                border: "1px solid var(--dashboard-border)",
                background: "var(--dashboard-panel)",
                color: "var(--dashboard-text)",
                cursor: busy ? "not-allowed" : "pointer",
                ...typography.bodySm,
                fontWeight: 600,
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onSave}
              disabled={busy}
              className="inline-flex min-h-11 items-center justify-center gap-2 border-0"
              style={{
                padding: "0 18px",
                borderRadius: borderRadius.lg,
                background:
                  "linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%)",
                color: "#fff7ed",
                boxShadow: "0 16px 30px rgb(var(--primary-rgb) / 0.18)",
                cursor: busy ? "not-allowed" : "pointer",
                ...typography.bodySm,
                fontWeight: 700,
              }}
            >
              {saving ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : null}
              Save variables
            </button>
            <button
              type="button"
              onClick={onSaveAndRedeploy}
              disabled={busy}
              className="inline-flex min-h-11 items-center justify-center gap-2 border-0"
              style={{
                padding: "0 18px",
                borderRadius: borderRadius.lg,
                background:
                  "linear-gradient(135deg, var(--dashboard-accent) 0%, color-mix(in srgb, var(--dashboard-accent) 84%, #000 16%) 100%)",
                color: "#ffffff",
                boxShadow:
                  "0 16px 30px color-mix(in srgb, var(--dashboard-accent) 22%, transparent)",
                cursor: busy ? "not-allowed" : "pointer",
                ...typography.bodySm,
                fontWeight: 700,
              }}
            >
              {savingAndRedeploying ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : (
                <Rocket size={16} />
              )}
              Save & redeploy
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProjectEnvironmentVariablesSection({
  monolithDetail,
}: {
  monolithDetail: LiveMonolithProjectDetailRecord | null;
}) {
  const monolithProject = monolithDetail?.project ?? null;
  const monolithProjectId = monolithProject?.id ?? null;
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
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

  useEffect(() => {
    if (!monolithProjectId) {
      setEnvVars([]);
      setLoadingEnvironmentSummary(false);
      return;
    }

    let cancelled = false;
    const projectId = monolithProjectId;

    async function loadEnvironmentSummary() {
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
  }, [monolithProjectId]);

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

  async function handleOpenEnvironment() {
    if (!monolithProject) {
      return;
    }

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

  function closeModal() {
    setEditorOpen(false);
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

  async function handleSave(redeployAfterSave = false) {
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

  if (!monolithProject) {
    return (
      <EmptySection
        title="Environment variables unavailable"
        body="This workspace does not have a monolithic runtime environment."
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

      <MonolithEnvironmentCard
        projectName={monolithProject.name}
        envVars={envVars}
        loading={loadingEnvironmentSummary}
        copiedField={copiedField}
        onCopy={handleCopy}
        onManage={handleOpenEnvironment}
      />

      <MonolithEnvironmentEditorModal
        open={editorOpen}
        projectName={monolithProject.name}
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
