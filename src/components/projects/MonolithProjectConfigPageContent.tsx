"use client";

import { type ChangeEvent, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  FileArchive,
  FileText,
  FolderGit2,
  GitBranch,
  KeyRound,
  LockKeyhole,
  LoaderCircle,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import { SetupFlowHeader } from "@/components/projects/SetupFlowHeader";
import { suggestProjectName } from "@/lib/monolith-deployment";
import { selectRepoImportSelectedRepository } from "@/store/selectors/repo-import-selectors";
import {
  selectProjectSetupMonolithEnvFileContent,
  selectProjectSetupMonolithEnvFileName,
  selectProjectSetupMonolithEnvVars,
  selectProjectSetupMonolithBranch,
  selectProjectSetupMonolithSourceType,
  selectProjectSetupMonolithZipFileName,
  selectProjectSetupMonolithZipSourceName,
  selectProjectSetupProjectName,
} from "@/store/selectors/project-setup-selectors";
import {
  clearProjectSetupMonolithEnvFile,
  resetProjectSetupMonolithDeployment,
  setProjectSetupMonolithEnvFile,
  setProjectSetupMonolithEnvVars,
  setProjectSetupMonolithBranch,
  setProjectSetupProjectName,
  type MonolithEnvVarDraft,
} from "@/store/slices/project-setup-slice";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";

const inputStyle = {
  minHeight: 48,
  width: "100%",
  padding: "0 14px",
  borderRadius: borderRadius.lg,
  border: "1px solid var(--dashboard-border)",
  background:
    "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel-soft) 86%, transparent) 0%, color-mix(in srgb, var(--dashboard-panel) 94%, transparent) 100%)",
  color: "var(--dashboard-text)",
  outline: "none",
  boxSizing: "border-box" as const,
  ...typography.bodySm,
};

const monolithFlowSteps = [
  { number: 1, label: "Import" },
  { number: 2, label: "Configure" },
  { number: 3, label: "Deploy" },
];

function createMonolithEnvVarDraft(name = "", value = "", secret = false): MonolithEnvVarDraft {
  const id =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  return { id, name, secret, value };
}

function validateMonolithEnvVars(envVars: MonolithEnvVarDraft[]) {
  const envNamePattern = /^[A-Za-z_][A-Za-z0-9_]*$/;

  for (const envVar of envVars) {
    const name = envVar.name.trim();
    const hasValue = envVar.value.trim().length > 0;

    if (!name && !hasValue) {
      continue;
    }

    if (!name) {
      return "Environment variable name is required.";
    }

    if (!envNamePattern.test(name)) {
      return "Environment variable names must start with a letter or underscore and use only letters, numbers, and underscores.";
    }
  }

  return null;
}

export function MonolithProjectConfigPageContent() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const selectedRepository = useAppSelector(selectRepoImportSelectedRepository);
  const projectName = useAppSelector(selectProjectSetupProjectName);
  const monolithBranch = useAppSelector(selectProjectSetupMonolithBranch);
  const monolithSourceType = useAppSelector(selectProjectSetupMonolithSourceType);
  const zipFileName = useAppSelector(selectProjectSetupMonolithZipFileName);
  const zipSourceName = useAppSelector(selectProjectSetupMonolithZipSourceName);
  const envFileContent = useAppSelector(selectProjectSetupMonolithEnvFileContent);
  const envFileName = useAppSelector(selectProjectSetupMonolithEnvFileName);
  const envVars = useAppSelector(selectProjectSetupMonolithEnvVars);
  const [envFileError, setEnvFileError] = useState<string | null>(null);

  const repositoryLabel = selectedRepository?.fullName || selectedRepository?.name || null;
  const isZipSource =
    monolithSourceType === "ZIP_URL" && Boolean(zipFileName || zipSourceName);
  const sourceLabel = isZipSource ? zipSourceName || zipFileName || "ZIP source" : repositoryLabel;
  const defaultBranch = selectedRepository?.defaultBranch?.trim() || "main";
  const branchValue = monolithBranch.trim() || defaultBranch;
  const resolvedProjectName =
    projectName.trim() ||
    (isZipSource
      ? zipSourceName || (zipFileName ? zipFileName.replace(/\.zip$/i, "") : "")
      : selectedRepository
        ? suggestProjectName(selectedRepository)
        : "");
  const manualEnvVarCount = useMemo(
    () =>
      envVars.filter(
        (envVar) =>
          envVar.name.trim().length > 0 || envVar.value.trim().length > 0,
      ).length,
    [envVars],
  );
  const hasEnvFileContent = envFileContent.trim().length > 0;
  const envFileLineCount = hasEnvFileContent
    ? envFileContent.split(/\r?\n/).filter((line) => line.trim().length > 0)
        .length
    : 0;
  const envValidationMessage = useMemo(
    () => validateMonolithEnvVars(envVars),
    [envVars],
  );

  async function handleEnvFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] || null;
    event.target.value = "";

    if (!file) {
      return;
    }

    try {
      const content = await file.text();
      dispatch(setProjectSetupMonolithEnvFile({ content, name: file.name }));
      setEnvFileError(null);
    } catch {
      setEnvFileError("Could not read this .env file.");
    }
  }

  function addEnvVar() {
    dispatch(
      setProjectSetupMonolithEnvVars([
        ...envVars,
        createMonolithEnvVarDraft(),
      ]),
    );
  }

  function updateEnvVar(
    id: string,
    field: "name" | "secret" | "value",
    value: boolean | string,
  ) {
    dispatch(
      setProjectSetupMonolithEnvVars(
        envVars.map((envVar) =>
          envVar.id === id ? { ...envVar, [field]: value } : envVar,
        ),
      ),
    );
  }

  function removeEnvVar(id: string) {
    dispatch(
      setProjectSetupMonolithEnvVars(
        envVars.filter((envVar) => envVar.id !== id),
      ),
    );
  }

  if ((!selectedRepository || !repositoryLabel) && !isZipSource) {
    return (
      <section className="grid gap-2.5 w-full">
        <article className="grid gap-5 w-full">
          <SetupFlowHeader
            backHref="/project/new/import?architecture=monolith"
            title="Configure Monolith"
            description="Choose a repository first, then come back here to confirm branch, name, and port."
            currentStep={2}
            steps={monolithFlowSteps}
          />

          <div
            className="grid gap-3 justify-items-center text-center"
            style={{
              padding: "28px 22px",
              borderRadius: borderRadius.xl,
              border: "1px solid var(--dashboard-border)",
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 97%, white 3%) 0%, var(--dashboard-panel-soft) 100%)",
            }}
          >
            <span
              className="inline-flex items-center justify-center"
              style={{
                width: 52,
                height: 52,
                borderRadius: borderRadius.circle,
                background: "var(--dashboard-accent-soft)",
                color: "var(--dashboard-accent)",
              }}
            >
              <FolderGit2 size={22} />
            </span>
            <div className="grid gap-1.5">
              <h2 style={{ ...typography.subtitle, margin: 0, color: "var(--dashboard-text)" }}>
                No source imported yet
              </h2>
              <p style={{ ...typography.bodySm, margin: 0, color: "var(--dashboard-muted)" }}>
                Go back to the import step, select a repository or ZIP file, then continue to this form.
              </p>
            </div>
            <Link
              href="/project/new/import?architecture=monolith"
              className="min-h-10.5 inline-flex items-center justify-center gap-2 no-underline"
              style={{
                padding: "0 16px",
                borderRadius: borderRadius.lg,
                border: "none",
                color: "#fff7ed",
                backgroundImage:
                  "linear-gradient(135deg, var(--primary), var(--secondary))",
                boxShadow: "0 6px 14px rgb(255 106 24 / 0.14)",
                ...typography.bodyStrong,
              }}
            >
              Back to import
            </Link>
          </div>
        </article>
      </section>
    );
  }

  return (
    <section className="grid w-full">
      <article className="grid gap-5 w-full">
          <SetupFlowHeader
            backHref="/project/new/import?architecture=monolith"
            title="Configure Monolith"
          description="Review the imported source, set the project name, then continue to deployment."
          currentStep={2}
          steps={monolithFlowSteps}
        />

        <div
          className="grid gap-5"
          style={{
            padding: "22px",
            borderRadius: borderRadius.xl,
            border: "1px solid var(--dashboard-border)",
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--dashboard-panel) 98%, white 2%) 0%, color-mix(in srgb, var(--dashboard-panel-soft) 100%, transparent) 100%)",
          }}
        >
          <div className="grid gap-2">
            <span
              style={{
                ...typography.caption,
                color: "var(--dashboard-muted)",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
              }}
            >
              Select
            </span>
            <div
              className="grid gap-3"
              style={{
                gridTemplateColumns: "minmax(0, 1fr)",
              }}
            >
              <div
                className="flex items-center gap-3"
                style={{
                  minHeight: 56,
                  padding: "0 16px",
                  borderRadius: borderRadius.lg,
                  border: "1px solid var(--dashboard-border)",
                  background:
                    "color-mix(in srgb, var(--dashboard-panel-soft) 72%, transparent)",
                }}
              >
                <span
                  className="inline-flex items-center justify-center"
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: borderRadius.circle,
                    background:
                      "color-mix(in srgb, var(--dashboard-panel) 88%, white 12%)",
                    color: "var(--dashboard-text)",
                    flexShrink: 0,
                  }}
                >
                  {isZipSource ? <FileArchive size={16} /> : <FolderGit2 size={16} />}
                </span>
                <span
                  style={{
                    ...typography.bodyStrong,
                    color: "var(--dashboard-text)",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {sourceLabel}
                </span>
              </div>

              {isZipSource ? (
                <label className="grid gap-1.5">
                  <span
                    style={{
                      ...typography.caption,
                      color: "var(--dashboard-muted)",
                      letterSpacing: "0.08em",
                      textTransform: "uppercase",
                    }}
                  >
                    Source type
                  </span>
                  <div
                    className="flex items-center gap-2.5"
                    style={{
                      ...inputStyle,
                      minHeight: 56,
                      padding: "0 16px",
                    }}
                  >
                    <FileArchive size={16} style={{ color: "var(--dashboard-muted)" }} />
                    <span style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}>
                      ZIP file
                    </span>
                  </div>
                </label>
              ) : (
                <label className="grid gap-1.5">
                <span
                  style={{
                    ...typography.caption,
                    color: "var(--dashboard-muted)",
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                  }}
                >
                  Branch
                </span>
                <div
                  className="flex items-center gap-2.5"
                  style={{
                    ...inputStyle,
                    minHeight: 56,
                    padding: "0 16px",
                  }}
                >
                  <GitBranch size={16} style={{ color: "var(--dashboard-muted)" }} />
                  <input
                    type="text"
                    value={branchValue}
                    placeholder={defaultBranch}
                    onChange={(event) => {
                      dispatch(setProjectSetupMonolithBranch(event.target.value));
                    }}
                    style={{
                      width: "100%",
                      border: "none",
                      outline: "none",
                      background: "transparent",
                      color: "var(--dashboard-text)",
                      padding: 0,
                      ...typography.bodySm,
                    }}
                  />
                </div>
              </label>
              )}
            </div>
          </div>

          <div
            className="grid gap-4"
            style={{
              gridTemplateColumns: "minmax(0, 1fr)",
            }}
          >
            <label className="grid gap-1.5">
              <span
                style={{
                  ...typography.caption,
                  color: "var(--dashboard-muted)",
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                }}
              >
                Project name
              </span>
              <input
                type="text"
                value={projectName}
                placeholder={resolvedProjectName || "my-monolith-app"}
                onChange={(event) => {
                  dispatch(setProjectSetupProjectName(event.target.value));
                  dispatch(resetProjectSetupMonolithDeployment());
                }}
                style={{
                  ...inputStyle,
                  minHeight: 58,
                }}
              />
            </label>

            <div
              className="grid gap-3"
              style={{
                paddingTop: 4,
              }}
            >
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="grid gap-1">
                  <span
                    style={{
                      ...typography.caption,
                      color: "var(--dashboard-muted)",
                      letterSpacing: "0.08em",
                      textTransform: "uppercase",
                    }}
                  >
                    Environment
                  </span>
                  <strong
                    style={{
                      ...typography.bodyStrong,
                      color: "var(--dashboard-text)",
                    }}
                  >
                    Runtime variables
                  </strong>
                </div>

                {hasEnvFileContent || manualEnvVarCount > 0 ? (
                  <span
                    style={{
                      ...typography.caption,
                      padding: "4px 8px",
                      borderRadius: borderRadius.lg,
                      border: "1px solid var(--dashboard-border)",
                      background: "var(--dashboard-panel)",
                      color: "var(--dashboard-muted-strong)",
                    }}
                  >
                    {[
                      hasEnvFileContent ? `${envFileLineCount} file lines` : null,
                      manualEnvVarCount > 0
                        ? `${manualEnvVarCount} manual`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" + ")}
                  </span>
                ) : null}
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <input
                  id="monolith-config-env-file"
                  type="file"
                  accept=".env,text/plain"
                  tabIndex={-1}
                  onChange={(event) => {
                    void handleEnvFileChange(event);
                  }}
                  style={{
                    position: "absolute",
                    width: 1,
                    height: 1,
                    opacity: 0,
                    pointerEvents: "none",
                  }}
                />
                <label
                  className="min-h-10 inline-flex items-center justify-center gap-2"
                  htmlFor="monolith-config-env-file"
                  style={{
                    padding: "0 12px",
                    borderRadius: borderRadius.lg,
                    border: "1px solid var(--dashboard-border)",
                    background: "var(--dashboard-panel)",
                    color: "var(--dashboard-text)",
                    cursor: "pointer",
                    ...typography.bodyStrong,
                  }}
                >
                  <Upload size={15} />
                  {hasEnvFileContent ? "Replace .env" : "Upload .env"}
                </label>

                <button
                  className="min-h-10 inline-flex items-center justify-center gap-2"
                  type="button"
                  onClick={addEnvVar}
                  style={{
                    padding: "0 12px",
                    borderRadius: borderRadius.lg,
                    border: "1px solid var(--dashboard-border)",
                    background: "var(--dashboard-panel)",
                    color: "var(--dashboard-text)",
                    cursor: "pointer",
                    ...typography.bodyStrong,
                  }}
                >
                  <Plus size={15} />
                  Add variable
                </button>

                {hasEnvFileContent ? (
                  <button
                    className="min-h-10 inline-flex items-center justify-center gap-2"
                    type="button"
                    onClick={() => {
                      dispatch(clearProjectSetupMonolithEnvFile());
                      setEnvFileError(null);
                    }}
                    style={{
                      padding: "0 12px",
                      borderRadius: borderRadius.lg,
                      border:
                        "1px solid color-mix(in srgb, #ff6b6b 24%, var(--dashboard-border) 76%)",
                      background: "color-mix(in srgb, #ff6b6b 8%, transparent)",
                      color: "var(--dashboard-text)",
                      cursor: "pointer",
                      ...typography.bodyStrong,
                    }}
                  >
                    <Trash2 size={15} />
                    Clear file
                  </button>
                ) : null}
              </div>

              {hasEnvFileContent ? (
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className="inline-flex items-center justify-center"
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: borderRadius.lg,
                      border: "1px solid var(--dashboard-border)",
                      background: "var(--dashboard-panel)",
                      color: "var(--dashboard-accent)",
                    }}
                  >
                    <FileText size={15} />
                  </span>
                  <span style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}>
                    {envFileName || ".env content"} - {envFileLineCount} lines
                  </span>
                </div>
              ) : null}

              {envFileError || envValidationMessage ? (
                <span style={{ ...typography.bodySm, color: "#ff6b6b" }}>
                  {envFileError || envValidationMessage}
                </span>
              ) : null}

              {envVars.length > 0 ? (
                <div className="grid gap-2">
                  {envVars.map((envVar, index) => (
                    <div
                      className="grid gap-2"
                      key={envVar.id}
                      style={{
                        gridTemplateColumns:
                          "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
                      }}
                    >
                      <label className="grid gap-1.5">
                        <span
                          style={{
                            ...typography.caption,
                            color: "var(--dashboard-muted)",
                            letterSpacing: "0.08em",
                            textTransform: "uppercase",
                          }}
                        >
                          Name
                        </span>
                        <div className="relative">
                          <KeyRound
                            size={15}
                            style={{
                              position: "absolute",
                              left: 12,
                              top: "50%",
                              transform: "translateY(-50%)",
                              color: "var(--dashboard-muted)",
                              pointerEvents: "none",
                            }}
                          />
                          <input
                            type="text"
                            value={envVar.name}
                            onChange={(event) =>
                              updateEnvVar(envVar.id, "name", event.target.value)
                            }
                            placeholder={`ENV_NAME_${index + 1}`}
                            style={{
                              ...inputStyle,
                              minHeight: 44,
                              padding: "0 12px 0 34px",
                            }}
                          />
                        </div>
                      </label>

                      <div className="flex items-end gap-2">
                        <label className="grid gap-1.5 flex-1 min-w-0">
                          <span
                            style={{
                              ...typography.caption,
                              color: "var(--dashboard-muted)",
                              letterSpacing: "0.08em",
                              textTransform: "uppercase",
                            }}
                          >
                            Value
                          </span>
                          <input
                            type="text"
                            value={envVar.value}
                            onChange={(event) =>
                              updateEnvVar(envVar.id, "value", event.target.value)
                            }
                            placeholder="value"
                            style={{
                              ...inputStyle,
                              minHeight: 44,
                            }}
                          />
                        </label>

                        <button
                          aria-label={
                            envVar.secret
                              ? `Store ${envVar.name || `environment variable ${index + 1}`} as plain environment variable`
                              : `Store ${envVar.name || `environment variable ${index + 1}`} as secret`
                          }
                          title={envVar.secret ? "Stored as secret" : "Store as secret"}
                          className="min-h-11 min-w-11 inline-flex items-center justify-center"
                          type="button"
                          onClick={() => updateEnvVar(envVar.id, "secret", !envVar.secret)}
                          style={{
                            borderRadius: borderRadius.lg,
                            border: envVar.secret
                              ? "1px solid color-mix(in srgb, var(--dashboard-accent) 42%, var(--dashboard-border) 58%)"
                              : "1px solid var(--dashboard-border)",
                            background: envVar.secret
                              ? "var(--dashboard-accent-soft)"
                              : "var(--dashboard-panel)",
                            color: envVar.secret
                              ? "var(--dashboard-accent)"
                              : "var(--dashboard-muted)",
                            cursor: "pointer",
                          }}
                        >
                          <LockKeyhole size={15} />
                        </button>

                        <button
                          aria-label={`Remove environment variable ${index + 1}`}
                          title="Remove variable"
                          className="min-h-11 min-w-11 inline-flex items-center justify-center"
                          type="button"
                          onClick={() => removeEnvVar(envVar.id)}
                          style={{
                            borderRadius: borderRadius.lg,
                            border:
                              "1px solid color-mix(in srgb, #ff6b6b 24%, var(--dashboard-border) 76%)",
                            background:
                              "color-mix(in srgb, #ff6b6b 8%, transparent)",
                            color: "#ff8a8a",
                            cursor: "pointer",
                          }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>

          </div>

          <div
            className="flex items-center justify-between gap-4 flex-wrap"
            style={{
              paddingTop: 2,
              borderTop: "1px solid var(--dashboard-border-soft)",
            }}
          >
            <span style={{ ...typography.bodySm, color: "var(--dashboard-muted)" }}>
              {resolvedProjectName || sourceLabel || "Monolith source"}
            </span>

            <button
              type="button"
              disabled={Boolean(envValidationMessage) || isPending}
              onClick={() => {
                if (envValidationMessage) {
                  return;
                }

                dispatch(resetProjectSetupMonolithDeployment());
                startTransition(() => {
                  router.push("/project/new/deploy?architecture=monolith");
                });
              }}
              className="min-h-10.5 inline-flex items-center justify-center gap-2"
              style={{
                padding: "0 16px",
                borderRadius: borderRadius.lg,
                border: "none",
                color: "#fff7ed",
                backgroundImage:
                  "linear-gradient(135deg, var(--primary), var(--secondary))",
                boxShadow: "0 6px 14px rgb(255 106 24 / 0.14)",
                cursor:
                  envValidationMessage || isPending ? "not-allowed" : "pointer",
                opacity: envValidationMessage ? 0.72 : isPending ? 0.8 : 1,
                ...typography.bodyStrong,
              }}
            >
              {isPending ? (
                <>
                  <LoaderCircle size={16} className="animate-spin" />
                  Routing...
                </>
              ) : (
                <>
                  Continue
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </div>
        </div>
      </article>
    </section>
  );
}
