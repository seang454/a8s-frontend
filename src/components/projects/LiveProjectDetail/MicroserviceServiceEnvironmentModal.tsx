"use client";

import { ViewportPortal } from "@/components/ui/viewport-portal";

import { useState } from "react";
import { Eye, EyeOff, LoaderCircle, Plus, Trash2, Upload, X } from "lucide-react";
import { typography } from "@/styles/typography";
import { FormGridBackdrop } from "@/components/ui/form-grid-backdrop";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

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
  const { t } = useDashboardI18n();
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
    <ViewportPortal>
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-900/20 dark:bg-black/55"
      role="dialog"
      aria-modal="true"
      aria-labelledby="microservice-environment-title"
      onClick={() => {
        if (!busy) {
          onCancel();
        }
      }}
    >
      <div
        className="relative overflow-hidden a8s-glass-panel rounded-2xl grid gap-4 w-full"
        onClick={(event) => event.stopPropagation()}
        style={{
          width: "min(100%, 860px)",
          maxHeight: "min(100%, 760px)",
          padding: "22px",
        }}
      >
        <FormGridBackdrop />
        <div className="relative z-10 flex items-start justify-between gap-3">
          <div className="grid gap-1.5 min-w-0">
            <h2
              id="microservice-environment-title"
              style={{
                ...typography.bodyStrong,
                margin: 0,
                color: "var(--dashboard-text)",
                fontSize: 16,
              }}
            >
              {t(resolvedTitle)}
            </h2>
            <p
              style={{
                ...typography.bodySm,
                margin: 0,
                color: "var(--dashboard-muted)",
              }}
            >
              {t(resolvedDescription)}
            </p>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="a8s-form-close-btn disabled:opacity-50"
            aria-label={t("Close")}
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <label
              className="a8s-btn-glass min-h-9 px-3.5 text-[13px]"
              style={{
                cursor: importing ? "wait" : "pointer",
              }}
            >
              {importing ? (
                <LoaderCircle size={15} className="animate-spin" />
              ) : (
                <Upload size={15} />
              )}
              {t("Import .env")}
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
              className="a8s-btn-primary min-h-9 px-3.5 text-[13px] disabled:opacity-50"
            >
              <Plus size={15} />
              {t("Add variable")}
            </button>
          </div>

          <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
            {rows.length} {rows.length === 1 ? "variable" : "variables"}
          </span>
        </div>

        {suggestedTemplates.length > 0 ? (
          <div className="a8s-glass-subcard rounded-xl grid gap-2 p-3.5">
            <span style={{ ...typography.caption, color: "var(--dashboard-muted)" }}>
              {t("Common variables")}
            </span>
            <div className="flex flex-wrap gap-2">
              {suggestedTemplates.map((template) => (
                <button
                  key={template.name}
                  type="button"
                  disabled={busy || !onAddSuggestedTemplate}
                  onClick={() => onAddSuggestedTemplate?.(template)}
                  className="a8s-btn-glass min-h-9 px-3 text-[13px] disabled:opacity-50"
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
              className="a8s-glass-subcard rounded-xl flex items-center justify-center gap-2"
              style={{
                minHeight: 180,
                color: "var(--dashboard-muted)",
                ...typography.bodySm,
              }}
            >
              <LoaderCircle size={16} className="animate-spin" />
              {t("Loading environment")}
            </div>
          ) : rows.length ? (
            rows.map((row) => (
              (() => {
                const isSecret = Boolean(row.secret);
                const secretRevealed = Boolean(revealedSecretRowIds[row.id]);

                return (
                  <div
                    key={row.id}
                    className="a8s-glass-subcard rounded-xl grid gap-3 p-3.5"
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
                          className="a8s-form-input"
                          style={{ minHeight: 46 }}
                        />
                      </label>

                      <label className="grid gap-1.5 min-w-0">
                        <span
                          style={{
                            ...typography.caption,
                            color: "var(--dashboard-muted)",
                          }}
                        >
                          {t("Value")}
                        </span>
                        <div
                          className="flex items-center gap-2 rounded-xl border border-[var(--form-input-border)] bg-[var(--form-input-bg)] pr-2"
                          style={{
                            minHeight: 46,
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
                            className="a8s-bare-input w-full bg-transparent px-3.5 text-[var(--app-text)] outline-none"
                            style={{
                              minHeight: 44,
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
                              className="inline-flex h-8 w-8 items-center justify-center rounded-full border-0 bg-transparent text-[var(--app-text-muted)] hover:text-[var(--app-text)] transition-colors shrink-0 cursor-pointer disabled:cursor-not-allowed"
                              aria-label={
                                secretRevealed
                                  ? t("Hide {0}", [row.name || "secret"])
                                  : t("Show {0}", [row.name || "secret"])
                              }
                              title={
                                secretRevealed
                                  ? t("Hide {0}", [row.name || "secret"])
                                  : t("Show {0}", [row.name || "secret"])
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
                          className="a8s-glass-tray inline-flex min-h-11.5 items-center gap-2 rounded-full px-3.5 text-[var(--app-text)]"
                          style={{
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
                          {t("Store in Secret")}
                        </label>
                      </label>

                      <button
                        type="button"
                        onClick={() => onRemoveRow(row.id)}
                        disabled={busy}
                        className="a8s-btn-glass h-9 w-9 text-[var(--app-text-muted)] hover:text-rose-500 disabled:opacity-50"
                        aria-label={t("Remove {0}", [row.name || "variable"])}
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
              className="a8s-glass-tray grid gap-1 rounded-xl"
              style={{
                minHeight: 180,
                alignContent: "center",
                justifyItems: "center",
                textAlign: "center",
                padding: "24px",
                borderStyle: "dashed",
              }}
            >
              <span style={{ ...typography.bodyStrong, color: "var(--dashboard-text)" }}>
                {t("No saved variables yet")}
              </span>
              <span style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}>
                {t("Add one manually or import a")}{" "}<code>.env</code>{" "}{t("file.")}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 flex-wrap">
          <button
            type="button"
            onClick={onClear}
            disabled={busy || rows.length === 0}
            className="a8s-form-cancel-btn disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {clearing ? (
              <LoaderCircle size={16} className="animate-spin" />
            ) : (
              <Trash2 size={16} />
            )}
            {t("Clear all")}
          </button>

          <div className="flex items-center justify-end gap-3 flex-wrap">
            <button
              type="button"
              onClick={onCancel}
              disabled={busy}
              className="a8s-form-cancel-btn disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {t("Cancel")}
            </button>
            <button
              type="button"
              onClick={onSave}
              disabled={busy}
              className="a8s-form-submit-btn"
            >
              {saving ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : null}
              {t("Save environment")}
            </button>
          </div>
        </div>
      </div>
    </div>
    </ViewportPortal>
  );
}
