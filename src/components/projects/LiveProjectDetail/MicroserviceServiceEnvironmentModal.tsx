"use client";

import { useState } from "react";
import { Eye, EyeOff, LoaderCircle, Plus, Trash2, Upload, X } from "lucide-react";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

type EnvironmentRow = {
  id: string;
  name: string;
  value: string;
  secret?: boolean;
};

type SuggestedTemplate = {
  helper?: string;
  name: string;
  value: string;
};

type MicroserviceServiceEnvironmentModalProps = {
  open: boolean;
  serviceName?: string;
  title?: string;
  description?: string;
  rows: EnvironmentRow[];
  loading?: boolean;
  saving?: boolean;
  savingAndRedeploying?: boolean;
  clearing?: boolean;
  importing?: boolean;
  onCancel: () => void;
  onAddRow: () => void;
  onRemoveRow: (id: string) => void;
  onChangeRow: (id: string, field: "name" | "value", value: string) => void;
  onChangeRowSecret?: (id: string, value: boolean) => void;
  onImport: (file: File) => void;
  suggestedTemplates?: SuggestedTemplate[];
  onAddSuggestedTemplate?: (template: SuggestedTemplate) => void;
  onClear: () => void;
  onSave: () => void;
  onSaveAndRedeploy?: () => void;
};

export function MicroserviceServiceEnvironmentModal({
  open,
  serviceName,
  title,
  description,
  rows,
  loading = false,
  saving = false,
  savingAndRedeploying = false,
  clearing = false,
  importing = false,
  onCancel,
  onAddRow,
  onRemoveRow,
  onChangeRow,
  onChangeRowSecret,
  onImport,
  suggestedTemplates = [],
  onAddSuggestedTemplate,
  onClear,
  onSave,
}: MicroserviceServiceEnvironmentModalProps) {
  const [revealedSecretRowIds, setRevealedSecretRowIds] = useState<
    Record<string, boolean>
  >({});

  if (!open) {
    return null;
  }

  const busy =
    loading || saving || savingAndRedeploying || clearing || importing;
  const resolvedTitle = title || "Service environment";
  const resolvedDescription =
    description ||
    (serviceName
      ? `Update the saved variables for ${serviceName}.`
      : "Update the saved variables for this service.");

  return (
    <div
      className="fixed inset-0 z-60 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="microservice-environment-title"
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
              id="microservice-environment-title"
              style={{
                ...typography.bodyStrong,
                margin: 0,
                color: "var(--dashboard-text)",
                fontSize: 18,
              }}
            >
              {resolvedTitle}
            </h2>
            <p
              style={{
                ...typography.bodySm,
                margin: 0,
                color: "var(--dashboard-muted)",
              }}
            >
              {resolvedDescription}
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

        {suggestedTemplates.length > 0 ? (
          <div
            className="grid gap-2 rounded-4"
            style={{
              padding: "14px",
              borderRadius: borderRadius.lg,
              border: "1px solid var(--dashboard-border)",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 92%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 82%, transparent) 100%)",
            }}
          >
            <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
              Common variables
            </span>
            <div className="flex flex-wrap gap-2">
              {suggestedTemplates.map((template) => (
                <button
                  key={template.name}
                  type="button"
                  disabled={busy || !onAddSuggestedTemplate}
                  onClick={() => onAddSuggestedTemplate?.(template)}
                  className="inline-flex min-h-9 items-center justify-center gap-2 border-0"
                  style={{
                    padding: "0 12px",
                    borderRadius: borderRadius.lg,
                    background: "var(--dashboard-panel)",
                    border: "1px solid var(--dashboard-border)",
                    color: "var(--dashboard-text)",
                    cursor: busy ? "not-allowed" : "pointer",
                    ...typography.bodySm,
                    fontWeight: 600,
                  }}
                >
                  {template.name}
                </button>
              ))}
            </div>
          </div>
        ) : null}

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
              (() => {
                const isSecret = Boolean(row.secret);
                const secretRevealed = Boolean(revealedSecretRowIds[row.id]);

                return (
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
                        gridTemplateColumns:
                          "minmax(0, 1fr) minmax(0, 1.1fr) minmax(140px, 0.7fr) auto",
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
                        <div
                          className="flex items-center gap-2"
                          style={{
                            minHeight: 46,
                            padding: "0 10px 0 0",
                            borderRadius: borderRadius.lg,
                            border: "1px solid var(--dashboard-border)",
                            background: "var(--dashboard-panel)",
                          }}
                        >
                          <input
                            type={isSecret && !secretRevealed ? "password" : "text"}
                            value={row.value}
                            disabled={busy}
                            onChange={(event) =>
                              onChangeRow(row.id, "value", event.target.value)
                            }
                            placeholder="https://api.example.com"
                            style={{
                              minHeight: 44,
                              width: "100%",
                              padding: "0 14px",
                              border: "0",
                              outline: "none",
                              background: "transparent",
                              color: "var(--dashboard-text)",
                              ...typography.bodySm,
                            }}
                          />
                          {isSecret ? (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                setRevealedSecretRowIds((current) => ({
                                  ...current,
                                  [row.id]: !current[row.id],
                                }))
                              }
                              className="inline-flex h-8 w-8 items-center justify-center border-0"
                              style={{
                                borderRadius: borderRadius.md,
                                background: "transparent",
                                color: "var(--dashboard-muted)",
                                cursor: busy ? "not-allowed" : "pointer",
                                flexShrink: 0,
                              }}
                              aria-label={
                                secretRevealed
                                  ? `Hide ${row.name || "secret"}`
                                  : `Show ${row.name || "secret"}`
                              }
                              title={
                                secretRevealed
                                  ? `Hide ${row.name || "secret"}`
                                  : `Show ${row.name || "secret"}`
                              }
                            >
                              {secretRevealed ? (
                                <EyeOff size={16} />
                              ) : (
                                <Eye size={16} />
                              )}
                            </button>
                          ) : null}
                        </div>
                      </label>

                      <label className="grid gap-1.5 min-w-0">
                        <span
                          style={{
                            ...typography.caption,
                            color: "var(--dashboard-muted)",
                          }}
                        >
                          Secret
                        </span>
                        <label
                          className="inline-flex min-h-11.5 items-center gap-2"
                          style={{
                            padding: "0 14px",
                            borderRadius: borderRadius.lg,
                            border: "1px solid var(--dashboard-border)",
                            background: "var(--dashboard-panel)",
                            color: "var(--dashboard-text)",
                            ...typography.bodySm,
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={Boolean(row.secret)}
                            disabled={busy || !onChangeRowSecret}
                            onChange={(event) => {
                              onChangeRowSecret?.(row.id, event.target.checked);
                              if (!event.target.checked) {
                                setRevealedSecretRowIds((current) => {
                                  const next = { ...current };
                                  delete next[row.id];
                                  return next;
                                });
                              }
                            }}
                          />
                          Store in Secret
                        </label>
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
                );
              })()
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
              Save environment
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
