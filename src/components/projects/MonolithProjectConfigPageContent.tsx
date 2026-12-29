"use client";

import { type ChangeEvent, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Code2,
  FileArchive,
  FileText,
  FolderGit2,
  FolderOpen,
  GitBranch,
  KeyRound,
  LockKeyhole,
  LoaderCircle,
  Plus,
  Rocket,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import { SetupFlowHeader } from "@/components/projects/SetupFlowHeader";
import { TargetClusterSelector } from "@/components/projects/TargetClusterSelector";
import { suggestProjectName } from "@/lib/monolith-deployment";
import { isValidProjectName, MAX_PROJECT_NAME_LENGTH, toProjectName } from "@/lib/project-name";
import { selectRepoImportSelectedRepository } from "@/store/selectors/repo-import-selectors";
import {
  selectProjectSetupMonolithEnvFileContent,
  selectProjectSetupMonolithEnvFileName,
  selectProjectSetupMonolithEnvVars,
  selectProjectSetupMonolithBranch,
  selectProjectSetupMonolithRootDirectory,
  selectProjectSetupMonolithEnableCodeQuality,
  selectProjectSetupMonolithEnableVulnerabilityScan,
  selectProjectSetupMonolithEnableSecurityReport,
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
  setProjectSetupMonolithRootDirectory,
  setProjectSetupMonolithEnableCodeQuality,
  setProjectSetupMonolithEnableVulnerabilityScan,
  setProjectSetupMonolithEnableSecurityReport,
  setProjectSetupProjectName,
  type MonolithEnvVarDraft,
} from "@/store/slices/project-setup-slice";
import { borderRadius } from "@/styles/border";
import { typography } from "@/styles/typography";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

const inputStyle = {
  minHeight: 48,
  width: "100%",
  padding: "0 14px",
  borderRadius: 16,
  border: "1px solid var(--form-input-border)",
  background: "var(--form-input-bg)",
  color: "var(--app-text)",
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
  const { t } = useDashboardI18n();
  const dispatch = useAppDispatch();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const selectedRepository = useAppSelector(selectRepoImportSelectedRepository);
  const projectName = useAppSelector(selectProjectSetupProjectName);
  const monolithBranch = useAppSelector(selectProjectSetupMonolithBranch);
  const monolithRootDirectory = useAppSelector(selectProjectSetupMonolithRootDirectory);
  const enableCodeQuality = useAppSelector(selectProjectSetupMonolithEnableCodeQuality);
  const enableVulnerabilityScan = useAppSelector(selectProjectSetupMonolithEnableVulnerabilityScan);
  const enableSecurityReport = useAppSelector(selectProjectSetupMonolithEnableSecurityReport);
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
      ? toProjectName(zipSourceName || (zipFileName || "").replace(/\.zip$/i, ""))
      : selectedRepository
        ? suggestProjectName(selectedRepository)
        : "");
  const nameIsValid = isValidProjectName(resolvedProjectName);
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
      // Any file can be picked, because the file window would hide names such as .env.local.
      if (!/^\s*(?:export\s+)?[A-Za-z_][A-Za-z0-9_]*\s*=/m.test(content)) {
        setEnvFileError("This file has no settings. Each line should look like NAME=value.");
        return;
      }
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
            title={t("Configure Monolith")}
            description={t("Choose a repository first, then come back here to confirm branch, name, and port.")}
            currentStep={2}
            steps={monolithFlowSteps}
          />

          <div
            className="a8s-glass-card grid gap-3 justify-items-center text-center rounded-2xl"
            style={{
              padding: "28px 22px",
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
                {t("No source imported yet")}
              </h2>
              <p style={{ ...typography.bodySm, margin: 0, color: "var(--dashboard-muted)" }}>
                {t("Go back to the import step, select a repository or ZIP file, then continue to this form.")}
              </p>
            </div>
            <Link
              href="/project/new/import?architecture=monolith"
              className="a8s-btn-primary min-h-9 px-4 no-underline"
              style={{
                ...typography.bodyStrong,
              }}
            >
              {t("Back to import")}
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
            title={t("Configure Monolith")}
          description={t("Review the imported source, set the project name, then continue to deployment.")}
          currentStep={2}
          steps={monolithFlowSteps}
        />

        <div className="a8s-glass-card flex items-center justify-between gap-3 flex-wrap rounded-2xl px-5 py-3.5">
          <div>
            <div className="text-xs font-semibold text-content">{t("Deployment Target Cluster")}</div>
            <div className="text-[11px] text-muted">
              {t("Choose A8S Shared Quota or any of your Bought / Imported clusters before deploying.")}
            </div>
          </div>
          <TargetClusterSelector variant="compact" workloadKind="monolith" />
        </div>

        <div
          className="a8s-glass-card grid gap-6 rounded-2xl"
          style={{
            padding: "24px",
          }}
        >
          {/* Row 1: Source & Branch */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="grid gap-1.5">
              <span
                style={{
                  ...typography.caption,
                  color: "var(--dashboard-muted)",
                  letterSpacing: 0,
                }}
              >
                {isZipSource ? t("Imported Archive") : t("Repository Source")}
              </span>
              <div
                className="a8s-glass-subcard flex items-center gap-3 rounded-xl"
                style={{
                  minHeight: 52,
                  padding: "0 14px",
                }}
              >
                <span
                  className="a8s-glass-elevated inline-flex items-center justify-center rounded-xl"
                  style={{
                    width: 32,
                    height: 32,
                    color: "var(--dashboard-text)",
                    flexShrink: 0,
                  }}
                >
                  {isZipSource ? <FileArchive size={15} /> : <FolderGit2 size={15} />}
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
                  {t(sourceLabel)}
                </span>
              </div>
            </div>

            {isZipSource ? (
              <div className="grid gap-1.5">
                <span
                  style={{
                    ...typography.caption,
                    color: "var(--dashboard-muted)",
                    letterSpacing: 0,
                  }}
                >
                  {t("Source Type")}
                </span>
                <div
                  className="flex items-center gap-2.5"
                  style={{
                    ...inputStyle,
                    minHeight: 52,
                    padding: "0 14px",
                  }}
                >
                  <FileArchive size={15} style={{ color: "var(--dashboard-muted)" }} />
                  <span style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}>
                    {t("ZIP file archive")}
                  </span>
                </div>
              </div>
            ) : (
              <label className="grid gap-1.5">
                <span
                  style={{
                    ...typography.caption,
                    color: "var(--dashboard-muted)",
                    letterSpacing: 0,
                  }}
                >
                  Branch
                </span>
                <div
                  className="flex items-center gap-2.5"
                  style={{
                    ...inputStyle,
                    minHeight: 52,
                    padding: "0 14px",
                  }}
                >
                  <GitBranch size={15} style={{ color: "var(--dashboard-muted)" }} />
                  <input
                    type="text"
                    className="a8s-bare-input"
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

          {/* Row 2: Project Name & Root Directory (Start Folder) */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="grid gap-1.5">
              <div className="flex items-center justify-between">
                <span
                  style={{
                    ...typography.caption,
                    color: "var(--dashboard-muted)",
                    letterSpacing: 0,
                  }}
                >
                  {t("Project Name *")}
                </span>
                <span className="text-[11px] font-mono text-(--dashboard-muted)">
                  {(projectName || resolvedProjectName).length}/{MAX_PROJECT_NAME_LENGTH}
                </span>
              </div>
              <input
                type="text"
                value={projectName}
                placeholder={resolvedProjectName || "my-monolith-app"}
                aria-invalid={!nameIsValid}
                aria-describedby="project-name-hint"
                onChange={(event) => {
                  dispatch(setProjectSetupProjectName(event.target.value));
                  dispatch(resetProjectSetupMonolithDeployment());
                }}
                style={{
                  ...inputStyle,
                  minHeight: 52,
                }}
              />
              <span
                id="project-name-hint"
                role={nameIsValid ? undefined : "alert"}
                className={nameIsValid ? "text-[11px] text-(--dashboard-muted)" : "text-[13px] text-(--danger-fg)"}
              >
                {nameIsValid
                  ? t("Lowercase letters, numbers, and hyphens. Used for your live HTTPS subdomain.")
                  : t("Use 1 to 32 lowercase letters, numbers and single hyphens. Start with a letter, for example {0}.", [
                      toProjectName(resolvedProjectName),
                    ])}
              </span>
            </label>

            <label className="grid gap-1.5">
              <span
                style={{
                  ...typography.caption,
                  color: "var(--dashboard-muted)",
                  letterSpacing: 0,
                }}
              >
                {t("Root Directory (Optional)")}
              </span>
              <div
                className="flex items-center gap-2.5"
                style={{
                  ...inputStyle,
                  minHeight: 52,
                  padding: "0 14px",
                }}
              >
                <FolderOpen size={15} style={{ color: "var(--dashboard-muted)", flexShrink: 0 }} />
                <input
                  type="text"
                  className="a8s-bare-input"
                  value={monolithRootDirectory}
                  placeholder="."
                  onChange={(event) => {
                    dispatch(setProjectSetupMonolithRootDirectory(event.target.value));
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
              <span className="text-[11px] text-(--dashboard-muted)">
                {t("Leave blank or")}{" "}<code className="font-mono">.</code>{" "}{t("to build from repo root, or enter a subfolder (e.g.")}{" "}<code className="font-mono">apps/web</code>, <code className="font-mono">frontend</code>).
              </span>
            </label>
          </div>

          {/* Row 3: Pipeline Quality & Security Checks */}
          <div className="grid gap-2.5 border-t border-(--dashboard-border-soft) pt-4">
            <div className="grid gap-0.5">
              <span
                style={{
                  ...typography.caption,
                  color: "var(--dashboard-muted)",
                  letterSpacing: 0,
                }}
              >
                {t("Pipeline Checks")}
              </span>
              <span className="text-xs text-(--dashboard-muted)">
                {t("Choose which automated quality and security stages run during this deployment.")}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {[
                {
                  id: "code-quality",
                  label: "Code Quality Analysis",
                  description: "Static source code scan, bugs & code smell metrics",
                  checked: enableCodeQuality,
                  icon: Code2,
                  onToggle: () =>
                    dispatch(setProjectSetupMonolithEnableCodeQuality(!enableCodeQuality)),
                },
                {
                  id: "vuln-scan",
                  label: "Container Vulnerability Scan",
                  description: "Scan built container image for OS & package CVEs",
                  checked: enableVulnerabilityScan,
                  icon: ShieldAlert,
                  onToggle: () =>
                    dispatch(
                      setProjectSetupMonolithEnableVulnerabilityScan(!enableVulnerabilityScan),
                    ),
                },
                {
                  id: "security-report",
                  label: "Security Report Publishing",
                  description: "Publish vulnerability findings to workspace Security Report",
                  checked: enableSecurityReport,
                  icon: ShieldCheck,
                  onToggle: () =>
                    dispatch(
                      setProjectSetupMonolithEnableSecurityReport(!enableSecurityReport),
                    ),
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="checkbox"
                    aria-checked={item.checked}
                    onClick={item.onToggle}
                    className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition cursor-pointer ${
                      item.checked
                        ? "border-(--dashboard-accent)/40 bg-(--dashboard-accent-soft)/40"
                        : "border-(--dashboard-border-soft) bg-(--form-input-bg)/60 opacity-80 hover:opacity-100"
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                        item.checked
                          ? "border-(--dashboard-accent) bg-(--dashboard-accent) text-white"
                          : "border-(--app-border-strong) bg-transparent"
                      }`}
                    >
                      {item.checked ? <Check size={12} strokeWidth={3} /> : null}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-[13px] font-semibold text-(--dashboard-text)">
                        <Icon size={14} className="shrink-0 text-(--dashboard-accent)" />
                        <span className="truncate">{t(item.label)}</span>
                      </div>
                      <p className="mt-0.5 text-[11px] leading-snug text-(--dashboard-muted)">
                        {t(item.description)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className="grid gap-4 border-t border-(--dashboard-border-soft) pt-4"
            style={{
              gridTemplateColumns: "minmax(0, 1fr)",
            }}
          >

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
                      letterSpacing: 0,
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
                    {t("Runtime variables")}
                  </strong>
                </div>

                {hasEnvFileContent || manualEnvVarCount > 0 ? (
                  <span
                    className="a8s-glass-tray rounded-full px-2.5 py-1"
                    style={{
                      ...typography.caption,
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
                  className="a8s-btn-glass min-h-9 px-3"
                  htmlFor="monolith-config-env-file"
                  style={{
                    ...typography.bodyStrong,
                  }}
                >
                  <Upload size={15} />
                  {hasEnvFileContent ? t("Replace .env") : t("Upload .env")}
                </label>

                <button
                  className="a8s-btn-glass min-h-9 px-3"
                  type="button"
                  onClick={addEnvVar}
                  style={{
                    ...typography.bodyStrong,
                  }}
                >
                  <Plus size={15} />
                  {t("Add variable")}
                </button>

                {hasEnvFileContent ? (
                  <button
                    className="a8s-btn-glass min-h-9 px-3 text-rose-700 dark:text-rose-300 ring-1 ring-rose-500/25"
                    type="button"
                    onClick={() => {
                      dispatch(clearProjectSetupMonolithEnvFile());
                      setEnvFileError(null);
                    }}
                    style={{
                      ...typography.bodyStrong,
                    }}
                  >
                    <Trash2 size={15} />
                    {t("Clear file")}
                  </button>
                ) : null}
              </div>

              {hasEnvFileContent ? (
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className="a8s-glass-tray inline-flex items-center justify-center rounded-xl"
                    style={{
                      width: 30,
                      height: 30,
                      color: "var(--dashboard-accent)",
                    }}
                  >
                    <FileText size={15} />
                  </span>
                  <span style={{ ...typography.bodySm, color: "var(--dashboard-text)" }}>
                    {envFileName || t(".env content")} - {envFileLineCount}{" "}{t("lines")}
                  </span>
                </div>
              ) : null}

              {envFileError || envValidationMessage ? (
                <span style={{ ...typography.bodySm, color: "var(--danger-fg)" }}>
                  {t(envFileError) || t(envValidationMessage)}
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
                            letterSpacing: 0,
                          }}
                        >
                          {t("Name")}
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
                              letterSpacing: 0,
                            }}
                          >
                            {t("Value")}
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
                              ? t("Store {0} as plain environment variable", [envVar.name || `environment variable ${index + 1}`])
                              : t("Store {0} as secret", [envVar.name || `environment variable ${index + 1}`])
                          }
                          title={envVar.secret ? t("Stored as secret") : t("Store as secret")}
                          className={`min-h-11 min-w-11 inline-flex items-center justify-center rounded-full cursor-pointer transition-colors ${
                            envVar.secret
                              ? "a8s-glass-elevated ring-1 ring-(--primary)/40 text-(--dashboard-accent)"
                              : "a8s-glass-tray text-(--dashboard-muted)"
                          }`}
                          type="button"
                          onClick={() => updateEnvVar(envVar.id, "secret", !envVar.secret)}
                        >
                          <LockKeyhole size={15} />
                        </button>

                        <button
                          aria-label={t("Remove environment variable {0}", [index + 1])}
                          title={t("Remove variable")}
                          className="a8s-glass-tray min-h-11 min-w-11 inline-flex items-center justify-center rounded-full text-rose-700 dark:text-rose-300 ring-1 ring-rose-500/20 cursor-pointer transition-colors"
                          type="button"
                          onClick={() => removeEnvVar(envVar.id)}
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
              {resolvedProjectName || t(sourceLabel) || t("Monolith source")}
            </span>

            <button
              type="button"
              disabled={Boolean(envValidationMessage) || !nameIsValid || isPending}
              onClick={() => {
                if (envValidationMessage || !nameIsValid) {
                  return;
                }

                dispatch(resetProjectSetupMonolithDeployment());
                startTransition(() => {
                  router.push("/project/new/deploy?architecture=monolith");
                });
              }}
              className="a8s-btn-primary min-h-9 px-4 disabled:cursor-not-allowed disabled:opacity-65"
              style={{
                ...typography.bodyStrong,
              }}
            >
              {isPending ? (
                <>
                  <LoaderCircle size={16} className="animate-spin" />
                  {t("Deploying...")}
                </>
              ) : (
                <>
                  <Rocket size={15} />
                  Deploy
                </>
              )}
            </button>
          </div>
        </div>
      </article>
    </section>
  );
}
